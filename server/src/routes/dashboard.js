const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

// GET /
router.get('/', (req, res) => {
  try {
    const totalVenues = db.prepare('SELECT COUNT(*) as count FROM venues').get().count;

    const totalEquipment = db.prepare('SELECT COUNT(*) as count FROM equipment').get().count;

    const overdueEquipmentCount = db.prepare(
      "SELECT COUNT(*) as count FROM equipment WHERE next_service_date < date('now')"
    ).get().count;

    const openIncidents = db.prepare(
      "SELECT COUNT(*) as count FROM incidents WHERE status != 'closed'"
    ).get().count;

    const recentLogEntries = db.prepare(`
      SELECT fl.*, v.name as venue_name
      FROM fire_log fl
      LEFT JOIN venues v ON fl.venue_id = v.id
      ORDER BY fl.date DESC
      LIMIT 10
    `).all();

    const upcomingReviews = db.prepare(`
      SELECT ra.*, v.name as venue_name
      FROM risk_assessments ra
      LEFT JOIN venues v ON ra.venue_id = v.id
      WHERE ra.review_date BETWEEN date('now') AND date('now', '+30 days')
    `).all();

    const overdueEquipment = db.prepare(`
      SELECT e.*, v.name as venue_name
      FROM equipment e
      LEFT JOIN venues v ON e.venue_id = v.id
      WHERE e.next_service_date < date('now')
    `).all();

    const expiringTraining = db.prepare(`
      SELECT *
      FROM training_records
      WHERE expiry_date BETWEEN date('now') AND date('now', '+30 days')
    `).all();

    const riskAssessmentStats = db.prepare(`
      SELECT status, COUNT(*) as count
      FROM risk_assessments
      GROUP BY status
    `).all();

    const equipmentStats = db.prepare(`
      SELECT status, COUNT(*) as count
      FROM equipment
      GROUP BY status
    `).all();

    res.json({
      totalVenues,
      totalEquipment,
      overdueEquipmentCount,
      openIncidents,
      recentLogEntries,
      upcomingReviews,
      overdueEquipment,
      expiringTraining,
      riskAssessmentStats,
      equipmentStats
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
