const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

// GET / - list all, join venue name, support filters
router.get('/', (req, res) => {
  try {
    let sql = `
      SELECT tr.*, v.name as venue_name
      FROM training_records tr
      LEFT JOIN venues v ON tr.venue_id = v.id
    `;
    const conditions = [];
    const params = [];

    if (req.query.venue_id) {
      conditions.push('tr.venue_id = ?');
      params.push(req.query.venue_id);
    }
    if (req.query.training_type) {
      conditions.push('tr.training_type = ?');
      params.push(req.query.training_type);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY tr.date DESC';

    const records = db.prepare(sql).all(...params);
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create
router.post('/', (req, res) => {
  try {
    const { venue_id, training_type, trainee_name, trainer, date, expiry_date, certificate_number, status, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO training_records (venue_id, training_type, trainee_name, trainer, date, expiry_date, certificate_number, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(venue_id, training_type, trainee_name, trainer, date, expiry_date, certificate_number, status, notes);

    const record = db.prepare('SELECT * FROM training_records WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /expiring - training expiring within 30 days
router.get('/expiring', (req, res) => {
  try {
    const records = db.prepare(`
      SELECT tr.*, v.name as venue_name
      FROM training_records tr
      LEFT JOIN venues v ON tr.venue_id = v.id
      WHERE tr.expiry_date BETWEEN date('now') AND date('now', '+30 days')
      ORDER BY tr.expiry_date ASC
    `).all();
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - get single with venue name
router.get('/:id', (req, res) => {
  try {
    const record = db.prepare(`
      SELECT tr.*, v.name as venue_name
      FROM training_records tr
      LEFT JOIN venues v ON tr.venue_id = v.id
      WHERE tr.id = ?
    `).get(req.params.id);

    if (!record) {
      return res.status(404).json({ error: 'Training record not found' });
    }

    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM training_records WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Training record not found' });
    }

    const { venue_id, training_type, trainee_name, trainer, date, expiry_date, certificate_number, status, notes } = req.body;
    db.prepare(`
      UPDATE training_records
      SET venue_id = ?, training_type = ?, trainee_name = ?, trainer = ?, date = ?, expiry_date = ?, certificate_number = ?, status = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(venue_id, training_type, trainee_name, trainer, date, expiry_date, certificate_number, status, notes, req.params.id);

    const updated = db.prepare('SELECT * FROM training_records WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id - delete
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM training_records WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Training record not found' });
    }

    db.prepare('DELETE FROM training_records WHERE id = ?').run(req.params.id);
    res.json({ message: 'Training record deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
