'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, BedDouble, Check, CarFront, Users } from 'lucide-react';
import { catalog, destination, formatPrice, withQuery, type TripDetails } from '@/utils/travel';

export default function ComfortExplorer({ details }: { details: TripDetails }) {
  const [tab, setTab] = useState<'stays' | 'cabs'>('stays');
  const [budget, setBudget] = useState(0);
  const [seats, setSeats] = useState(0);
  const stays = catalog.stays.filter(stay => !budget || destination.accommodationOptions[stay.id].pricePerNight <= budget);
  const cabs = catalog.cabs.filter(cab => {
    const rate = destination.transportOptions[cab.id];
    return (!budget || rate.pricePerDay <= budget) && rate.capacity >= seats;
  });

  return <section className="comfort-section section" id="comfort">
    <div className="container">
      <div className="section-heading"><div><span className="eyebrow">THE LITTLE THINGS, TAKEN CARE OF</span><h2>Your journey. Your comfort.</h2><p>From a simple stay to a little indulgence. Find what feels like you.</p></div>
        <div className="segmented" aria-label="Browse accommodation or transport"><button aria-pressed={tab === 'stays'} className={tab === 'stays' ? 'active' : ''} onClick={() => setTab('stays')}><BedDouble size={17} />Stays</button><button aria-pressed={tab === 'cabs'} className={tab === 'cabs' ? 'active' : ''} onClick={() => setTab('cabs')}><CarFront size={17} />Cabs</button></div>
      </div>
      <div className="comfort-filters"><p>{tab === 'stays' ? 'Stay categories, not individual hotel listings.' : 'Vehicle categories. Exact model is subject to confirmation.'}</p><div>
        {tab === 'cabs' && <label>Seats<select aria-label="Minimum cab seats" value={seats} onChange={e => setSeats(Number(e.target.value))}><option value={0}>Any group size</option><option value={4}>4 or more</option><option value={6}>6 or more</option><option value={12}>12 or more</option></select></label>}
        <label>Budget<select aria-label="Comfort budget" value={budget} onChange={e => setBudget(Number(e.target.value))}><option value={0}>All budgets</option><option value={2500}>Up to ₹2,500</option><option value={4000}>Up to ₹4,000</option><option value={7000}>Up to ₹7,000</option></select></label>
      </div></div>
      <div className="comfort-grid">
        {tab === 'stays' ? stays.map((stay, index) => {
          const rate = destination.accommodationOptions[stay.id];
          return <article className="comfort-card" key={stay.id}>
            <div className={`stay-art art-${index}`} aria-hidden="true"><span className="arch"><BedDouble size={54} strokeWidth={1} /></span><span className="art-caption">{stay.category}</span></div>
            <div className="comfort-content"><span className="eyebrow">{stay.category}</span><h3>{stay.title}</h3><p>{stay.description}</p><ul>{rate.amenities.slice(0, 3).map(item => <li key={item}><Check size={14} />{item}</li>)}</ul><div className="comfort-price"><strong>{formatPrice(rate.pricePerNight)}</strong><small>/ double room / night · before GST</small></div><p className="fine-print">Third-guest bed: +{formatPrice(rate.extraBedRate.price)} / night. Seasonal adjustments apply. Meals are separate.</p><Link className="text-link" href={withQuery('/plan', { stay: stay.id, ...details })}>Choose this comfort <ArrowUpRight size={16} /></Link></div>
          </article>;
        }) : cabs.map(photo => {
          const cab = destination.transportOptions[photo.id];
          return <article className="comfort-card" key={photo.id}><div className="cab-art"><Image src={photo.image} alt={photo.imageAlt} fill sizes="(max-width: 600px) 320px, (max-width: 800px) 50vw, (max-width: 1100px) 140px, 25vw" style={{ objectPosition: photo.imagePosition }} /></div><div className="comfort-content"><span className="eyebrow"><Users size={12} /> UP TO {cab.capacity} TRAVELLERS</span><h3>{cab.name}</h3><p>{cab.description}</p><ul>{cab.features.map(feature => <li key={feature}><Check size={14} />{feature}</li>)}</ul><div className="comfort-price"><strong>{formatPrice(cab.pricePerDay)}</strong><small>/ vehicle · {cab.includedHoursPerDay}h / {cab.includedKmPerDay}km · before GST</small></div><p className="fine-print">Extra km: {formatPrice(cab.extraKmRate.price)}. Extra hour: {formatPrice(cab.extraHourRate.price)}. Overnight driver: {formatPrice(cab.overnightRate.price)} / night. Tolls and parking extra.</p><Link className="text-link" href={withQuery('/plan', { cab: photo.id, ...details })}>Choose this ride <ArrowUpRight size={16} /></Link></div></article>;
        })}
      </div>
      {(tab === 'stays' ? stays.length : cabs.length) === 0 && <div className="empty-state"><h3>No options in this range</h3><p>Try a higher budget or fewer seats.</p><button className="button" onClick={() => { setBudget(0); setSeats(0); }}>Reset filters</button></div>}
      <p className="section-note">Stay illustrations and vehicle photos represent categories, not confirmed inventory. Indicative rates only. Confirm availability, taxes, mileage, tolls and amenities before travel. <a className="text-link" href="#cabs">See the cab photo collection <ArrowUpRight size={13} /></a></p>
    </div>
  </section>;
}
