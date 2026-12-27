import Link from 'next/link';
import { ArrowUpRight, Sun } from 'lucide-react';

export default function Footer() {
  return <footer className="site-footer">
    <div className="container footer-top">
      <div><Link href="/" className="brand"><Sun size={34} strokeWidth={1.3} /><span>Puri<span className="brand-light">Tours</span></span></Link><p>Not just a place to visit.<br />A place to feel.</p><span className="footer-note">Thoughtful journeys through Odisha.</span></div>
      <div><h3>Find your Odisha</h3><Link href="/#destinations">Explore destinations</Link><Link href="/#packages">Curated journeys</Link><Link href="/#comfort">Stays & cabs</Link><Link href="/gallery">Photo journal <ArrowUpRight size={13} /></Link></div>
      <div><h3>Make it yours</h3><Link href="/plan">Build a trip estimate</Link><Link href="/saved">Your saved journeys</Link><Link href="/#faq">Travel questions</Link><Link href="/payment-details">Booking & payment guidance</Link></div>
      <div className="footer-message"><span className="eyebrow">A LITTLE REMINDER</span><p>Travel slowly.<br />Tread lightly.<br />Take a story home.</p></div>
    </div>
    <div className="container footer-bottom"><span>© {new Date().getFullYear()} Puri Tours. Made for the curious traveller.</span><Link href="/terms-conditions">Terms & privacy</Link><span>Estimates, not live reservations. <Link href="/gallery#photo-credits">Photo credits</Link></span></div>
  </footer>;
}
