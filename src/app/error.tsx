'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="container section"><div className="empty-state" role="alert"><h1>Something interrupted the journey.</h1><p>We couldn&apos;t load this page. Please try again.</p><button className="button" onClick={reset}>Try again</button></div></div>;
}
