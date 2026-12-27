import type { BookingSelection } from '../types/booking';
import { isValidDate, tripDate } from './dates';
import { maxDayHours, plannedDays, PricingCalculator, referenceSelection } from './pricing-calculator';
import { catalog, destination, pricing } from './travel';

const calculator = new PricingCalculator(pricing);
const defaults = { accommodation: 'none', cab: 'sedan', meals: 'included' };

export function activityInfo(id: string) {
  const activity = catalog.activities.find(item => item.id === id);
  if (!activity) throw new Error(`Unknown activity: ${id}`);
  return activity;
}

export function tripDays(selection: BookingSelection) {
  const dated = isValidDate(selection.startDate);
  const total = plannedDays(pricing, selection).length;
  return plannedDays(pricing, selection).map((plan, index) => {
    const trip = catalog.packages.find(item => item.id === plan.packageId)!;
    const date = dated ? tripDate(selection.startDate, index) : null;
    const sight = (item: (typeof plan.included)[number]) => {
      const info = activityInfo(item.id);
      return { ...item, info, closed: Boolean(date && info.closedOn?.includes(date.weekday)) };
    };
    return {
      ...plan, ...trip.days[plan.day], number: index + 1, date: date?.label ?? '',
      included: plan.included.map(item => ({ ...sight(item), dropped: plan.dropped.includes(item) })),
      extra: plan.extra.map(sight),
      options: plan.options.filter(item => !plan.extra.includes(item))
        .map(item => ({ ...sight(item), fits: plan.hours + item.rate.hours <= maxDayHours })),
      meals: selection.meals !== 'included' || plan.day < destination.availablePackages[plan.packageId].includedMealDays,
      overnight: index < total - 1,
    };
  });
}

/** Without a date, price the trip in the normal season so the itinerary always shows a typical total. */
export function quote(selection: BookingSelection) {
  return calculator.calculatePrice({ ...selection, startDate: selection.startDate || referenceSelection('').startDate });
}

/** Exact change in the trip total for an alternative choice, or null when either cannot be priced. */
export function priceChange(from: BookingSelection, to: BookingSelection) {
  try {
    return quote(to).finalTotal - quote(from).finalTotal;
  } catch {
    return null;
  }
}

export function toggleActivity(selection: BookingSelection, list: 'removedActivities' | 'addedActivities', key: string): BookingSelection {
  const keys = selection[list] ?? [];
  return { ...selection, [list]: keys.includes(key) ? keys.filter(item => item !== key) : [...keys, key] };
}

/** Changing journeys drops only the edits that belonged to a journey no longer in the trip. */
export function withPackages(selection: BookingSelection, packages: string[]): BookingSelection {
  const keep = (keys: string[] = []) => keys.filter(key => packages.includes(key.split('/')[0]));
  return { ...selection, selectedPackages: packages, removedActivities: keep(selection.removedActivities), addedActivities: keep(selection.addedActivities) };
}

export function resetItinerary(selection: BookingSelection): BookingSelection {
  return { ...selection, ...defaults, addOns: [], removedActivities: [], addedActivities: [] };
}

/** Plain-language list of what differs from the ready-made itinerary. */
export function customisations(selection: BookingSelection) {
  const name = (key: string) => activityInfo(key.split('/')[2]).name;
  return [
    ...(selection.removedActivities ?? []).map(key => `Removed ${name(key)}`),
    ...(selection.addedActivities ?? []).map(key => `Added ${name(key)}`),
    ...(selection.accommodation !== defaults.accommodation ? [`Stay: ${destination.accommodationOptions[selection.accommodation].name}`] : []),
    ...((selection.cab ?? defaults.cab) !== defaults.cab ? [`Ride: ${destination.transportOptions[selection.cab!].name}`] : []),
    ...(selection.meals !== defaults.meals ? [`Meals: ${destination.mealOptions[selection.meals].name}`] : []),
    ...selection.addOns.map(id => `Added ${destination.addOnServices[id].name}`),
  ];
}
