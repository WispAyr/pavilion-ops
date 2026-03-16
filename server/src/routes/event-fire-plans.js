const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const { generateEventFirePlanPDF } = require('../services/pdf');

const router = express.Router();

router.use(auth);

// GET / - list all, join venue name, support filters
router.get('/', (req, res) => {
  try {
    let sql = `
      SELECT efp.*, v.name as venue_name
      FROM event_fire_plans efp
      LEFT JOIN venues v ON efp.venue_id = v.id
    `;
    const conditions = [];
    const params = [];

    if (req.query.venue_id) {
      conditions.push('efp.venue_id = ?');
      params.push(req.query.venue_id);
    }
    if (req.query.status) {
      conditions.push('efp.status = ?');
      params.push(req.query.status);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY efp.created_at DESC';

    const plans = db.prepare(sql).all(...params);
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create
router.post('/', (req, res) => {
  try {
    const { venue_id, event_name, event_date, event_type, expected_attendance, status, fire_warden, assembly_point, equipment_requirements, special_risks, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO event_fire_plans (venue_id, event_name, event_date, event_type, expected_attendance, status, fire_warden, assembly_point, equipment_requirements, special_risks, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(venue_id, event_name, event_date, event_type, expected_attendance, status, fire_warden, assembly_point, equipment_requirements, special_risks, notes);

    const plan = db.prepare('SELECT * FROM event_fire_plans WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - get single with venue name
router.get('/:id', (req, res) => {
  try {
    const plan = db.prepare(`
      SELECT efp.*, v.name as venue_name
      FROM event_fire_plans efp
      LEFT JOIN venues v ON efp.venue_id = v.id
      WHERE efp.id = ?
    `).get(req.params.id);

    if (!plan) {
      return res.status(404).json({ error: 'Event fire plan not found' });
    }

    res.json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM event_fire_plans WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Event fire plan not found' });
    }

    const { venue_id, event_name, event_date, event_type, expected_attendance, status, fire_warden, assembly_point, equipment_requirements, special_risks, notes } = req.body;
    db.prepare(`
      UPDATE event_fire_plans
      SET venue_id = ?, event_name = ?, event_date = ?, event_type = ?, expected_attendance = ?, status = ?, fire_warden = ?, assembly_point = ?, equipment_requirements = ?, special_risks = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(venue_id, event_name, event_date, event_type, expected_attendance, status, fire_warden, assembly_point, equipment_requirements, special_risks, notes, req.params.id);

    const updated = db.prepare('SELECT * FROM event_fire_plans WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id - delete
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM event_fire_plans WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Event fire plan not found' });
    }

    db.prepare('DELETE FROM event_fire_plans WHERE id = ?').run(req.params.id);
    res.json({ message: 'Event fire plan deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id/pdf - generate PDF
router.get('/:id/pdf', async (req, res) => {
  try {
    const plan = db.prepare(`
      SELECT efp.*, v.name as venue_name
      FROM event_fire_plans efp
      LEFT JOIN venues v ON efp.venue_id = v.id
      WHERE efp.id = ?
    `).get(req.params.id);

    if (!plan) {
      return res.status(404).json({ error: 'Event fire plan not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="event-fire-plan-${req.params.id}.pdf"`);

    const pdfStream = await generateEventFirePlanPDF(plan);
    pdfStream.pipe(res);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
