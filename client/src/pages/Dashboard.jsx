import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Wrench,
  AlertTriangle,
  ClipboardList,
  GraduationCap,
  Plus,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { getDashboard } from '../lib/api';

const formatType = (t) =>
  t?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || '';

function resultBadge(result) {
  if (!result) return null;
  const lower = result.toLowerCase();
  if (['pass', 'ok', 'satisfactory'].includes(lower))
    return <span className="badge-green">{formatType(result)}</span>;
  if (['fail', 'unsatisfactory'].includes(lower))
    return <span className="badge-red">{formatType(result)}</span>;
  return <span className="badge-amber">{formatType(result)}</span>;
}

function riskBadge(level) {
  if (!level) return null;
  const lower = level.toLowerCase();
  if (lower === 'low') return <span className="badge-green">Low</span>;
  if (lower === 'medium') return <span className="badge-amber">Medium</span>;
  if (lower === 'high') return <span className="badge-red">High</span>;
  return <span className="badge-gray">{formatType(level)}</span>;
}

function statusBadge(status) {
  if (!status) return null;
  const lower = status.toLowerCase();
  if (['overdue', 'expired'].includes(lower))
    return <span className="badge-red">{formatType(status)}</span>;
  if (['review_due', 'review-due', 'expiring', 'due'].includes(lower))
    return <span className="badge-amber">{formatType(status)}</span>;
  return <span className="badge-green">{formatType(status)}</span>;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
        <span className="ml-3 text-gray-400 text-lg">Loading dashboard...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-32">
        <p className="text-gray-400">Failed to load dashboard data.</p>
      </div>
    );
  }

  const {
    equipment_total = 0,
    equipment_overdue = 0,
    open_incidents = 0,
    risk_assessments_due = 0,
    risk_assessments_total = 0,
    expiring_training = 0,
    upcoming_reviews = [],
    overdue_equipment = [],
    recent_fire_log = [],
  } = data;

  const equipmentColor =
    equipment_overdue === 0 ? 'green' : equipment_overdue <= 3 ? 'amber' : 'red';
  const incidentColor =
    open_incidents === 0 ? 'green' : open_incidents <= 2 ? 'amber' : 'red';
  const riskColor =
    risk_assessments_due === 0 ? 'green' : risk_assessments_due <= 2 ? 'amber' : 'red';
  const trainingColor =
    expiring_training === 0 ? 'green' : expiring_training <= 3 ? 'amber' : 'red';

  const colorMap = {
    green: {
      icon: 'text-green-400',
      bg: 'bg-green-900/20',
      border: 'border-green-800/50',
    },
    amber: {
      icon: 'text-amber-400',
      bg: 'bg-amber-900/20',
      border: 'border-amber-800/50',
    },
    red: {
      icon: 'text-red-400',
      bg: 'bg-red-900/20',
      border: 'border-red-800/50',
    },
  };

  const stats = [
    {
      label: 'Total Equipment',
      value: equipment_total,
      icon: Wrench,
      color: equipmentColor,
      badge:
        equipment_overdue > 0
          ? { text: `${equipment_overdue} overdue`, className: 'badge-red' }
          : null,
    },
    {
      label: 'Open Incidents',
      value: open_incidents,
      icon: AlertTriangle,
      color: incidentColor,
    },
    {
      label: 'Risk Assessments',
      value: risk_assessments_total,
      icon: ClipboardList,
      color: riskColor,
      badge:
        risk_assessments_due > 0
          ? { text: `${risk_assessments_due} due`, className: 'badge-amber' }
          : null,
    },
    {
      label: 'Expiring Training',
      value: expiring_training,
      icon: GraduationCap,
      color: trainingColor,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Dashboard</h1>
        <p className="text-gray-400 mt-1">Fire Safety & Compliance Overview</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const colors = colorMap[stat.color];
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`card flex items-start gap-4 ${colors.border}`}
            >
              <div className={`p-2 rounded-lg ${colors.bg}`}>
                <Icon className={`w-6 h-6 ${colors.icon}`} />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-gray-400">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-100">{stat.value}</p>
                {stat.badge && (
                  <span className={`mt-1 ${stat.badge.className}`}>
                    {stat.badge.text}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Second Row: Upcoming Reviews & Equipment Needing Service */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Reviews */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-100">
              Upcoming Reviews
            </h2>
            <ShieldCheck className="w-5 h-5 text-gray-500" />
          </div>
          {upcoming_reviews.length === 0 ? (
            <p className="text-gray-500 text-sm py-4 text-center">
              No reviews due in the next 30 days.
            </p>
          ) : (
            <ul className="space-y-3">
              {upcoming_reviews.map((review, i) => (
                <li
                  key={review.id || i}
                  className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-200 truncate">
                      {review.title || review.name || `Assessment #${review.id}`}
                    </p>
                    <p className="text-xs text-gray-500">
                      {review.venue_name && `${review.venue_name} - `}
                      Review by{' '}
                      {review.review_date
                        ? new Date(review.review_date).toLocaleDateString()
                        : 'N/A'}
                    </p>
                  </div>
                  {statusBadge(review.status)}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Equipment Needing Service */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-100">
              Equipment Needing Service
            </h2>
            <Wrench className="w-5 h-5 text-gray-500" />
          </div>
          {overdue_equipment.length === 0 ? (
            <p className="text-gray-500 text-sm py-4 text-center">
              All equipment is up to date.
            </p>
          ) : (
            <ul className="space-y-3">
              {overdue_equipment.map((item, i) => (
                <li
                  key={item.id || i}
                  className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-200 truncate">
                      {item.name || formatType(item.type)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {item.location && `${item.location} - `}
                      Due:{' '}
                      {item.next_service_date
                        ? new Date(item.next_service_date).toLocaleDateString()
                        : 'N/A'}
                    </p>
                  </div>
                  <span className="badge-red">Overdue</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Third Row: Recent Fire Log */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-100">Recent Fire Log</h2>
          <ClipboardList className="w-5 h-5 text-gray-500" />
        </div>
        {recent_fire_log.length === 0 ? (
          <p className="text-gray-500 text-sm py-4 text-center">
            No fire log entries yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400">
                  <th className="text-left py-2 pr-4 font-medium">Date</th>
                  <th className="text-left py-2 pr-4 font-medium">Type</th>
                  <th className="text-left py-2 pr-4 font-medium">Performed By</th>
                  <th className="text-left py-2 font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {recent_fire_log.map((entry, i) => (
                  <tr
                    key={entry.id || i}
                    className="border-b border-gray-800/50 last:border-0"
                  >
                    <td className="py-2 pr-4 text-gray-300">
                      {entry.date
                        ? new Date(entry.date).toLocaleDateString()
                        : 'N/A'}
                    </td>
                    <td className="py-2 pr-4 text-gray-300">
                      {formatType(entry.type)}
                    </td>
                    <td className="py-2 pr-4 text-gray-300">
                      {entry.performed_by || '-'}
                    </td>
                    <td className="py-2">{resultBadge(entry.result)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-100 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <button
            className="btn-primary flex items-center gap-2"
            onClick={() => navigate('/fire-log')}
          >
            <Plus className="w-4 h-4" />
            Log Weekly Test
          </button>
          <button
            className="btn-secondary flex items-center gap-2"
            onClick={() => navigate('/incidents')}
          >
            <AlertTriangle className="w-4 h-4" />
            Report Incident
          </button>
          <button
            className="btn-secondary flex items-center gap-2"
            onClick={() => navigate('/equipment')}
          >
            <ArrowRight className="w-4 h-4" />
            View Equipment
          </button>
        </div>
      </div>
    </div>
  );
}
