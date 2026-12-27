import assert from 'node:assert/strict';
import costsData from '../config/ground-costs.json';
import type { BookingSelection, PriceBand, PricingConfig } from '../src/types/booking';
import { calculateCharges, chargeTotal, PricingCalculator, referenceSelection, roundUp } from '../src/utils/pricing-calculator';
import { isValidDate } from '../src/utils/dates';

export interface GroundCosts {
  reviewedAt: string;
  status: string;
  notes: string[];
  marketReferences: { url: string; description: string }[];
  policy: { targetMargin: number; minimumMargin: number; paymentFeeRate: number; contingencyRate: number; unitRoundTo: number; quoteRoundTo: number };
  coordination: { perTrip: number; perTravellerDay: number };
  cabs: Record<string, { baseDay: number; driverDay: number; extraKm: number; extraHour: number; overnight: number }>;
  stays: Record<string, { roomNight: number; extraBedNight: number }>;
  meals: Record<string, { adultDay: number; childDay: number }>;
  extras: Record<string, { cost: number }>;
  activities: Record<string, { adult: number; child: number; group: number; capacity: number; hours: number; extraKilometres: number }>;
  packages: Record<string, { dailyKilometres: number[]; dailyHours: number[]; includedMealDays: number; tollsAndParking: number; dailyActivities: string[][]; dailyOptions: string[][] }>;
}

export const groundCosts: GroundCosts = costsData;

export function validateGroundCosts(costs: GroundCosts, template: PricingConfig) {
  assert(isValidDate(costs.reviewedAt), 'Ground-cost review date must be valid');
  function amounts<T extends object>(values: T, keys: (keyof T)[], label: string) {
    for (const key of keys) {
      const value = values[key];
      assert(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER,
        `Invalid or missing ground cost: ${label}.${String(key)}`);
    }
  }
  const p = costs.policy;
  amounts(p, ['minimumMargin', 'targetMargin', 'paymentFeeRate', 'contingencyRate', 'unitRoundTo', 'quoteRoundTo'], 'policy');
  assert(p.minimumMargin >= 0 && p.minimumMargin <= p.targetMargin && p.targetMargin < 1, 'Invalid margin range');
  assert(p.paymentFeeRate >= 0 && p.targetMargin + p.paymentFeeRate < 1, 'Margin plus payment allowance must be below 100%');
  assert(p.contingencyRate >= 0 && p.contingencyRate < 1, 'Invalid contingency');
  assert(Number.isInteger(p.unitRoundTo) && p.unitRoundTo > 0 && Number.isInteger(p.quoteRoundTo) && p.quoteRoundTo >= p.unitRoundTo, 'Invalid price rounding');
  const destination = template.destinations.puri;
  assert.deepEqual(Object.keys(template.destinations), ['puri'], 'Add a destination cost model before enabling another destination');
  assert(Object.hasOwn(destination.transportOptions, 'sedan') && Object.hasOwn(destination.accommodationOptions, 'none') &&
    Object.hasOwn(destination.mealOptions, 'included'), 'Default sedan, standard stay and included meals are required');
  const pairs = [
    [costs.cabs, destination.transportOptions], [costs.stays, destination.accommodationOptions],
    [costs.meals, destination.mealOptions], [costs.extras, destination.addOnServices],
    [costs.packages, destination.availablePackages],
  ];
  for (const [source, target] of pairs) assert.deepEqual(Object.keys(source).sort(), Object.keys(target).sort(), 'Ground-cost IDs must match public options');
  amounts(costs.coordination, ['perTrip', 'perTravellerDay'], 'coordination');
  for (const [id, cab] of Object.entries(costs.cabs)) {
    amounts(cab, ['baseDay', 'driverDay', 'extraKm', 'extraHour', 'overnight'], `cabs.${id}`);
    assert(cab.baseDay > 0 && cab.extraKm > 0 && cab.extraHour > 0, `Cab rates must be positive: ${id}`);
    const option = destination.transportOptions[id];
    assert(Number.isInteger(option.capacity) && option.capacity > 0, `Invalid cab capacity: ${id}`);
    assert(Number.isFinite(option.includedKmPerDay) && option.includedKmPerDay > 0, `Invalid mileage allowance: ${id}`);
    assert(Number.isFinite(option.includedHoursPerDay) && option.includedHoursPerDay > 0 && option.includedHoursPerDay <= 24, `Invalid hour allowance: ${id}`);
  }
  for (const [id, stay] of Object.entries(costs.stays)) {
    amounts(stay, ['roomNight', 'extraBedNight'], `stays.${id}`);
    assert(stay.roomNight > 0 && stay.extraBedNight > 0, `Stay rates must be positive: ${id}`);
  }
  for (const [id, meal] of Object.entries(costs.meals)) amounts(meal, ['adultDay', 'childDay'], `meals.${id}`);
  for (const [id, extra] of Object.entries(costs.extras)) {
    amounts(extra, ['cost'], `extras.${id}`);
    const option = destination.addOnServices[id];
    assert(['day', 'trip'].includes(option.unit), `Invalid extra unit: ${id}`);
    assert(Number.isInteger(option.capacity) && option.capacity > 0, `Invalid extra capacity: ${id}`);
  }
  for (const [id, activity] of Object.entries(costs.activities)) {
    assert(/^[a-z0-9-]+$/.test(id), `Invalid activity ID: ${id}`);
    amounts(activity, ['adult', 'child', 'group', 'hours', 'extraKilometres'], `activities.${id}`);
    assert(activity.hours > 0 && activity.child <= activity.adult, `Invalid activity hours or child cost: ${id}`);
    assert(Number.isInteger(activity.capacity) && activity.capacity > 0, `Invalid activity capacity: ${id}`);
  }
  for (const [id, pkg] of Object.entries(costs.packages)) {
    const { dailyKilometres, dailyHours, dailyActivities, dailyOptions } = pkg;
    amounts(pkg, ['includedMealDays', 'tollsAndParking'], `packages.${id}`);
    const days = destination.availablePackages[id].duration;
    assert(Number.isInteger(days) && days > 0, `Invalid package duration: ${id}`);
    assert(Array.isArray(dailyKilometres) && Array.isArray(dailyHours), `Route allowances missing: ${id}`);
    assert.equal(dailyKilometres.length, days, `One distance per day required: ${id}`);
    assert.equal(dailyHours.length, days, `One duration per day required: ${id}`);
    assert(dailyKilometres.every(km => Number.isFinite(km) && km >= 0));
    assert(dailyHours.every(hours => Number.isFinite(hours) && hours > 0 && hours <= 24));
    assert(Number.isInteger(pkg.includedMealDays) && pkg.includedMealDays <= days);
    assert(dailyActivities?.length === days && dailyOptions?.length === days, `One list of sights per day required: ${id}`);
    dailyActivities.forEach((ids, day) => {
      const all = [...ids, ...dailyOptions[day]];
      assert(ids.length > 0 && new Set(all).size === all.length, `Empty or repeated sights: ${id} day ${day + 1}`);
      for (const activity of all) assert(Object.hasOwn(costs.activities, activity), `Unknown activity: ${activity}`);
      assert(ids.reduce((sum, activity) => sum + costs.activities[activity].hours, 0) < dailyHours[day], `Sights exceed the planned day: ${id} day ${day + 1}`);
    });
  }
  for (const key of ['normal', 'peak', 'off']) {
    const season = template.seasonalPricing[key];
    assert(season && Number.isFinite(season.accommodationMultiplier) && season.accommodationMultiplier > 0 &&
      Number.isFinite(season.transportMultiplier) && season.transportMultiplier > 0, `Invalid season: ${key}`);
  }
  for (const key of ['2-4', '5-8', '9-15', '16+']) {
    const discount = template.groupDiscounts[key];
    assert(discount && Number.isFinite(discount.multiplier) && discount.multiplier > 0 && discount.multiplier <= 1, `Invalid group discount: ${key}`);
  }
}

export function buildPricingConfig(template: PricingConfig, costs: GroundCosts = groundCosts, groundOnly = false): PricingConfig {
  validateGroundCosts(costs, template);
  const config = structuredClone(template);
  const p = costs.policy;
  const band = (cost: number, step = p.unitRoundTo): PriceBand => {
    if (groundOnly) return { price: cost, minimumPrice: cost };
    const result = {
      price: roundUp(cost * (1 + p.contingencyRate) / (1 - p.targetMargin - p.paymentFeeRate), step),
      minimumPrice: roundUp(cost * (1 + p.contingencyRate) / (1 - p.minimumMargin - p.paymentFeeRate), step),
    };
    assert(Number.isSafeInteger(result.price) && Number.isSafeInteger(result.minimumPrice), 'Generated rate exceeds safe currency limits');
    return result;
  };
  const destination = config.destinations.puri;
  config.pricingPolicy = { roundTo: p.quoteRoundTo, referenceAdults: 2, version: 2 };
  destination.coordination = { perTrip: band(costs.coordination.perTrip), perTravellerDay: band(costs.coordination.perTravellerDay) };
  for (const [id, cost] of Object.entries(costs.cabs)) {
    const cab = destination.transportOptions[id];
    cab.dayRate = band(cost.baseDay + cost.driverDay, p.quoteRoundTo);
    cab.pricePerDay = cab.dayRate.price;
    cab.extraKmRate = band(cost.extraKm);
    cab.extraHourRate = band(cost.extraHour);
    cab.overnightRate = band(cost.overnight);
  }
  for (const [id, cost] of Object.entries(costs.stays)) {
    const stay = destination.accommodationOptions[id];
    stay.roomRate = band(cost.roomNight, p.quoteRoundTo);
    stay.pricePerNight = stay.roomRate.price;
    stay.extraBedRate = band(cost.extraBedNight);
  }
  for (const [id, cost] of Object.entries(costs.meals)) {
    const meal = destination.mealOptions[id];
    meal.adultRate = band(cost.adultDay);
    meal.childRate = band(cost.childDay);
    meal.pricePerDay = meal.adultRate.price;
  }
  for (const [id, cost] of Object.entries(costs.extras)) {
    const extra = destination.addOnServices[id];
    extra.rate = band(cost.cost, p.quoteRoundTo);
    if (extra.unit === 'day') {
      extra.pricePerDay = extra.rate.price;
      delete extra.price;
    } else {
      extra.price = extra.rate.price;
      delete extra.pricePerDay;
    }
  }
  const credit = (cost: number, step = p.unitRoundTo): PriceBand => {
    if (groundOnly) return { price: cost, minimumPrice: cost };
    const down = (margin: number) => Math.floor(cost * (1 + p.contingencyRate) / (1 - margin - p.paymentFeeRate) / step + 1e-8) * step;
    return { price: down(p.targetMargin), minimumPrice: down(p.minimumMargin) };
  };
  destination.activities = Object.fromEntries(Object.entries(costs.activities).map(([id, cost]) => [id, {
    hours: cost.hours, extraKilometres: cost.extraKilometres, capacity: cost.capacity,
    adult: band(cost.adult), child: band(cost.child), group: band(cost.group, p.quoteRoundTo),
    credit: { adult: credit(cost.adult), child: credit(cost.child), group: credit(cost.group, p.quoteRoundTo) },
  }]));
  for (const [id, cost] of Object.entries(costs.packages)) {
    const pkg = destination.availablePackages[id];
    const included = cost.dailyActivities.flat().map(activity => costs.activities[activity]);
    const total = (key: 'adult' | 'child' | 'group') => included.reduce((sum, activity) => sum + activity[key], 0);
    const capacities = new Set(included.filter(activity => activity.group > 0).map(activity => activity.capacity));
    assert(capacities.size <= 1, `Group activities in one package must share a capacity: ${id}`);
    pkg.dailyActivities = structuredClone(cost.dailyActivities);
    pkg.dailyOptions = structuredClone(cost.dailyOptions);
    pkg.dailyKilometres = [...cost.dailyKilometres];
    pkg.dailyHours = [...cost.dailyHours];
    pkg.includedMealDays = cost.includedMealDays;
    pkg.activityCapacity = [...capacities][0] ?? included[0].capacity;
    pkg.adultActivities = band(total('adult'));
    pkg.childActivities = band(total('child'));
    pkg.groupActivity = band(total('group'), p.quoteRoundTo);
    pkg.tollsAndParking = band(cost.tollsAndParking);
  }
  if (!groundOnly) {
    const calculator = new PricingCalculator(config);
    for (const [id, pkg] of Object.entries(destination.availablePackages)) {
      const quote = calculator.calculatePrice(referenceSelection(id));
      assert(Number.isSafeInteger(quote.finalTotal) && Number.isSafeInteger(quote.minimumTotal), `Unsafe reference quote: ${id}`);
      pkg.basePricePerPerson = quote.finalTotal / config.pricingPolicy.referenceAdults;
    }
  }
  return config;
}

export function marginReport(config: PricingConfig, selection: BookingSelection, costs: GroundCosts = groundCosts) {
  const calculator = new PricingCalculator(config);
  const quote = calculator.calculatePrice(selection);
  const ground = calculateCharges(buildPricingConfig(config, costs, true), selection, 'price');
  const season = config.seasonalPricing[calculator.getSeason(selection.startDate)];
  const supplierAndOperations = chargeTotal(ground) + ground.accommodationPrice * (season.accommodationMultiplier - 1) +
    ground.transportPrice * (season.transportMultiplier - 1);
  const contingency = supplierAndOperations * costs.policy.contingencyRate;
  const paymentAllowance = quote.finalTotal * costs.policy.paymentFeeRate;
  const contribution = quote.finalTotal - supplierAndOperations - contingency - paymentAllowance;
  return { quote, supplierAndOperations, contingency, paymentAllowance, contribution, margin: contribution / quote.finalTotal };
}
