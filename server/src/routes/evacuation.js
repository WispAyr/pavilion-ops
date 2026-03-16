const express = require('express');
const path = require('path');
const multer = require('multer');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../data/uploads'),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

// GET / - list all evacuation plans, join venue name
router.get('/', (req, res) => {
  try {
    const plans = db.prepare(`
      SELECT ep.*, v.name as venue_name
      FROM evacuation_plans ep
      LEFT JOIN venues v ON ep.venue_id = v.id
      ORDER BY ep.created_at DESC
    `).all();
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create
router.post('/', (req, res) => {
  try {
    const { venue_id, title, description, version, assembly_points, file_path, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO evacuation_plans (venue_id, title, description, version, assembly_points, file_path, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(venue_id, title, description, version, assembly_points, file_path, notes);

    const plan = db.prepare('SELECT * FROM evacuation_plans WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - get single with venue name
router.get('/:id', (req, res) => {
  try {
    const plan = db.prepare(`
      SELECT ep.*, v.name as venue_name
      FROM evacuation_plans ep
      LEFT JOIN venues v ON ep.venue_id = v.id
      WHERE ep.id = ?
    `).get(req.params.id);

    if (!plan) {
      return res.status(404).json({ error: 'Evacuation plan not found' });
    }

    res.json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM evacuation_plans WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Evacuation plan not found' });
    }

    const { venue_id, title, description, version, assembly_points, file_path, notes } = req.body;
    db.prepare(`
      UPDATE evacuation_plans
      SET venue_id = ?, title = ?, description = ?, version = ?, assembly_points = ?, file_path = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(venue_id, title, description, version, assembly_points, file_path, notes, req.params.id);

    const updated = db.prepare('SELECT * FROM evacuation_plans WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id - delete
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM evacuation_plans WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Evacuation plan not found' });
    }

    db.prepare('DELETE FROM evacuation_plans WHERE id = ?').run(req.params.id);
    res.json({ message: 'Evacuation plan deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /:id/upload - upload file for evacuation plan
router.post('/:id/upload', upload.single('file'), (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM evacuation_plans WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Evacuation plan not found' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = '/uploads/' + req.file.filename;
    db.prepare('UPDATE evacuation_plans SET file_path = ?, updated_at = datetime(\'now\') WHERE id = ?').run(filePath, req.params.id);

    const updated = db.prepare('SELECT * FROM evacuation_plans WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
