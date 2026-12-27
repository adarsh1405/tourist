import type { BookingSelection } from '../types/booking';
import { localDate, pricing } from './travel';
import { PricingCalculator } from './pricing-calculator';

export const draftKey = 'puri-tours:estimate:v1';

export function savedEstimate(selection: BookingSelection) {
  return { pricingVersion: pricing.pricingPolicy.version, selection };
}

/** Returns null when nothing is saved; throws a readable error when the saved estimate cannot be used. */
export function loadDraft(): BookingSelection | null {
  const stored = localStorage.getItem(draftKey);
  if (!stored) return null;
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    throw new Error('The saved estimate has an unsupported format.');
  }
  return parseDraft(value);
}

export function parseDraft(value: unknown): BookingSelection {
  if (!value || typeof value !== 'object') throw new Error('The saved estimate is not valid.');
  if (!('pricingVersion' in value) || value.pricingVersion !== pricing.pricingPolicy.version) {
    throw new Error('The saved estimate uses an older pricing model. Please rebuild it with the current room and vehicle rates.');
  }
  if (!('selection' in value) || !value.selection || typeof value.selection !== 'object') {
    throw new Error('The saved estimate has an unsupported format.');
  }
  const draft = value.selection as Record<string, unknown>;
  const strings = ['destination', 'accommodation', 'meals', 'startDate', 'season'];
  const counts = ['numberOfPeople', 'numberOfChildren', 'numberOfRooms'];
  if (strings.some(key => typeof draft[key] !== 'string') ||
      counts.some(key => typeof draft[key] !== 'number') ||
      !Array.isArray(draft.selectedPackages) || !draft.selectedPackages.every(id => typeof id === 'string') ||
      !Array.isArray(draft.addOns) || !draft.addOns.every(id => typeof id === 'string') ||
      (draft.cab !== undefined && typeof draft.cab !== 'string') ||
      (draft.appliedCoupon !== undefined && typeof draft.appliedCoupon !== 'string') ||
      ['removedActivities', 'addedActivities'].some(key => draft[key] !== undefined &&
        !(Array.isArray(draft[key]) && draft[key].every(id => typeof id === 'string')))) {
    throw new Error('The saved estimate has an unsupported format.');
  }
  // Runtime field checks above precede the domain validation in the calculator.
  const selection = value.selection as BookingSelection;
  new PricingCalculator(pricing).calculatePrice(selection);
  if (selection.startDate < localDate()) throw new Error('The saved travel date is in the past. Please create a new estimate.');
  return selection;
}
