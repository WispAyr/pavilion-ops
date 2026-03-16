import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import {
  getVenues, getEventFirePlan, createEventFirePlan, updateEventFirePlan,
} from '../lib/api';

const emptyForm = {
  venue_id: '', event_name: '', event_date: '', event_type: '',
  expected_attendance: '', crowd_capacity: '', exit_capacity: '',
  temporary_equipment: '', electrical_notes: '', catering_notes: '',
  pyrotechnics: false, additional_risks: '', assessor_name: '', status: 'draft',
};

export default function EventFirePlanForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(emptyForm);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const v = await getVenues();
        setVenues(v);
        if (isEdit) {
          const plan = await getEventFirePlan(id);
          setForm({
            venue_id: plan.venue_id || '',
            event_name: plan.event_name || '',
            event_date: plan.event_date?.slice(0, 10) || '',
            event_type: plan.event_type || '',
            expected_attendance: plan.expected_attendance || '',
            crowd_capacity: plan.crowd_capacity || '',
            exit_capacity: plan.exit_capacity || '',
            temporary_equipment: plan.temporary_equipment || '',
            electrical_notes: plan.electrical_notes || '',
            catering_notes: plan.catering_notes || '',
            pyrotechnics: plan.pyrotechnics || false,
            additional_risks: plan.additional_risks || '',
            assessor_name: plan.assessor_name || '',
            status: plan.status || 'draft',
          });
        } else {
          setForm({ ...emptyForm, venue_id: v[0]?.id || '' });
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        expected_attendance: form.expected_attendance ? Number(form.expected_attendance) : null,
        crowd_capacity: form.crowd_capacity ? Number(form.crowd_capacity) : null,
      };
      if (isEdit) {
        await updateEventFirePlan(id, payload);
      } else {
        await createEventFirePlan(payload);
      }
      navigate('/events');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const set = (field, value) => setForm({ ...form, [field]: value });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/events')} className="btn-secondary p-2">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-2xl font-bold text-white">
          {isEdit ? 'Edit Event Fire Plan' : 'New Event Fire Plan'}
        </h1>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1 - Event Details */}
        <div className="card space-y-5">
          <h2 className="text-lg font-semibold text-gray-100">Event Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Venue</label>
              <select
                className="input w-full"
                value={form.venue_id}
                onChange={(e) => set('venue_id', e.target.value)}
                required
              >
                <option value="">Select venue...</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Event Name</label>
              <input
                type="text"
                className="input w-full"
                value={form.event_name}
                onChange={(e) => set('event_name', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Event Date</label>
              <input
                type="date"
                className="input w-full"
                value={form.event_date}
                onChange={(e) => set('event_date', e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Event Type</label>
              <input
                type="text"
                className="input w-full"
                value={form.event_type}
                onChange={(e) => set('event_type', e.target.value)}
                placeholder="e.g. Concert, Conference"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Expected Attendance</label>
              <input
                type="number"
                className="input w-full"
                value={form.expected_attendance}
                onChange={(e) => set('expected_attendance', e.target.value)}
              />
            </div>
            <div>
              <label className="label">Crowd Capacity</label>
              <input
                type="number"
                className="input w-full"
                value={form.crowd_capacity}
                onChange={(e) => set('crowd_capacity', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Section 2 - Safety Details */}
        <div className="card space-y-5">
          <h2 className="text-lg font-semibold text-gray-100">Safety Details</h2>

          <div>
            <label className="label">Exit Capacity</label>
            <textarea
              className="input w-full"
              rows={3}
              value={form.exit_capacity}
              onChange={(e) => set('exit_capacity', e.target.value)}
              placeholder="Describe exit capacities for each exit..."
            />
          </div>

          <div>
            <label className="label">Temporary Equipment</label>
            <textarea
              className="input w-full"
              rows={3}
              value={form.temporary_equipment}
              onChange={(e) => set('temporary_equipment', e.target.value)}
              placeholder="List any temporary fire equipment..."
            />
          </div>

          <div>
            <label className="label">Electrical Notes</label>
            <textarea
              className="input w-full"
              rows={3}
              value={form.electrical_notes}
              onChange={(e) => set('electrical_notes', e.target.value)}
            />
          </div>

          <div>
            <label className="label">Catering Notes</label>
            <textarea
              className="input w-full"
              rows={3}
              value={form.catering_notes}
              onChange={(e) => set('catering_notes', e.target.value)}
            />
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="pyrotechnics"
              checked={form.pyrotechnics}
              onChange={(e) => set('pyrotechnics', e.target.checked)}
              className="w-4 h-4 rounded border-gray-700 bg-gray-800 text-orange-500 focus:ring-orange-500"
            />
            <label htmlFor="pyrotechnics" className="text-sm text-gray-300">
              Pyrotechnics / Special Effects
            </label>
          </div>
        </div>

        {/* Section 3 - Risk & Assessment */}
        <div className="card space-y-5">
          <h2 className="text-lg font-semibold text-gray-100">Risk & Assessment</h2>

          <div>
            <label className="label">Additional Risks</label>
            <textarea
              className="input w-full"
              rows={3}
              value={form.additional_risks}
              onChange={(e) => set('additional_risks', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Assessor Name</label>
              <input
                type="text"
                className="input w-full"
                value={form.assessor_name}
                onChange={(e) => set('assessor_name', e.target.value)}
              />
            </div>
            <div>
              <label className="label">Status</label>
              <select
                className="input w-full"
                value={form.status}
                onChange={(e) => set('status', e.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="approved">Approved</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/events')} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isEdit ? 'Save Changes' : 'Create Plan'}
          </button>
        </div>
      </form>
    </div>
  );
}
