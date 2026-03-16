import { useState, useEffect } from 'react';
import {
  ClipboardList, Plus, Pencil, Trash2, X, Download, Loader2, Search,
  Bell, Lightbulb, FlameKindling, Users, CircleCheck, CircleAlert, Circle,
} from 'lucide-react';
import {
  getFireLog, createFireLogEntry, updateFireLogEntry, deleteFireLogEntry,
  getFireLogSchedule, getVenues,
} from '../lib/api';

const formatType = (t) =>
  t?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || '';

const LOG_TYPES = [
  'alarm_test', 'emergency_lighting_test', 'extinguisher_check',
  'fire_drill', 'fire_door_check', 'other',
];

const RESULTS = ['pass', 'fail', 'attention', 'na'];

const resultBadge = {
  pass: 'badge-green',
  fail: 'badge-red',
  attention: 'badge-amber',
  na: 'badge-gray',
};

const scheduleColors = {
  overdue: 'badge-red',
  due: 'badge-amber',
  done: 'badge-green',
};

const quickAddButtons = [
  { label: 'Weekly Alarm Test', type: 'alarm_test', icon: Bell },
  { label: 'Emergency Lighting Test', type: 'emergency_lighting_test', icon: Lightbulb },
  { label: 'Extinguisher Check', type: 'extinguisher_check', icon: FlameKindling },
  { label: 'Fire Drill', type: 'fire_drill', icon: Users },
];

const emptyForm = {
  venue_id: '', type: '', date: '', time: '', performed_by: '',
  result: 'pass', notes: '', defects: '',
};

function getToken() {
  return localStorage.getItem('pavilion_token');
}

export default function FireLog() {
  const [entries, setEntries] = useState([]);
  const [venues, setVenues] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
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
      if (filterType) params.type = filterType;
      if (filterDateFrom) params.date_from = filterDateFrom;
      if (filterDateTo) params.date_to = filterDateTo;
      const [log, sched, v] = await Promise.all([
        getFireLog(params),
        getFireLogSchedule(),
        getVenues(),
      ]);
      setEntries(log);
      setSchedule(Array.isArray(sched) ? sched : []);
      setVenues(v);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filterType, filterDateFrom, filterDateTo]);

  const today = () => new Date().toISOString().slice(0, 10);
  const now = () => new Date().toTimeString().slice(0, 5);

  const openAdd = (presetType = '') => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      venue_id: venues[0]?.id || '',
      type: presetType,
      date: today(),
      time: now(),
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (entry) => {
    setEditingId(entry.id);
    setForm({
      venue_id: entry.venue_id || '',
      type: entry.type || '',
      date: entry.date?.slice(0, 10) || '',
      time: entry.time?.slice(0, 5) || '',
      performed_by: entry.performed_by || '',
      result: entry.result || 'pass',
      notes: entry.notes || '',
      defects: entry.defects || '',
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
        await updateFireLogEntry(editingId, form);
      } else {
        await createFireLogEntry(form);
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
      await deleteFireLogEntry(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const exportUrl = `/api/fire-log/export?token=${encodeURIComponent(getToken() || '')}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ClipboardList className="w-7 h-7 text-orange-400" />
          <h1 className="text-2xl font-bold text-gray-100">Fire Log Book</h1>
        </div>
        <div className="flex items-center gap-3">
          <a
            href={exportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Export CSV
          </a>
          <button onClick={() => openAdd()} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Entry
          </button>
        </div>
      </div>

      {/* Quick Add */}
      <div className="card">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Quick Add
        </h2>
        <div className="flex flex-wrap gap-3">
          {quickAddButtons.map((btn) => (
            <button
              key={btn.type}
              onClick={() => openAdd(btn.type)}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <btn.icon className="w-4 h-4" />
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Schedule */}
      {schedule.length > 0 && (
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
            This Week's Schedule
          </h2>
          <div className="flex flex-wrap gap-3">
            {schedule.map((item, i) => {
              const status = item.status || 'due';
              const Icon = status === 'done' ? CircleCheck : status === 'overdue' ? CircleAlert : Circle;
              return (
                <span
                  key={i}
                  className={`${scheduleColors[status] || 'badge-amber'} inline-flex items-center gap-1.5 text-xs`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {formatType(item.type)}
                  {item.due_date && <span className="opacity-70">({item.due_date})</span>}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card flex flex-wrap items-center gap-4">
        <select
          className="input w-52"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="">All Types</option>
          {LOG_TYPES.map((t) => (
            <option key={t} value={t}>{formatType(t)}</option>
          ))}
        </select>
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <span>From</span>
          <input
            type="date"
            className="input"
            value={filterDateFrom}
            onChange={(e) => setFilterDateFrom(e.target.value)}
          />
          <span>To</span>
          <input
            type="date"
            className="input"
            value={filterDateTo}
            onChange={(e) => setFilterDateTo(e.target.value)}
          />
        </div>
        {(filterType || filterDateFrom || filterDateTo) && (
          <button
            onClick={() => { setFilterType(''); setFilterDateFrom(''); setFilterDateTo(''); }}
            className="text-gray-500 hover:text-gray-300 text-sm underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Error */}
      {error && !modalOpen && !deleteTarget && (
        <div className="bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Entries Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
        </div>
      ) : entries.length === 0 ? (
        <div className="card text-center py-12">
          <Search className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-lg">No log entries found</p>
          <p className="text-gray-500 text-sm mt-1">Use the quick-add buttons above or add a new entry.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Performed By</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="px-4 py-2 pr-4 text-gray-300 whitespace-nowrap">
                    {entry.date?.slice(0, 10)}
                  </td>
                  <td className="px-4 py-2 pr-4 text-gray-300 whitespace-nowrap">
                    {entry.time?.slice(0, 5) || '\u2014'}
                  </td>
                  <td className="px-4 py-2 pr-4 text-gray-100 font-medium whitespace-nowrap">
                    {formatType(entry.type)}
                  </td>
                  <td className="px-4 py-2 pr-4 text-gray-300">
                    {entry.performed_by || '\u2014'}
                  </td>
                  <td className="px-4 py-2 pr-4">
                    <span className={resultBadge[entry.result] || 'badge-gray'}>
                      {formatType(entry.result)}
                    </span>
                  </td>
                  <td className="px-4 py-2 pr-4 text-gray-300 max-w-xs truncate">
                    {entry.notes || '\u2014'}
                    {entry.defects && (
                      <span className="block text-red-400 text-xs mt-0.5 truncate">
                        Defects: {entry.defects}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <button onClick={() => openEdit(entry)} className="btn-secondary p-1.5 mr-1" title="Edit">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteTarget(entry)} className="btn-danger p-1.5" title="Delete">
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
              <h2 className="text-lg font-semibold text-gray-100">
                {editingId ? 'Edit Log Entry' : 'Add Log Entry'}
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
                    {LOG_TYPES.map((t) => (
                      <option key={t} value={t}>{formatType(t)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Result</label>
                  <select
                    className="input w-full"
                    value={form.result}
                    onChange={(e) => setForm({ ...form, result: e.target.value })}
                  >
                    {RESULTS.map((r) => (
                      <option key={r} value={r}>{formatType(r)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Date</label>
                  <input
                    type="date"
                    className="input w-full"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label">Time</label>
                  <input
                    type="time"
                    className="input w-full"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Performed By</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.performed_by}
                  onChange={(e) => setForm({ ...form, performed_by: e.target.value })}
                  placeholder="Name of person"
                />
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

              <div>
                <label className="label">Defects</label>
                <textarea
                  className="input w-full"
                  rows={2}
                  value={form.defects}
                  onChange={(e) => setForm({ ...form, defects: e.target.value })}
                  placeholder="Record any defects found..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Add Entry'}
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
            <h2 className="text-lg font-semibold text-gray-100 mb-2">Delete Log Entry</h2>
            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to delete the{' '}
              <span className="text-gray-100 font-medium">{formatType(deleteTarget.type)}</span>
              {' '}entry from {deleteTarget.date?.slice(0, 10)}? This action cannot be undone.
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
