import { useState, useEffect } from 'react';
import {
  MapPin, Plus, Pencil, Trash2, X, Loader2, FileText, Upload, ExternalLink,
} from 'lucide-react';
import {
  getEvacuationPlans, createEvacuationPlan, updateEvacuationPlan,
  deleteEvacuationPlan, getVenues, uploadFile,
} from '../lib/api';

const formatType = (t) =>
  t?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || '';

const emptyForm = {
  venue_id: '', name: '', description: '', version: '',
  approved_by: '', approved_date: '', assembly_points: '',
  max_evacuation_time_seconds: '',
};

export default function Evacuation() {
  const [plans, setPlans] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, v] = await Promise.all([getEvacuationPlans(), getVenues()]);
      setPlans(p);
      setVenues(v);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const venueName = (id) => venues.find((v) => v.id === id)?.name || '—';

  const parseAssemblyPoints = (raw) => {
    if (!raw) return [];
    try { return JSON.parse(raw); } catch { return []; }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm, venue_id: venues[0]?.id || '' });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (plan) => {
    setEditingId(plan.id);
    const points = parseAssemblyPoints(plan.assembly_points);
    setForm({
      venue_id: plan.venue_id || '',
      name: plan.name || '',
      description: plan.description || '',
      version: plan.version || '',
      approved_by: plan.approved_by || '',
      approved_date: plan.approved_date?.slice(0, 10) || '',
      assembly_points: Array.isArray(points) ? points.join(', ') : '',
      max_evacuation_time_seconds: plan.max_evacuation_time_seconds || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        assembly_points: JSON.stringify(
          form.assembly_points.split(',').map((s) => s.trim()).filter(Boolean)
        ),
        max_evacuation_time_seconds: form.max_evacuation_time_seconds
          ? Number(form.max_evacuation_time_seconds) : null,
      };
      if (editingId) {
        await updateEvacuationPlan(editingId, payload);
      } else {
        await createEvacuationPlan(payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteEvacuationPlan(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (planId, file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      await fetch(`/api/evacuation-plans/${planId}/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('pavilion_token')}` },
        body: formData,
      });
      await loadData();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MapPin className="w-7 h-7 text-orange-400" />
          <h1 className="text-2xl font-bold text-white">Evacuation Plans</h1>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Plan
        </button>
      </div>

      {error && !modalOpen && !deleteTarget && (
        <div className="bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
        </div>
      ) : plans.length === 0 ? (
        <div className="card text-center py-12">
          <MapPin className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-lg">No evacuation plans found</p>
          <p className="text-gray-500 text-sm mt-1">Add your first evacuation plan to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => {
            const points = parseAssemblyPoints(plan.assembly_points);
            return (
              <div key={plan.id} className="card">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
                    <p className="text-sm text-gray-400">{venueName(plan.venue_id)}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(plan)} className="btn-secondary p-1.5" title="Edit">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteTarget(plan)} className="btn-danger p-1.5" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 text-sm text-gray-300">
                  {plan.version && <p><span className="text-gray-500">Version:</span> {plan.version}</p>}
                  {plan.approved_by && <p><span className="text-gray-500">Approved by:</span> {plan.approved_by}</p>}
                  {plan.approved_date && <p><span className="text-gray-500">Approved:</span> {plan.approved_date.slice(0, 10)}</p>}
                  {plan.max_evacuation_time_seconds && (
                    <p><span className="text-gray-500">Max evacuation time:</span> {plan.max_evacuation_time_seconds}s</p>
                  )}
                  {points.length > 0 && (
                    <div>
                      <span className="text-gray-500">Assembly points:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {points.map((pt, i) => (
                          <span key={i} className="badge-green text-xs px-2 py-0.5 rounded">{pt}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-800">
                  {plan.file_path && (
                    <a
                      href={plan.file_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary flex items-center gap-1.5 text-sm"
                    >
                      <ExternalLink className="w-4 h-4" /> View Plan
                    </a>
                  )}
                  <label className="btn-secondary flex items-center gap-1.5 text-sm cursor-pointer">
                    <Upload className="w-4 h-4" /> Upload File
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files[0]) handleUpload(plan.id, e.target.files[0]);
                      }}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-lg mx-auto mt-20 max-h-[80vh] overflow-y-auto w-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit Evacuation Plan' : 'Add Evacuation Plan'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="bg-red-600/20 border border-red-600/30 text-red-400 text-sm rounded p-3 mb-4">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Venue</label>
                <select
                  className="input w-full"
                  value={form.venue_id}
                  onChange={(e) => setForm({ ...form, venue_id: e.target.value })}
                  required
                >
                  <option value="">Select venue...</option>
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Plan Name</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  className="input w-full"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Version</label>
                  <input
                    type="text"
                    className="input w-full"
                    value={form.version}
                    onChange={(e) => setForm({ ...form, version: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Max Evacuation Time (s)</label>
                  <input
                    type="number"
                    className="input w-full"
                    value={form.max_evacuation_time_seconds}
                    onChange={(e) => setForm({ ...form, max_evacuation_time_seconds: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Approved By</label>
                  <input
                    type="text"
                    className="input w-full"
                    value={form.approved_by}
                    onChange={(e) => setForm({ ...form, approved_by: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Approved Date</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.approved_date}
                    onChange={(e) => setForm({ ...form, approved_date: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Assembly Points (comma-separated)</label>
                <textarea
                  className="input w-full"
                  rows={2}
                  value={form.assembly_points}
                  onChange={(e) => setForm({ ...form, assembly_points: e.target.value })}
                  placeholder="e.g. Car Park A, Front Gate, Sports Field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Add Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-lg mx-auto mt-20">
            <h2 className="text-lg font-semibold text-white mb-2">Delete Evacuation Plan</h2>
            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to delete{' '}
              <span className="text-white font-medium">{deleteTarget.name}</span>?
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteTarget(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleDelete} disabled={saving} className="btn-danger flex items-center gap-2">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
