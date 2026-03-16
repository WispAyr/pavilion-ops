const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

// GET / - list all equipment, join venue name, support filters
router.get('/', (req, res) => {
  try {
    let sql = `
      SELECT e.*, v.name as venue_name
      FROM equipment e
      LEFT JOIN venues v ON e.venue_id = v.id
    `;
    const conditions = [];
    const params = [];

    if (req.query.venue_id) {
      conditions.push('e.venue_id = ?');
      params.push(req.query.venue_id);
    }
    if (req.query.type) {
      conditions.push('e.type = ?');
      params.push(req.query.type);
    }
    if (req.query.status) {
      conditions.push('e.status = ?');
      params.push(req.query.status);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY e.next_service_date ASC';

    const equipment = db.prepare(sql).all(...params);
    res.json(equipment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create
router.post('/', (req, res) => {
  try {
    const { venue_id, type, name, location, serial_number, install_date, last_service_date, next_service_date, status, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO equipment (venue_id, type, name, location, serial_number, install_date, last_service_date, next_service_date, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(venue_id, type, name, location, serial_number, install_date, last_service_date, next_service_date, status, notes);

    const item = db.prepare('SELECT * FROM equipment WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /overdue - equipment where next_service_date < now and status != 'missing'
router.get('/overdue', (req, res) => {
  try {
    const equipment = db.prepare(`
      SELECT e.*, v.name as venue_name
      FROM equipment e
      LEFT JOIN venues v ON e.venue_id = v.id
      WHERE e.next_service_date < date('now') AND e.status != 'missing'
      ORDER BY e.next_service_date ASC
    `).all();
    res.json(equipment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - get single with venue name
router.get('/:id', (req, res) => {
  try {
    const item = db.prepare(`
      SELECT e.*, v.name as venue_name
      FROM equipment e
      LEFT JOIN venues v ON e.venue_id = v.id
      WHERE e.id = ?
    `).get(req.params.id);

    if (!item) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM equipment WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    const { venue_id, type, name, location, serial_number, install_date, last_service_date, next_service_date, status, notes } = req.body;
    db.prepare(`
      UPDATE equipment
      SET venue_id = ?, type = ?, name = ?, location = ?, serial_number = ?, install_date = ?, last_service_date = ?, next_service_date = ?, status = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(venue_id, type, name, location, serial_number, install_date, last_service_date, next_service_date, status, notes, req.params.id);

    const updated = db.prepare('SELECT * FROM equipment WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id - delete
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM equipment WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    db.prepare('DELETE FROM equipment WHERE id = ?').run(req.params.id);
    res.json({ message: 'Equipment deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
