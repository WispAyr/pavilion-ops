import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame, Plus, Trash2, FileText, Loader2, Filter, Calendar,
} from 'lucide-react';
import { getEventFirePlans, deleteEventFirePlan } from '../lib/api';

const formatType = (t) =>
  t?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || '';

const statusBadge = {
  draft: 'badge-gray',
  approved: 'badge-green',
  archived: 'badge-amber',
};

export default function EventFirePlans() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filterStatus) params.status = filterStatus;
      const data = await getEventFirePlans(params);
      setPlans(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filterStatus]);

  const openPdf = (id) => {
    const token = localStorage.getItem('pavilion_token');
    window.open(`/api/event-fire-plans/${id}/pdf?token=${token}`, '_blank');
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteEventFirePlan(deleteTarget.id);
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
          <Flame className="w-7 h-7 text-orange-400" />
          <h1 className="text-2xl font-bold text-white">Event Fire Plans</h1>
        </div>
        <button
          onClick={() => navigate('/events/new')}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> New Event Plan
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
          <option value="draft">Draft</option>
          <option value="approved">Approved</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {error && (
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
          <Calendar className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-lg">No event fire plans found</p>
          <p className="text-gray-500 text-sm mt-1">Create your first event fire plan to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="card hover:border-gray-700 transition-colors cursor-pointer"
              onClick={() => navigate(`/events/${plan.id}`)}
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-lg font-semibold text-white truncate flex-1">
                  {plan.event_name}
                </h3>
                <span className={`${statusBadge[plan.status] || 'badge-gray'} text-xs px-2 py-0.5 rounded ml-2 flex-shrink-0`}>
                  {formatType(plan.status)}
                </span>
              </div>

              <div className="space-y-1 text-sm text-gray-400">
                {plan.event_date && (
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    {plan.event_date.slice(0, 10)}
                  </p>
                )}
                {plan.event_type && <p><span className="text-gray-500">Type:</span> {formatType(plan.event_type)}</p>}
                {plan.expected_attendance && (
                  <p><span className="text-gray-500">Attendance:</span> {plan.expected_attendance}</p>
                )}
                {plan.assessor_name && (
                  <p><span className="text-gray-500">Assessor:</span> {plan.assessor_name}</p>
                )}
              </div>

              <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-800">
                <button
                  onClick={(e) => { e.stopPropagation(); openPdf(plan.id); }}
                  className="btn-secondary flex items-center gap-1.5 text-sm"
                >
                  <FileText className="w-4 h-4" /> PDF
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setDeleteTarget(plan); }}
                  className="btn-danger flex items-center gap-1.5 text-sm"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-lg mx-auto mt-20">
            <h2 className="text-lg font-semibold text-white mb-2">Delete Event Fire Plan</h2>
            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to delete{' '}
              <span className="text-white font-medium">{deleteTarget.event_name}</span>?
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
