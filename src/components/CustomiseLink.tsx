'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { withQuery } from '@/utils/travel';

function PlannerLink({ packageId, date, adults }: { packageId: string; date?: string | null; adults?: string | null }) {
  return <Link className="button" href={withQuery('/plan', { package: packageId, date, adults })}>Customise this journey <ArrowUpRight size={17} /></Link>;
}

function SearchedPlannerLink({ packageId }: { packageId: string }) {
  const params = useSearchParams();
  return <PlannerLink packageId={packageId} date={params.get('date')} adults={params.get('adults')} />;
}

/** Keeps the homepage search details on the way to the planner while the tour page stays static. */
export default function CustomiseLink({ packageId }: { packageId: string }) {
  return <Suspense fallback={<PlannerLink packageId={packageId} />}><SearchedPlannerLink packageId={packageId} /></Suspense>;
}
