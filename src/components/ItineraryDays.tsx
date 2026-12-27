'use client';

import { BedDouble, CarFront, MapPin, Plus, RotateCcw, UtensilsCrossed, X } from 'lucide-react';
import type { BookingSelection } from '@/types/booking';
import { priceChange, toggleActivity, tripDays } from '@/utils/itinerary';
import { destination } from '@/utils/travel';
import PriceChange from './PriceChange';

export type TripPart = 'stay' | 'ride' | 'meals';

const weekdayNames = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const hoursLabel = (hours: number) => `${hours} ${hours === 1 ? 'hour' : 'hours'}`;

export default function ItineraryDays({ selection, vehicles, onChange, onChoose }: {
  selection: BookingSelection; vehicles: number | null; onChange: (selection: BookingSelection) => void; onChoose: (part: TripPart) => void;
}) {
  const days = tripDays(selection);
  const ride = destination.transportOptions[selection.cab || 'sedan'];
  const stay = destination.accommodationOptions[selection.accommodation];
  const travellers = selection.numberOfPeople + selection.numberOfChildren;
  const extraBeds = Math.max(0, travellers - selection.numberOfRooms * 2);

  return <>
    <nav className="day-nav" aria-label="Trip days">{days.map(day => <a key={day.number} href={`#day-${day.number}`}><b>Day {day.number}</b><span>{day.date || day.place}</span></a>)}</nav>
    {days.map(day => <section className="day-card" id={`day-${day.number}`} key={`${day.packageId}-${day.day}`} aria-label={`Day ${day.number}`}>
      <header><span className="day-number">Day {day.number}</span><div><h3>{day.title}</h3><p>{day.date && `${day.date} · `}<MapPin size={13} />{day.place}</p></div></header>

      <div className="day-row"><CarFront size={19} /><div><h4>{ride.name}{vehicles !== null && vehicles > 1 && ` × ${vehicles}`}</h4><p>Private car with driver · about {day.kilometres} km · {hoursLabel(day.hours)}</p></div>
        <button type="button" className="row-action" aria-label={`Change ride, day ${day.number}`} onClick={() => onChoose('ride')}>Change</button></div>

      <ul className="sights">{day.included.map(sight => {
        const next = toggleActivity(selection, 'removedActivities', sight.key);
        return <li className={sight.dropped ? 'dropped' : ''} key={sight.key}><MapPin size={19} /><div><h4>{sight.info.name}</h4>
          {sight.dropped ? <p>Removed from your trip</p> : <><p>{sight.info.description}</p><small>{hoursLabel(sight.rate.hours)}</small></>}
          {sight.closed && !sight.dropped && <p className="closed-note">Usually closed on {weekdayNames[sight.info.closedOn![0]]}. Remove it or change your travel date.</p>}</div>
          <button type="button" className="row-action" aria-label={`${sight.dropped ? 'Add back' : 'Remove'} ${sight.info.name}, day ${day.number}`} onClick={() => onChange(next)}>
            {sight.dropped ? <RotateCcw size={14} /> : <X size={14} />}{sight.dropped ? 'Add back' : 'Remove'}<PriceChange amount={priceChange(selection, next)} /></button></li>;
      })}
      {day.extra.map(sight => {
        const next = toggleActivity(selection, 'addedActivities', sight.key);
        return <li className="added" key={sight.key}><Plus size={19} /><div><h4>{sight.info.name}</h4><p>{sight.info.description}</p><small>Added by you · {hoursLabel(sight.rate.hours)}</small>
          {sight.closed && <p className="closed-note">Usually closed on {weekdayNames[sight.info.closedOn![0]]}. Remove it or change your travel date.</p>}</div>
          <button type="button" className="row-action" aria-label={`Remove ${sight.info.name}, day ${day.number}`} onClick={() => onChange(next)}><X size={14} />Remove<PriceChange amount={priceChange(selection, next)} /></button></li>;
      })}</ul>

      {day.options.length > 0 && <details className="add-sights"><summary><Plus size={16} />Add to day {day.number}<span>{day.options.length} {day.options.length === 1 ? 'idea' : 'ideas'}</span></summary>
        <ul>{day.options.map(sight => {
          const next = toggleActivity(selection, 'addedActivities', sight.key);
          const blocked = sight.closed ? `Usually closed on ${weekdayNames[sight.info.closedOn![0]]}` : !sight.fits ? 'This day is full. Remove a sight first.' : '';
          return <li key={sight.key}><div><h4>{sight.info.name}</h4><p>{sight.info.description}</p><small>{hoursLabel(sight.rate.hours)}{sight.rate.extraKilometres > 0 && ` · ${sight.rate.extraKilometres} km more`}{blocked && ` · ${blocked}`}</small></div>
            <button type="button" className="row-action" aria-label={`Add ${sight.info.name}, day ${day.number}`} disabled={Boolean(blocked)} onClick={() => onChange(next)}><Plus size={14} />Add{!blocked && <PriceChange amount={priceChange(selection, next)} />}</button></li>;
        })}</ul></details>}

      <div className="day-row"><UtensilsCrossed size={19} /><div><h4>{day.meals ? (selection.meals === 'non-vegetarian' ? 'Mixed meals' : 'Vegetarian meals') : 'Meals not included'}</h4><p>{day.meals ? 'Included today' : 'Add a meal plan, or eat out as you go'}</p></div>
        <button type="button" className="row-action" aria-label={`Change meals, day ${day.number}`} onClick={() => onChoose('meals')}>Change</button></div>

      {day.overnight && <div className="day-row"><BedDouble size={19} /><div><h4>{stay.name}</h4><p>Night {day.number} · {selection.numberOfRooms} {selection.numberOfRooms === 1 ? 'room' : 'rooms'}{extraBeds > 0 && ` · ${extraBeds} extra ${extraBeds === 1 ? 'bed' : 'beds'}`}</p></div>
        <button type="button" className="row-action" aria-label={`Change stay, day ${day.number}`} onClick={() => onChoose('stay')}>Change</button></div>}
    </section>)}
  </>;
}
