const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const { generateRiskAssessmentPDF } = require('../services/pdf');

const router = express.Router();
const hazardsRouter = express.Router();

router.use(auth);
hazardsRouter.use(auth);

// ========================
// Risk Assessments
// ========================

// GET / - list all, join venue name, support ?venue_id filter
router.get('/', (req, res) => {
  try {
    let sql = `
      SELECT ra.*, v.name as venue_name
      FROM risk_assessments ra
      LEFT JOIN venues v ON ra.venue_id = v.id
    `;
    const params = [];

    if (req.query.venue_id) {
      sql += ' WHERE ra.venue_id = ?';
      params.push(req.query.venue_id);
    }

    sql += ' ORDER BY ra.created_at DESC';

    const assessments = db.prepare(sql).all(...params);
    res.json(assessments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create
router.post('/', (req, res) => {
  try {
    const { venue_id, title, assessor, assessment_date, review_date, status, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO risk_assessments (venue_id, title, assessor, assessment_date, review_date, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(venue_id, title, assessor, assessment_date, review_date, status, notes);

    const assessment = db.prepare('SELECT * FROM risk_assessments WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(assessment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - get single with venue name
router.get('/:id', (req, res) => {
  try {
    const assessment = db.prepare(`
      SELECT ra.*, v.name as venue_name
      FROM risk_assessments ra
      LEFT JOIN venues v ON ra.venue_id = v.id
      WHERE ra.id = ?
    `).get(req.params.id);

    if (!assessment) {
      return res.status(404).json({ error: 'Risk assessment not found' });
    }

    res.json(assessment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM risk_assessments WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Risk assessment not found' });
    }

    const { venue_id, title, assessor, assessment_date, review_date, status, notes } = req.body;
    db.prepare(`
      UPDATE risk_assessments
      SET venue_id = ?, title = ?, assessor = ?, assessment_date = ?, review_date = ?, status = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(venue_id, title, assessor, assessment_date, review_date, status, notes, req.params.id);

    const updated = db.prepare('SELECT * FROM risk_assessments WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id - delete (cascades to hazards/people_at_risk)
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM risk_assessments WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Risk assessment not found' });
    }

    db.prepare('DELETE FROM hazards WHERE risk_assessment_id = ?').run(req.params.id);
    db.prepare('DELETE FROM people_at_risk WHERE risk_assessment_id = ?').run(req.params.id);
    db.prepare('DELETE FROM risk_assessments WHERE id = ?').run(req.params.id);
    res.json({ message: 'Risk assessment deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id/hazards - list hazards for assessment
router.get('/:id/hazards', (req, res) => {
  try {
    const hazards = db.prepare('SELECT * FROM hazards WHERE risk_assessment_id = ?').all(req.params.id);
    res.json(hazards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /:id/hazards - add hazard to assessment
router.post('/:id/hazards', (req, res) => {
  try {
    const { hazard, risk_level, control_measures, residual_risk } = req.body;
    const result = db.prepare(`
      INSERT INTO hazards (risk_assessment_id, hazard, risk_level, control_measures, residual_risk)
      VALUES (?, ?, ?, ?, ?)
    `).run(req.params.id, hazard, risk_level, control_measures, residual_risk);

    const newHazard = db.prepare('SELECT * FROM hazards WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(newHazard);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id/people-at-risk - list people at risk
router.get('/:id/people-at-risk', (req, res) => {
  try {
    const people = db.prepare('SELECT * FROM people_at_risk WHERE risk_assessment_id = ?').all(req.params.id);
    res.json(people);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /:id/people-at-risk - add people at risk entry
router.post('/:id/people-at-risk', (req, res) => {
  try {
    const { description, category, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO people_at_risk (risk_assessment_id, description, category, notes)
      VALUES (?, ?, ?, ?)
    `).run(req.params.id, description, category, notes);

    const entry = db.prepare('SELECT * FROM people_at_risk WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id/pdf - generate PDF
router.get('/:id/pdf', async (req, res) => {
  try {
    const assessment = db.prepare(`
      SELECT ra.*, v.name as venue_name
      FROM risk_assessments ra
      LEFT JOIN venues v ON ra.venue_id = v.id
      WHERE ra.id = ?
    `).get(req.params.id);

    if (!assessment) {
      return res.status(404).json({ error: 'Risk assessment not found' });
    }

    const hazards = db.prepare('SELECT * FROM hazards WHERE risk_assessment_id = ?').all(req.params.id);
    const peopleAtRisk = db.prepare('SELECT * FROM people_at_risk WHERE risk_assessment_id = ?').all(req.params.id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="risk-assessment-${req.params.id}.pdf"`);

    const pdfStream = await generateRiskAssessmentPDF(assessment, hazards, peopleAtRisk);
    pdfStream.pipe(res);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
// Hazards (mounted at /api/hazards)
// ========================

// PUT /:id - update hazard
hazardsRouter.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM hazards WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Hazard not found' });
    }

    const { hazard, risk_level, control_measures, residual_risk } = req.body;
    db.prepare(`
      UPDATE hazards
      SET hazard = ?, risk_level = ?, control_measures = ?, residual_risk = ?
      WHERE id = ?
    `).run(hazard, risk_level, control_measures, residual_risk, req.params.id);

    const updated = db.prepare('SELECT * FROM hazards WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id - delete hazard
hazardsRouter.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM hazards WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Hazard not found' });
    }

    db.prepare('DELETE FROM hazards WHERE id = ?').run(req.params.id);
    res.json({ message: 'Hazard deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { assessments: router, hazards: hazardsRouter };
