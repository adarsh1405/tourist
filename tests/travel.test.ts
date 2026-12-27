import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateData } from '../scripts/validate-data';
import { buildPricingConfig, groundCosts, marginReport, validateGroundCosts } from '../scripts/pricing-model';
import { catalog, filterPackages, isValidDate, localDate, pricing, roomsFor, suggestedRooms, withQuery } from '../src/utils/travel';
import { activityKey, calculateCharges, chargeTotal, maxDayHours, plannedDays, PricingCalculator, referenceSelection } from '../src/utils/pricing-calculator';
import { parseDraft, savedEstimate } from '../src/utils/booking-draft';
import { customisations, priceChange, quote, resetItinerary, toggleActivity, tripDays, withPackages } from '../src/utils/itinerary';
import { tripDate } from '../src/utils/dates';
import type { BookingSelection } from '../src/types/booking';

const calculator = new PricingCalculator(pricing);
const base = referenceSelection('golden-triangle');

test('catalog, asset references and generated selling prices are consistent', validateData);

test('public tariffs omit supplier costs and margin policy', () => {
  const text = JSON.stringify(pricing);
  for (const field of ['targetMargin', 'minimumMargin', 'paymentFeeRate', 'contingencyRate', 'baseDay', 'driverDay', 'marketReferences']) {
    assert(!text.includes(`"${field}"`), `Private business field leaked: ${field}`);
  }
});

test('discovery budgets use generated two-adult references', () => {
  assert.equal(filterPackages('All', '', 0).length, catalog.packages.length);
  assert.deepEqual(filterPackages('Coastal', 'puri', 5000).map(pkg => pkg.id), ['puri-night-stay']);
  assert.equal(filterPackages('Nature', 'puri', 3000).length, 0);
  assert.deepEqual(filterPackages('All', '', 0, ['golden-triangle']).map(pkg => pkg.id), ['golden-triangle']);
  for (const trip of catalog.packages) {
    assert.equal(pricing.destinations.puri.availablePackages[trip.id].basePricePerPerson,
      calculator.calculatePrice(referenceSelection(trip.id)).finalTotal / 2);
  }
});

test('normal reference prices include each ground component once', () => {
  const result = calculator.calculatePrice(base);
  assert.equal(result.basePackagePrice, 870);
  assert.equal(result.accommodationPrice, 4400);
  // 3 local days, 80 excess km, 3 excess hours, 2 overnight allowances and route tolls.
  assert.equal(result.transportPrice, 2600 * 3 + 15 * 80 + 145 * 3 + 360 * 2 + 865);
  assert.equal(result.mealPrice, 580 * 2 * 3);
  assert.equal(result.coordinationPrice, 505 + 60 * 2 * 3);
  assert.equal(result.subtotal, 20635);
  assert.equal(result.roundingAdjustment, 15);
  assert.equal(result.finalTotal, 20650);
  assert.equal(result.minimumTotal, 19400);
  const report = marginReport(pricing, base);
  assert.equal(report.supplierAndOperations, 14190);
  assert.equal(report.contingency, 709.5);
  assert.equal(report.paymentAllowance, 413);
  assert.equal(report.contribution, 5337.5);
  assert(report.margin >= .25);
});

test('seasons adjust room and transport costs, not blanket package prices', () => {
  const peak = calculator.calculatePrice({ ...base, startDate: '2030-10-01', season: 'off' });
  const off = calculator.calculatePrice({ ...base, startDate: '2030-07-01', season: 'peak' });
  assert.equal(peak.finalTotal, 22850);
  assert.equal(off.finalTotal, 20200);
  assert(Math.abs(peak.seasonalAdjustment - (4400 * .25 + 11020 * .1)) < .001);
  assert(Math.abs(off.seasonalAdjustment - -440) < .001);
  assert.equal(calculator.getSeason('2030-03-01'), 'normal');
  assert.equal(calculator.getSeason('2030-09-01'), 'normal');
  assert.equal(calculator.getSeason('2030-02-28'), 'peak');
});

test('every requested room and third-guest bed is charged, including standard stays', () => {
  const normal = calculator.calculatePrice(base);
  const twoRooms = calculator.calculatePrice({ ...base, numberOfRooms: 2 });
  assert.equal(twoRooms.accommodationPrice - normal.accommodationPrice, 4400);
  const triple = calculator.calculatePrice({ ...base, numberOfChildren: 1 });
  assert.equal(triple.roomDetails.extraBeds, 1);
  assert.equal(triple.accommodationPrice, 2 * (2200 + 720));
  const fourInTwo = calculator.calculatePrice({ ...base, numberOfPeople: 4, numberOfRooms: 2 });
  assert.equal(fourInTwo.roomDetails.extraBeds, 0);
  assert.throws(() => calculator.calculatePrice({ ...base, numberOfPeople: 4 }), /enough rooms/);
});

test('family rooms, meals and guide charges use actual quantities', () => {
  const result = calculator.calculatePrice({
    ...base, numberOfChildren: 1, accommodation: 'deluxe-premium',
    meals: 'vegetarian', addOns: ['guide'], cab: 'suv',
  });
  assert.equal(result.basePackagePrice, 1090);
  assert.equal(result.accommodationPrice, 8420);
  assert.equal(result.mealPrice, 4350);
  assert.equal(result.addOnPrice, 5250);
  assert.equal(result.transportPrice, 13745);
  assert.equal(result.finalTotal, 33900);
});

test('solo travel retains full room and private vehicle costs', () => {
  const solo = calculator.calculatePrice({ ...base, numberOfPeople: 1 });
  const pair = calculator.calculatePrice(base);
  assert.equal(solo.accommodationPrice, pair.accommodationPrice);
  assert.equal(solo.transportPrice, pair.transportPrice);
  assert(solo.finalTotal > pair.finalTotal / 2);
});

test('vehicles, boats and guides scale at capacity boundaries', () => {
  const five = { ...base, numberOfPeople: 5, numberOfRooms: 2 };
  assert.equal(calculator.calculatePrice({ ...five, cab: 'sedan' }).vehicleCount, 2);
  assert.equal(calculator.calculatePrice({ ...five, cab: 'suv' }).vehicleCount, 1);
  assert.equal(calculator.calculatePrice({ ...five, numberOfPeople: 7, numberOfRooms: 3, cab: 'suv' }).vehicleCount, 2);
  const group = calculator.calculatePrice({ ...base, numberOfPeople: 9, numberOfRooms: 3, addOns: ['guide'] });
  assert.equal(group.addOnPrice, 1750 * 3 * 2);
  const lake = calculator.calculatePrice({ ...referenceSelection('chilika-tour'), numberOfPeople: 7, numberOfRooms: 3 });
  const pkg = pricing.destinations.puri.availablePackages['chilika-tour'];
  assert.equal(lake.basePackagePrice, pkg.adultActivities.price * 7 + pkg.groupActivity.price * 2);
});

test('meal plans replace included meals without double counting', () => {
  const included = calculator.calculatePrice(base);
  const vegetarian = calculator.calculatePrice({ ...base, meals: 'vegetarian' });
  assert.equal(included.mealPrice, vegetarian.mealPrice);
  const puri = referenceSelection('puri-night-stay');
  assert.equal(calculator.calculatePrice(puri).mealPrice, 0);
  assert.equal(calculator.calculatePrice({ ...puri, meals: 'vegetarian' }).mealPrice, 580 * 2 * 2);
  const mixed = calculator.calculatePrice({ ...base, meals: 'non-vegetarian' });
  assert.equal(mixed.mealPrice, pricing.destinations.puri.mealOptions['non-vegetarian'].adultRate.price * 2 * 3);
});

test('day trips have no room charge, while combined trips include connecting nights', () => {
  const day = calculator.calculatePrice({ ...base, selectedPackages: ['bhubaneswar-tour'], accommodation: 'luxury-presidential' });
  assert.equal(day.accommodationPrice, 0);
  assert.equal(day.roomDetails.totalRooms, 0);
  assert.equal(day.finalTotal, 4000);
  const combined = calculator.calculatePrice({ ...base, selectedPackages: ['puri-night-stay', 'konark-tour'] });
  assert.equal(combined.roomDetails.nights, 3);
  assert.equal(combined.accommodationPrice, 2200 * 3);
  assert.equal(combined.routeDetails.totalKilometres, 260);
});

test('group and coupon savings share a floor and reconcile to the displayed total', () => {
  const result = calculator.calculatePrice({ ...base, appliedCoupon: 'WELCOME10' });
  assert.equal(result.requestedCouponDiscount, 2000);
  assert.equal(result.couponDiscount, 1250);
  assert.equal(result.finalTotal, 19400);
  assert.equal(result.discountLimited, true);
  const fixed = calculator.calculatePrice({ ...base, appliedCoupon: 'SAVE500' });
  assert.equal(fixed.couponDiscount, 500);
  assert.equal(fixed.finalTotal, 20150);
  for (const people of [4, 5, 8, 9, 15, 16, 50]) {
    for (const code of Object.keys(pricing.coupons ?? {})) {
      const quote = calculator.calculatePrice({ ...base, numberOfPeople: people, numberOfRooms: Math.ceil(people / 3), appliedCoupon: code });
      assert(quote.finalTotal >= quote.minimumTotal);
      assert.equal(quote.groupDiscount % 50, 0);
      assert.equal(quote.couponDiscount % 50, 0);
      assert(Math.abs(quote.subtotal + quote.seasonalAdjustment + quote.roundingAdjustment - quote.groupDiscount - quote.couponDiscount - quote.finalTotal) < .001);
    }
  }
});

test('coupon validation preserves expiry, minimum, activity and maximum limits', () => {
  const config = structuredClone(pricing);
  config.coupons!.WELCOME10.expiryDate = '2000-01-01';
  assert.throws(() => new PricingCalculator(config).calculatePrice({ ...base, appliedCoupon: 'WELCOME10' }), /expired/);
  assert.throws(() => calculator.calculatePrice({ ...base, appliedCoupon: 'INVALID' }), /invalid/);
  assert.throws(() => calculator.calculatePrice({ ...referenceSelection('bhubaneswar-tour'), appliedCoupon: 'WELCOME10' }), /requires at least/);
  config.coupons!.SAVE500.isActive = false;
  assert.throws(() => new PricingCalculator(config).calculatePrice({ ...base, appliedCoupon: 'SAVE500' }), /no longer active/);
});

test('25% target and 20% floor hold across 6,048 quantity, season, meal and discount combinations', () => {
  const rawConfig = buildPricingConfig(pricing, groundCosts, true);
  const groups = [[1, 0], [2, 1], [5, 2], [9, 0], [16, 4], [50, 20]];
  let cases = 0;
  for (const pkg of catalog.packages) for (const cab of Object.keys(pricing.destinations.puri.transportOptions))
    for (const accommodation of Object.keys(pricing.destinations.puri.accommodationOptions))
      for (const startDate of ['2030-03-15', '2030-07-15', '2030-11-15'])
        for (const [adults, children] of groups) for (const meals of Object.keys(pricing.destinations.puri.mealOptions)) {
          const selection = {
            ...referenceSelection(pkg.id), cab, accommodation, startDate, meals,
            numberOfPeople: adults, numberOfChildren: children, numberOfRooms: Math.ceil((adults + children) / 3),
            addOns: ['guide', 'photography', 'cultural-show'], appliedCoupon: 'EARLYBIRD',
          };
          const result = calculator.calculatePrice(selection);
          const raw = calculateCharges(rawConfig, selection, 'price');
          const season = pricing.seasonalPricing[calculator.getSeason(startDate)];
          const supplierCost = chargeTotal(raw) + raw.accommodationPrice * (season.accommodationMultiplier - 1) +
            raw.transportPrice * (season.transportMultiplier - 1);
          const landed = supplierCost * 1.05;
          const contributionMargin = (result.finalTotal * .98 - landed) / result.finalTotal;
          assert(contributionMargin >= .20 - 1e-10, JSON.stringify({ selection, contributionMargin }));
          const beforeOffers = result.finalTotal + result.groupDiscount + result.couponDiscount;
          assert((beforeOffers * .98 - landed) / beforeOffers >= .25 - 1e-10);
          assert(result.finalTotal >= result.minimumTotal);
          cases++;
        }
  assert.equal(cases, 6048);
});

test('cost updates regenerate both visible prices and minimum-price protection', () => {
  const costs = structuredClone(groundCosts);
  costs.cabs.sedan.baseDay += 500;
  const updated = buildPricingConfig(pricing, costs);
  assert(updated.destinations.puri.transportOptions.sedan.pricePerDay > pricing.destinations.puri.transportOptions.sedan.pricePerDay);
  assert(updated.destinations.puri.availablePackages['golden-triangle'].basePricePerPerson > pricing.destinations.puri.availablePackages['golden-triangle'].basePricePerPerson);
  assert(marginReport(updated, { ...base, appliedCoupon: 'EARLYBIRD' }, costs).margin >= .20);
});

test('invalid cost assumptions fail before public tariffs are written', () => {
  const negative = structuredClone(groundCosts);
  negative.cabs.sedan.baseDay = -1;
  assert.throws(() => validateGroundCosts(negative, pricing));
  const policy = structuredClone(groundCosts);
  policy.policy.targetMargin = .99;
  assert.throws(() => validateGroundCosts(policy, pricing));
  const route = structuredClone(groundCosts);
  route.packages['golden-triangle'].dailyKilometres = [80];
  assert.throws(() => validateGroundCosts(route, pricing), /One distance per day/);
  const missing = structuredClone(groundCosts);
  Reflect.deleteProperty(missing.cabs.sedan, 'driverDay');
  assert.throws(() => buildPricingConfig(pricing, missing), /cabs.sedan.driverDay/);
  const missingMeal = structuredClone(groundCosts);
  Reflect.deleteProperty(missingMeal.meals.included, 'childDay');
  assert.throws(() => buildPricingConfig(pricing, missingMeal), /meals.included.childDay/);
  const missingActivity = structuredClone(groundCosts);
  Reflect.deleteProperty(missingActivity.activities['konark-temple'], 'adult');
  assert.throws(() => buildPricingConfig(pricing, missingActivity), /activities.konark-temple.adult/);
  const unknownSight = structuredClone(groundCosts);
  unknownSight.packages['golden-triangle'].dailyOptions[0].push('missing');
  assert.throws(() => buildPricingConfig(pricing, unknownSight), /Unknown activity/);
  const config = structuredClone(pricing);
  config.destinations.puri.transportOptions.sedan.capacity = 0;
  assert.throws(() => buildPricingConfig(config), /Invalid cab capacity/);
});

test('changing an extra from daily to per-trip removes its stale daily display rate', () => {
  const template = structuredClone(pricing);
  template.destinations.puri.addOnServices.guide.unit = 'trip';
  const config = buildPricingConfig(template);
  assert.equal(config.destinations.puri.addOnServices.guide.pricePerDay, undefined);
  assert.equal(config.destinations.puri.addOnServices.guide.price, 1750);
  assert.equal(new PricingCalculator(config).calculatePrice({ ...base, addOns: ['guide'] }).addOnPrice, 1750);
});

test('invalid quantities, options and legacy transport credits are rejected', () => {
  const invalid: Partial<BookingSelection>[] = [
    { numberOfPeople: 0 }, { numberOfPeople: 1.5 }, { numberOfPeople: 51 },
    { numberOfChildren: -1 }, { numberOfChildren: 21 }, { numberOfRooms: 0 },
    { destination: 'constructor' }, { selectedPackages: [] }, { selectedPackages: ['missing'] },
    { selectedPackages: ['constructor'] }, { selectedPackages: ['golden-triangle', 'golden-triangle'] },
    { accommodation: 'constructor' }, { meals: 'toString' }, { cab: '' }, { cab: 'constructor' },
    { addOns: ['guide', 'guide'] }, { startDate: '2030-02-30' },
    { cab: undefined, addOns: ['transport-scooty-downgrade'] },
    { numberOfPeople: 4, numberOfRooms: 1 }, { numberOfPeople: NaN },
  ];
  invalid.forEach(value => assert.throws(() => calculator.calculatePrice({ ...base, ...value }), JSON.stringify(value)));
});

test('date validation rejects rollover and malformed calendar days', () => {
  assert(isValidDate('2032-02-29'));
  for (const value of ['2030-02-29', '2030-04-31', '2030-13-01', 'bad', '2030-1-1']) assert(!isValidDate(value));
  assert.equal(localDate(new Date(2030, 0, 2, 0, 1)), '2030-01-02');
});

test('saved estimates reject the old pricing model and validate new selections', () => {
  assert.deepEqual(parseDraft(savedEstimate(base)), base);
  assert.throws(() => parseDraft(base), /older pricing model/);
  for (const value of [null, [], {}, savedEstimate({ ...base, cab: 'deleted' }), savedEstimate({ ...base, startDate: '2000-01-01' }), { pricingVersion: 2, selection: {} }]) {
    assert.throws(() => parseDraft(value));
  }
});

test('suggested rooms follow the group both ways and always fit everyone', () => {
  assert.deepEqual([1, 2, 3, 4, 6, 24, 50].map(adults => suggestedRooms(adults, 0)), [1, 1, 1, 2, 2, 8, 17]);
  assert.equal(suggestedRooms(2, 1), 1, 'one room sleeps three');
  assert.equal(suggestedRooms(2, 2), 2);
  assert.equal(suggestedRooms(0, 0), 1);
  for (let adults = 1; adults <= 50; adults++) {
    for (let children = 0; children <= 20; children++) {
      const rooms = suggestedRooms(adults, children);
      assert(rooms <= 24 && rooms * 3 >= adults + children, `${adults} adults, ${children} children`);
    }
  }
});

test('a chosen room count is kept unless the group no longer fits', () => {
  assert.equal(roomsFor(2, 0, null), 1);
  assert.equal(roomsFor(4, 0, 4), 4);
  assert.equal(roomsFor(3, 0, 1), 1);
  assert.equal(roomsFor(24, 0, 1), 8);
  assert.equal(roomsFor(50, 20, 1), 24);
});

test('planner links include only the details that were provided', () => {
  assert.equal(withQuery('/plan', {}), '/plan');
  assert.equal(withQuery('/plan', { package: 'konark-tour', date: '', adults: null }), '/plan?package=konark-tour');
  assert.equal(withQuery('/plan', { date: '2030-11-10', adults: '6' }), '/plan?date=2030-11-10&adults=6');
});

test('the ready itinerary costs exactly the advertised package price', () => {
  for (const trip of catalog.packages) {
    const selection = referenceSelection(trip.id);
    assert.equal(quote(selection).finalTotal, pricing.destinations.puri.availablePackages[trip.id].basePricePerPerson * 2);
    assert.equal(tripDays(selection).length, trip.days.length);
    assert.deepEqual(customisations(selection), []);
  }
});

test('removing and adding sights changes activities, driving hours and distance', () => {
  const beach = toggleActivity(base, 'removedActivities', activityKey('golden-triangle', 0, 'puri-beach'));
  // 40 rupee cost per adult is credited at 55 (rounded down); the day drops to 6.5 hours, already inside the cab allowance.
  assert.equal(quote(beach).basePackagePrice, 870 - 55 * 2);
  assert.equal(quote(beach).transportPrice, quote(base).transportPrice);
  const village = toggleActivity(base, 'addedActivities', activityKey('golden-triangle', 0, 'raghurajpur'));
  assert.equal(quote(village).basePackagePrice, 870 + 190 * 2);
  assert.equal(quote(village).transportPrice - quote(base).transportPrice, 145 * 2.5 + 15 * 20);
  assert.equal(quote(village).routeDetails.totalKilometres, 340);
  assert.equal(priceChange(base, village), quote(village).finalTotal - 20650);
  assert.deepEqual(toggleActivity(village, 'addedActivities', activityKey('golden-triangle', 0, 'raghurajpur')).addedActivities, []);
  const boat = { ...referenceSelection('chilika-tour'), numberOfPeople: 7, numberOfRooms: 3 };
  const noBoat = toggleActivity(boat, 'removedActivities', activityKey('chilika-tour', 0, 'chilika-boat'));
  assert.equal(quote(boat).basePackagePrice - quote(noBoat).basePackagePrice, 7 * 100 + 2 * 3550);
});

test('every single itinerary change keeps the margins and never produces a negative charge', () => {
  let cases = 0;
  for (const trip of catalog.packages) for (const [adults, children] of [[1, 0], [2, 1], [7, 2], [50, 20]]) for (const startDate of ['2030-03-15', '2030-07-15', '2030-11-15']) {
    const start = { ...referenceSelection(trip.id), numberOfPeople: adults, numberOfChildren: children, numberOfRooms: suggestedRooms(adults, children), startDate };
    const days = plannedDays(pricing, start);
    const everythingRemoved = { ...start, removedActivities: days.flatMap(day => day.included.map(item => item.key)) };
    const variants = [everythingRemoved,
      ...days.flatMap(day => day.included.map(item => ({ ...start, removedActivities: [item.key] }))),
      ...days.flatMap(day => day.options.filter(item => day.hours + item.rate.hours <= maxDayHours).map(item => ({ ...start, addedActivities: [item.key] })))];
    for (const selection of variants) {
      const report = marginReport(pricing, selection);
      assert(report.quote.basePackagePrice >= 0);
      assert(report.margin >= .20 - 1e-9, `${trip.id}: ${JSON.stringify(selection)}`);
      const capped = marginReport(pricing, { ...selection, appliedCoupon: quote(selection).finalTotal >= 5000 ? 'WELCOME10' : undefined });
      assert(capped.margin >= .20 - 1e-9);
      cases++;
    }
  }
  assert(cases > 400);
});

test('overfull days and unknown itinerary changes are rejected', () => {
  const day = plannedDays(pricing, base)[2];
  const full = { ...base, addedActivities: day.options.map(item => item.key) };
  assert.throws(() => calculator.calculatePrice(full), /too full/);
  assert.equal(priceChange(base, full), null);
  const roomy = tripDays({ ...base, addedActivities: [activityKey('golden-triangle', 2, 'caves'), activityKey('golden-triangle', 2, 'kala-bhoomi')] })[2];
  assert(roomy.options.every(option => !option.fits));
  for (const change of [{ removedActivities: ['golden-triangle/0/missing'] }, { addedActivities: ['golden-triangle/0/puri-beach'] },
    { addedActivities: ['konark-tour/0/konark-lights'] }, { removedActivities: ['golden-triangle/0/puri-beach', 'golden-triangle/0/puri-beach'] }]) {
    assert.throws(() => calculator.calculatePrice({ ...base, ...change }), /no longer available/);
  }
});

test('itinerary edits follow the journey, survive saving and can be reset', () => {
  const edited: BookingSelection = { ...base, selectedPackages: ['golden-triangle', 'konark-tour'], cab: 'suv',
    removedActivities: [activityKey('golden-triangle', 0, 'puri-beach')], addedActivities: [activityKey('konark-tour', 0, 'konark-lights')] };
  assert.deepEqual(parseDraft(savedEstimate(edited)), edited);
  assert.deepEqual(customisations(edited), ['Removed Golden Beach', 'Added Evening light and sound show', 'Ride: Family SUV']);
  const single = withPackages(edited, ['golden-triangle']);
  assert.equal(single.removedActivities?.length, 1);
  assert.deepEqual(single.addedActivities, []);
  assert.deepEqual(customisations(resetItinerary(edited)), []);
  assert.throws(() => parseDraft(savedEstimate({ ...edited, addedActivities: 'bad' as unknown as string[] })), /unsupported format/);
});

test('itinerary dates roll over months and flag usual closing days', () => {
  assert.deepEqual(tripDate('2030-12-31', 1), { weekday: 3, label: 'Wed, 1 Jan' });
  // 15 March 2030 is a Friday, when the Konark museum is usually closed.
  const friday = tripDays(referenceSelection('konark-tour'))[0];
  assert.equal(friday.included.find(item => item.id === 'konark-museum')?.closed, true);
  assert.equal(tripDays({ ...referenceSelection('konark-tour'), startDate: '2030-03-16' })[0].included.some(item => item.closed), false);
});
