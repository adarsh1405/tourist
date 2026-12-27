'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Heart, Menu, Sun, X } from 'lucide-react';
import { useSavedTrips } from './TravelProvider';

export default function Navigation() {
  const [open, setOpen] = useState(false);
  const { saved } = useSavedTrips();
  return <header className="site-header">
    <div className="container nav-inner">
      <Link href="/" className="brand" aria-label="Puri Tours home" onClick={() => setOpen(false)}>
        <Sun size={37} strokeWidth={1.3} className="brand-mark" />
        <span>Puri<span className="brand-light">Tours</span><small>ODISHA, AT HEART.</small></span>
      </Link>
      <nav className="desktop-nav" aria-label="Main navigation">
        <Link href="/#destinations">Destinations</Link>
        <Link href="/#packages">Journeys</Link>
        <Link href="/#comfort">Stays & cabs</Link>
        <Link href="/#culture">Our Odisha</Link>
      </nav>
      <div className="nav-actions">
        <Link href="/saved" className="saved-link" aria-label={`Saved trips, ${saved.length} saved`}><Heart size={19} /><span className="saved-label">Saved</span>{saved.length > 0 && <span className="count">{saved.length}</span>}</Link>
        <Link href="/plan" className="button button-small nav-plan">Plan my trip <ArrowUpRight size={16} /></Link>
        <button className="icon-button mobile-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
    </div>
    {open && <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation">
      {[['Destinations', '/#destinations'], ['Journeys', '/#packages'], ['Stays & cabs', '/#comfort'], ['Our Odisha', '/#culture'], ['Photo journal', '/gallery'], ['Plan my trip', '/plan']].map(([label, href]) =>
        <Link href={href} key={href} onClick={() => setOpen(false)}>{label}<ArrowUpRight size={16} /></Link>)}
    </nav>}
  </header>;
}
