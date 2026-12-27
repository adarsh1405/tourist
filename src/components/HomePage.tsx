'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Check, Compass, Heart, MapPin, Search, SlidersHorizontal, Sparkles, Sun, Users, Waves } from 'lucide-react';
import { catalog, destination, filterPackages, formatPrice, localDate, withQuery, type TripDetails } from '@/utils/travel';
import PackageCard from './PackageCard';
import ComfortExplorer from './ComfortExplorer';

export default function HomePage() {
  const [category, setCategory] = useState('All');
  const [place, setPlace] = useState('');
  const [budget, setBudget] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [searchPlace, setSearchPlace] = useState('');
  const [date, setDate] = useState('');
  const [travellers, setTravellers] = useState('2');
  const details: TripDetails = date || travellers !== '2' ? { date, adults: travellers } : {};
  const trips = filterPackages(category, place, budget);
  const categories = ['All', ...new Set(catalog.packages.map(pkg => pkg.category))];

  function search(event: React.FormEvent) {
    event.preventDefault();
    setPlace(searchPlace);
    setCategory('All');
    setExpanded(true);
    document.getElementById('packages')?.scrollIntoView({ behavior: 'smooth' });
  }

  return <>
    <section className="hero">
      <Image className="hero-image" src={catalog.hero.image} alt={catalog.hero.alt} fill priority sizes="100vw" />
      <div className="hero-shade" />
      <div className="container hero-content">
        <span className="hero-kicker"><span /> GO BEYOND THE ORDINARY</span>
        <h1>Some journeys<br />stay with you.<br /><em>Odisha is one.</em></h1>
        <p>Ancient temples. Untouched coastlines. Living traditions.<br className="desktop-break" /> Discover a side of India that feels a little more soulful.</p>
        <div className="hero-actions"><a className="button button-saffron" href="#packages">Find your Odisha <ArrowUpRight size={18} /></a><Link className="hero-secondary" href="/gallery">A glimpse of the journey <ArrowRight size={17} /></Link></div>
        <div className="hero-bottom"><span><MapPin size={15} />{catalog.hero.caption}</span><span className="hero-scroll">A slower kind of discovery <ArrowDown size={15} /></span></div>
      </div>
      <span className="hero-stamp" aria-hidden="true"><Sun size={40} strokeWidth={1} /><span>ROOTED IN CULTURE<br />MADE FOR YOU</span></span>
    </section>

    <div className="container search-wrap">
      <form className="trip-search" onSubmit={search}>
        <label><span><MapPin size={16} />WHERE TO?</span><select value={searchPlace} onChange={e => setSearchPlace(e.target.value)} aria-label="Destination"><option value="">All of Odisha</option>{catalog.destinations.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label><span><CalendarDays size={16} />WHEN?</span><input aria-label="Travel date" type="date" min={localDate()} value={date} onChange={e => setDate(e.target.value)} /></label>
        <label><span><Users size={16} />WHO&apos;S COMING?</span><select aria-label="Travellers" value={travellers} onChange={e => setTravellers(e.target.value)}>{[1, 2, 3, 4, 5, 6, 8, 12].map(value => <option key={value} value={value}>{value} {value === 1 ? 'traveller' : 'travellers'}</option>)}</select></label>
        <button className="button search-button" type="submit"><Search size={18} />Explore journeys</button>
      </form>
      <div className="trust-row"><span><Compass />Locally inspired journeys</span><span><SlidersHorizontal />Your pace, your preferences</span><span><Check />Clear, configurable estimates</span><span><Heart />Culture at the heart</span></div>
    </div>

    <section id="destinations" className="section container">
      <div className="section-heading"><div><span className="eyebrow">ONE STATE. SO MANY WORLDS.</span><h2>Where will your curiosity take you?</h2><p>A sacred city, a quiet shore, or a village full of stories.</p></div><Link href="/gallery" className="text-link">Explore the photo journal <ArrowUpRight size={18} /></Link></div>
      <div className="destination-grid">{catalog.destinations.map((item, index) => <a key={item.id} href="#packages" className="destination-card" onClick={() => { setPlace(item.id); setSearchPlace(item.id); setCategory('All'); setBudget(0); setExpanded(true); }}>
        <Image src={item.image} alt={item.description} fill sizes="(max-width: 640px) 70vw, (max-width: 1000px) 33vw, 20vw" /><span className="destination-number">0{index + 1}</span><div><span>{item.category}</span><h3>{item.name}<ArrowUpRight size={20} /></h3></div>
      </a>)}</div>
    </section>

    <section className="section journeys-section" id="packages"><div className="container">
      <div className="section-heading"><div><span className="eyebrow">LESS PLANNING. MORE LIVING.</span><h2>Good journeys begin here.</h2><p>Thoughtfully put together. Ready to make your own.</p></div><Link className="text-link" href={withQuery('/plan', { ...details })}>Build a custom journey <ArrowUpRight size={18} /></Link></div>
      <div className="package-toolbar"><div className="filter-chips" aria-label="Journey categories">{categories.map(item => <button key={item} className={`chip ${category === item ? 'active' : ''}`} aria-pressed={category === item} onClick={() => setCategory(item)}>{item === 'All' && <Sparkles size={14} />}{item === 'All' ? 'All journeys' : item}</button>)}</div><div className="inline-filters"><select aria-label="Filter by destination" value={place} onChange={e => setPlace(e.target.value)}><option value="">All destinations</option>{catalog.destinations.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select><select aria-label="Package budget" value={budget} onChange={e => setBudget(Number(e.target.value))}><option value={0}>Any budget</option><option value={3000}>Up to ₹3,000</option><option value={5000}>Up to ₹5,000</option><option value={10000}>Up to ₹10,000</option></select></div></div>
      {date && <p className="search-context">Planning for {date} · {travellers} travellers. <Link href={withQuery('/plan', { ...details })}>Use these details in your estimate <ArrowRight size={14} /></Link> Dates do not indicate live availability.</p>}
      <p className="results-count" aria-live="polite">{trips.length} journeys to discover · Per-adult reference: 2 adults, standard double room and sedan in normal season, before GST. Your group is priced by actual rooms and vehicles.</p>
      <div className="package-grid">{(expanded ? trips : trips.slice(0, 3)).map(trip => <PackageCard key={trip.id} trip={trip} details={details} />)}</div>
      {!trips.length && <div className="empty-state"><Compass size={32} /><h3>A different path, perhaps?</h3><p>No journeys match these filters. Try another destination or budget.</p><button className="button" onClick={() => { setCategory('All'); setPlace(''); setBudget(0); }}>Reset filters</button></div>}
      {!expanded && trips.length > 3 && <div className="center-action"><button className="button button-outline" onClick={() => setExpanded(true)}>Discover all {trips.length} journeys <ArrowRight size={16} /></button></div>}
    </div></section>

    <section id="culture" className="culture-section">
      <div className="culture-photo"><Image src={catalog.experiences[0].image} alt="Pattachitra artist at work in Raghurajpur" fill sizes="(max-width: 800px) 100vw, 50vw" /><span>RAGHURAJPUR · THE HERITAGE CRAFTS VILLAGE</span></div>
      <div className="culture-content"><Sun size={40} strokeWidth={1} /><span className="eyebrow">NOT JUST SIGHTSEEING. SOUL-SEEING.</span><h2>The real Odisha<br />is in the details.</h2><p>{catalog.experiences[0].description}</p><p>In a painter&apos;s patient brushstroke. In the colours of Pipili. In the simple warmth of a welcome. Come for the places. Stay for the feeling.</p><Link href="/tour-package/cultural-heritage" className="button button-cream">Meet Odisha, beyond the postcard <ArrowUpRight size={17} /></Link></div>
    </section>

    <ComfortExplorer details={details} />

    <section className="section fleet-section" id="cabs" aria-labelledby="fleet-heading">
      <div className="container">
        <div className="section-heading">
          <div><span className="eyebrow">GOOD COMPANY. A COMFORTABLE RIDE.</span><h2 id="fleet-heading">The right ride for your Odisha.</h2><p>From a quiet getaway for two to a journey with the whole gang.</p></div>
          <Link className="text-link" href={withQuery('/plan', { ...details })}>Plan your road trip <ArrowUpRight size={18} /></Link>
        </div>
        <div className="fleet-grid">
          {catalog.cabs.map(cab => {
            const rate = destination.transportOptions[cab.id];
            return <article className="fleet-card" key={cab.id}>
              <div className="fleet-photo">
                <Image src={cab.image} alt={cab.imageAlt} fill sizes="(max-width: 600px) 320px, (max-width: 1100px) 50vw, 25vw" style={{ objectPosition: cab.imagePosition }} />
                <span className="fleet-seats"><Users size={14} />Up to {rate.capacity} travellers</span>
              </div>
              <div className="fleet-content">
                <h3>{cab.title}</h3><p>{cab.tagline}</p>
                <ul>{rate.features.map(feature => <li key={feature}><Check size={14} />{feature}</li>)}</ul>
                <div className="fleet-price"><span>{rate.includedHoursPerDay} hours / {rate.includedKmPerDay} km · before GST</span><strong>{formatPrice(rate.pricePerDay)} <small>/ vehicle / day</small></strong></div>
                <Link className="button button-outline" href={withQuery('/plan', { cab: cab.id, ...details })}>Plan with {cab.title}<ArrowUpRight size={16} /></Link>
              </div>
            </article>;
          })}
        </div>
        <p className="section-note">Representative photos, not confirmed inventory. Local day rates include fuel and a driver within the stated allowance. Trip estimates add planned excess km/hours, overnight driver allowance and estimated tolls/parking. Confirm outstation minimum kilometres, festival prices and GST.</p>
        <details className="fleet-credits" id="cab-photo-credits"><summary>Vehicle photo credits & licenses<span>+</span></summary>
          <ul>{catalog.cabs.map(cab => <li key={cab.id}><a href={cab.photoSource} target="_blank" rel="noopener noreferrer">{cab.title} photo</a> by {cab.photoAuthor} · <a href={cab.photoLicenseUrl} target="_blank" rel="noopener noreferrer">{cab.photoLicense}</a></li>)}</ul>
          <p>Photos resized and converted to WebP; display crops vary by screen size. Each image remains available under its linked license. Photos do not imply endorsement by the photographer or vehicle manufacturer.</p>
        </details>
      </div>
    </section>

    <section className="section container why-section"><div className="section-heading"><div><span className="eyebrow">TRAVEL THAT FEELS RIGHT</span><h2>A little more thoughtful.<br />A lot more you.</h2></div><p>Space for the unplanned.<br />Clarity for everything else.</p></div><div className="values-grid">{[
      { icon: Compass, title: 'Rooted in the region', text: 'Journeys centred on Odisha, from its iconic heritage to its living craft traditions.' },
      { icon: SlidersHorizontal, title: 'Never one-size-fits-all', text: 'Choose your pace, stay category, ride and extras. See your estimate change as you go.' },
      { icon: Waves, title: 'Room to slow down', text: 'Short escapes and longer explorations, with time to enjoy what brought you here.' },
      { icon: Heart, title: 'Keep what inspires you', text: 'Save journeys on this device and return to them when you are ready to plan.' },
    ].map(({ icon: Icon, title, text }) => <article key={title}><span className="value-icon"><Icon size={25} strokeWidth={1.4} /></span><h3>{title}</h3><p>{text}</p></article>)}</div></section>

    <section className="faq-section section" id="faq"><div className="container faq-layout"><div><span className="eyebrow">BEFORE YOU SET OFF</span><h2>A few things<br />worth knowing.</h2><p>Good journeys start with clear answers.</p></div><div>{catalog.faqs.map(faq => <details key={faq.question}><summary>{faq.question}<span>+</span></summary><p>{faq.answer}</p></details>)}</div></div></section>
    <section className="container final-cta"><div><span className="eyebrow">YOUR NEXT STORY STARTS HERE</span><h2>Let Odisha surprise you.</h2><p>A few choices. A journey that feels like yours.</p></div><Link href={withQuery('/plan', { ...details })} className="button button-saffron">Let&apos;s plan your trip <ArrowUpRight size={18} /></Link><Sun className="cta-sun" size={190} strokeWidth={0.5} aria-hidden="true" /></section>
  </>;
}
