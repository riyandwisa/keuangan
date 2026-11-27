import { useCallback, useEffect, useRef, useState } from 'react';
import { api, apiMessage } from './api.js';
import { defaultSettings } from './settings.js';

export default function useSettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const counter = useRef(0);
  const reload = useCallback(async () => {
    const request = ++counter.current;
    setLoading(true); setError('');
    try {
      const data = await api.settings();
      if (request === counter.current) setSettings(data);
    } catch (failure) { if (request === counter.current) setError(apiMessage(failure)); }
    finally { if (request === counter.current) setLoading(false); }
  }, []);
  useEffect(() => { reload(); return () => { counter.current++; }; }, [reload]);
  async function save(value) {
    const data = await api.saveSettings(value);
    counter.current++;
    setSettings(data); setLoading(false); setError('');
  }
  return { settings, loading, error, reload, save };
}
