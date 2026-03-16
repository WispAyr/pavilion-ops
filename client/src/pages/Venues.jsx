import { useState, useEffect } from 'react';
import {
  Building2, Plus, Pencil, Trash2, X, Loader2, Search, Users,
} from 'lucide-react';
import {
  getVenues, createVenue, updateVenue, deleteVenue,
} from '../lib/api';

const emptyForm = {
  name: '', address: '', postcode: '', building_type: '',
  max_occupancy: '', responsible_person: '', notes: '',
};

export default function Venues() {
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
      const data = await getVenues();
      setVenues(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (venue) => {
    setEditingId(venue.id);
    setForm({
      name: venue.name || '',
      address: venue.address || '',
      postcode: venue.postcode || '',
      building_type: venue.building_type || '',
      max_occupancy: venue.max_occupancy || '',
      responsible_person: venue.responsible_person || '',
      notes: venue.notes || '',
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
        max_occupancy: form.max_occupancy ? Number(form.max_occupancy) : null,
      };
      if (editingId) {
        await updateVenue(editingId, payload);
      } else {
        await createVenue(payload);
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
      await deleteVenue(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Building2 className="w-7 h-7 text-orange-400" />
          <h1 className="text-2xl font-bold text-gray-100">Venues</h1>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Venue
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
        </div>
      ) : venues.length === 0 ? (
        <div className="card p-12 text-center">
          <Search className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-lg">No venues found</p>
          <p className="text-gray-500 text-sm mt-1">Add your first venue to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {venues.map((venue) => (
            <div key={venue.id} className="card flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <h2 className="text-lg font-semibold text-gray-100 truncate pr-2">
                    {venue.name}
                  </h2>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => openEdit(venue)} className="btn-secondary p-1.5" title="Edit">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteTarget(venue)} className="btn-danger p-1.5" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-sm">
                  {venue.address && (
                    <p className="text-gray-300">{venue.address}</p>
                  )}
                  {venue.postcode && (
                    <p className="text-gray-400 font-mono text-xs">{venue.postcode}</p>
                  )}
                  {venue.building_type && (
                    <p className="text-gray-400">
                      <span className="text-gray-500">Type:</span>{' '}
                      {venue.building_type}
                    </p>
                  )}
                  {venue.responsible_person && (
                    <p className="text-gray-400">
                      <span className="text-gray-500">Responsible:</span>{' '}
                      {venue.responsible_person}
                    </p>
                  )}
                </div>
              </div>

              {venue.max_occupancy && (
                <div className="mt-4 pt-3 border-t border-gray-800 flex items-center gap-2 text-gray-400 text-sm">
                  <Users className="w-4 h-4" />
                  <span>Max occupancy: <span className="text-gray-200 font-medium">{venue.max_occupancy}</span></span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 m-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? 'Edit Venue' : 'Add Venue'}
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
                <label className="label">Name</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Main Pavilion"
                  required
                />
              </div>

              <div>
                <label className="label">Address</label>
                <input
                  type="text"
                  className="input w-full"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="e.g. 123 High Street"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Postcode</label>
                  <input
                    type="text"
                    className="input w-full"
                    value={form.postcode}
                    onChange={(e) => setForm({ ...form, postcode: e.target.value })}
                    placeholder="e.g. SW1A 1AA"
                  />
                </div>
                <div>
                  <label className="label">Building Type</label>
                  <input
                    type="text"
                    className="input w-full"
                    value={form.building_type}
                    onChange={(e) => setForm({ ...form, building_type: e.target.value })}
                    placeholder="e.g. Community Hall"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Max Occupancy</label>
                  <input
                    type="number"
                    className="input w-full"
                    value={form.max_occupancy}
                    onChange={(e) => setForm({ ...form, max_occupancy: e.target.value })}
                    placeholder="e.g. 200"
                    min="0"
                  />
                </div>
                <div>
                  <label className="label">Responsible Person</label>
                  <input
                    type="text"
                    className="input w-full"
                    value={form.responsible_person}
                    onChange={(e) => setForm({ ...form, responsible_person: e.target.value })}
                    placeholder="e.g. John Smith"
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
                  placeholder="Additional notes..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Save Changes' : 'Add Venue'}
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
            <h2 className="text-lg font-semibold text-white mb-2">Delete Venue</h2>
            <p className="text-gray-400 text-sm mb-6">
              Are you sure you want to delete{' '}
              <span className="text-white font-medium">{deleteTarget.name}</span>?
              This will also affect any associated equipment and records. This action cannot be undone.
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
