const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

// GET / - list all, join venue name, support filters
router.get('/', (req, res) => {
  try {
    let sql = `
      SELECT i.*, v.name as venue_name
      FROM incidents i
      LEFT JOIN venues v ON i.venue_id = v.id
    `;
    const conditions = [];
    const params = [];

    if (req.query.venue_id) {
      conditions.push('i.venue_id = ?');
      params.push(req.query.venue_id);
    }
    if (req.query.status) {
      conditions.push('i.status = ?');
      params.push(req.query.status);
    }
    if (req.query.type) {
      conditions.push('i.type = ?');
      params.push(req.query.type);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY i.incident_date DESC';

    const incidents = db.prepare(sql).all(...params);
    res.json(incidents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create
router.post('/', (req, res) => {
  try {
    const { venue_id, type, incident_date, incident_time, reported_by, description, severity, status, actions_taken, follow_up, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO incidents (venue_id, type, incident_date, incident_time, reported_by, description, severity, status, actions_taken, follow_up, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(venue_id, type, incident_date, incident_time, reported_by, description, severity, status, actions_taken, follow_up, notes);

    const incident = db.prepare('SELECT * FROM incidents WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(incident);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - get single with venue name
router.get('/:id', (req, res) => {
  try {
    const incident = db.prepare(`
      SELECT i.*, v.name as venue_name
      FROM incidents i
      LEFT JOIN venues v ON i.venue_id = v.id
      WHERE i.id = ?
    `).get(req.params.id);

    if (!incident) {
      return res.status(404).json({ error: 'Incident not found' });
    }

    res.json(incident);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM incidents WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Incident not found' });
    }

    const { venue_id, type, incident_date, incident_time, reported_by, description, severity, status, actions_taken, follow_up, notes } = req.body;
    db.prepare(`
      UPDATE incidents
      SET venue_id = ?, type = ?, incident_date = ?, incident_time = ?, reported_by = ?, description = ?, severity = ?, status = ?, actions_taken = ?, follow_up = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(venue_id, type, incident_date, incident_time, reported_by, description, severity, status, actions_taken, follow_up, notes, req.params.id);

    const updated = db.prepare('SELECT * FROM incidents WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id - delete
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM incidents WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Incident not found' });
    }

    db.prepare('DELETE FROM incidents WHERE id = ?').run(req.params.id);
    res.json({ message: 'Incident deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
