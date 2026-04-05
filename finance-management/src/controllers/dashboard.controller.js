const recordService = require('../services/record.service');

async function summary(req, res, next) {
  try {
    const { from, to } = req.query;
    const data = await recordService.aggregateTotals(from, to);
    res.json({ summary: data });
  } catch (e) {
    next(e);
  }
}

async function byCategory(req, res, next) {
  try {
    const { from, to } = req.query;
    const breakdown = await recordService.aggregateByCategory(from, to);
    res.json({ byCategory: breakdown });
  } catch (e) {
    next(e);
  }
}

async function trends(req, res, next) {
  try {
    const { from, to, granularity = 'month' } = req.query;
    const series = await recordService.aggregateTrends(granularity, from, to);
    res.json({ granularity, trends: series });
  } catch (e) {
    next(e);
  }
}

async function recent(req, res, next) {
  try {
    const { limit, from, to } = req.query;
    const items = await recordService.recentActivity(limit, from, to);
    res.json({ recent: items });
  } catch (e) {
    next(e);
  }
}

module.exports = { summary, byCategory, trends, recent };
