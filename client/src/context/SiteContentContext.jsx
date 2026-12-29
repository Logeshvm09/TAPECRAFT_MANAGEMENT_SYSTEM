import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchSiteContent } from '../services/api';

const SiteContentContext = createContext({
  sections: [],
  loading: true,
  error: '',
  reloadContent: () => {}
});

export function SiteContentProvider({ children }) {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reloadContent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchSiteContent();
      setSections(response.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load website content');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadContent();
  }, [reloadContent]);

  return (
    <SiteContentContext.Provider value={{ sections, loading, error, reloadContent }}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
