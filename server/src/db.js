const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const uploadsDir = path.join(dataDir, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'pavilion.db'));

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS venues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    address TEXT,
    postcode TEXT,
    responsible_person TEXT,
    max_occupancy INTEGER,
    building_type TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS risk_assessments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL,
    assessor_name TEXT NOT NULL,
    assessment_date TEXT NOT NULL,
    review_date TEXT,
    overall_risk TEXT CHECK(overall_risk IN ('low', 'medium', 'high', 'unacceptable')),
    status TEXT CHECK(status IN ('draft', 'approved', 'review-due', 'expired')) DEFAULT 'draft',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (venue_id) REFERENCES venues(id)
  );

  CREATE TABLE IF NOT EXISTS fire_hazards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assessment_id INTEGER NOT NULL,
    category TEXT,
    description TEXT NOT NULL,
    location TEXT,
    likelihood TEXT CHECK(likelihood IN ('low', 'medium', 'high')),
    impact TEXT CHECK(impact IN ('low', 'medium', 'high')),
    existing_controls TEXT,
    additional_actions TEXT,
    responsible_person TEXT,
    deadline TEXT,
    status TEXT CHECK(status IN ('open', 'in-progress', 'resolved')) DEFAULT 'open',
    FOREIGN KEY (assessment_id) REFERENCES risk_assessments(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS people_at_risk (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assessment_id INTEGER NOT NULL,
    category TEXT NOT NULL,
    count_estimate INTEGER,
    specific_risks TEXT,
    control_measures TEXT,
    FOREIGN KEY (assessment_id) REFERENCES risk_assessments(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS equipment (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    location TEXT,
    identifier TEXT,
    make_model TEXT,
    install_date TEXT,
    last_service_date TEXT,
    next_service_date TEXT,
    status TEXT CHECK(status IN ('ok', 'attention', 'failed', 'missing')) DEFAULT 'ok',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (venue_id) REFERENCES venues(id)
  );

  CREATE TABLE IF NOT EXISTS fire_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT,
    performed_by TEXT,
    result TEXT CHECK(result IN ('pass', 'fail', 'attention', 'na')),
    notes TEXT,
    defects TEXT,
    photo_path TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (venue_id) REFERENCES venues(id)
  );

  CREATE TABLE IF NOT EXISTS evacuation_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    file_path TEXT,
    version TEXT,
    approved_by TEXT,
    approved_date TEXT,
    assembly_points TEXT,
    max_evacuation_time_seconds INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (venue_id) REFERENCES venues(id)
  );

  CREATE TABLE IF NOT EXISTS event_fire_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL,
    event_name TEXT NOT NULL,
    event_date TEXT,
    event_type TEXT,
    expected_attendance INTEGER,
    crowd_capacity INTEGER,
    exit_capacity INTEGER,
    temporary_equipment TEXT,
    electrical_notes TEXT,
    catering_notes TEXT,
    pyrotechnics INTEGER DEFAULT 0,
    additional_risks TEXT,
    assessor_name TEXT,
    status TEXT CHECK(status IN ('draft', 'approved', 'archived')) DEFAULT 'draft',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (venue_id) REFERENCES venues(id)
  );

  CREATE TABLE IF NOT EXISTS training_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL,
    staff_name TEXT NOT NULL,
    training_type TEXT NOT NULL,
    date_completed TEXT,
    expiry_date TEXT,
    provider TEXT,
    certificate_path TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (venue_id) REFERENCES venues(id)
  );

  CREATE TABLE IF NOT EXISTS incidents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL,
    incident_date TEXT NOT NULL,
    incident_time TEXT,
    type TEXT,
    location TEXT,
    description TEXT,
    response_taken TEXT,
    reported_by TEXT,
    reported_to_fire_service INTEGER DEFAULT 0,
    fire_service_ref TEXT,
    attachments TEXT,
    status TEXT CHECK(status IN ('open', 'investigating', 'closed')) DEFAULT 'open',
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (venue_id) REFERENCES venues(id)
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT,
    role TEXT DEFAULT 'admin',
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

module.exports = db;
