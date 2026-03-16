import { useState, useEffect } from 'react';
import {
  ShieldCheck, Plus, Pencil, Trash2, X, AlertTriangle, Loader2, Search, Filter,
} from 'lucide-react';
import {
  getEquipment, createEquipment, updateEquipment, deleteEquipment, getVenues,
  getOverdueEquipment,
} from '../lib/api';

const formatType = (t) =>
  t?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || '';

const EQUIPMENT_TYPES = [
  'extinguisher', 'alarm_panel', 'call_point', 'emergency_light',
  'fire_door', 'sprinkler', 'smoke_detector', 'fire_blanket',
];

const STATUSES = ['ok', 'attention', 'failed', 'missing'];

const statusColors = {
  ok: 'bg-green-600/20 text-green-400 border-green-600/30',
  attention: 'bg-amber-600/20 text-amber-400 border-amber-600/30',
  failed: 'bg-red-600/20 text-red-400 border-red-600/30',
  missing: 'bg-gray-600/20 text-gray-400 border-gray-600/30',
};

const emptyForm = {
  venue_id: '', type: '', location: '', identifier: '', make_model: '',
  install_date: '', last_service_date: '', next_service_date: '',
  status: 'ok', notes: '',
};

export default function Equipment() {
  const [items, setItems] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [overdue, setOverdue] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterType) params.type = filterType;
      if (filterStatus) params.status = filterStatus;
      const [eq, v, od] = await Promise.all([getEquipment(params), getVenues(), getOverdueEquipment()]);
      setItems(eq);
      setVenues(v);
      setOverdue(od);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filterType, filterStatus]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm, venue_id: venues[0]?.id || '' });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      venue_id: item.venue_id || '',
      type: item.type || '',
      location: item.location || '',
      identifier: item.identifier || '',
      make_model: item.make_model || '',
      install_date: item.install_date?.slice(0, 10) || '',
      last_service_date: item.last_service_date?.slice(0, 10) || '',
      next_service_date: item.next_service_date?.slice(0, 10) || '',
      status: item.status || 'ok',
      notes: item.notes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await updateEquipment(editingId, form);
      } else {
        await createEquipment(form);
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
      await deleteEquipment(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const isOverdue = (dateStr) => {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  };

  const venueName = (id) => venues.find((v) => v.id === id)?.name || '—';

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-orange-400" />
          <h1 className="text-2xl font-bold text-white">Equipment Register</h1>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Equipment
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-6 flex flex-wrap items-center gap-4">
        <Filter className="w-4 h-4 text-gray-400" />
        <select
          className="input w-48"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="">All Types</option>
          {EQUIPMENT_TYPES.map((t) => (
            <option key={t} value={t}>{formatType(t)}</option>
          ))}
        </select>
        <select
          className="input w-40"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{formatType(s)}</option>
          ))}
        </select>
      </div>

      {/* Overdue Service Warnings */}
      {!loading && overdue.length > 0 && (
        <div className="card p-4 mb-6 border-red-600/30 bg-red-950/20">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <h2 className="text-sm font-semibold text-red-400 uppercase tracking-wider">
              Overdue Service ({overdue.length})
            </h2>
          </div>
          <div className="space-y-2">
            {overdue.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="text-gray-200 font-medium">{formatType(item.type)}</span>
                  <span className="text-gray-500">{item.identifier || item.location || '—'}</span>
                </div>
                <span className="text-red-400 text-xs">
                  Due: {item.next_service_date?.slice(0, 10) || '—'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center">
          <Search className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-lg">No equipment found</p>
          <p className="text-gray-500 text-sm mt-1">Add your first piece of equipment to get started.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Identifier</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Service</th>
                <th className="px-4 py-3">Next Service</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr
                  key={item.id}
                  className={`border-b border-gray-800/50 hover:bg-gray-900/50 ${
                    isOverdue(item.next_service_date) ? 'bg-red-950/30 hover:bg-red-950/40' : ''
                  }`}
                >
                  <td className="px-4 py-3 text-white font-medium">{formatType(item.type)}</td>
                  <td className="px-4 py-3 text-gray-300">{item.location || '—'}</td>
                  <td className="px-4 py-3 text-gray-300 font-mono text-xs">{item.identifier || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium border ${statusColors[item.status] || statusColors.missing}`}>
                      {formatType(item.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400">{item.last_service_date?.slice(0, 10) || '—'}</td>
                  <td className="px-4 py-3">
                    <span className={isOverdue(item.next_service_date) ? 'text-red-400 font-medium flex items-center gap-1' : 'text-gray-400'}>
                      {isOverdue(item.next_service_date) && <AlertTriangle className="w-3 h-3" />}
                      {item.next_service_date?.slice(0, 10) || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(item)} className="btn-secondary p-1.5 mr-1" title="Edit">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteTarget(item)} className="btn-danger p-1.5" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 m-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit Equipment' : 'Add Equipment'}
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
                  <label className="label">Type</label>
                  <select
                    className="input w-full"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    required
                  >
                    <option value="">Select type...</option>
                    {EQUIPMENT_TYPES.map((t) => (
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Location</label>
                  <input
                    type="text"
                    className="input w-full"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Main Hallway"
                  />
                </div>
                <div>
                  <label className="label">Identifier</label>
                  <input
                    type="text"
                    className="input w-full"
                    value={form.identifier}
                    onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                    placeholder="e.g. EXT-001"
                  />
                </div>
              </div>

              <div>
                <label className="label">Make / Model</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.make_model}
                  onChange={(e) => setForm({ ...form, make_model: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="label">Install Date</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.install_date}
                    onChange={(e) => setForm({ ...form, install_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Last Service</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.last_service_date}
                    onChange={(e) => setForm({ ...form, last_service_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Next Service</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.next_service_date}
                    onChange={(e) => setForm({ ...form, next_service_date: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Notes</label>
                <textarea
                  className="input w-full"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Add Equipment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="card w-full max-w-sm p-6 m-4">
            <h2 className="text-lg font-semibold text-white mb-2">Delete Equipment</h2>
            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to delete{' '}
              <span className="text-white font-medium">
                {formatType(deleteTarget.type)} — {deleteTarget.identifier || deleteTarget.location || 'this item'}
              </span>
              ? This action cannot be undone.
            </p>
            {error && (
              <div className="bg-red-600/20 border border-red-600/30 text-red-400 text-sm rounded p-3 mb-4">
                {error}
              </div>
            )}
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
