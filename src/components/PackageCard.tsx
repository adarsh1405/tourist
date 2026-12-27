'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Clock3, Heart, MapPin } from 'lucide-react';
import { destination, formatPrice, withQuery, type TripDetails } from '@/utils/travel';
import type { TravelPackage } from '@/types/travel';
import { useSavedTrips } from './TravelProvider';

export default function PackageCard({ trip, details }: { trip: TravelPackage; details?: TripDetails }) {
  const { saved, toggle } = useSavedTrips();
  const rate = destination.availablePackages[trip.id];
  const href = withQuery(`/tour-package/${trip.id}`, { ...details });
  const isSaved = saved.includes(trip.id);
  return <article className="package-card">
    <div className="package-image">
      <Link href={href} tabIndex={-1} aria-hidden="true"><Image src={trip.image} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw" /></Link>
      <span className="image-tag">{trip.label}</span>
      <button className={`save-button ${isSaved ? 'is-saved' : ''}`} onClick={() => toggle(trip.id)} aria-label={`${isSaved ? 'Unsave' : 'Save'} ${trip.title}`} aria-pressed={isSaved}><Heart size={18} fill={isSaved ? 'currentColor' : 'none'} /></button>
    </div>
    <div className="package-content">
      <div className="card-meta"><span><Clock3 size={14} />{rate.duration} days · {Math.max(0, rate.duration - 1)} nights</span><span>{trip.category}</span></div>
      <h3><Link href={href}>{trip.title}</Link></h3>
      <p className="route-line"><MapPin size={14} />{trip.destinations.map(id => id.charAt(0).toUpperCase() + id.slice(1)).join(' · ')}</p>
      <div className="card-bottom"><div><small>2 adults · standard room · sedan · before GST</small><strong>{formatPrice(rate.basePricePerPerson)} <span>/ adult</span></strong></div><Link href={href} className="round-link" aria-label={`Explore ${trip.title}`}><ArrowUpRight size={21} /></Link></div>
    </div>
  </article>;
}
