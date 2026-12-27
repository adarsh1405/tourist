import Link from 'next/link';

export default function NotFound() {
  return <div className="container section"><div className="empty-state"><span className="eyebrow">A SMALL DETOUR</span><h1>This path is still unexplored.</h1><p>We couldn&apos;t find that page. Your next Odisha journey is still waiting.</p><Link href="/" className="button">Back to discovering</Link></div></div>;
}
