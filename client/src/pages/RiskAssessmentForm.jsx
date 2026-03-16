import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, Plus, Pencil, Trash2, X, Loader2, ArrowLeft } from 'lucide-react';
import {
  getVenues,
  getRiskAssessment,
  createRiskAssessment,
  updateRiskAssessment,
  getHazards,
  createHazard,
  updateHazard,
  deleteHazard,
  getPeopleAtRisk,
  createPeopleAtRisk,
} from '../lib/api';

const formatType = (t) => t?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || '';

const emptyForm = {
  venue_id: '',
  assessor_name: '',
  assessment_date: '',
  review_date: '',
  overall_risk: '',
  status: 'draft',
  notes: '',
};

const emptyHazard = {
  category: 'ignition_source',
  description: '',
  location: '',
  likelihood: 'low',
  impact: 'low',
  existing_controls: '',
  additional_actions: '',
  responsible_person: '',
  deadline: '',
  status: 'open',
};

const emptyPerson = {
  category: 'staff',
  count_estimate: '',
  specific_risks: '',
  control_measures: '',
};

const riskOptions = ['low', 'medium', 'high', 'unacceptable'];
const statusOptions = ['draft', 'approved', 'review-due', 'expired'];
const hazardCategories = ['ignition_source', 'fuel_source', 'oxygen_source'];
const hazardStatuses = ['open', 'in-progress', 'resolved'];
const likelihoodOptions = ['low', 'medium', 'high'];
const impactOptions = ['low', 'medium', 'high'];
const personCategories = ['staff', 'visitors', 'contractors', 'children', 'disabled', 'night_workers'];

export default function RiskAssessmentForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState({ ...emptyForm });
  const [venues, setVenues] = useState([]);
  const [hazards, setHazards] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Hazard modal
  const [hazardModal, setHazardModal] = useState(false);
  const [hazardForm, setHazardForm] = useState({ ...emptyHazard });
  const [editingHazardId, setEditingHazardId] = useState(null);

  // People modal
  const [personModal, setPersonModal] = useState(false);
  const [personForm, setPersonForm] = useState({ ...emptyPerson });

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);
      const venueData = await getVenues();
      setVenues(venueData);

      if (isEdit) {
        const [assessment, hazardData, peopleData] = await Promise.all([
          getRiskAssessment(id),
          getHazards(id),
          getPeopleAtRisk(id),
        ]);
        setForm({
          venue_id: assessment.venue_id || '',
          assessor_name: assessment.assessor_name || '',
          assessment_date: assessment.assessment_date || '',
          review_date: assessment.review_date || '',
          overall_risk: assessment.overall_risk || '',
          status: assessment.status || 'draft',
          notes: assessment.notes || '',
        });
        setHazards(hazardData);
        setPeople(peopleData);
      }
    } catch (err) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      if (isEdit) {
        await updateRiskAssessment(id, form);
      } else {
        const created = await createRiskAssessment(form);
        navigate(`/risk-assessments/${created.id}`, { replace: true });
        return;
      }
    } catch (err) {
      setError(err.message || 'Failed to save assessment');
    } finally {
      setSaving(false);
    }
  };

  // Hazard handlers
  const openAddHazard = () => {
    setHazardForm({ ...emptyHazard });
    setEditingHazardId(null);
    setHazardModal(true);
  };

  const openEditHazard = (h) => {
    setHazardForm({
      category: h.category || 'ignition_source',
      description: h.description || '',
      location: h.location || '',
      likelihood: h.likelihood || 'low',
      impact: h.impact || 'low',
      existing_controls: h.existing_controls || '',
      additional_actions: h.additional_actions || '',
      responsible_person: h.responsible_person || '',
      deadline: h.deadline || '',
      status: h.status || 'open',
    });
    setEditingHazardId(h.id);
    setHazardModal(true);
  };

  const saveHazard = async () => {
    try {
      if (editingHazardId) {
        await updateHazard(editingHazardId, hazardForm);
      } else {
        await createHazard(id, hazardForm);
      }
      setHazardModal(false);
      const data = await getHazards(id);
      setHazards(data);
    } catch (err) {
      setError(err.message || 'Failed to save hazard');
    }
  };

  const removeHazard = async (hazardId) => {
    if (!confirm('Delete this hazard?')) return;
    try {
      await deleteHazard(hazardId);
      const data = await getHazards(id);
      setHazards(data);
    } catch (err) {
      setError(err.message || 'Failed to delete hazard');
    }
  };

  // People handlers
  const openAddPerson = () => {
    setPersonForm({ ...emptyPerson });
    setPersonModal(true);
  };

  const savePerson = async () => {
    try {
      await createPeopleAtRisk(id, personForm);
      setPersonModal(false);
      const data = await getPeopleAtRisk(id);
      setPeople(data);
    } catch (err) {
      setError(err.message || 'Failed to save person at risk');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/risk-assessments')} className="btn-secondary p-2">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-100">
            {isEdit ? 'Edit Risk Assessment' : 'New Risk Assessment'}
          </h1>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Section 1: Assessment Details */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-100 mb-4">Assessment Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Venue</label>
            <select name="venue_id" value={form.venue_id} onChange={handleChange} className="input">
              <option value="">Select venue...</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Assessor Name</label>
            <input name="assessor_name" value={form.assessor_name} onChange={handleChange} className="input" placeholder="Name of assessor" />
          </div>
          <div>
            <label className="label">Assessment Date</label>
            <input name="assessment_date" type="date" value={form.assessment_date} onChange={handleChange} className="input" />
          </div>
          <div>
            <label className="label">Review Date</label>
            <input name="review_date" type="date" value={form.review_date} onChange={handleChange} className="input" />
          </div>
          <div>
            <label className="label">Overall Risk</label>
            <select name="overall_risk" value={form.overall_risk} onChange={handleChange} className="input">
              <option value="">Select risk level...</option>
              {riskOptions.map((r) => (
                <option key={r} value={r}>{formatType(r)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select name="status" value={form.status} onChange={handleChange} className="input">
              {statusOptions.map((s) => (
                <option key={s} value={s}>{formatType(s)}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="label">Notes</label>
            <textarea name="notes" value={form.notes} onChange={handleChange} className="input" rows={3} placeholder="Additional notes..." />
          </div>
        </div>
      </div>

      {/* Section 2: Fire Hazards (edit mode only) */}
      {isEdit && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-100">Fire Hazards</h2>
            <button onClick={openAddHazard} className="btn-primary flex items-center gap-1.5 text-sm">
              <Plus className="w-4 h-4" />
              Add Hazard
            </button>
          </div>

          {hazards.length === 0 ? (
            <p className="text-gray-500 text-sm">No hazards recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {hazards.map((h) => (
                <div key={h.id} className="bg-gray-800/50 border border-gray-800 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-gray-700 text-gray-300">
                          {formatType(h.category)}
                        </span>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                          h.status === 'resolved' ? 'bg-green-900/50 text-green-400' :
                          h.status === 'in-progress' ? 'bg-amber-900/50 text-amber-400' :
                          'bg-gray-700 text-gray-300'
                        }`}>
                          {formatType(h.status)}
                        </span>
                      </div>
                      <p className="text-gray-200 text-sm">{h.description}</p>
                      {h.location && <p className="text-gray-500 text-xs mt-1">Location: {h.location}</p>}
                      <div className="flex gap-4 mt-1 text-xs text-gray-500">
                        <span>Likelihood: {formatType(h.likelihood)}</span>
                        <span>Impact: {formatType(h.impact)}</span>
                        {h.responsible_person && <span>Responsible: {h.responsible_person}</span>}
                        {h.deadline && <span>Deadline: {h.deadline}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <button onClick={() => openEditHazard(h)} className="btn-secondary p-1.5">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => removeHazard(h.id)} className="btn-danger p-1.5">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Section 3: People at Risk (edit mode only) */}
      {isEdit && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-100">People at Risk</h2>
            <button onClick={openAddPerson} className="btn-primary flex items-center gap-1.5 text-sm">
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>

          {people.length === 0 ? (
            <p className="text-gray-500 text-sm">No people at risk entries yet.</p>
          ) : (
            <div className="space-y-3">
              {people.map((p, i) => (
                <div key={p.id || i} className="bg-gray-800/50 border border-gray-800 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-gray-700 text-gray-300">
                      {formatType(p.category)}
                    </span>
                    {p.count_estimate && (
                      <span className="text-xs text-gray-500">Est. {p.count_estimate} people</span>
                    )}
                  </div>
                  {p.specific_risks && <p className="text-gray-400 text-sm mt-1">Risks: {p.specific_risks}</p>}
                  {p.control_measures && <p className="text-gray-400 text-sm mt-1">Controls: {p.control_measures}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom save */}
      <div className="flex justify-end">
        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      {/* Hazard Modal */}
      {hazardModal && (
        <div className="fixed inset-0 bg-black/60 flex items-start justify-center z-50" onClick={() => setHazardModal(false)}>
          <div
            className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-lg mx-auto mt-20 max-h-[80vh] overflow-y-auto w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-100">
                {editingHazardId ? 'Edit Hazard' : 'Add Hazard'}
              </h3>
              <button onClick={() => setHazardModal(false)} className="text-gray-400 hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="label">Category</label>
                <select
                  value={hazardForm.category}
                  onChange={(e) => setHazardForm({ ...hazardForm, category: e.target.value })}
                  className="input"
                >
                  {hazardCategories.map((c) => (
                    <option key={c} value={c}>{formatType(c)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Description</label>
                <input
                  value={hazardForm.description}
                  onChange={(e) => setHazardForm({ ...hazardForm, description: e.target.value })}
                  className="input"
                  placeholder="Describe the hazard"
                />
              </div>
              <div>
                <label className="label">Location</label>
                <input
                  value={hazardForm.location}
                  onChange={(e) => setHazardForm({ ...hazardForm, location: e.target.value })}
                  className="input"
                  placeholder="Where is this hazard?"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Likelihood</label>
                  <select
                    value={hazardForm.likelihood}
                    onChange={(e) => setHazardForm({ ...hazardForm, likelihood: e.target.value })}
                    className="input"
                  >
                    {likelihoodOptions.map((o) => (
                      <option key={o} value={o}>{formatType(o)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Impact</label>
                  <select
                    value={hazardForm.impact}
                    onChange={(e) => setHazardForm({ ...hazardForm, impact: e.target.value })}
                    className="input"
                  >
                    {impactOptions.map((o) => (
                      <option key={o} value={o}>{formatType(o)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Existing Controls</label>
                <textarea
                  value={hazardForm.existing_controls}
                  onChange={(e) => setHazardForm({ ...hazardForm, existing_controls: e.target.value })}
                  className="input"
                  rows={2}
                  placeholder="Current control measures"
                />
              </div>
              <div>
                <label className="label">Additional Actions</label>
                <input
                  value={hazardForm.additional_actions}
                  onChange={(e) => setHazardForm({ ...hazardForm, additional_actions: e.target.value })}
                  className="input"
                  placeholder="Further actions required"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Responsible Person</label>
                  <input
                    value={hazardForm.responsible_person}
                    onChange={(e) => setHazardForm({ ...hazardForm, responsible_person: e.target.value })}
                    className="input"
                    placeholder="Who is responsible?"
                  />
                </div>
                <div>
                  <label className="label">Deadline</label>
                  <input
                    type="date"
                    value={hazardForm.deadline}
                    onChange={(e) => setHazardForm({ ...hazardForm, deadline: e.target.value })}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="label">Status</label>
                <select
                  value={hazardForm.status}
                  onChange={(e) => setHazardForm({ ...hazardForm, status: e.target.value })}
                  className="input"
                >
                  {hazardStatuses.map((s) => (
                    <option key={s} value={s}>{formatType(s)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setHazardModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={saveHazard} className="btn-primary">
                {editingHazardId ? 'Update' : 'Add'} Hazard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* People at Risk Modal */}
      {personModal && (
        <div className="fixed inset-0 bg-black/60 flex items-start justify-center z-50" onClick={() => setPersonModal(false)}>
          <div
            className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-lg mx-auto mt-20 max-h-[80vh] overflow-y-auto w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-100">Add People at Risk</h3>
              <button onClick={() => setPersonModal(false)} className="text-gray-400 hover:text-gray-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="label">Category</label>
                <select
                  value={personForm.category}
                  onChange={(e) => setPersonForm({ ...personForm, category: e.target.value })}
                  className="input"
                >
                  {personCategories.map((c) => (
                    <option key={c} value={c}>{formatType(c)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Estimated Count</label>
                <input
                  type="number"
                  value={personForm.count_estimate}
                  onChange={(e) => setPersonForm({ ...personForm, count_estimate: e.target.value })}
                  className="input"
                  placeholder="Estimated number of people"
                />
              </div>
              <div>
                <label className="label">Specific Risks</label>
                <textarea
                  value={personForm.specific_risks}
                  onChange={(e) => setPersonForm({ ...personForm, specific_risks: e.target.value })}
                  className="input"
                  rows={2}
                  placeholder="Specific risks for this group"
                />
              </div>
              <div>
                <label className="label">Control Measures</label>
                <textarea
                  value={personForm.control_measures}
                  onChange={(e) => setPersonForm({ ...personForm, control_measures: e.target.value })}
                  className="input"
                  rows={2}
                  placeholder="Measures to protect this group"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setPersonModal(false)} className="btn-secondary">Cancel</button>
              <button onClick={savePerson} className="btn-primary">Add</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
