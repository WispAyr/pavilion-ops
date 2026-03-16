const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

// GET / - list entries, join venue name, support filters
router.get('/', (req, res) => {
  try {
    let sql = `
      SELECT fl.*, v.name as venue_name
      FROM fire_log fl
      LEFT JOIN venues v ON fl.venue_id = v.id
    `;
    const conditions = [];
    const params = [];

    if (req.query.venue_id) {
      conditions.push('fl.venue_id = ?');
      params.push(req.query.venue_id);
    }
    if (req.query.type) {
      conditions.push('fl.type = ?');
      params.push(req.query.type);
    }
    if (req.query.from) {
      conditions.push('fl.date >= ?');
      params.push(req.query.from);
    }
    if (req.query.to) {
      conditions.push('fl.date <= ?');
      params.push(req.query.to);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY fl.date DESC';

    const entries = db.prepare(sql).all(...params);
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST / - create entry
router.post('/', (req, res) => {
  try {
    const { venue_id, type, date, time, performed_by, findings, actions_taken, follow_up_required, follow_up_date, notes } = req.body;
    const result = db.prepare(`
      INSERT INTO fire_log (venue_id, type, date, time, performed_by, findings, actions_taken, follow_up_required, follow_up_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(venue_id, type, date, time, performed_by, findings, actions_taken, follow_up_required, follow_up_date, notes);

    const entry = db.prepare('SELECT * FROM fire_log WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /schedule - return what checks are due this week
router.get('/schedule', (req, res) => {
  try {
    const checkTypes = [
      { type: 'alarm_test', frequency: 'weekly', days: 7 },
      { type: 'emergency_lighting_test', frequency: 'monthly', days: 30 },
      { type: 'extinguisher_check', frequency: 'monthly', days: 30 },
      { type: 'fire_door_check', frequency: 'quarterly', days: 90 },
      { type: 'fire_drill', frequency: 'biannually', days: 182 }
    ];

    const schedule = checkTypes.map(check => {
      const lastEntry = db.prepare(`
        SELECT date FROM fire_log
        WHERE type = ?
        ORDER BY date DESC
        LIMIT 1
      `).get(check.type);

      const lastDate = lastEntry ? lastEntry.date : null;
      let status = 'unknown';
      let dueDate = null;
      let daysUntilDue = null;

      if (lastDate) {
        const last = new Date(lastDate);
        dueDate = new Date(last.getTime() + check.days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const now = new Date();
        const due = new Date(dueDate);
        daysUntilDue = Math.ceil((due - now) / (1000 * 60 * 60 * 24));

        if (daysUntilDue < 0) {
          status = 'overdue';
        } else if (daysUntilDue <= 7) {
          status = 'due';
        } else {
          status = 'upcoming';
        }
      } else {
        status = 'overdue';
      }

      return {
        type: check.type,
        frequency: check.frequency,
        lastCompleted: lastDate,
        dueDate,
        daysUntilDue,
        status
      };
    });

    res.json(schedule);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /export - CSV export of fire log entries
router.get('/export', (req, res) => {
  try {
    const entries = db.prepare(`
      SELECT fl.*, v.name as venue_name
      FROM fire_log fl
      LEFT JOIN venues v ON fl.venue_id = v.id
      ORDER BY fl.date DESC
    `).all();

    const headers = ['ID', 'Venue', 'Type', 'Date', 'Time', 'Performed By', 'Findings', 'Actions Taken', 'Follow Up Required', 'Follow Up Date', 'Notes'];

    const escapeCSV = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    };

    let csv = headers.join(',') + '\n';
    entries.forEach(entry => {
      csv += [
        escapeCSV(entry.id),
        escapeCSV(entry.venue_name),
        escapeCSV(entry.type),
        escapeCSV(entry.date),
        escapeCSV(entry.time),
        escapeCSV(entry.performed_by),
        escapeCSV(entry.findings),
        escapeCSV(entry.actions_taken),
        escapeCSV(entry.follow_up_required),
        escapeCSV(entry.follow_up_date),
        escapeCSV(entry.notes)
      ].join(',') + '\n';
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="fire-log-export.csv"');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /:id - get single entry
router.get('/:id', (req, res) => {
  try {
    const entry = db.prepare(`
      SELECT fl.*, v.name as venue_name
      FROM fire_log fl
      LEFT JOIN venues v ON fl.venue_id = v.id
      WHERE fl.id = ?
    `).get(req.params.id);

    if (!entry) {
      return res.status(404).json({ error: 'Fire log entry not found' });
    }

    res.json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /:id - update entry
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM fire_log WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Fire log entry not found' });
    }

    const { venue_id, type, date, time, performed_by, findings, actions_taken, follow_up_required, follow_up_date, notes } = req.body;
    db.prepare(`
      UPDATE fire_log
      SET venue_id = ?, type = ?, date = ?, time = ?, performed_by = ?, findings = ?, actions_taken = ?, follow_up_required = ?, follow_up_date = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(venue_id, type, date, time, performed_by, findings, actions_taken, follow_up_required, follow_up_date, notes, req.params.id);

    const updated = db.prepare('SELECT * FROM fire_log WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /:id - delete entry
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM fire_log WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Fire log entry not found' });
    }

    db.prepare('DELETE FROM fire_log WHERE id = ?').run(req.params.id);
    res.json({ message: 'Fire log entry deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
