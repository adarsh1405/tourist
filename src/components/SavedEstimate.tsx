'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import type { BookingSelection } from '@/types/booking';
import { draftKey, loadDraft } from '@/utils/booking-draft';
import { PricingCalculator } from '@/utils/pricing-calculator';
import { catalog, formatPrice, pricing } from '@/utils/travel';

const calculator = new PricingCalculator(pricing);

export default function SavedEstimate() {
  const [draft, setDraft] = useState<BookingSelection | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    function load() {
      try {
        setDraft(loadDraft());
        setError('');
      } catch (reason) {
        setDraft(null);
        setError(reason instanceof Error ? reason.message : 'The saved estimate could not be loaded.');
      }
    }
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  function remove() {
    try {
      localStorage.removeItem(draftKey);
      setDraft(null);
      setError('');
    } catch {
      setError('Your estimate could not be removed. Enable browser storage and try again.');
    }
  }

  if (!draft && !error) return null;
  const removeButton = <button className="text-link" onClick={remove}><Trash2 size={14} />Remove estimate</button>;
  if (!draft) return <section className="saved-estimate" aria-label="Saved trip estimate">
    <div><span className="eyebrow">YOUR SAVED ESTIMATE</span><p role="alert" className="notice error">{error}</p></div>
    <div className="saved-estimate-actions"><Link className="button" href="/plan">Plan a new trip <ArrowUpRight size={16} /></Link>{removeButton}</div>
  </section>;

  const travellers = draft.numberOfPeople + draft.numberOfChildren;
  const titles = catalog.packages.filter(trip => draft.selectedPackages.includes(trip.id)).map(trip => trip.title);
  return <section className="saved-estimate" aria-label="Saved trip estimate">
    <div>
      <span className="eyebrow">YOUR SAVED ESTIMATE</span><h2>{titles.join(' + ')}</h2>
      <p>{draft.startDate} · {travellers} {travellers === 1 ? 'traveller' : 'travellers'} · <strong>{formatPrice(calculator.calculatePrice(draft).finalTotal)}</strong> before GST</p>
      <p>Recalculated at current rates. This is not a reservation.</p>
      {error && <p role="alert" className="notice error">{error}</p>}
    </div>
    <div className="saved-estimate-actions"><Link className="button" href="/plan?restore=1">Open in planner <ArrowUpRight size={16} /></Link>{removeButton}</div>
  </section>;
}
