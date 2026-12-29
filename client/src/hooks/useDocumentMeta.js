import { useEffect } from 'react';

const DEFAULT_DESCRIPTION =
  'Bluemoon Tapes — B2B manufacturer of BOPP, self-adhesive, colour, masking, kraft paper, and custom-printed packaging tapes in Vellakoil, Tirupur.';

/**
 * Sets document title and meta description cleanly per public route.
 * @param {string} title
 * @param {string} [description]
 */
export default function useDocumentMeta(title, description = DEFAULT_DESCRIPTION) {
  useEffect(() => {
    document.title = title ? `${title} | Bluemoon Tapes` : 'Bluemoon Tapes | B2B Adhesive & Packaging Solutions';

    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', description || DEFAULT_DESCRIPTION);
  }, [title, description]);
}
