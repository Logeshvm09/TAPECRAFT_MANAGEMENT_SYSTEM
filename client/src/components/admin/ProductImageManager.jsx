import { useState } from 'react';
import { deleteUploadedImage, uploadProductImages } from '../../services/api';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const LOCAL_UPLOAD_PREFIX = '/uploads/products/';

/**
 * Product image upload, preview, alt-text editor, and deletion manager.
 */
export default function ProductImageManager({ images, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileChange = async (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = '';
    if (selectedFiles.length === 0) return;

    setUploadError('');

    for (const file of selectedFiles) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setUploadError(`Unsupported file "${file.name}". Only JPEG, PNG, and WebP are allowed.`);
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setUploadError(`File "${file.name}" exceeds the 5 MB limit.`);
        return;
      }
    }

    setUploading(true);
    try {
      const res = await uploadProductImages(selectedFiles);
      const uploadedItems = (res.data || []).map((item) => ({
        url: item.url,
        alt: item.alt || ''
      }));
      onChange([...(images || []), ...uploadedItems]);
    } catch (err) {
      setUploadError(err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleAltChange = (index, altValue) => {
    const updated = images.map((img, idx) => (idx === index ? { ...img, alt: altValue } : img));
    onChange(updated);
  };

  const handleRemoveImage = async (index) => {
    const target = images[index];
    setUploadError('');

    if (target?.url?.startsWith(LOCAL_UPLOAD_PREFIX)) {
      const filename = target.url.slice(LOCAL_UPLOAD_PREFIX.length);
      try {
        await deleteUploadedImage(filename);
      } catch (err) {
        // If file was already removed from disk (404), still remove reference cleanly
        if (err.status !== 404) {
          setUploadError(err.message || 'Unable to delete image file from server.');
          return;
        }
      }
    }

    onChange(images.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            Product Images
          </p>
          <p className="text-[11px] text-slate-500">
            JPEG, PNG, or WebP &middot; max 5 MB per file &middot; multiple images supported
          </p>
        </div>

        <label className="cursor-pointer rounded-lg border border-[#0B4F9C]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4F9C] shadow-xs transition hover:bg-blue-50 focus-within:ring-2 focus-within:ring-[#0B4F9C]/30">
          {uploading ? 'Uploading...' : '+ Upload Images'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={uploading}
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      </div>

      {uploadError && (
        <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-200">
          {uploadError}
        </div>
      )}

      {(!images || images.length === 0) ? (
        <p className="text-xs text-slate-500">No images uploaded yet (3D preview remains available).</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className="space-y-2 rounded-lg border border-slate-200 bg-white p-2.5 shadow-xs"
            >
              <div className="relative h-28 overflow-hidden rounded-md bg-slate-100">
                <img
                  src={img.url}
                  alt={img.alt || `Product image ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <input
                type="text"
                value={img.alt || ''}
                onChange={(e) => handleAltChange(idx, e.target.value)}
                placeholder="Image alt text"
                className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => handleRemoveImage(idx)}
                className="w-full rounded border border-rose-200 bg-rose-50 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                Remove Image
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
