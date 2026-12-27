import catalogData from '../data/travel-catalog.json';
import pricingData from '../data/pricing-config.json';
import type { TravelCatalog } from '../types/travel';
import type { PricingConfig } from '../types/booking';
export { isValidDate, localDate } from './dates';

export const catalog: TravelCatalog = catalogData;
export const pricing: PricingConfig = pricingData as PricingConfig;
export const destination = pricing.destinations.puri;

export function formatPrice(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(amount);
}

export function filterPackages(category: string, place: string, budget: number, saved?: string[]) {
  return catalog.packages.filter(pkg =>
    (category === 'All' || pkg.category === category) &&
    (!place || pkg.destinations.includes(place)) &&
    (!budget || destination.availablePackages[pkg.id].basePricePerPerson <= budget) &&
    (!saved || saved.includes(pkg.id))
  );
}

export const maxRooms = 24;

export const guestsPerRoom = 3;

/** One room sleeps three: a double bed plus a charged extra bed for the third guest. */
export function suggestedRooms(adults: number, children: number) {
  return Math.min(maxRooms, Math.max(1, Math.ceil((adults + children) / guestsPerRoom)));
}

/** Follow the group size, or keep the traveller's own room choice when it can fit everyone. */
export function roomsFor(adults: number, children: number, chosen: number | null) {
  if (chosen === null) return suggestedRooms(adults, children);
  return Math.max(chosen, suggestedRooms(adults, children));
}

export interface TripDetails {
  date?: string;
  adults?: string;
}

export function withQuery(path: string, values: Record<string, string | null | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) query.set(key, value);
  const search = query.toString();
  return search ? `${path}?${search}` : path;
}
