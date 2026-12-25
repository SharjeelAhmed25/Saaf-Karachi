"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ComplaintCard, EmptyState, Notice, PageHeading } from "@/components/citizen-ui";
import { useAuth } from "@/features/auth/auth-context";
import { getMyComplaints } from "@/features/complaints/complaint-api";
import { readableApiError } from "@/lib/api";
import type { ComplaintRecord } from "@/types/complaint";

export default function MyComplaintsPage() {
  const { session } = useAuth();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true); setError("");
    try { setComplaints((await getMyComplaints(session.token)).complaints); }
    catch (loadError) { setError(await readableApiError(loadError)); }
    finally { setLoading(false); }
  }, [session]);
  useEffect(() => { void load(); }, [load]);

  return <>
    <PageHeading eyebrow="Your reports" title="My complaints" description="Follow each report and see the latest response status." action={<Link href="/citizen/complaints/new" className="rounded-xl bg-[#15803d] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-800">+ New complaint</Link>} />
    {error && <div className="mb-5"><Notice onRetry={() => void load()}>{error}</Notice></div>}
    {loading ? <div className="space-y-3"><div className="h-24 animate-pulse rounded-2xl bg-white" /><div className="h-24 animate-pulse rounded-2xl bg-white" /><div className="h-24 animate-pulse rounded-2xl bg-white" /></div>
      : !error && complaints.length === 0 ? <EmptyState title="No complaints yet" description="Your reports will appear here as soon as you submit one." action={<Link href="/citizen/complaints/new" className="rounded-xl bg-[#15803d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800">Submit a report</Link>} />
        : !error && <div className="space-y-3">{complaints.map((complaint) => <ComplaintCard key={complaint._id} complaint={complaint} />)}</div>}
    {!loading && !error && complaints.length > 0 && <p className="mt-5 text-center text-xs text-slate-400">Showing {complaints.length} {complaints.length === 1 ? "report" : "reports"}</p>}
  </>;
}
