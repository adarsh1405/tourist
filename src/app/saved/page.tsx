'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useSavedTrips } from '@/components/TravelProvider';
import PackageCard from '@/components/PackageCard';
import SavedEstimate from '@/components/SavedEstimate';
import { catalog } from '@/utils/travel';

export default function SavedPage() {
  const { saved } = useSavedTrips();
  const trips = catalog.packages.filter(trip => saved.includes(trip.id));
  return <div className="container page-section"><div className="page-intro"><span className="eyebrow">KEEP A LITTLE INSPIRATION</span><h1>Your someday starts here.</h1><p>Your saved journeys and trip estimate live on this device, with no account needed. Saving does not reserve anything.</p></div>
    <SavedEstimate />
    {trips.length > 0 ? <div className="package-grid">{trips.map(trip => <PackageCard key={trip.id} trip={trip} />)}</div> : <div className="empty-state"><Heart size={32} /><h3>Leave room for a little wonder.</h3><p>Tap the heart on a journey to keep it here for later.</p><Link className="button" href="/#packages">Discover your next journey</Link></div>}
  </div>;
}
