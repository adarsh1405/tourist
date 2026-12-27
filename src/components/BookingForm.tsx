'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, Download, Heart, RotateCcw } from 'lucide-react';
import type { BookingSelection } from '@/types/booking';
import { PricingCalculator } from '@/utils/pricing-calculator';
import { catalog, destination, formatPrice, localDate, maxRooms, pricing, roomsFor, suggestedRooms } from '@/utils/travel';
import { draftKey, loadDraft, savedEstimate } from '@/utils/booking-draft';

const calculator = new PricingCalculator(pricing);

function ownRoomChoice({ numberOfPeople, numberOfChildren, numberOfRooms }: BookingSelection) {
  return numberOfRooms === suggestedRooms(numberOfPeople, numberOfChildren) ? null : numberOfRooms;
}

export default function BookingForm({ initialSelection, initialError, restoreSaved = false }: { initialSelection: BookingSelection; initialError: string; restoreSaved?: boolean }) {
  const [selection, setSelection] = useState(initialSelection);
  // Null until the traveller picks a room count that differs from the suggestion.
  const [chosenRooms, setChosenRooms] = useState<number | null>(null);
  const [coupon, setCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [feedback, setFeedback] = useState<{ message: string; error: boolean; saved?: boolean }>({ message: initialError, error: Boolean(initialError) });
  const totalDays = selection.selectedPackages.reduce((sum, id) => sum + destination.availablePackages[id].duration, 0);
  const nights = Math.max(0, totalDays - 1);
  const estimate = useMemo(() => {
    if (!selection.startDate || !selection.selectedPackages.length) return { price: null, error: '' };
    try {
      if (selection.startDate < localDate()) throw new Error('Choose a travel date today or later.');
      return { price: calculator.calculatePrice(selection), error: '' };
    } catch (error) {
      return { price: null, error: error instanceof Error ? error.message : 'The estimate could not be calculated.' };
    }
  }, [selection]);
  const price = estimate.price;

  function update<K extends keyof BookingSelection>(key: K, value: BookingSelection[K]) {
    setFeedback({ message: '', error: false });
    setSelection(previous => {
      const next = { ...previous, [key]: value };
      if (key === 'numberOfPeople' || key === 'numberOfChildren') {
        next.numberOfRooms = roomsFor(next.numberOfPeople, next.numberOfChildren, chosenRooms);
      }
      return next;
    });
  }

  function chooseRooms(rooms: number) {
    update('numberOfRooms', rooms);
    setChosenRooms(ownRoomChoice({ ...selection, numberOfRooms: rooms }));
  }

  function toggle(key: 'selectedPackages' | 'addOns', id: string) {
    update(key, selection[key].includes(id) ? selection[key].filter(item => item !== id) : [...selection[key], id]);
  }

  function applyCoupon() {
    try {
      const code = coupon.trim().toUpperCase();
      if (!code) throw new Error('Enter a coupon code.');
      calculator.calculatePrice({ ...selection, appliedCoupon: code });
      update('appliedCoupon', code);
      setCoupon('');
      setCouponError('');
    } catch (error) {
      setCouponError(error instanceof Error ? error.message : 'Coupon could not be applied.');
    }
  }

  function save() {
    if (!price) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(savedEstimate(selection)));
      setFeedback({ message: 'Estimate saved on this device. You can restore it here later. No reservation has been made.', error: false, saved: true });
    } catch {
      setFeedback({ message: 'Your estimate could not be saved. Enable browser storage or download a copy instead.', error: true });
    }
  }

  const restore = useCallback(() => {
    try {
      const draft = loadDraft();
      if (!draft) throw new Error('There is no saved estimate on this device yet.');
      setSelection(draft);
      setChosenRooms(ownRoomChoice(draft));
      setCouponError('');
      setFeedback({ message: 'Saved choices restored. Your estimate has been recalculated using the current rates.', error: false });
    } catch (error) {
      setFeedback({ message: error instanceof Error ? error.message : 'The saved estimate could not be loaded.', error: true });
    }
  }, []);

  useEffect(() => {
    if (restoreSaved) restore();
  }, [restoreSaved, restore]);

  function download() {
    if (!price) return;
    const text = [
      'PURI TOURS - INDICATIVE TRIP ESTIMATE', `Generated: ${localDate()}`,
      `Travel date: ${selection.startDate}`, `Travellers: ${selection.numberOfPeople} adults, ${selection.numberOfChildren} children`,
      `Duration: ${totalDays} days / ${nights} nights`, `Packages: ${selection.selectedPackages.map(id => destination.availablePackages[id].name).join(', ')}`,
      `Stay: ${destination.accommodationOptions[selection.accommodation].name}; ${selection.numberOfRooms} requested rooms`,
      `Cab: ${selection.cab ? destination.transportOptions[selection.cab].name : 'Package standard'}; ${price.vehicleCount} vehicle(s)`,
      `Meals: ${destination.mealOptions[selection.meals].name}`,
      `Extras: ${selection.addOns.map(id => destination.addOnServices[id].name).join(', ') || 'None'}`,
      `Sightseeing and activity allowance: ${formatPrice(price.basePackagePrice)}`, `Accommodation: ${formatPrice(price.accommodationPrice)}`,
      `Private transport and route allowances: ${formatPrice(price.transportPrice)}`, `Meals: ${formatPrice(price.mealPrice)}`,
      `Trip coordination: ${formatPrice(price.coordinationPrice)}`,
      `Rooms: ${price.roomDetails.totalRooms}; extra beds: ${price.roomDetails.extraBeds}; nights: ${price.roomDetails.nights}`,
      `Planned route: ${price.routeDetails.totalKilometres} km; extra mileage per vehicle: ${price.routeDetails.extraKilometresPerVehicle} km; extra hours per vehicle: ${price.routeDetails.extraHoursPerVehicle}`,
      `Extras: ${formatPrice(price.addOnPrice)}`, `Subtotal: ${formatPrice(price.subtotal)}`,
      `Seasonal adjustment: ${formatPrice(price.seasonalAdjustment)}`, `Quote rounding: ${formatPrice(price.roundingAdjustment)}`,
      `Group discount: -${formatPrice(price.groupDiscount)}`,
      `Coupon (${selection.appliedCoupon || 'none'}): -${formatPrice(price.couponDiscount)}`,
      `TOTAL ESTIMATE: ${formatPrice(price.finalTotal)}`, '',
      `Total excludes customer GST. Offers are capped and rounded in INR ${pricing.pricingPolicy.roundTo} increments; only the displayed savings apply.`,
      'This is not a reservation or payment receipt. Prices are indicative, not a binding quote.',
      'Accommodation is charged once by rooms and extra beds. Private vehicles are charged by group size and planned daily route usage.',
      'Driver allowances, estimated tolls, parking and entry allowances are modeled. Supplier minimum kilometres, festivals, foreign-national entry fees and costs above the planned allowances require a revised quote.',
      'Confirm hotels, vehicles, taxes, meal plans, availability and cancellation terms with an operator before paying.',
    ].join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `odisha-trip-${selection.startDate}.txt`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback({ message: 'Your estimate download has started. This is a planning document, not a booking confirmation.', error: false });
  }

  return <>
    <div className="notice" style={{ marginBottom: 25 }}>Your own Odisha, without the guesswork. These are indicative estimates, not live availability. No payment or reservation is made here.</div>
    <div className="planner-layout">
      <div className="planner-form">
        <section className="form-panel"><h2><span>01</span>Start with the essentials</h2><div className="field-grid">
          <label className="field">Travel date<input type="date" min={localDate()} value={selection.startDate} onChange={e => update('startDate', e.target.value)} required /></label>
          <label className="field">Adults<input type="number" min={1} max={50} value={selection.numberOfPeople} onChange={e => update('numberOfPeople', Number(e.target.value))} /></label>
          <label className="field">Children under 11<input type="number" min={0} max={20} value={selection.numberOfChildren} onChange={e => update('numberOfChildren', Number(e.target.value))} /><small>Reduced meal and activity rates. Children still need vehicle seats and room space.</small></label>
          <label className="field">Rooms<input type="number" min={Math.ceil((selection.numberOfPeople + selection.numberOfChildren) / 3)} max={maxRooms} disabled={!nights} value={selection.numberOfRooms} onChange={e => chooseRooms(Number(e.target.value))} /><small>Suggested at two adults per room. Fewer rooms add a third-guest bed. Every requested room is charged.</small></label>
        </div></section>
        <section className="form-panel"><h2><span>02</span>Choose your journey</h2><p className="inline-note">Combine journeys sequentially. Durations add together; route transfers need operator confirmation.</p><div className="choice-list">
          {catalog.packages.map(trip => {
            const rate = destination.availablePackages[trip.id];
            return <label className="choice" key={trip.id}><input type="checkbox" checked={selection.selectedPackages.includes(trip.id)} onChange={() => toggle('selectedPackages', trip.id)} /><span><b>{trip.title}</b><small>{rate.duration} days · {rate.description}</small></span><strong>{formatPrice(rate.basePricePerPerson)}<br /><small>/ adult, twin share</small></strong></label>;
          })}
        </div></section>
        <section className="form-panel"><h2><span>03</span>Find your comfort</h2><div className="field-grid">
          <label className="field">Stay category<select value={selection.accommodation} disabled={!nights} onChange={e => update('accommodation', e.target.value)}>{catalog.stays.map(stay => <option value={stay.id} key={stay.id}>{stay.category} - {destination.accommodationOptions[stay.id].name}</option>)}</select><small>{nights ? 'Room-only rates × rooms × nights, plus any third-guest beds. No duplicate package room charge.' : 'No overnight stay is needed for a day trip.'}</small></label>
          <label className="field">Your ride<select value={selection.cab || 'sedan'} onChange={e => update('cab', e.target.value)}>{Object.entries(destination.transportOptions).map(([id, cab]) => <option key={id} value={id}>{cab.name} · {cab.capacity} seats</option>)}</select><small>Vehicle count, route mileage, hours, overnight driver allowance and estimated tolls are included.</small></label>
          <label className="field">Meal plan<select value={selection.meals} onChange={e => update('meals', e.target.value)}>{Object.entries(destination.mealOptions).map(([id, meal]) => <option value={id} key={id}>{meal.name}{id !== 'included' && ` (${formatPrice(meal.pricePerDay)} / adult / day)`}</option>)}</select><small>Full-trip plans replace included meals, not added twice. Confirm menus and meal timings.</small></label>
        </div><p className="inline-note">Hotel and vehicle categories are illustrative. Specific properties, models, room occupancy and amenities require confirmation.</p></section>
        <section className="form-panel"><h2><span>04</span>A little something extra</h2><div className="choice-list">
          {Object.entries(destination.addOnServices).map(([id, addon]) => <label className="choice" key={id}><input type="checkbox" checked={selection.addOns.includes(id)} onChange={() => toggle('addOns', id)} /><span><b>{addon.name}</b><small>{addon.description}</small></span><strong>{formatPrice(addon.rate.price)}<br /><small>/ {addon.unit} / {addon.capacity} guests</small></strong></label>)}
        </div></section>
        <a className="price-bar" href="#trip-estimate"><span>{price ? <><small>Trip estimate before GST</small><strong>{formatPrice(price.finalTotal)}</strong></> : estimate.error ? 'Check your trip details' : 'Choose a date and journey for a price'}</span><span>{price ? 'See breakdown' : 'View estimate'}<ArrowDown size={16} /></span></a>
      </div>
      <aside className="estimate-panel" id="trip-estimate" aria-label="Trip estimate">
        <span className="eyebrow">YOUR JOURNEY, AT A GLANCE</span><h2>A little closer to Odisha.</h2>
        <button className="text-link" onClick={restore}><RotateCcw size={14} />Restore saved estimate</button>
        {feedback.message && <div role={feedback.error ? 'alert' : 'status'} className={`notice ${feedback.error ? 'error' : 'success'}`}>{feedback.message}{feedback.saved && <> <Link href="/saved">See it on your Saved page</Link></>}</div>}
        {estimate.error && <div role="alert" className="notice error">{estimate.error}</div>}
        {price ? <>
          <p className="estimate-meta">{totalDays} days · {nights} nights · {selection.numberOfPeople + selection.numberOfChildren} travellers<br />{pricing.seasonalPricing[calculator.getSeason(selection.startDate)].name}<br />{price.vehicleCount} {destination.transportOptions[selection.cab || 'sedan'].name} vehicle(s) · {price.routeDetails.totalKilometres} planned km<br />{price.roomDetails.totalRooms} room(s) · {price.roomDetails.extraBeds} extra bed(s) · {price.routeDetails.mealDays} meal-plan day(s)</p>
          <div className="estimate-rows" aria-live="polite">
            <div><span>Sightseeing & activities</span><strong>{formatPrice(price.basePackagePrice)}</strong></div>
            <div><span>Rooms & extra beds</span><strong>{formatPrice(price.accommodationPrice)}</strong></div>
            <div><span>Transport & route allowances</span><strong>{formatPrice(price.transportPrice)}</strong></div>
            <div><span>Meals</span><strong>{formatPrice(price.mealPrice)}</strong></div>
            <div><span>Experiences & extras</span><strong>{formatPrice(price.addOnPrice)}</strong></div>
            <div><span>Trip coordination</span><strong>{formatPrice(price.coordinationPrice)}</strong></div>
            <div><span>Seasonal adjustment</span><strong>{formatPrice(price.seasonalAdjustment)}</strong></div>
            {price.roundingAdjustment > .01 && <div><span>Quote rounding</span><strong>{formatPrice(price.roundingAdjustment)}</strong></div>}
            {price.groupDiscount > 0 && <div><span>Group savings</span><strong>-{formatPrice(price.groupDiscount)}</strong></div>}
            {price.couponDiscount > 0 && <div><span>Coupon savings</span><strong>-{formatPrice(price.couponDiscount)}</strong></div>}
          </div>
          {price.discountLimited && <p className="notice" role="status">Offers are capped for this itinerary and applied in {formatPrice(pricing.pricingPolicy.roundTo)} increments. Only the savings shown above apply.{selection.appliedCoupon && price.couponDiscount === 0 ? ' This coupon adds no further saving after group discounts.' : ''}</p>}
          <div className="estimate-total" aria-live="polite"><div>Trip estimate<small>Before GST · {formatPrice(price.pricePerPerson)} average / traveller</small></div><strong data-testid="estimate-total">{formatPrice(price.finalTotal)}</strong></div>
        </> : !estimate.error && <p>Select a travel date and at least one journey to see your detailed estimate.</p>}
        {selection.appliedCoupon ? <p className="inline-note">Coupon: {selection.appliedCoupon} <button className="text-link" onClick={() => { update('appliedCoupon', undefined); setCouponError(''); }}>Remove coupon</button></p> : <div className="coupon-row"><input aria-label="Coupon code" placeholder="Have a coupon?" value={coupon} onChange={e => setCoupon(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') applyCoupon(); }} /><button disabled={!price} onClick={applyCoupon}>Apply</button></div>}
        {couponError && <p role="alert" className="notice error">{couponError}</p>}
        <button className="button" disabled={!price} onClick={save}><Heart size={16} />Save my estimate</button>
        <button className="button button-outline" disabled={!price} onClick={download}><Download size={16} />Download trip summary</button>
        <p>GST is excluded. Prices include estimated route, driver, parking and activity allowances; costs beyond these allowances, festival rates and supplier minimum mileage require a revised quote. This is not a confirmed booking.</p>
      </aside>
    </div>
  </>;
}
