import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileText, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { getRiskAssessments, deleteRiskAssessment } from '../lib/api';

const formatType = (t) => t?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || '';

const statusColors = {
  draft: 'bg-gray-700 text-gray-300',
  approved: 'bg-green-900/50 text-green-400',
  'review-due': 'bg-amber-900/50 text-amber-400',
  expired: 'bg-red-900/50 text-red-400',
};

const riskColors = {
  low: 'bg-green-900/50 text-green-400',
  medium: 'bg-amber-900/50 text-amber-400',
  high: 'bg-red-900/50 text-red-400',
  unacceptable: 'bg-red-900/50 text-red-400',
};

export default function RiskAssessments() {
  const navigate = useNavigate();
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const data = await getRiskAssessments();
      setAssessments(data);
    } catch (err) {
      setError(err.message || 'Failed to load risk assessments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteRiskAssessment(deleteId);
      setDeleteId(null);
      load();
    } catch (err) {
      setError(err.message || 'Failed to delete assessment');
      setDeleteId(null);
    }
  };

  const openPdf = (id) => {
    const token = localStorage.getItem('pavilion_token');
    window.open(`/api/risk-assessments/${id}/pdf?token=${token}`, '_blank');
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-100">Fire Risk Assessments</h1>
        <button onClick={() => navigate('/risk-assessments/new')} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          New Assessment
        </button>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {assessments.length === 0 ? (
        <div className="card text-center py-12">
          <AlertTriangle className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No risk assessments found.</p>
          <button onClick={() => navigate('/risk-assessments/new')} className="btn-primary mt-4">
            Create First Assessment
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {assessments.map((a) => (
            <div
              key={a.id}
              className="card hover:border-gray-700 transition-colors cursor-pointer"
              onClick={() => navigate(`/risk-assessments/${a.id}`)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-gray-100 truncate">
                    {a.venue_name || 'Unknown Venue'}
                  </h3>
                  <p className="text-sm text-gray-400 mt-1">
                    Assessor: {a.assessor_name || '—'}
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 text-sm text-gray-500">
                    <span>Assessment: {a.assessment_date || '—'}</span>
                    <span>Review: {a.review_date || '—'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {a.overall_risk && (
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${riskColors[a.overall_risk] || 'bg-gray-700 text-gray-300'}`}>
                      {formatType(a.overall_risk)}
                    </span>
                  )}
                  {a.status && (
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[a.status] || 'bg-gray-700 text-gray-300'}`}>
                      {formatType(a.status)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-800">
                <button
                  onClick={(e) => { e.stopPropagation(); openPdf(a.id); }}
                  className="btn-secondary flex items-center gap-1.5 text-sm"
                >
                  <FileText className="w-4 h-4" />
                  PDF
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setDeleteId(a.id); }}
                  className="btn-danger flex items-center gap-1.5 text-sm"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/60 flex items-start justify-center z-50" onClick={() => setDeleteId(null)}>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 max-w-lg mx-auto mt-20" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-gray-100 mb-2">Delete Assessment</h2>
            <p className="text-gray-400 mb-6">
              Are you sure you want to delete this risk assessment? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleDelete} className="btn-danger">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
