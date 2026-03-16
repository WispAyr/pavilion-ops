import { useState, useEffect } from 'react';
import {
  GraduationCap, Plus, Pencil, Trash2, X, Loader2, AlertTriangle, Filter,
  Upload, ExternalLink,
} from 'lucide-react';
import {
  getTraining, createTraining, updateTraining, deleteTraining,
  getExpiringTraining, getVenues, uploadFile,
} from '../lib/api';

const formatType = (t) =>
  t?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || '';

const TRAINING_TYPES = ['fire_marshal', 'fire_extinguisher', 'evacuation', 'first_aid'];

const emptyForm = {
  venue_id: '', staff_name: '', training_type: '', date_completed: '',
  expiry_date: '', provider: '', certificate_path: '', notes: '',
};

function getStatus(expiryDate) {
  if (!expiryDate) return 'valid';
  const now = new Date();
  const expiry = new Date(expiryDate);
  if (expiry < now) return 'expired';
  const diff = (expiry - now) / (1000 * 60 * 60 * 24);
  if (diff <= 30) return 'expiring';
  return 'valid';
}

const statusConfig = {
  expired: { label: 'Expired', badge: 'badge-red' },
  expiring: { label: 'Expiring Soon', badge: 'badge-amber' },
  valid: { label: 'Valid', badge: 'badge-green' },
};

export default function Training() {
  const [records, setRecords] = useState([]);
  const [venues, setVenues] = useState([]);
  const [expiring, setExpiring] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterType) params.training_type = filterType;
      const [t, v, exp] = await Promise.all([
        getTraining(params), getVenues(), getExpiringTraining(),
      ]);
      setRecords(t);
      setVenues(v);
      setExpiring(exp);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filterType]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm, venue_id: venues[0]?.id || '' });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (rec) => {
    setEditingId(rec.id);
    setForm({
      venue_id: rec.venue_id || '',
      staff_name: rec.staff_name || '',
      training_type: rec.training_type || '',
      date_completed: rec.date_completed?.slice(0, 10) || '',
      expiry_date: rec.expiry_date?.slice(0, 10) || '',
      provider: rec.provider || '',
      certificate_path: rec.certificate_path || '',
      notes: rec.notes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleCertUpload = async (file) => {
    setUploading(true);
    try {
      const result = await uploadFile(file);
      setForm((prev) => ({ ...prev, certificate_path: result.path }));
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await updateTraining(editingId, form);
      } else {
        await createTraining(form);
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
      await deleteTraining(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const venueName = (id) => venues.find((v) => v.id === id)?.name || '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <GraduationCap className="w-7 h-7 text-orange-400" />
          <h1 className="text-2xl font-bold text-gray-100">Training Records</h1>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Record
        </button>
      </div>

      {/* Expiring warnings */}
      {expiring.length > 0 && (
        <div className="bg-amber-900/30 border border-amber-800 rounded-xl px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-400 font-medium text-sm">
              {expiring.length} training record{expiring.length > 1 ? 's' : ''} expiring within 30 days
            </p>
            <ul className="text-amber-400/70 text-xs mt-1 space-y-0.5">
              {expiring.map((r) => (
                <li key={r.id}>
                  {r.staff_name} &mdash; {formatType(r.training_type)} (expires {r.expiry_date?.slice(0, 10)})
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 flex flex-wrap items-center gap-4">
        <Filter className="w-4 h-4 text-gray-400" />
        <select
          className="input w-48"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="">All Types</option>
          {TRAINING_TYPES.map((t) => (
            <option key={t} value={t}>{formatType(t)}</option>
          ))}
        </select>
      </div>

      {error && !modalOpen && !deleteTarget && (
        <div className="bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
        </div>
      ) : records.length === 0 ? (
        <div className="card text-center py-12">
          <GraduationCap className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-lg">No training records found</p>
          <p className="text-gray-500 text-sm mt-1">Add your first training record to get started.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                <th className="px-4 py-3">Staff Name</th>
                <th className="px-4 py-3">Training Type</th>
                <th className="px-4 py-3">Date Completed</th>
                <th className="px-4 py-3">Expiry Date</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => {
                const status = getStatus(rec.expiry_date);
                const cfg = statusConfig[status];
                return (
                  <tr key={rec.id} className="border-b border-gray-800/50 hover:bg-gray-900/50">
                    <td className="px-4 py-3 text-gray-100 font-medium">{rec.staff_name}</td>
                    <td className="px-4 py-3 text-gray-300">{formatType(rec.training_type)}</td>
                    <td className="px-4 py-3 text-gray-400">{rec.date_completed?.slice(0, 10) || '\u2014'}</td>
                    <td className="px-4 py-3 text-gray-400">{rec.expiry_date?.slice(0, 10) || '\u2014'}</td>
                    <td className="px-4 py-3 text-gray-400">{rec.provider || '\u2014'}</td>
                    <td className="px-4 py-3">
                      <span className={`${cfg.badge} text-xs px-2 py-0.5 rounded`}>{cfg.label}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {rec.certificate_path && (
                          <a
                            href={rec.certificate_path}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary p-1.5"
                            title="View Certificate"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button onClick={() => openEdit(rec)} className="btn-secondary p-1.5" title="Edit">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => setDeleteTarget(rec)} className="btn-danger p-1.5" title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 m-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-100">
                {editingId ? 'Edit Training Record' : 'Add Training Record'}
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
                <label className="label">Staff Name</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.staff_name}
                  onChange={(e) => setForm({ ...form, staff_name: e.target.value })}
                  required
                  placeholder="Full name"
                />
              </div>

              <div>
                <label className="label">Training Type</label>
                <select
                  className="input w-full"
                  value={form.training_type}
                  onChange={(e) => setForm({ ...form, training_type: e.target.value })}
                  required
                >
                  <option value="">Select type...</option>
                  {TRAINING_TYPES.map((t) => (
                    <option key={t} value={t}>{formatType(t)}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Date Completed</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.date_completed}
                    onChange={(e) => setForm({ ...form, date_completed: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label">Expiry Date</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.expiry_date}
                    onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Provider</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.provider}
                  onChange={(e) => setForm({ ...form, provider: e.target.value })}
                  placeholder="Training provider name"
                />
              </div>

              <div>
                <label className="label">Certificate</label>
                <div className="flex items-center gap-3">
                  <label className="btn-secondary flex items-center gap-2 cursor-pointer text-sm">
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {uploading ? 'Uploading...' : 'Upload Certificate'}
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        if (e.target.files[0]) handleCertUpload(e.target.files[0]);
                      }}
                    />
                  </label>
                  {form.certificate_path && (
                    <a
                      href={form.certificate_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-orange-400 hover:text-orange-300 text-sm flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View uploaded
                    </a>
                  )}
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
                <button type="submit" disabled={saving || uploading} className="btn-primary flex items-center gap-2">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Add Record'}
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
            <h2 className="text-lg font-semibold text-gray-100 mb-2">Delete Training Record</h2>
            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to delete the training record for{' '}
              <span className="text-gray-100 font-medium">{deleteTarget.staff_name}</span>?
              This action cannot be undone.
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
