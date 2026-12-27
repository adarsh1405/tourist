'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, Check, Download, Heart, Pencil, Plus, RotateCcw, X } from 'lucide-react';
import type { BookingSelection } from '@/types/booking';
import { PricingCalculator } from '@/utils/pricing-calculator';
import { catalog, destination, formatPrice, guestsPerRoom, localDate, maxRooms, pricing, roomsFor, suggestedRooms } from '@/utils/travel';
import { draftKey, loadDraft, savedEstimate } from '@/utils/booking-draft';
import { customisations, priceChange, quote, resetItinerary, tripDays, withPackages } from '@/utils/itinerary';
import ChoiceDialog, { type Choice } from './ChoiceDialog';
import CountField from './CountField';
import ItineraryDays, { type TripPart } from './ItineraryDays';
import PriceChange from './PriceChange';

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
    if (!selection.selectedPackages.length) return { price: null, error: '' };
    try {
      if (selection.startDate && selection.startDate < localDate()) throw new Error('Choose a travel date today or later.');
      return { price: quote(selection), error: '' };
    } catch (error) {
      return { price: null, error: error instanceof Error ? error.message : 'The estimate could not be calculated.' };
    }
  }, [selection]);
  const price = estimate.price;
  // Without a date the total is a typical normal-season price, so it cannot be saved as an estimate yet.
  const ready = Boolean(price && selection.startDate);
  const [choosing, setChoosing] = useState<TripPart | null>(null);
  const [pickingJourney, setPickingJourney] = useState(false);
  const journeys = catalog.packages.filter(trip => selection.selectedPackages.includes(trip.id));
  const changes = customisations(selection);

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

  function change(next: BookingSelection) {
    setFeedback({ message: '', error: false });
    setSelection(next);
  }

  function withAddOn(id: string): BookingSelection {
    return { ...selection, addOns: selection.addOns.includes(id) ? selection.addOns.filter(item => item !== id) : [...selection.addOns, id] };
  }

  function chooseJourney(id: string) {
    change(withPackages(selection, [id]));
    setPickingJourney(false);
  }

  const parts: Record<TripPart, { title: string; note: string; selected: string; choices: () => Choice[]; select: (id: string) => BookingSelection }> = {
    stay: {
      title: 'Choose your stay', note: 'Applies to every night of the trip. Room categories are indicative; hotels are confirmed separately.', selected: selection.accommodation,
      select: id => ({ ...selection, accommodation: id }),
      choices: () => catalog.stays.map(stay => {
        const option = destination.accommodationOptions[stay.id];
        return { id: stay.id, title: option.name, description: stay.description, detail: `${formatPrice(option.roomRate.price)} per room per night · extra bed ${formatPrice(option.extraBedRate.price)}`, change: priceChange(selection, { ...selection, accommodation: stay.id }) };
      }),
    },
    ride: {
      title: 'Choose your ride', note: 'Applies to the whole trip, with a driver. We add another vehicle when your group needs one.', selected: selection.cab || 'sedan',
      select: id => ({ ...selection, cab: id }),
      choices: () => catalog.cabs.map(cab => {
        const option = destination.transportOptions[cab.id];
        const count = Math.ceil((selection.numberOfPeople + selection.numberOfChildren) / option.capacity);
        return { id: cab.id, title: option.name, description: option.description, detail: `${option.capacity} seats · ${count} ${count === 1 ? 'vehicle' : 'vehicles'} for your group`, image: { src: cab.image, alt: cab.imageAlt, position: cab.imagePosition }, change: priceChange(selection, { ...selection, cab: cab.id }) };
      }),
    },
    meals: {
      title: 'Choose your meals', note: 'A full meal plan covers every day and replaces any meals already included.', selected: selection.meals,
      select: id => ({ ...selection, meals: id }),
      choices: () => Object.entries(destination.mealOptions).map(([id, meal]) => ({ id, title: meal.name, description: meal.description, detail: id === 'included' ? undefined : `${formatPrice(meal.pricePerDay)} per adult per day`, change: priceChange(selection, { ...selection, meals: id }) })),
    },
  };

  function applyCoupon() {
    try {
      const code = coupon.trim().toUpperCase();
      if (!code) throw new Error('Enter a coupon code.');
      quote({ ...selection, appliedCoupon: code });
      update('appliedCoupon', code);
      setCoupon('');
      setCouponError('');
    } catch (error) {
      setCouponError(error instanceof Error ? error.message : 'Coupon could not be applied.');
    }
  }

  function save() {
    if (!ready) return;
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
      setPickingJourney(false);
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
    if (!price || !ready) return;
    const text = [
      'PURI TOURS - INDICATIVE TRIP ESTIMATE', `Generated: ${localDate()}`,
      `Travel date: ${selection.startDate}`, `Travellers: ${selection.numberOfPeople} adults, ${selection.numberOfChildren} children`,
      `Duration: ${totalDays} days / ${nights} nights`, `Packages: ${selection.selectedPackages.map(id => destination.availablePackages[id].name).join(', ')}`,
      `Stay: ${destination.accommodationOptions[selection.accommodation].name}; ${selection.numberOfRooms} requested rooms`,
      `Cab: ${selection.cab ? destination.transportOptions[selection.cab].name : 'Package standard'}; ${price.vehicleCount} vehicle(s)`,
      `Meals: ${destination.mealOptions[selection.meals].name}`,
      `Extras: ${selection.addOns.map(id => destination.addOnServices[id].name).join(', ') || 'None'}`, '',
      'ITINERARY',
      ...tripDays(selection).map(day => `Day ${day.number} (${day.date}) ${day.title}: ${[...day.included.filter(sight => !sight.dropped), ...day.extra].map(sight => sight.info.name).join(', ') || 'Free day'}`),
      `Your changes: ${changes.join('; ') || 'None'}`, '',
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
    <section className="trip-basics" aria-label="Trip basics">
      <div className="field"><label htmlFor="travel-date">Travel date</label><input id="travel-date" type="date" min={localDate()} value={selection.startDate} onChange={e => update('startDate', e.target.value)} required /></div>
      <CountField label="Adults" min={1} max={50} value={selection.numberOfPeople} onChange={value => update('numberOfPeople', value)} />
      <CountField label="Children under 11" min={0} max={20} value={selection.numberOfChildren} onChange={value => update('numberOfChildren', value)} />
      <CountField label="Rooms" min={suggestedRooms(selection.numberOfPeople, selection.numberOfChildren)} max={maxRooms} disabled={!nights && journeys.length > 0} value={selection.numberOfRooms} onChange={chooseRooms}
        note={!nights && journeys.length ? 'Not needed for a day trip.' : `Up to ${guestsPerRoom} guests per room. The third gets an extra bed.`} />
    </section>
    <div className="planner-layout">
      <div className="planner-form">
        {journeys.length > 0 && !pickingJourney ? <>
          <div className="trip-heading"><div><span className="eyebrow">YOUR READY ITINERARY</span><h2>{journeys.map(trip => trip.title).join(' + ')}</h2><p>{totalDays} {totalDays === 1 ? 'day' : 'days'} · {nights} {nights === 1 ? 'night' : 'nights'}. Remove, add or change anything below and watch the price update.</p></div>
            <button type="button" className="text-link" onClick={() => setPickingJourney(true)}><Pencil size={14} />Change journey</button></div>
          <ItineraryDays selection={selection} vehicles={price?.vehicleCount ?? null} onChange={change} onChoose={setChoosing} />
          <section className="day-card" aria-label="Trip extras"><header><div><h3>Make it special</h3><p>Optional extras for the whole trip</p></div></header>
            <ul className="sights">{Object.entries(destination.addOnServices).map(([id, addon]) => {
              const chosen = selection.addOns.includes(id);
              return <li className={chosen ? 'added' : ''} key={id}>{chosen ? <Check size={19} /> : <Plus size={19} />}<div><h4>{addon.name}</h4><p>{addon.description}</p></div>
                <button type="button" className="row-action" aria-label={`${chosen ? 'Remove' : 'Add'} ${addon.name}`} onClick={() => change(withAddOn(id))}>{chosen ? <X size={14} /> : <Plus size={14} />}{chosen ? 'Remove' : 'Add'}<PriceChange amount={priceChange(selection, withAddOn(id))} /></button></li>;
            })}</ul></section>
          <details className="day-card more-journeys"><summary><Plus size={16} />Make the trip longer<span>Join another journey</span></summary>
            <p className="inline-note">Journeys run one after the other. Transfers between them need operator confirmation.</p>
            <ul className="sights">{catalog.packages.map(trip => {
              const chosen = selection.selectedPackages.includes(trip.id);
              if (chosen && journeys.length === 1) return null;
              const next = withPackages(selection, chosen ? selection.selectedPackages.filter(id => id !== trip.id) : [...selection.selectedPackages, trip.id]);
              const days = destination.availablePackages[trip.id].duration;
              return <li className={chosen ? 'added' : ''} key={trip.id}><div><h4>{trip.title}</h4><p>{days} {days === 1 ? 'day' : 'days'} · {destination.availablePackages[trip.id].description}</p></div>
                <button type="button" className="row-action" aria-label={`${chosen ? 'Remove' : 'Add'} ${trip.title}`} onClick={() => change(next)}>{chosen ? <X size={14} /> : <Plus size={14} />}{chosen ? 'Remove' : 'Add'}<PriceChange amount={priceChange(selection, next)} /></button></li>;
            })}</ul></details>
        </> : <section aria-label="Choose a journey"><div className="trip-heading"><div><h2>Pick a journey to start with</h2><p>Each one opens as a ready day-by-day itinerary. You can change every part of it.</p></div>
          {journeys.length > 0 && <button type="button" className="text-link" onClick={() => setPickingJourney(false)}>Keep current journey</button>}</div>
          {!journeys.length && changes.length > 0 && <p className="notice">Already chosen: {changes.join(', ')}.</p>}
          <ul className="journey-list">{catalog.packages.map(trip => {
            const rate = destination.availablePackages[trip.id];
            return <li key={trip.id}><button type="button" aria-label={`Start with ${trip.title}`} onClick={() => chooseJourney(trip.id)}>
              <span className="journey-photo"><Image src={trip.image} alt="" fill sizes="(max-width: 640px) 120px, 180px" /></span>
              <span className="journey-text"><b>{trip.title}</b><span>{rate.duration} {rate.duration === 1 ? 'day' : 'days'} · {rate.description}</span></span>
              <span className="journey-price"><strong>{formatPrice(rate.basePricePerPerson)}</strong><span>per adult, 2 sharing</span></span></button></li>;
          })}</ul></section>}
        <a className="price-bar" href="#trip-estimate"><span>{price ? <><small>{ready ? 'Trip estimate before GST' : 'Typical price before GST'}</small><strong>{formatPrice(price.finalTotal)}</strong></> : estimate.error ? 'Check your trip details' : 'Choose a journey for a price'}</span><span>{price ? 'See breakdown' : 'View estimate'}<ArrowDown size={16} /></span></a>
      </div>
      <aside className="estimate-panel" id="trip-estimate" aria-label="Trip estimate">
        <span className="eyebrow">YOUR JOURNEY, AT A GLANCE</span><h2>A little closer to Odisha.</h2>
        <button className="text-link" onClick={restore}><RotateCcw size={14} />Restore saved estimate</button>
        {feedback.message && <div role={feedback.error ? 'alert' : 'status'} className={`notice ${feedback.error ? 'error' : 'success'}`}>{feedback.message}{feedback.saved && <> <Link href="/saved">See it on your Saved page</Link></>}</div>}
        {estimate.error && <div role="alert" className="notice error">{estimate.error}</div>}
        {price && !ready && <p className="notice" role="status">This is a typical price. Add your travel date for an exact estimate you can save.</p>}
        {changes.length > 0 && journeys.length > 0 && <div className="trip-changes"><b>Your changes</b><ul>{changes.map(item => <li key={item}>{item}</li>)}</ul><button type="button" className="text-link" onClick={() => change(resetItinerary(selection))}><RotateCcw size={14} />Reset to the original itinerary</button></div>}
        {price ? <>
          <p className="estimate-meta">{totalDays} days · {nights} nights · {selection.numberOfPeople + selection.numberOfChildren} travellers<br />{ready ? pricing.seasonalPricing[calculator.getSeason(selection.startDate)].name : 'Typical normal-season price'}<br />{price.vehicleCount} {destination.transportOptions[selection.cab || 'sedan'].name} vehicle(s) · {price.routeDetails.totalKilometres} planned km<br />{price.roomDetails.totalRooms} room(s) · {price.roomDetails.extraBeds} extra bed(s) · {price.routeDetails.mealDays} meal-plan day(s)</p>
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
          <div className="estimate-total" aria-live="polite"><div>{ready ? 'Trip estimate' : 'Typical price'}<small>Before GST · {formatPrice(price.pricePerPerson)} average / traveller</small></div><strong data-testid="estimate-total">{formatPrice(price.finalTotal)}</strong></div>
        </> : !estimate.error && <p>Pick a journey to see its itinerary and price.</p>}
        {selection.appliedCoupon ? <p className="inline-note">Coupon: {selection.appliedCoupon} <button className="text-link" onClick={() => { update('appliedCoupon', undefined); setCouponError(''); }}>Remove coupon</button></p> : <div className="coupon-row"><input aria-label="Coupon code" placeholder="Have a coupon?" value={coupon} onChange={e => setCoupon(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') applyCoupon(); }} /><button disabled={!price} onClick={applyCoupon}>Apply</button></div>}
        {couponError && <p role="alert" className="notice error">{couponError}</p>}
        <button className="button" disabled={!ready} onClick={save}><Heart size={16} />Save my estimate</button>
        <button className="button button-outline" disabled={!ready} onClick={download}><Download size={16} />Download trip summary</button>
        <p>GST is excluded. Prices include estimated route, driver, parking and activity allowances; costs beyond these allowances, festival rates and supplier minimum mileage require a revised quote. This is not a confirmed booking.</p>
      </aside>
    </div>
    {choosing && <ChoiceDialog key={choosing} title={parts[choosing].title} note={parts[choosing].note} choices={parts[choosing].choices()} selected={parts[choosing].selected}
      onSelect={id => change(parts[choosing].select(id))} onClose={() => setChoosing(null)} />}
  </>;
}
