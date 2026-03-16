import { useState, useEffect } from 'react';
import {
  AlertOctagon, Plus, Pencil, Trash2, X, Loader2, Filter,
} from 'lucide-react';
import {
  getIncidents, createIncident, updateIncident, deleteIncident, getVenues,
} from '../lib/api';

const formatType = (t) =>
  t?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || '';

const INCIDENT_TYPES = ['fire', 'false_alarm', 'near_miss', 'equipment_failure', 'evacuation'];
const STATUSES = ['open', 'investigating', 'closed'];

const statusBadge = {
  open: 'badge-red',
  investigating: 'badge-amber',
  closed: 'badge-green',
};

const typeBadge = {
  fire: 'badge-red',
  false_alarm: 'badge-gray',
  near_miss: 'badge-amber',
  equipment_failure: 'badge-amber',
  evacuation: 'badge-red',
};

const emptyForm = {
  venue_id: '', incident_date: '', incident_time: '', type: '',
  location: '', description: '', response_taken: '', reported_by: '',
  reported_to_fire_service: false, fire_service_ref: '', status: 'open',
};

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus) params.status = filterStatus;
      if (filterType) params.type = filterType;
      const [inc, v] = await Promise.all([getIncidents(params), getVenues()]);
      setIncidents(inc);
      setVenues(v);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filterStatus, filterType]);

  const venueName = (id) => venues.find((v) => v.id === id)?.name || '';

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm, venue_id: venues[0]?.id || '' });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (inc) => {
    setEditingId(inc.id);
    setForm({
      venue_id: inc.venue_id || '',
      incident_date: inc.incident_date?.slice(0, 10) || '',
      incident_time: inc.incident_time || '',
      type: inc.type || '',
      location: inc.location || '',
      description: inc.description || '',
      response_taken: inc.response_taken || '',
      reported_by: inc.reported_by || '',
      reported_to_fire_service: inc.reported_to_fire_service || false,
      fire_service_ref: inc.fire_service_ref || '',
      status: inc.status || 'open',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { ...form };
      if (!payload.reported_to_fire_service) {
        payload.fire_service_ref = '';
      }
      if (editingId) {
        await updateIncident(editingId, payload);
      } else {
        await createIncident(payload);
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
      await deleteIncident(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AlertOctagon className="w-7 h-7 text-orange-400" />
          <h1 className="text-2xl font-bold text-white">Incident Log</h1>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Report Incident
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center gap-4">
        <Filter className="w-4 h-4 text-gray-400" />
        <select
          className="input w-44"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{formatType(s)}</option>
          ))}
        </select>
        <select
          className="input w-48"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="">All Types</option>
          {INCIDENT_TYPES.map((t) => (
            <option key={t} value={t}>{formatType(t)}</option>
          ))}
        </select>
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
      ) : incidents.length === 0 ? (
        <div className="card text-center py-12">
          <AlertOctagon className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-lg">No incidents found</p>
          <p className="text-gray-500 text-sm mt-1">No incidents have been reported yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {incidents.map((inc) => (
            <div key={inc.id} className="card flex items-start gap-4">
              {/* Timeline dot */}
              <div className="flex flex-col items-center pt-1">
                <div className={`w-3 h-3 rounded-full ${
                  inc.status === 'open' ? 'bg-red-500' :
                  inc.status === 'investigating' ? 'bg-amber-500' : 'bg-green-500'
                }`} />
                <div className="w-px h-full bg-gray-800 mt-1" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm text-gray-400">
                      {inc.incident_date?.slice(0, 10)}{inc.incident_time ? ` at ${inc.incident_time}` : ''}
                    </span>
                    <span className={`${typeBadge[inc.type] || 'badge-gray'} text-xs px-2 py-0.5 rounded`}>
                      {formatType(inc.type)}
                    </span>
                    <span className={`${statusBadge[inc.status] || 'badge-gray'} text-xs px-2 py-0.5 rounded`}>
                      {formatType(inc.status)}
                    </span>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => openEdit(inc)} className="btn-secondary p-1.5" title="Edit">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteTarget(inc)} className="btn-danger p-1.5" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {inc.location && (
                  <p className="text-sm text-gray-300 mt-1">
                    <span className="text-gray-500">Location:</span> {inc.location}
                    {venueName(inc.venue_id) && ` (${venueName(inc.venue_id)})`}
                  </p>
                )}
                {inc.description && (
                  <p className="text-sm text-gray-400 mt-1 line-clamp-2">
                    {inc.description}
                  </p>
                )}
                {inc.reported_by && (
                  <p className="text-xs text-gray-500 mt-2">
                    Reported by {inc.reported_by}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-lg mx-auto mt-20 max-h-[80vh] overflow-y-auto w-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit Incident' : 'Report Incident'}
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Date</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.incident_date}
                    onChange={(e) => setForm({ ...form, incident_date: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label">Time</label>
                  <input
                    type="time"
                    className="input w-full"
                    value={form.incident_time}
                    onChange={(e) => setForm({ ...form, incident_time: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Type</label>
                  <select
                    className="input w-full"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    required
                  >
                    <option value="">Select type...</option>
                    {INCIDENT_TYPES.map((t) => (
                      <option key={t} value={t}>{formatType(t)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select
                    className="input w-full"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{formatType(s)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Location</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Kitchen, Stage Area"
                />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  className="input w-full"
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="label">Response Taken</label>
                <textarea
                  className="input w-full"
                  rows={3}
                  value={form.response_taken}
                  onChange={(e) => setForm({ ...form, response_taken: e.target.value })}
                />
              </div>

              <div>
                <label className="label">Reported By</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.reported_by}
                  onChange={(e) => setForm({ ...form, reported_by: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="fire_service"
                  checked={form.reported_to_fire_service}
                  onChange={(e) => setForm({ ...form, reported_to_fire_service: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-700 bg-gray-800 text-orange-500 focus:ring-orange-500"
                />
                <label htmlFor="fire_service" className="text-sm text-gray-300">
                  Reported to Fire Service
                </label>
              </div>

              {form.reported_to_fire_service && (
                <div>
                  <label className="label">Fire Service Reference</label>
                  <input
                    type="text"
                    className="input w-full"
                    value={form.fire_service_ref}
                    onChange={(e) => setForm({ ...form, fire_service_ref: e.target.value })}
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Report Incident'}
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
            <h2 className="text-lg font-semibold text-white mb-2">Delete Incident</h2>
            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to delete this incident report? This action cannot be undone.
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
