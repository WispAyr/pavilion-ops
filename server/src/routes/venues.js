const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

// GET / - list all venues
router.get('/', (req, res) => {
  try {
    const venues = db.prepare('SELECT * FROM venues ORDER BY name').all();
    res.json(venues);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create venue
router.post('/', (req, res) => {
  try {
    const { name, address, type, capacity, contact_name, contact_phone, contact_email, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO venues (name, address, type, capacity, contact_name, contact_phone, contact_email, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, address, type, capacity, contact_name, contact_phone, contact_email, notes);

    const venue = db.prepare('SELECT * FROM venues WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(venue);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - get single venue
router.get('/:id', (req, res) => {
  try {
    const venue = db.prepare('SELECT * FROM venues WHERE id = ?').get(req.params.id);
    if (!venue) {
      return res.status(404).json({ error: 'Venue not found' });
    }
    res.json(venue);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update venue
router.put('/:id', (req, res) => {
  try {
    const venue = db.prepare('SELECT * FROM venues WHERE id = ?').get(req.params.id);
    if (!venue) {
      return res.status(404).json({ error: 'Venue not found' });
    }

    const { name, address, type, capacity, contact_name, contact_phone, contact_email, notes } = req.body;
    db.prepare(`
      UPDATE venues
      SET name = ?, address = ?, type = ?, capacity = ?, contact_name = ?, contact_phone = ?, contact_email = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(name, address, type, capacity, contact_name, contact_phone, contact_email, notes, req.params.id);

    const updated = db.prepare('SELECT * FROM venues WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id - delete venue
router.delete('/:id', (req, res) => {
  try {
    const venue = db.prepare('SELECT * FROM venues WHERE id = ?').get(req.params.id);
    if (!venue) {
      return res.status(404).json({ error: 'Venue not found' });
    }

    db.prepare('DELETE FROM venues WHERE id = ?').run(req.params.id);
    res.json({ message: 'Venue deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
