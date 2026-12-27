'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { catalog } from '@/utils/travel';

interface SavedTrips {
  saved: string[];
  toggle: (id: string) => void;
}

const SavedContext = createContext<SavedTrips | null>(null);
const storageKey = 'puri-tours:saved:v1';

export default function TravelProvider({ children }: { children: React.ReactNode }) {
  const [saved, setSaved] = useState<string[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    function load() {
      try {
        const value: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
        if (!Array.isArray(value) || !value.every(id => typeof id === 'string')) {
          throw new Error('Invalid saved trips');
        }
        setSaved(value.filter(id => catalog.packages.some(pkg => pkg.id === id)));
      } catch {
        setError('Saved trips could not be loaded. Browser storage may be unavailable.');
      }
    }
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  function toggle(id: string) {
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id];
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(next);
      setError('');
    } catch {
      setError('This trip could not be saved. Enable browser storage and try again.');
    }
  }

  return <SavedContext.Provider value={{ saved, toggle }}>
    {error && <div role="alert" className="storage-alert">{error}<button onClick={() => setError('')} aria-label="Dismiss storage error">Dismiss</button></div>}
    {children}
  </SavedContext.Provider>;
}

export function useSavedTrips() {
  const value = useContext(SavedContext);
  if (!value) throw new Error('Saved trips require TravelProvider');
  return value;
}
