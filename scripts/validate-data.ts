import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalog, destination, isValidDate, pricing } from '../src/utils/travel';
import { buildPricingConfig, groundCosts } from './pricing-model';
import type { PriceBand } from '../src/types/booking';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const positive = (value: number, label: string) => assert(Number.isFinite(value) && value > 0, `${label} must be a positive number`);
const nonnegative = (value: number, label: string) => assert(Number.isFinite(value) && value >= 0, `${label} must be nonnegative`);
const text = (value: string, label: string) => assert(typeof value === 'string' && value.trim(), `${label} cannot be empty`);

function unique(items: { id: string }[], label: string) {
  assert.equal(new Set(items.map(item => item.id)).size, items.length, `Duplicate ${label} IDs`);
  items.forEach(item => assert(/^[a-z0-9-]+$/.test(item.id), `Invalid ${label} ID: ${item.id}`));
}

function image(path: string) {
  assert(path.startsWith('/images/') && !path.includes('..'), `Image must be inside public/images: ${path}`);
  assert(existsSync(resolve(root, `public${path}`)), `Image missing: ${path}`);
}

export function validateData() {
  assert.deepEqual(pricing, buildPricingConfig(pricing, groundCosts), 'Selling prices are stale. Run make prices after editing ground costs.');
  function band(rate: PriceBand) {
    nonnegative(rate.price, 'Selling rate');
    nonnegative(rate.minimumPrice, 'Minimum rate');
    assert(rate.minimumPrice <= rate.price, 'Minimum rate exceeds selling rate');
  }
  band(destination.coordination.perTrip);
  band(destination.coordination.perTravellerDay);
  assert(isValidDate(catalog.updatedAt), 'Catalog update date must be YYYY-MM-DD');
  image(catalog.hero.image);
  for (const photo of catalog.photoCredits) {
    text(photo.title, 'Photo credit title');
    text(photo.author, 'Photo credit author');
    text(photo.license, 'Photo credit license');
    assert(new URL(photo.source).protocol === 'https:', 'Photo source must use HTTPS');
    assert(new URL(photo.licenseUrl).protocol === 'https:', 'Photo license must use HTTPS');
  }
  text(catalog.hero.caption, 'Hero caption');
  text(catalog.hero.alt, 'Hero alternative text');
  unique(catalog.destinations, 'destination');
  unique(catalog.packages, 'package');
  unique(catalog.stays, 'stay');
  unique(catalog.cabs, 'cab');
  assert(catalog.packages.length > 0 && catalog.destinations.length > 0 && catalog.stays.length > 0);
  for (const place of catalog.destinations) {
    text(place.name, 'Destination name');
    text(place.description, 'Destination description');
    text(place.category, 'Destination category');
    image(place.image);
  }
  assert.deepEqual(catalog.packages.map(pkg => pkg.id).sort(), Object.keys(destination.availablePackages).sort(), 'Catalog and pricing package IDs must match');
  for (const trip of catalog.packages) {
    const rate = destination.availablePackages[trip.id];
    text(trip.title, 'Package title');
    text(trip.label, 'Package label');
    text(trip.category, 'Package category');
    text(rate.name, 'Package price name');
    text(rate.description, 'Package description');
    assert(trip.destinations.length > 0, `Destinations missing: ${trip.id}`);
    for (const id of trip.destinations) assert(catalog.destinations.some(place => place.id === id), `Unknown destination: ${id}`);
    image(trip.image);
    positive(rate.basePricePerPerson, `Package price: ${trip.id}`);
    band(rate.adultActivities);
    band(rate.childActivities);
    band(rate.groupActivity);
    band(rate.tollsAndParking);
    assert(Number.isInteger(rate.duration) && rate.duration >= 1, `Invalid duration: ${trip.id}`);
    assert.equal(trip.itinerary.length, rate.duration, `Itinerary must have one entry per day: ${trip.id}`);
    trip.itinerary.forEach(day => text(day, 'Itinerary day'));
    assert.equal(trip.days.length, rate.duration, `Day titles must have one entry per day: ${trip.id}`);
    trip.days.forEach(day => { text(day.title, 'Day title'); text(day.place, 'Day place'); });
    assert(rate.inclusions.length > 0, `Missing inclusions: ${trip.id}`);
    rate.inclusions.forEach(item => text(item, 'Inclusion'));
  }
  unique(catalog.activities, 'activity');
  assert.deepEqual(catalog.activities.map(activity => activity.id).sort(), Object.keys(destination.activities).sort(), 'Catalog and ground-cost activity IDs must match');
  for (const activity of catalog.activities) {
    text(activity.name, 'Activity name');
    text(activity.place, 'Activity place');
    text(activity.description, 'Activity description');
    assert((activity.closedOn ?? []).every(day => Number.isInteger(day) && day >= 0 && day <= 6), `Invalid closed day: ${activity.id}`);
  }
  assert.deepEqual(catalog.stays.map(stay => stay.id).sort(), Object.keys(destination.accommodationOptions).sort(), 'Catalog and accommodation IDs must match');
  for (const stay of catalog.stays) {
    const rate = destination.accommodationOptions[stay.id];
    text(stay.title, 'Stay title');
    text(stay.category, 'Stay category');
    text(stay.description, 'Stay description');
    nonnegative(rate.pricePerNight, `Room rate: ${stay.id}`);
    band(rate.roomRate);
    band(rate.extraBedRate);
  }
  assert(destination.transportOptions.sedan, 'Default sedan category is required');
  assert.deepEqual(catalog.cabs.map(cab => cab.id).sort(), Object.keys(destination.transportOptions).sort(), 'Cab photos and transport option IDs must match');
  for (const cab of catalog.cabs) {
    text(cab.title, 'Cab display title');
    text(cab.tagline, 'Cab tagline');
    text(cab.imageAlt, 'Cab image alternative text');
    text(cab.imagePosition, 'Cab image position');
    image(cab.image);
    text(cab.photoAuthor, 'Cab photo author');
    text(cab.photoLicense, 'Cab photo license');
    assert(new URL(cab.photoSource).protocol === 'https:', 'Cab photo source must use HTTPS');
    assert(new URL(cab.photoLicenseUrl).protocol === 'https:', 'Cab photo license must use HTTPS');
  }
  for (const [id, cab] of Object.entries(destination.transportOptions)) {
    text(cab.name, `Cab name: ${id}`);
    positive(cab.pricePerDay, `Cab rate: ${id}`);
    band(cab.dayRate);
    band(cab.extraKmRate);
    band(cab.extraHourRate);
    band(cab.overnightRate);
    positive(cab.includedKmPerDay, 'Included cab kilometres');
    positive(cab.includedHoursPerDay, 'Included cab hours');
    assert(Number.isInteger(cab.capacity) && cab.capacity > 0, `Invalid capacity: ${id}`);
    assert(cab.features.length > 0);
    cab.features.forEach(feature => text(feature, 'Cab feature'));
  }
  for (const meal of Object.values(destination.mealOptions)) {
    band(meal.adultRate); band(meal.childRate);
    nonnegative(meal.pricePerDay, 'Meal price');
  }
  for (const [id, addon] of Object.entries(destination.addOnServices)) {
    text(addon.name, `Add-on name: ${id}`);
    nonnegative(addon.price ?? 0, `Add-on price: ${id}`);
    nonnegative(addon.pricePerDay ?? 0, `Daily add-on price: ${id}`);
    band(addon.rate);
    assert(['day', 'trip'].includes(addon.unit), `Invalid add-on unit: ${id}`);
    assert(Number.isInteger(addon.capacity) && addon.capacity > 0, `Invalid add-on capacity: ${id}`);
  }
  for (const key of ['normal', 'peak', 'off']) {
    positive(pricing.seasonalPricing[key]?.accommodationMultiplier, `Season room multiplier: ${key}`);
    positive(pricing.seasonalPricing[key]?.transportMultiplier, `Season transport multiplier: ${key}`);
  }
  for (const key of ['2-4', '5-8', '9-15', '16+']) {
    const discount = pricing.groupDiscounts[key];
    positive(discount?.multiplier, `Group multiplier: ${key}`);
    assert(discount.multiplier <= 1, 'Group discounts must not increase prices');
  }
  for (const [code, coupon] of Object.entries(pricing.coupons ?? {})) {
    assert.equal(code, coupon.code);
    assert.equal(code, code.toUpperCase());
    assert.equal(typeof coupon.isActive, 'boolean');
    assert(['percentage', 'fixed'].includes(coupon.discountType), `Invalid coupon type: ${code}`);
    nonnegative(coupon.discountValue, `Coupon amount: ${code}`);
    if (coupon.discountType === 'percentage') assert(coupon.discountValue <= 100);
    if (coupon.minAmount !== undefined) nonnegative(coupon.minAmount, 'Coupon minimum');
    if (coupon.maxDiscount !== undefined) nonnegative(coupon.maxDiscount, 'Coupon maximum');
    if (coupon.expiryDate) assert(isValidDate(coupon.expiryDate), `Invalid coupon expiry: ${code}`);
  }
  assert(catalog.experiences.length > 0);
  for (const experience of catalog.experiences) {
    image(experience.image);
    text(experience.title, 'Experience title');
    text(experience.description, 'Experience description');
    assert(catalog.destinations.some(place => place.id === experience.destination));
  }
  assert(catalog.faqs.length > 0);
  for (const faq of catalog.faqs) { text(faq.question, 'FAQ question'); text(faq.answer, 'FAQ answer'); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  validateData();
  console.log(`Catalog valid: ${catalog.packages.length} journeys, ${catalog.destinations.length} destinations, ${catalog.stays.length} stay categories, ${Object.keys(destination.transportOptions).length} cab categories.`);
}
