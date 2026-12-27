import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Check } from 'lucide-react';
import CustomiseLink from '@/components/CustomiseLink';
import { catalog, destination, formatPrice } from '@/utils/travel';

export function generateStaticParams() {
  return catalog.packages.map(trip => ({ id: trip.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const trip = catalog.packages.find(item => item.id === id);
  return { title: trip?.title || 'Journey not found' };
}

export default async function PackagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const trip = catalog.packages.find(item => item.id === id);
  if (!trip) notFound();
  const rate = destination.availablePackages[id];
  return <>
    <section className="detail-hero"><Image src={trip.image} alt={trip.title} fill priority sizes="100vw" /><div className="container"><span className="eyebrow">{trip.label}</span><h1>{trip.title}</h1><p>{rate.duration} days · {Math.max(0, rate.duration - 1)} nights · {trip.category}</p></div></section>
    <div className="container detail-layout"><div><Link href="/#packages" className="back-link"><ArrowLeft size={15} />All journeys</Link><h2>A journey, not a checklist.</h2><p>{rate.description}. A suggested route to help you imagine your time here. Timings and activities should be confirmed before travel.</p><h3>Your day-by-day inspiration</h3><ol className="itinerary">{trip.itinerary.map((day, index) => <li key={day}><span>{String(index + 1).padStart(2, '0')}</span><p>{day}</p></li>)}</ol><h3>What&apos;s in the base package</h3><ul className="included-list">{rate.inclusions.map(item => <li key={item}><Check />{item}</li>)}</ul><h3>Worth knowing</h3><p>Temple entry restrictions apply; photography and access rules vary. Boat trips depend on weather and local permissions. Wildlife sightings are never guaranteed. Confirm operating days and the final itinerary with your operator.</p></div>
    <aside className="detail-sidebar"><span className="eyebrow">MAKE THIS JOURNEY YOURS</span><div><strong>{formatPrice(rate.basePricePerPerson)}</strong> / adult</div><p>Normal-season reference for 2 adults sharing a standard double room and private sedan, before GST. Your estimate changes with actual rooms, vehicles, route usage, meals and extras. No live availability is shown.</p><p>Planned route: {rate.dailyKilometres.reduce((sum, km) => sum + km, 0)} km across {rate.duration} days. Longer routes, festival rates or supplier minimum mileage require a revised quote.</p><CustomiseLink packageId={trip.id} /><p>Opens as a ready day-by-day itinerary. Remove or add sights and change the stay, ride or meals while the price updates. This does not reserve a booking.</p><Link className="text-link" href="/payment-details">How planning works <ArrowUpRight size={15} /></Link></aside></div>
  </>;
}
