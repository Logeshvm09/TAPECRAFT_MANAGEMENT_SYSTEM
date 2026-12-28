import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StateMessage from '../../components/common/StateMessage';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminUsers,
  updateAdminUser
} from '../../services/api';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'admin',
  isActive: true
};

export default function AdminUsersPage() {
  const { admin: currentAdmin } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminUsers();
      setUsers(res.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load admin users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreate = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setForm({
      name: user.name || '',
      email: user.email || '',
      password: '',
      role: user.role || 'admin',
      isActive: Boolean(user.isActive)
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setFeedback({ type: '', message: '' });

    if (form.name.trim().length < 2) {
      setFormError('Name must be at least 2 characters.');
      return;
    }
    if (!form.email.trim()) {
      setFormError('Valid email is required.');
      return;
    }
    if (!editingUser && !form.password) {
      setFormError('Initial strong password is required.');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          isActive: Boolean(form.isActive),
          ...(form.password ? { newPassword: form.password } : {})
        };
        await updateAdminUser(editingUser.id, payload);
        setFeedback({ type: 'success', message: `Updated admin user "${payload.email}".` });
      } else {
        await createAdminUser({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          isActive: Boolean(form.isActive)
        });
        setFeedback({ type: 'success', message: `Created admin user "${form.email.trim()}".` });
      }
      setFormOpen(false);
      await loadUsers();
    } catch (err) {
      setFormError(err.message || 'Unable to save admin user.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteAdminUser(deleteTarget.id);
      setFeedback({ type: 'success', message: `Deleted user "${deleteTarget.email}".` });
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({ type: 'error', message: err.message || 'Unable to delete admin user.' });
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:ring-2 focus:ring-blue-100 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin User &amp; Role Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage <code>super_admin</code>, <code>admin</code>, and <code>editor</code> accounts.
            Protected against deleting the last active super administrator.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1366C2]"
        >
          + Add Admin User
        </button>
      </div>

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

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              {editingUser ? `Edit User: ${editingUser.email}` : 'Create Admin Account'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="user-name" className="block text-xs font-semibold text-slate-700">
                Full Name *
              </label>
              <input
                id="user-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="user-email" className="block text-xs font-semibold text-slate-700">
                Email Address *
              </label>
              <input
                id="user-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="user-role" className="block text-xs font-semibold text-slate-700">
                Role Permission *
              </label>
              <select
                id="user-role"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                className={inputClass}
              >
                <option value="super_admin">super_admin (Full access + user management)</option>
                <option value="admin">admin (Operations, workflow updates &amp; deletes)</option>
                <option value="editor">editor (Products, categories, CMS &amp; media uploads)</option>
              </select>
            </div>

            <div>
              <label htmlFor="user-password" className="block text-xs font-semibold text-slate-700">
                {editingUser ? 'New Password (leave blank to keep current)' : 'Strong Password *'}
              </label>
              <input
                id="user-password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Min 10 chars, upper, lower, digit, symbol"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[#0B4F9C]"
              />
              Account Active
            </label>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0B4F9C] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1366C2] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
            </button>
          </div>
        </form>
      )}

      {error ? (
        <StateMessage
          variant="error"
          title="Unable to Load Admin Users"
          message={error}
          actionLabel="Retry"
          onAction={loadUsers}
        />
      ) : loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Administrator</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Last Login</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {users.map((u) => {
                const isSelf = u.id === currentAdmin?.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {u.name}{' '}
                        {isSelf && (
                          <span className="ml-1 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#0B4F9C]">
                            You
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge
                        tone={u.role === 'super_admin' ? 'info' : 'neutral'}
                        label={u.role}
                      />
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge
                        tone={u.isActive ? 'success' : 'danger'}
                        label={u.isActive ? 'Active' : 'Disabled'}
                      />
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500">
                      {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:bg-blue-100"
                        >
                          Edit
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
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
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Admin Account"
        message={`Are you sure you want to delete "${deleteTarget?.email}"?`}
        confirmLabel="Delete Account"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
