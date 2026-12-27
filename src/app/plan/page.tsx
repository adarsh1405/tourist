import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import BookingForm from '@/components/BookingForm';
import type { BookingSelection } from '@/types/booking';
import { destination, isValidDate, localDate, suggestedRooms } from '@/utils/travel';

export const metadata = { title: 'Plan your Odisha journey' };

export default async function PlanPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const errors: string[] = [];
  function option(key: string, values: string[], fallback: string) {
    const value = params[key];
    if (value === undefined) return fallback;
    if (typeof value === 'string' && values.includes(value)) return value;
    errors.push(`The requested ${key} is unavailable. Please choose another option.`);
    return fallback;
  }
  const packageId = option('package', Object.keys(destination.availablePackages), '');
  const cab = option('cab', Object.keys(destination.transportOptions), 'sedan');
  const stay = option('stay', Object.keys(destination.accommodationOptions), 'none');
  const date = params.date;
  const startDate = typeof date === 'string' && isValidDate(date) && date >= localDate() ? date : '';
  if (date && !startDate) errors.push('The requested date is invalid or in the past. Choose a new travel date.');
  const adultParam = params.adults;
  const adults = typeof adultParam === 'string' ? Number(adultParam) : 2;
  const validAdults = Number.isInteger(adults) && adults >= 1 && adults <= 50 && !Array.isArray(adultParam);
  if (!validAdults) errors.push('Choose between 1 and 50 adults.');
  const restoreSaved = params.restore === '1';
  const initialSelection: BookingSelection = {
    destination: 'puri', selectedPackages: packageId ? [packageId] : [], accommodation: stay,
    meals: 'included', addOns: [], numberOfPeople: validAdults ? adults : 2,
    numberOfChildren: 0, numberOfRooms: suggestedRooms(validAdults ? adults : 2, 0),
    startDate, season: 'normal', cab,
  };
  return <div className="container page-section"><div className="page-intro"><Link href="/#packages" className="back-link"><ArrowLeft size={15} />Back to the journeys</Link><br /><span className="eyebrow">A JOURNEY THAT FEELS LIKE YOU</span><h1>Let&apos;s make it your Odisha.</h1><p>Start with a ready itinerary, then swap the sights, stay, ride and meals until it feels right.</p></div><BookingForm key={JSON.stringify([initialSelection, restoreSaved])} initialSelection={initialSelection} initialError={errors.join(' ')} restoreSaved={restoreSaved} /></div>;
}
