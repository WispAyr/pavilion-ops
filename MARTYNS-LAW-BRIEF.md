# Martyn's Law Module — Build Brief

## Overview
Add a Martyn's Law (Terrorism Protection of Premises Act 2025) compliance module to the existing Pavilion Ops fire safety system. Also add a knowledge base / wiki system for explaining procedures and legislation in plain language.

## Context
- Act received Royal Assent April 2025, enforcement expected April 2027
- The Pavilion (600 capacity) falls under **Standard Tier** (200-799)
- Standard Tier requires: terrorism risk assessment, public protection procedures, trained staff, named responsible person
- This module should make compliance feel achievable, not overwhelming

## Existing System
- Express.js + better-sqlite3 backend at `/opt/pavilion-ops/server/`
- React + Vite + Tailwind frontend at `/opt/pavilion-ops/client/`
- JWT auth already working (admin/Pavilion2026!)
- Existing modules: risk assessments, equipment, fire log, evacuation, events, training, incidents
- Port 3975, deployed at ops.ayrpavilion.com

## Database Tables to Add

```sql
-- Terrorism Risk Assessments (separate from fire)
CREATE TABLE IF NOT EXISTS terror_risk_assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  assessor_name TEXT NOT NULL,
  assessment_date TEXT NOT NULL,
  review_date TEXT NOT NULL,
  threat_level TEXT DEFAULT 'substantial', -- low, moderate, substantial, severe, critical
  overall_risk TEXT CHECK(overall_risk IN ('low','medium','high','unacceptable')),
  status TEXT DEFAULT 'draft' CHECK(status IN ('draft','approved','review-due','expired')),
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Terror Threats (linked to terror assessments)
CREATE TABLE IF NOT EXISTS terror_threats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assessment_id INTEGER NOT NULL REFERENCES terror_risk_assessments(id) ON DELETE CASCADE,
  threat_type TEXT NOT NULL, -- hostile_vehicle, bladed_weapon, firearms, ied_bomb, cbrn, drone, crowd_crush, cyber, insider
  description TEXT NOT NULL,
  location TEXT,
  likelihood TEXT CHECK(likelihood IN ('low','medium','high')),
  impact TEXT CHECK(impact IN ('low','medium','high')),
  existing_measures TEXT,
  additional_actions TEXT,
  responsible_person TEXT,
  deadline TEXT,
  status TEXT DEFAULT 'open' CHECK(status IN ('open','in-progress','resolved'))
);

-- Security Measures Register
CREATE TABLE IF NOT EXISTS security_measures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  category TEXT NOT NULL, -- access_control, cctv, barriers, lighting, comms, search, staff, signage, cyber
  name TEXT NOT NULL,
  description TEXT,
  location TEXT,
  status TEXT DEFAULT 'active' CHECK(status IN ('active','planned','inactive','failed')),
  install_date TEXT,
  review_date TEXT,
  responsible_person TEXT,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Lockdown / Invacuation Procedures
CREATE TABLE IF NOT EXISTS lockdown_procedures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  name TEXT NOT NULL, -- e.g. "Full Lockdown", "Partial Lockdown", "Invacuation"
  type TEXT NOT NULL CHECK(type IN ('lockdown','invacuation','shelter_in_place','partial_lockdown')),
  trigger_criteria TEXT, -- when to activate
  procedure_steps TEXT NOT NULL, -- JSON array of steps
  communication_plan TEXT, -- how to alert staff/public
  safe_areas TEXT, -- JSON array of safe locations
  all_clear_procedure TEXT,
  last_tested TEXT,
  next_test_due TEXT,
  file_path TEXT, -- uploaded procedure document
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ACT Training Records (Action Counters Terrorism)
-- Extends existing training_records table with terror-specific types
-- training_type values: 'act_awareness', 'act_strategic', 'see_check_notify', 'project_argus', 'project_griffin'

-- Compliance Checklist
CREATE TABLE IF NOT EXISTS compliance_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  legislation TEXT NOT NULL DEFAULT 'martyns_law', -- martyns_law, fire_scotland_2005, etc
  tier TEXT DEFAULT 'standard', -- standard, enhanced
  category TEXT NOT NULL, -- risk_assessment, procedures, training, physical_security, responsible_person, reporting
  requirement TEXT NOT NULL, -- what's required
  description TEXT, -- plain language explanation
  status TEXT DEFAULT 'not_started' CHECK(status IN ('not_started','in_progress','compliant','non_compliant','not_applicable')),
  evidence TEXT, -- what evidence/docs demonstrate compliance
  evidence_links TEXT, -- JSON array of linked record IDs (e.g. training record, assessment ID)
  due_date TEXT,
  completed_date TEXT,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Responsible Person (SIA registration)
CREATE TABLE IF NOT EXISTS responsible_persons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  sia_registered INTEGER DEFAULT 0,
  sia_registration_ref TEXT,
  sia_registration_date TEXT,
  sia_renewal_date TEXT,
  deputy_name TEXT,
  deputy_contact TEXT,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Knowledge Base / Wiki
CREATE TABLE IF NOT EXISTS wiki_articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL, -- martyns_law, fire_safety, evacuation, lockdown, training, general, legislation
  content TEXT NOT NULL, -- markdown content
  summary TEXT, -- short plain-language summary
  tags TEXT DEFAULT '[]', -- JSON array
  related_articles TEXT DEFAULT '[]', -- JSON array of article slugs
  icon TEXT, -- emoji or icon name
  sort_order INTEGER DEFAULT 0,
  published INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Event Security Plans (extends event_fire_plans concept)
CREATE TABLE IF NOT EXISTS event_security_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  venue_id INTEGER NOT NULL REFERENCES venues(id),
  event_name TEXT NOT NULL,
  event_date TEXT NOT NULL,
  event_type TEXT,
  expected_attendance INTEGER,
  threat_profile TEXT, -- JSON: what threats are relevant to this event
  search_policy TEXT, -- bag searches, pat downs etc
  access_control_plan TEXT, -- how entry is managed
  cctv_coverage TEXT, -- what cameras cover the event
  staff_security_briefing TEXT, -- what staff are told
  hostile_vehicle_measures TEXT, -- barriers, bollards etc
  communication_plan TEXT, -- radios, PA system, emergency comms
  lockdown_procedure_id INTEGER REFERENCES lockdown_procedures(id),
  police_liaison TEXT, -- NaCTSO / local police contact
  assessor_name TEXT,
  status TEXT DEFAULT 'draft' CHECK(status IN ('draft','approved','archived')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);
```

## API Routes to Add

### Terror Risk Assessments
- CRUD: `GET/POST /api/terror-assessments`, `GET/PUT/DELETE /api/terror-assessments/:id`
- `GET/POST /api/terror-assessments/:id/threats`
- `PUT/DELETE /api/terror-threats/:id`

### Security Measures
- CRUD: `GET/POST /api/security-measures`, `GET/PUT/DELETE /api/security-measures/:id`

### Lockdown Procedures
- CRUD: `GET/POST /api/lockdown-procedures`, `GET/PUT/DELETE /api/lockdown-procedures/:id`
- `POST /api/lockdown-procedures/:id/test` — record a test/drill

### Compliance
- `GET /api/compliance` — full compliance dashboard
- `GET /api/compliance/martyns-law` — Martyn's Law specific
- `PUT /api/compliance/:id` — update compliance item status
- `POST /api/compliance/seed-martyns-law` — seed standard tier requirements

### Responsible Persons
- CRUD: `GET/POST /api/responsible-persons`, `GET/PUT/DELETE /api/responsible-persons/:id`

### Event Security Plans
- CRUD: `GET/POST /api/event-security-plans`, `GET/PUT/DELETE /api/event-security-plans/:id`

### Wiki / Knowledge Base
- `GET /api/wiki` — list all articles (filterable by category, tag)
- `GET /api/wiki/:slug` — get article
- `POST /api/wiki` — create article
- `PUT /api/wiki/:id` — update article
- `DELETE /api/wiki/:id` — delete article
- `GET /api/wiki/categories` — list categories with article counts
- `GET /api/wiki/search?q=...` — search articles

## Frontend Pages to Add

### Martyn's Law Section (`/martyns-law`)
- **Overview dashboard** — compliance progress, what needs doing, deadline countdown to April 2027
- Cards showing: Are we compliant? What's missing? Next steps

### Terror Risk Assessments (`/terror-assessments`)
- Similar to fire risk assessments but with terrorism-specific threat categories
- Threat types with icons and plain-language descriptions
- Each threat type has a help tooltip explaining what it means

### Security Measures (`/security`)
- Register of all security measures by category
- Visual status (active/planned/inactive)
- Map or floor plan integration later

### Lockdown Procedures (`/lockdown`)
- Different procedure types with step-by-step instructions
- Print-friendly view for posting
- Test/drill scheduler and history

### Compliance Tracker (`/compliance`)
- Checklist view with traffic lights
- Progress bars per category
- Link to evidence for each requirement
- Export compliance report

### Event Security (`/event-security`)
- Create security plan for upcoming events
- Template-based (concert, private hire, exhibition, etc)
- Links to lockdown procedures and security measures

### Knowledge Base / Wiki (`/wiki`)
- Clean, searchable wiki with categories
- Markdown rendering with nice typography
- Categories sidebar: Martyn's Law, Fire Safety, Lockdown, Training, Legislation
- Each article has: title, summary (plain language), full content, related articles
- "Did you know?" callout boxes for key facts
- Print-friendly

### Updated Navigation
Add to the sidebar:
- 🛡️ Martyn's Law (overview/compliance)
- 🔒 Security Measures
- 🚨 Lockdown Procedures
- 📋 Compliance Tracker
- 🎪 Event Security
- 📖 Knowledge Base

## Seed Data

### Compliance Checklist (Standard Tier - Martyn's Law)
Seed these compliance items:
1. **Risk Assessment**: Conduct terrorism risk assessment for premises
2. **Responsible Person**: Designate and register responsible person
3. **Public Protection**: Establish procedures to protect public in terror attack
4. **Evacuation**: Ensure evacuation procedures account for terrorism scenarios
5. **Invacuation/Lockdown**: Establish lockdown/shelter-in-place procedures
6. **Communication**: Establish emergency communication procedures
7. **Staff Training**: All staff complete ACT Awareness training
8. **Staff Briefing**: Regular security briefings for staff
9. **Reporting**: Establish suspicious activity reporting procedures
10. **Review**: Annual review of all terrorism preparedness measures

### Wiki Articles to Seed

1. **What is Martyn's Law?** — Plain language overview. Named after Martyn Hett who was killed in the Manchester Arena bombing. The Terrorism (Protection of Premises) Act 2025 requires venues to take steps to protect the public from terrorism.

2. **Am I in scope?** — Standard tier: 200-799 capacity. Enhanced tier: 800+. Events over 200 also in scope. The Pavilion at 600 capacity = Standard Tier.

3. **What do I need to do?** — Step by step guide for standard tier compliance. Risk assessment, procedures, training, responsible person.

4. **ACT Awareness Training** — Free online training from NaCTSO. Takes about 45 minutes. All staff should complete it. Available at ct.highfieldelearning.com.

5. **Run, Hide, Tell** — The public guidance for responding to a terror attack. Run if you can. Hide if you can't run. Tell police when safe.

6. **See It, Say It, Sorted** — Report suspicious activity. What counts as suspicious. Who to report to. BTP number, police number.

7. **Lockdown vs Evacuation** — When to evacuate (fire, gas leak) vs when to lock down (active threat outside). Invacuation = bring people inside from danger.

8. **Hostile Vehicle Mitigation** — What it means, types (bollards, planters, barriers). Relevant for venues near roads.

9. **Bag Search Procedures** — When to implement, how to do it respectfully, what to look for, refusal procedures.

10. **The Responsible Person** — Who they are, what they must do, SIA registration, legal liability.

11. **Fire Safety Basics** — Overview of Fire (Scotland) Act 2005 requirements. Cross-reference with fire module.

12. **Emergency Communication** — PA systems, radio protocols, code words, cascade messaging, social media monitoring.

13. **Threat Levels Explained** — LOW, MODERATE, SUBSTANTIAL, SEVERE, CRITICAL. What each means. Current UK level.

14. **Counter Terrorism Contacts** — NaCTSO, local CT officer, anti-terrorism hotline (0800 789 321), ProtectUK website.

15. **CCTV Best Practice** — Camera placement, retention periods, GDPR, access for police, signage requirements.

## Design Notes
- The wiki should feel like a friendly knowledge base, not a legal document
- Use callout boxes: ⚠️ Warning, 💡 Tip, 📌 Key Point, ✅ Action Required
- Compliance tracker should feel motivating — progress bars, percentage complete
- Martyn's Law overview should have a countdown to enforcement date
- Use the existing dark theme but with security-appropriate accent colors (blue/amber for security vs red/orange for fire)
- Threat types should have clear icons

## Tech Notes
- Render wiki markdown with a lightweight library (marked or similar)
- Add `marked` to client dependencies
- Keep using better-sqlite3
- Compliance items should link to other records (e.g. "training requirement met by training record #3")

## DO NOT
- Make it feel scary or overwhelming
- Use excessive jargon without explanation
- Build features for Enhanced Tier yet (just Standard Tier for now)
- Touch existing fire safety modules — add alongside them
