import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StateMessage from '../../components/common/StateMessage';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  deleteSampleRequest,
  fetchAdminSamples,
  updateSampleRequest
} from '../../services/api';

const SAMPLE_STATUS_OPTIONS = [
  { key: 'pending', label: 'Pending', tone: 'warning' },
  { key: 'approved', label: 'Approved', tone: 'info' },
  { key: 'rejected', label: 'Rejected', tone: 'danger' },
  { key: 'dispatched', label: 'Dispatched', tone: 'info' },
  { key: 'delivered', label: 'Delivered', tone: 'success' }
];

export default function AdminSamplesPage() {
  const { admin } = useAuth();
  const canManage = ['super_admin', 'admin'].includes(admin?.role);

  const [samples, setSamples] = useState([]);
  const [countsByStatus, setCountsByStatus] = useState({});
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('pending');
  const [trackingInfo, setTrackingInfo] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadSamples = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminSamples({
        status: statusFilter,
        search: debouncedSearch,
        limit: 50
      });
      setSamples(res.data || []);
      setCountsByStatus(res.countsByStatus || {});
    } catch (err) {
      setError(err.message || 'Unable to load sample requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch]);

  useEffect(() => {
    loadSamples();
  }, [loadSamples]);

  const openDetail = (item) => {
    setSelected(item);
    setEditStatus(item.status || 'pending');
    setTrackingInfo(item.trackingInfo || '');
    setAdminNotes(item.adminNotes || '');
    setStatusNote('');
    setFeedback({ type: '', message: '' });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!selected || !canManage) return;
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      const res = await updateSampleRequest(selected._id, {
        status: editStatus,
        trackingInfo,
        adminNotes,
        ...(statusNote.trim() ? { statusNote: statusNote.trim() } : {})
      });
      setSelected(res.data);
      setStatusNote('');
      setFeedback({
        type: 'success',
        message: `Updated sample request for "${res.data.companyName}" to "${res.data.status}".`
      });
      await loadSamples();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update sample request.' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !canManage) return;
    setDeleting(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteSampleRequest(deleteTarget._id);
      if (selected?._id === deleteTarget._id) setSelected(null);
      setFeedback({
        type: 'success',
        message: `Deleted sample request from "${deleteTarget.companyName}".`
      });
      setDeleteTarget(null);
      await loadSamples();
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({ type: 'error', message: err.message || 'Failed to delete sample request.' });
    } finally {
      setDeleting(false);
    }
  };

  const totalCount = Object.values(countsByStatus).reduce((sum, n) => sum + n, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sample Request Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Approve or reject customer sample requests, record courier tracking, and track delivery.
        </p>
      </div>

      {!canManage && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          Read-only view ({admin?.role}). Sample approval/dispatch updates require{' '}
          <code>admin</code> or <code>super_admin</code> role.
        </div>
      )}

      {feedback.message && (
        <div
          role="alert"
          className={`rounded-xl border p-3.5 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Filter pills & search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('')}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              !statusFilter
                ? 'border-[#0B4F9C] bg-blue-50 text-[#0B4F9C]'
                : 'border-slate-300 bg-white text-slate-700 hover:border-[#0B4F9C]/50'
            }`}
          >
            All ({totalCount})
          </button>
          {SAMPLE_STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setStatusFilter(opt.key)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                statusFilter === opt.key
                  ? 'border-[#0B4F9C] bg-blue-50 text-[#0B4F9C]'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#0B4F9C]/50'
              }`}
            >
              {opt.label} ({countsByStatus[opt.key] ?? 0})
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search company, customer, email..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:w-72"
        />
      </div>

      {error ? (
        <StateMessage
          variant="error"
          title="Unable to Load Sample Requests"
          message={error}
          actionLabel="Retry"
          onAction={loadSamples}
        />
      ) : loading ? (
        <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : samples.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No Sample Requests Found"
          message="No customer sample requests match the selected filter."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div
            className={`overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs ${
              selected ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5">Company / Contact</th>
                  <th className="px-4 py-3.5">Requested Sample</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {samples.map((item) => {
                  const meta = SAMPLE_STATUS_OPTIONS.find((s) => s.key === item.status);
                  const isSelected = selected?._id === item._id;
                  return (
                    <tr
                      key={item._id}
                      className={isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/80'}
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">{item.companyName}</p>
                        <p className="text-xs text-slate-500">
                          {item.customerName} &middot; {item.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        <p className="font-medium">
                          {item.product?.name || item.productLabel || 'General Tape Sample'}
                        </p>
                        <p className="text-slate-500">
                          Qty: {item.sampleQuantity}
                          {item.tapeSize ? ` (${item.tapeSize})` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          tone={meta?.tone || 'neutral'}
                          label={meta?.label || item.status}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => openDetail(item)}
                            className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:bg-blue-100"
                          >
                            Inspect
                          </button>
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {selected && (
            <aside className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {selected.companyName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Requested {new Date(selected.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>

              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="text-slate-500">Contact</dt>
                  <dd className="font-medium text-slate-900">
                    {selected.customerName} &middot; {selected.email} &middot; {selected.phone}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Delivery Address</dt>
                  <dd className="mt-0.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-slate-800">
                    {selected.deliveryAddress?.line1}
                    {selected.deliveryAddress?.city ? `, ${selected.deliveryAddress.city}` : ''}
                    {selected.deliveryAddress?.state ? `, ${selected.deliveryAddress.state}` : ''}
                    {selected.deliveryAddress?.postalCode
                      ? ` - ${selected.deliveryAddress.postalCode}`
                      : ''}
                    {selected.deliveryAddress?.country ? `, ${selected.deliveryAddress.country}` : ''}
                  </dd>
                </div>
                {selected.additionalRequirements && (
                  <div>
                    <dt className="text-slate-500">Additional Requirements</dt>
                    <dd className="mt-0.5 whitespace-pre-line rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-slate-800">
                      {selected.additionalRequirements}
                    </dd>
                  </div>
                )}
              </dl>

              {Array.isArray(selected.statusHistory) && selected.statusHistory.length > 0 && (
                <div className="border-t border-slate-200 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Status History
                  </h3>
                  <ul className="mt-2 space-y-2 text-xs">
                    {selected.statusHistory.map((entry, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold uppercase text-slate-800">
                            {entry.status}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(entry.changedAt).toLocaleString()}
                          </span>
                        </div>
                        {entry.note && <p className="mt-0.5 text-slate-600">{entry.note}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {canManage && (
                <form onSubmit={handleSave} className="space-y-3 border-t border-slate-200 pt-4">
                  <div>
                    <label htmlFor="sample-status" className="block text-xs font-medium text-slate-700">
                      Sample Dispatch Status
                    </label>
                    <select
                      id="sample-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    >
                      {SAMPLE_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="sample-tracking" className="block text-xs font-medium text-slate-700">
                      Courier / Tracking Info
                    </label>
                    <input
                      id="sample-tracking"
                      type="text"
                      value={trackingInfo}
                      onChange={(e) => setTrackingInfo(e.target.value)}
                      placeholder="e.g. Professional Courier AWB #..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="sample-statusNote" className="block text-xs font-medium text-slate-700">
                      Status History Note <span className="text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="sample-statusNote"
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Optional note added to status timeline"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="sample-notes" className="block text-xs font-medium text-slate-700">
                      Internal Admin Notes
                    </label>
                    <textarea
                      id="sample-notes"
                      rows={2}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1366C2] disabled:opacity-50"
                  >
                    {saving ? 'Saving Update...' : 'Save Sample Status'}
                  </button>
                </form>
              )}
            </aside>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Sample Request"
        message={`Are you sure you want to delete the sample request from "${deleteTarget?.companyName}"?`}
        confirmLabel="Delete Sample"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
