const FinancialRecord = require('../models/FinancialRecord');
const { NotFoundError } = require('../utils/errors');

function buildFilter({ type, category, from, to, includeDeleted }) {
  const q = {};
  if (!includeDeleted) q.deletedAt = null;
  if (type) q.type = type;
  if (category) q.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
  if (from || to) {
    q.date = {};
    if (from) q.date.$gte = new Date(from);
    if (to) q.date.$lte = new Date(to);
  }
  return q;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function createRecord(data, userId) {
  const doc = await FinancialRecord.create({
    ...data,
    createdBy: userId,
  });
  return doc.toObject({ versionKey: false });
}

async function listRecords(filters, { page = 1, limit = 20 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const filter = buildFilter(filters);
  const [items, total] = await Promise.all([
    FinancialRecord.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate('createdBy', 'name email')
      .lean(),
    FinancialRecord.countDocuments(filter),
  ]);
  return {
    items,
    pagination: { page: safePage, limit: safeLimit, total, totalPages: Math.ceil(total / safeLimit) },
  };
}

async function getRecordById(id) {
  const doc = await FinancialRecord.findOne({ _id: id, deletedAt: null })
    .populate('createdBy', 'name email')
    .lean();
  if (!doc) throw new NotFoundError('Financial record not found');
  return doc;
}

async function updateRecord(id, patch) {
  const doc = await FinancialRecord.findOne({ _id: id, deletedAt: null });
  if (!doc) throw new NotFoundError('Financial record not found');
  if (patch.amount !== undefined) doc.amount = patch.amount;
  if (patch.type !== undefined) doc.type = patch.type;
  if (patch.category !== undefined) doc.category = patch.category;
  if (patch.date !== undefined) doc.date = patch.date;
  if (patch.notes !== undefined) doc.notes = patch.notes;
  await doc.save();
  return doc.toObject({ versionKey: false });
}

async function deleteRecordHard(id) {
  const r = await FinancialRecord.deleteOne({ _id: id, deletedAt: null });
  if (r.deletedCount === 0) throw new NotFoundError('Financial record not found');
}

async function softDeleteRecord(id) {
  const doc = await FinancialRecord.findOne({ _id: id, deletedAt: null });
  if (!doc) throw new NotFoundError('Financial record not found');
  await doc.softDelete();
  return { id: doc._id.toString(), deletedAt: doc.deletedAt };
}

function matchStageForDashboard(from, to) {
  const m = { deletedAt: null };
  if (from || to) {
    m.date = {};
    if (from) m.date.$gte = new Date(from);
    if (to) m.date.$lte = new Date(to);
  }
  return m;
}

async function aggregateTotals(from, to) {
  const m = matchStageForDashboard(from, to);
  const [row] = await FinancialRecord.aggregate([
    { $match: m },
    {
      $group: {
        _id: null,
        totalIncome: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
        totalExpense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
        count: { $sum: 1 },
      },
    },
  ]);
  const totalIncome = row?.totalIncome ?? 0;
  const totalExpense = row?.totalExpense ?? 0;
  return {
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
    recordCount: row?.count ?? 0,
  };
}

async function aggregateByCategory(from, to) {
  const m = matchStageForDashboard(from, to);
  return FinancialRecord.aggregate([
    { $match: m },
    {
      $group: {
        _id: { category: '$category', type: '$type' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { total: -1 } },
    {
      $project: {
        _id: 0,
        category: '$_id.category',
        type: '$_id.type',
        total: 1,
        count: 1,
      },
    },
  ]);
}

async function recentActivity(limit = 10, from, to) {
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
  const filter = buildFilter({ from, to });
  return FinancialRecord.find(filter)
    .sort({ date: -1, createdAt: -1 })
    .limit(safeLimit)
    .populate('createdBy', 'name email')
    .lean();
}

async function aggregateTrends(granularity, from, to) {
  const g = granularity === 'week' ? 'week' : 'month';
  const m = matchStageForDashboard(from, to);
  const dateFormat = g === 'week' ? '%Y-%U' : '%Y-%m';
  return FinancialRecord.aggregate([
    { $match: m },
    {
      $group: {
        _id: {
          period: { $dateToString: { format: dateFormat, date: '$date' } },
          type: '$type',
        },
        total: { $sum: '$amount' },
      },
    },
    { $sort: { '_id.period': 1 } },
    {
      $group: {
        _id: '$_id.period',
        buckets: { $push: { type: '$_id.type', total: '$total' } },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        period: '$_id',
        buckets: 1,
      },
    },
  ]);
}

module.exports = {
  createRecord,
  listRecords,
  getRecordById,
  updateRecord,
  deleteRecordHard,
  softDeleteRecord,
  aggregateTotals,
  aggregateByCategory,
  recentActivity,
  aggregateTrends,
};
