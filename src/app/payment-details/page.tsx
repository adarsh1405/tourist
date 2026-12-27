import Link from 'next/link';

export const metadata = { title: 'Planning & payment guidance' };

export default function PaymentDetailsPage() {
  return <article className="container prose-page">
    <span className="eyebrow">CLARITY BEFORE COMMITMENT</span><h1>Plan first. Confirm before paying.</h1>
    <div className="notice">Puri Tours provides indicative estimates. There is no checkout, payment gateway or live reservation service on this website.</div>
    <h2>1. Build your journey</h2>
    <p>Choose your dates, travellers, rooms, stay category, cab and extras in the <Link href="/plan">trip planner</Link>. Package-card prices are a normal-season reference per adult for two adults sharing a standard double room and sedan, not a flat fare for every group size.</p>
    <h2>2. Know what you are paying for</h2>
    <p>Accommodation is charged once by requested rooms, nights and third-guest beds. Children use room space and vehicle seats; lower meal and activity rates apply where configured, not a blanket half-price package.</p>
    <p>Transport includes the required vehicle count, planned daily distance/hours, driver allowances and estimated tolls/parking. Listed cab day rates cover 8 hours / 80 km. Outstation minimum kilometres, route changes and extra use require confirmation.</p>
    <p>Full-trip meal plans replace package meals rather than charging them twice. Guides and experiences scale to the configured group capacity. Trip coordination and seasonal adjustments are shown separately.</p>
    <h2>3. Understand savings and exclusions</h2>
    <p>Group offers and coupons share an eligibility limit. Savings may be lower than the offer maximum, are applied in INR 50 increments, and are explicitly shown before saving or downloading. No discount is promised beyond the displayed amount.</p>
    <p>GST is excluded. These estimates use planning allowances, not confirmed supplier quotations. Festival rates, foreign-national entry fees, minimum-mileage contracts and spending beyond the planned allowances can change the final quote.</p>
    <h2>4. Confirm before payment</h2>
    <p>Independently verify your operator and obtain named accommodation, vehicle details, a written itinerary, final tax-inclusive price, cancellation policy and confirmation of availability. This site does not submit enquiries or collect payment details.</p>
    <h2>5. Keep a copy</h2>
    <p>Save your estimate on this device or download the itemised summary. Saved choices are recalculated with current rates. Estimates saved under the old flat-package pricing model must be rebuilt.</p>
    <Link className="button" href="/plan">Build my trip estimate</Link>
  </article>;
}
