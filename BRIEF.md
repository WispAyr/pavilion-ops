# Pavilion Ops — Fire Safety & Compliance Module

## Overview
Build a fire safety and compliance management system for The Pavilion, Ayr. This is Phase 1 of a wider event operations platform. It will be deployed at ops.ayrpavilion.com.

## Stack
- **Backend:** Express.js + better-sqlite3 (SQLite)
- **Frontend:** React + Vite + Tailwind CSS
- **Auth:** Simple admin login (bcrypt password hash, JWT session)
- **Port:** 3975

## Design
- Dark professional theme — think operations/safety dashboard
- Clean, card-based UI with clear status indicators
- Traffic light system for compliance status (green/amber/red)
- Mobile-responsive
- Print-friendly views for documents/reports

## Default Admin
- Username: `admin`
- Password: `Pavilion2026!`

## Database Schema

### Core Tables

```sql
-- Venues (could manage multiple venues later)
CREATE TABLE venues (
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

-- Fire Risk Assessments
CREATE TABLE risk_assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  assessor_name TEXT NOT NULL,
  assessment_date TEXT NOT NULL,
  review_date TEXT NOT NULL,
  overall_risk TEXT CHECK(overall_risk IN ('low','medium','high','unacceptable')),
  status TEXT DEFAULT 'draft' CHECK(status IN ('draft','approved','review-due','expired')),
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Fire Hazards (linked to assessments)
CREATE TABLE fire_hazards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assessment_id INTEGER NOT NULL REFERENCES risk_assessments(id) ON DELETE CASCADE,
  category TEXT NOT NULL, -- ignition_source, fuel_source, oxygen_source
  description TEXT NOT NULL,
  location TEXT,
  likelihood TEXT CHECK(likelihood IN ('low','medium','high')),
  impact TEXT CHECK(impact IN ('low','medium','high')),
  existing_controls TEXT,
  additional_actions TEXT,
  responsible_person TEXT,
  deadline TEXT,
  status TEXT DEFAULT 'open' CHECK(status IN ('open','in-progress','resolved'))
);

-- People at Risk
CREATE TABLE people_at_risk (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assessment_id INTEGER NOT NULL REFERENCES risk_assessments(id) ON DELETE CASCADE,
  category TEXT NOT NULL, -- staff, visitors, contractors, children, disabled, night_workers
  count_estimate INTEGER,
  specific_risks TEXT,
  control_measures TEXT
);

-- Fire Safety Equipment
CREATE TABLE equipment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  type TEXT NOT NULL, -- extinguisher, alarm_panel, call_point, emergency_light, fire_door, sprinkler, smoke_detector, fire_blanket
  location TEXT NOT NULL,
  identifier TEXT, -- asset tag / serial
  make_model TEXT,
  install_date TEXT,
  last_service_date TEXT,
  next_service_date TEXT,
  status TEXT DEFAULT 'ok' CHECK(status IN ('ok','attention','failed','missing')),
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Fire Log Book entries
CREATE TABLE fire_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  type TEXT NOT NULL, -- alarm_test, emergency_lighting_test, extinguisher_check, fire_drill, fire_door_check, other
  date TEXT NOT NULL,
  time TEXT,
  performed_by TEXT NOT NULL,
  result TEXT CHECK(result IN ('pass','fail','attention','na')),
  notes TEXT,
  defects TEXT,
  photo_path TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Evacuation Plans
CREATE TABLE evacuation_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  name TEXT NOT NULL,
  description TEXT,
  file_path TEXT, -- uploaded PDF/image
  version TEXT,
  approved_by TEXT,
  approved_date TEXT,
  assembly_points TEXT, -- JSON array
  max_evacuation_time_seconds INTEGER,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Event-Specific Fire Assessments
CREATE TABLE event_fire_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  event_name TEXT NOT NULL,
  event_date TEXT NOT NULL,
  event_type TEXT,
  expected_attendance INTEGER,
  crowd_capacity INTEGER,
  exit_capacity TEXT, -- JSON describing exit capacities
  temporary_equipment TEXT, -- JSON array
  electrical_notes TEXT,
  catering_notes TEXT,
  pyrotechnics INTEGER DEFAULT 0,
  additional_risks TEXT,
  assessor_name TEXT,
  status TEXT DEFAULT 'draft' CHECK(status IN ('draft','approved','archived')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Staff Training Records
CREATE TABLE training_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  staff_name TEXT NOT NULL,
  training_type TEXT NOT NULL, -- fire_marshal, fire_extinguisher, evacuation, first_aid
  date_completed TEXT NOT NULL,
  expiry_date TEXT,
  provider TEXT,
  certificate_path TEXT,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Incidents
CREATE TABLE incidents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  incident_date TEXT NOT NULL,
  incident_time TEXT,
  type TEXT NOT NULL, -- fire, false_alarm, near_miss, equipment_failure, evacuation
  location TEXT,
  description TEXT NOT NULL,
  response_taken TEXT,
  reported_by TEXT,
  reported_to_fire_service INTEGER DEFAULT 0,
  fire_service_ref TEXT,
  attachments TEXT, -- JSON array of file paths
  status TEXT DEFAULT 'open' CHECK(status IN ('open','investigating','closed')),
  created_at TEXT DEFAULT (datetime('now'))
);

-- Admin users
CREATE TABLE admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT,
  role TEXT DEFAULT 'admin',
  created_at TEXT DEFAULT (datetime('now'))
);
```

## API Routes

### Auth
- `POST /api/auth/login` — login, returns JWT
- `GET /api/auth/me` — current user info

### Dashboard
- `GET /api/dashboard` — summary stats, upcoming reviews, overdue items, recent activity

### Venues
- CRUD: `GET/POST /api/venues`, `GET/PUT/DELETE /api/venues/:id`

### Risk Assessments
- CRUD: `GET/POST /api/risk-assessments`, `GET/PUT/DELETE /api/risk-assessments/:id`
- `GET /api/risk-assessments/:id/hazards` — list hazards
- `POST /api/risk-assessments/:id/hazards` — add hazard
- `PUT/DELETE /api/hazards/:id`
- `GET /api/risk-assessments/:id/people-at-risk`
- `POST /api/risk-assessments/:id/people-at-risk`
- `GET /api/risk-assessments/:id/pdf` — generate PDF export

### Equipment
- CRUD: `GET/POST /api/equipment`, `GET/PUT/DELETE /api/equipment/:id`
- `GET /api/equipment/overdue` — equipment needing service

### Fire Log
- `GET /api/fire-log` — list entries (filterable by type, date range)
- `POST /api/fire-log` — add entry
- `GET /api/fire-log/schedule` — what checks are due this week
- `GET /api/fire-log/export` — CSV export

### Evacuation Plans
- CRUD: `GET/POST /api/evacuation-plans`, `GET/PUT/DELETE /api/evacuation-plans/:id`
- `POST /api/evacuation-plans/:id/upload` — upload plan drawing

### Event Fire Plans
- CRUD: `GET/POST /api/event-fire-plans`, `GET/PUT/DELETE /api/event-fire-plans/:id`
- `GET /api/event-fire-plans/:id/pdf` — generate PDF

### Training
- CRUD: `GET/POST /api/training`, `GET/PUT/DELETE /api/training/:id`
- `GET /api/training/expiring` — training expiring within 30 days

### Incidents
- CRUD: `GET/POST /api/incidents`, `GET/PUT/DELETE /api/incidents/:id`

### Uploads
- `POST /api/uploads` — file upload (returns path)

## Frontend Pages

### Dashboard (`/`)
- Compliance overview cards (risk assessments, equipment, training)
- Traffic light indicators
- Upcoming reviews and overdue items
- Recent fire log entries
- Quick action buttons (log weekly test, report incident)

### Risk Assessments (`/risk-assessments`)
- List with status badges
- Create/edit form with sections:
  - Premises info
  - Hazard identification (add multiple)
  - People at risk
  - Existing controls
  - Risk evaluation
  - Action plan
- PDF export button

### Equipment Register (`/equipment`)
- Table/grid view with status indicators
- Filter by type, status, venue
- Service due alerts
- Add/edit equipment

### Fire Log Book (`/fire-log`)
- Timeline/list view
- Quick-add forms for common checks:
  - Weekly alarm test
  - Monthly emergency lighting
  - Extinguisher inspection
  - Fire drill record
- Calendar view of checks
- Export to CSV

### Evacuation Plans (`/evacuation`)
- List with uploaded drawings
- Viewer for plan images/PDFs
- Assembly point details

### Event Fire Plans (`/events`)
- List of event fire assessments
- Create wizard for new events
- PDF export for submission to fire service

### Training (`/training`)
- Staff training matrix
- Expiry warnings
- Upload certificates

### Incidents (`/incidents`)
- Incident log with timeline
- Report form
- Status tracking

## PDF Generation
Use `pdfkit` or similar to generate:
- Fire Risk Assessment reports
- Event Fire Plans
- Equipment register reports
- Fire log summaries

## Seed Data
Seed with initial venue data for The Pavilion:
```
Name: The Pavilion, Ayr
Address: 31 The Esplanade, Ayr KA7 1DT
Building Type: Public Assembly Hall / Entertainment Venue
Max Occupancy: 600
```

## File Structure
```
pavilion-ops/
├── server/
│   ├── src/
│   │   ├── index.js
│   │   ├── db.js
│   │   ├── middleware/
│   │   │   └── auth.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── dashboard.js
│   │   │   ├── venues.js
│   │   │   ├── risk-assessments.js
│   │   │   ├── equipment.js
│   │   │   ├── fire-log.js
│   │   │   ├── evacuation.js
│   │   │   ├── event-fire-plans.js
│   │   │   ├── training.js
│   │   │   ├── incidents.js
│   │   │   └── uploads.js
│   │   └── services/
│   │       └── pdf.js
│   ├── data/           (SQLite DB + uploads)
│   └── package.json
├── client/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── lib/
│   │   │   └── api.js
│   │   ├── components/
│   │   └── pages/
│   ├── index.html
│   └── package.json
├── package.json
└── BRIEF.md
```

## DO NOT
- Over-engineer — this is a functional prototype
- Add complex role-based permissions (simple admin auth is fine)
- Build the Digital Control Room features yet (Phase 2+)
- Use any external database — SQLite only
