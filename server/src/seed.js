const db = require('./db');
const bcrypt = require('bcryptjs');

console.log('Seeding Pavilion Ops database...');

// --- Admin user ---
const passwordHash = bcrypt.hashSync('Pavilion2026!', 10);
db.prepare(`
  INSERT OR IGNORE INTO admin_users (username, password_hash, display_name, role)
  VALUES (?, ?, ?, ?)
`).run('admin', passwordHash, 'Administrator', 'admin');
console.log('Admin user seeded (admin / Pavilion2026!)');

// --- Venue ---
const venueResult = db.prepare(`
  INSERT OR IGNORE INTO venues (name, address, postcode, responsible_person, max_occupancy, building_type, notes)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`).run(
  'The Pavilion, Ayr',
  '31 The Esplanade, Ayr KA7 1DT',
  'KA7 1DT',
  'Venue Manager',
  600,
  'Public Assembly Hall / Entertainment Venue',
  'Historic seafront venue hosting live entertainment, conferences, and private events.'
);

// Get venue id (either just inserted or existing)
const venue = db.prepare('SELECT id FROM venues WHERE name = ?').get('The Pavilion, Ayr');
const venueId = venue.id;
console.log(`Venue seeded: The Pavilion, Ayr (id: ${venueId})`);

// --- Equipment ---
const insertEquipment = db.prepare(`
  INSERT INTO equipment (venue_id, type, location, identifier, make_model, install_date, last_service_date, next_service_date, status, notes)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const equipmentCount = db.prepare('SELECT COUNT(*) as cnt FROM equipment WHERE venue_id = ?').get(venueId).cnt;
if (equipmentCount === 0) {
  insertEquipment.run(venueId, 'Fire Extinguisher - CO2', 'Kitchen', 'FE-K01', 'Chubb CO2 5kg', '2024-03-15', '2025-09-10', '2026-09-10', 'ok', 'Mounted on wall beside service hatch');
  insertEquipment.run(venueId, 'Fire Extinguisher - Water', 'Main Hall', 'FE-MH01', 'Chubb Water 9L', '2024-03-15', '2025-09-10', '2026-09-10', 'ok', 'Mounted near main entrance doors');
  insertEquipment.run(venueId, 'Smoke Detector', 'Main Hall', 'SD-MH01', 'Apollo XP95', '2023-06-01', '2025-11-20', '2026-11-20', 'ok', 'Ceiling mounted, linked to main panel');
  insertEquipment.run(venueId, 'Fire Alarm Panel', 'Reception', 'FAP-01', 'Advanced MxPro 5', '2023-06-01', '2025-11-20', '2026-11-20', 'ok', 'Main addressable panel');
  insertEquipment.run(venueId, 'Emergency Light', 'Corridor', 'EL-C01', 'Eterna LED Bulkhead', '2024-01-10', '2025-07-15', '2026-07-15', 'ok', 'Battery backup 3hr');
  insertEquipment.run(venueId, 'Fire Door', 'Stage Left', 'FD-SL01', 'Lorient FD30', '2022-08-20', '2025-08-20', '2026-08-20', 'ok', 'Self-closing mechanism checked');
  insertEquipment.run(venueId, 'Fire Blanket', 'Kitchen', 'FB-K01', 'Kidde 1.2m x 1.2m', '2024-03-15', '2025-09-10', '2026-09-10', 'ok', 'Wall-mounted beside cooker');
  console.log('Equipment seeded (7 items)');
} else {
  console.log('Equipment already exists, skipping');
}

// --- Fire Log ---
const logCount = db.prepare('SELECT COUNT(*) as cnt FROM fire_log WHERE venue_id = ?').get(venueId).cnt;
if (logCount === 0) {
  const insertLog = db.prepare(`
    INSERT INTO fire_log (venue_id, type, date, time, performed_by, result, notes, defects)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertLog.run(venueId, 'Weekly Alarm Test', '2026-03-09', '09:00', 'J. McAllister', 'pass', 'All zones tested and responded correctly. Panel reset after test.', null);
  insertLog.run(venueId, 'Fire Drill', '2026-02-28', '14:30', 'S. Campbell', 'pass', 'Full evacuation completed in 2 minutes 45 seconds. All staff and visitors accounted for at assembly point.', null);
  insertLog.run(venueId, 'Emergency Lighting Test', '2026-03-01', '10:00', 'J. McAllister', 'attention', 'Monthly flick test. Unit EL-C03 in backstage corridor dim — battery may need replacement.', 'EL-C03 backstage corridor unit dim, possible battery failure');
  console.log('Fire log seeded (3 entries)');
} else {
  console.log('Fire log already exists, skipping');
}

// --- Training Records ---
const trainingCount = db.prepare('SELECT COUNT(*) as cnt FROM training_records WHERE venue_id = ?').get(venueId).cnt;
if (trainingCount === 0) {
  const insertTraining = db.prepare(`
    INSERT INTO training_records (venue_id, staff_name, training_type, date_completed, expiry_date, provider, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertTraining.run(venueId, 'J. McAllister', 'Fire Marshal', '2025-11-15', '2026-11-15', 'South Ayrshire Fire Safety Training Ltd', 'Level 3 Fire Marshal certification. Covers evacuation procedures, extinguisher use, and risk assessment.');
  insertTraining.run(venueId, 'S. Campbell', 'Fire Extinguisher Training', '2025-10-20', '2026-10-20', 'South Ayrshire Fire Safety Training Ltd', 'Practical use of CO2, water, and foam extinguishers. Theory of fire classes.');
  console.log('Training records seeded (2 staff)');
} else {
  console.log('Training records already exist, skipping');
}

// --- Risk Assessment with Hazards and People at Risk ---
const raCount = db.prepare('SELECT COUNT(*) as cnt FROM risk_assessments WHERE venue_id = ?').get(venueId).cnt;
if (raCount === 0) {
  const raResult = db.prepare(`
    INSERT INTO risk_assessments (venue_id, assessor_name, assessment_date, review_date, overall_risk, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    venueId,
    'J. McAllister',
    '2026-01-15',
    '2027-01-15',
    'medium',
    'approved',
    'Annual fire risk assessment for The Pavilion. Building is generally well-maintained with adequate fire safety provisions. Some areas require attention — see hazards below.'
  );

  const assessmentId = raResult.lastInsertRowid;

  // Hazards
  const insertHazard = db.prepare(`
    INSERT INTO fire_hazards (assessment_id, category, description, location, likelihood, impact, existing_controls, additional_actions, responsible_person, deadline, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertHazard.run(
    assessmentId,
    'Electrical',
    'Overloaded extension leads used for temporary event lighting rigs in main hall',
    'Main Hall - stage area',
    'medium',
    'high',
    'PAT testing regime in place. Staff briefed on not daisy-chaining extensions.',
    'Install additional permanent 13A sockets at stage level. Review temporary wiring for all events.',
    'Venue Manager',
    '2026-06-01',
    'open'
  );

  insertHazard.run(
    assessmentId,
    'Housekeeping',
    'Storage of combustible materials (cardboard, old set pieces) in backstage corridor near fire exit',
    'Backstage corridor',
    'medium',
    'medium',
    'Weekly checks by duty manager. Fire exit kept clear during events.',
    'Clear stored materials within 2 weeks. Implement locked storage area away from escape routes.',
    'S. Campbell',
    '2026-04-01',
    'in-progress'
  );

  // People at risk
  const insertPeople = db.prepare(`
    INSERT INTO people_at_risk (assessment_id, category, count_estimate, specific_risks, control_measures)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertPeople.run(
    assessmentId,
    'General public / audience members',
    600,
    'Unfamiliar with building layout. May include elderly, young children, or persons with mobility impairment.',
    'Clear signage, trained stewards at all events, wheelchair-accessible exits, refuge areas on upper level with evac chairs.'
  );

  insertPeople.run(
    assessmentId,
    'Staff and contractors',
    25,
    'May be working backstage or in kitchen areas with limited escape routes.',
    'All staff complete fire induction on first day. Fire marshal training for supervisors. Contractors briefed before work begins.'
  );

  console.log(`Risk assessment seeded (id: ${assessmentId}) with 2 hazards and 2 people-at-risk entries`);
} else {
  console.log('Risk assessment already exists, skipping');
}

console.log('Seeding complete.');
