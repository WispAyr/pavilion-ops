const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('pavilion_token');
}

export function setToken(token) {
  localStorage.setItem('pavilion_token', token);
}

export function clearToken() {
  localStorage.removeItem('pavilion_token');
}

export function isAuthenticated() {
  return !!getToken();
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...options.headers };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    clearToken();
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (res.headers.get('content-type')?.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  if (!res.ok) throw new Error('Request failed');
  return res;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
  upload: (path, formData) => request(path, { method: 'POST', body: formData }),
};

// Auth
export const login = (username, password) => api.post('/auth/login', { username, password });
export const getMe = () => api.get('/auth/me');

// Dashboard
export const getDashboard = () => api.get('/dashboard');

// Venues
export const getVenues = () => api.get('/venues');
export const getVenue = (id) => api.get(`/venues/${id}`);
export const createVenue = (data) => api.post('/venues', data);
export const updateVenue = (id, data) => api.put(`/venues/${id}`, data);
export const deleteVenue = (id) => api.delete(`/venues/${id}`);

// Risk Assessments
export const getRiskAssessments = (venueId) => api.get(`/risk-assessments${venueId ? `?venue_id=${venueId}` : ''}`);
export const getRiskAssessment = (id) => api.get(`/risk-assessments/${id}`);
export const createRiskAssessment = (data) => api.post('/risk-assessments', data);
export const updateRiskAssessment = (id, data) => api.put(`/risk-assessments/${id}`, data);
export const deleteRiskAssessment = (id) => api.delete(`/risk-assessments/${id}`);
export const getHazards = (assessmentId) => api.get(`/risk-assessments/${assessmentId}/hazards`);
export const createHazard = (assessmentId, data) => api.post(`/risk-assessments/${assessmentId}/hazards`, data);
export const updateHazard = (id, data) => api.put(`/hazards/${id}`, data);
export const deleteHazard = (id) => api.delete(`/hazards/${id}`);
export const getPeopleAtRisk = (assessmentId) => api.get(`/risk-assessments/${assessmentId}/people-at-risk`);
export const createPeopleAtRisk = (assessmentId, data) => api.post(`/risk-assessments/${assessmentId}/people-at-risk`, data);

// Equipment
export const getEquipment = (params) => {
  const q = new URLSearchParams(params).toString();
  return api.get(`/equipment${q ? `?${q}` : ''}`);
};
export const getEquipmentItem = (id) => api.get(`/equipment/${id}`);
export const createEquipment = (data) => api.post('/equipment', data);
export const updateEquipment = (id, data) => api.put(`/equipment/${id}`, data);
export const deleteEquipment = (id) => api.delete(`/equipment/${id}`);
export const getOverdueEquipment = () => api.get('/equipment/overdue');

// Fire Log
export const getFireLog = (params) => {
  const q = new URLSearchParams(params).toString();
  return api.get(`/fire-log${q ? `?${q}` : ''}`);
};
export const createFireLogEntry = (data) => api.post('/fire-log', data);
export const getFireLogSchedule = () => api.get('/fire-log/schedule');
export const getFireLogEntry = (id) => api.get(`/fire-log/${id}`);
export const updateFireLogEntry = (id, data) => api.put(`/fire-log/${id}`, data);
export const deleteFireLogEntry = (id) => api.delete(`/fire-log/${id}`);

// Evacuation Plans
export const getEvacuationPlans = () => api.get('/evacuation-plans');
export const getEvacuationPlan = (id) => api.get(`/evacuation-plans/${id}`);
export const createEvacuationPlan = (data) => api.post('/evacuation-plans', data);
export const updateEvacuationPlan = (id, data) => api.put(`/evacuation-plans/${id}`, data);
export const deleteEvacuationPlan = (id) => api.delete(`/evacuation-plans/${id}`);

// Event Fire Plans
export const getEventFirePlans = (params) => {
  const q = new URLSearchParams(params).toString();
  return api.get(`/event-fire-plans${q ? `?${q}` : ''}`);
};
export const getEventFirePlan = (id) => api.get(`/event-fire-plans/${id}`);
export const createEventFirePlan = (data) => api.post('/event-fire-plans', data);
export const updateEventFirePlan = (id, data) => api.put(`/event-fire-plans/${id}`, data);
export const deleteEventFirePlan = (id) => api.delete(`/event-fire-plans/${id}`);

// Training
export const getTraining = (params) => {
  const q = new URLSearchParams(params).toString();
  return api.get(`/training${q ? `?${q}` : ''}`);
};
export const getTrainingRecord = (id) => api.get(`/training/${id}`);
export const createTraining = (data) => api.post('/training', data);
export const updateTraining = (id, data) => api.put(`/training/${id}`, data);
export const deleteTraining = (id) => api.delete(`/training/${id}`);
export const getExpiringTraining = () => api.get('/training/expiring');

// Incidents
export const getIncidents = (params) => {
  const q = new URLSearchParams(params).toString();
  return api.get(`/incidents${q ? `?${q}` : ''}`);
};
export const getIncident = (id) => api.get(`/incidents/${id}`);
export const createIncident = (data) => api.post('/incidents', data);
export const updateIncident = (id, data) => api.put(`/incidents/${id}`, data);
export const deleteIncident = (id) => api.delete(`/incidents/${id}`);

// Uploads
export const uploadFile = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.upload('/uploads', formData);
};
