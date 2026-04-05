const recordService = require('../services/record.service');

async function list(req, res, next) {
  try {
    const { type, category, from, to, page, limit } = req.query;
    const result = await recordService.listRecords(
      { type, category, from, to },
      { page, limit }
    );
    res.json(result);
  } catch (e) {
    next(e);
  }
}

async function getOne(req, res, next) {
  try {
    const record = await recordService.getRecordById(req.params.id);
    res.json({ record });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const record = await recordService.createRecord(req.body, req.user.id);
    res.status(201).json({ record });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const record = await recordService.updateRecord(req.params.id, req.body);
    res.json({ record });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    const hard = req.query.hard === 'true';
    if (hard) {
      await recordService.deleteRecordHard(req.params.id);
      return res.status(204).send();
    }
    const out = await recordService.softDeleteRecord(req.params.id);
    res.json({ deleted: true, ...out });
  } catch (e) {
    next(e);
  }
}

module.exports = { list, getOne, create, update, remove };
