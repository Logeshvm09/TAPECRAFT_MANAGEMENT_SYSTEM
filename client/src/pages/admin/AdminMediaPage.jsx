import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StateMessage from '../../components/common/StateMessage';
import { useAuth } from '../../context/AuthContext';
import { deleteMediaFile, fetchMediaLibrary, uploadMediaFiles } from '../../services/api';

const FOLDERS = ['', 'media', 'products', 'datasheets', 'artwork'];
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export default function AdminMediaPage() {
  const { admin } = useAuth();
  const canDelete = ['super_admin', 'admin'].includes(admin?.role);

  const [folder, setFolder] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchMediaLibrary(folder);
      setFiles(res.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load media library.');
    } finally {
      setLoading(false);
    }
  }, [folder]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const handleUpload = async (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (selected.length === 0) return;

    setFeedback({ type: '', message: '' });
    for (const file of selected) {
      if (!ALLOWED_MIME.includes(file.type)) {
        setFeedback({ type: 'error', message: 'Allowed file types: JPEG, PNG, WebP, or PDF.' });
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setFeedback({ type: 'error', message: `"${file.name}" exceeds the 10 MB limit.` });
        return;
      }
    }

    setUploading(true);
    try {
      const res = await uploadMediaFiles(selected);
      setFeedback({
        type: 'success',
        message: `Uploaded ${res.data?.length || selected.length} file(s) to media library.`
      });
      await loadMedia();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Media upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback({ type: 'success', message: `Copied path: ${url}` });
    } catch {
      setFeedback({ type: 'success', message: `File path: ${url}` });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !canDelete) return;
    setDeleting(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteMediaFile(deleteTarget.folder, deleteTarget.filename);
      setFeedback({
        type: 'success',
        message: `Deleted "${deleteTarget.filename}" from ${deleteTarget.folder}.`
      });
      setDeleteTarget(null);
      await loadMedia();
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({ type: 'error', message: err.message || 'Unable to delete file.' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Media Library</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage uploaded product images, category/CMS media, PDF datasheets, and customer
            artwork with usage protection.
          </p>
        </div>

        <label className="cursor-pointer rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1366C2]">
          {uploading ? 'Uploading...' : '+ Upload Media / PDF'}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
            disabled={uploading}
            onChange={handleUpload}
            className="sr-only"
          />
        </label>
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

      {/* Folder filters */}
      <div className="flex flex-wrap gap-2">
        {FOLDERS.map((f) => {
          const active = folder === f;
          return (
            <button
              key={f || 'all'}
              type="button"
              onClick={() => setFolder(f)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                active
                  ? 'border-[#0B4F9C] bg-blue-50 text-[#0B4F9C]'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-[#0B4F9C]/50'
              }`}
            >
              {f || 'All Folders'}
            </button>
          );
        })}
      </div>

      {error ? (
        <StateMessage
          variant="error"
          title="Unable to Load Media Files"
          message={error}
          actionLabel="Retry"
          onAction={loadMedia}
        />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : files.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No Uploaded Media Found"
          message="Uploaded product images, category thumbnails, PDF datasheets, and customer artwork will appear here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {files.map((item) => {
            const inUse = Array.isArray(item.references) && item.references.length > 0;
            return (
              <div
                key={`${item.folder}/${item.filename}`}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div>
                  <div className="flex h-36 items-center justify-center border-b border-slate-100 bg-slate-50">
                    {item.kind === 'pdf' ? (
                      <div className="text-center">
                        <span className="rounded bg-rose-50 px-2.5 py-1 font-mono text-xs font-bold text-rose-700">
                          PDF DOCUMENT
                        </span>
                      </div>
                    ) : (
                      <img
                        src={item.url}
                        alt={item.filename}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>

                  <div className="space-y-2 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-[#0B4F9C]">
                        {item.folder}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {Math.max(1, Math.round((item.size || 0) / 1024))} KB
                      </span>
                    </div>
                    <p className="truncate font-mono text-[11px] text-slate-700" title={item.url}>
                      {item.filename}
                    </p>
                    {inUse ? (
                      <p className="line-clamp-2 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-800">
                        In use: {item.references.join(', ')}
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-400">No active references</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 border-t border-slate-100 bg-slate-50/70 p-3">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(item.url)}
                    className="flex-1 rounded border border-slate-300 bg-white py-1 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
                  >
                    Copy URL
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      disabled={inUse}
                      onClick={() => setDeleteTarget(item)}
                      title={inUse ? 'Cannot delete file while referenced' : 'Delete file'}
                      className="rounded border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Media File"
        message={`Permanently delete "${deleteTarget?.filename}" from /uploads/${deleteTarget?.folder}?`}
        confirmLabel="Delete File"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
