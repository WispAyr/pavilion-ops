const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3975;

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '..', 'data', 'uploads')));

// Serve client build for production
app.use(express.static(path.join(__dirname, '..', '..', 'client', 'dist')));

// API routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/venues', require('./routes/venues'));
const riskAssessments = require('./routes/risk-assessments');
app.use('/api/risk-assessments', riskAssessments.assessments);
app.use('/api/hazards', riskAssessments.hazards);
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/fire-log', require('./routes/fire-log'));
app.use('/api/evacuation-plans', require('./routes/evacuation'));
app.use('/api/event-fire-plans', require('./routes/event-fire-plans'));
app.use('/api/training', require('./routes/training'));
app.use('/api/incidents', require('./routes/incidents'));
app.use('/api/uploads', require('./routes/uploads'));

// SPA catch-all: serve index.html for non-API routes
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, '..', '..', 'client', 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Pavilion Ops fire safety server running on port ${PORT}`);
});

module.exports = app;
