"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ComplaintCard, EmptyState, Notice, PageHeading, StatCard } from "@/components/citizen-ui";
import { useAuth } from "@/features/auth/auth-context";
import { getMyComplaints } from "@/features/complaints/complaint-api";
import { readableApiError } from "@/lib/api";
import type { ComplaintRecord } from "@/types/complaint";

export default function CitizenDashboardPage() {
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

  const resolved = complaints.filter((complaint) => complaint.status === "resolved").length;
  const pending = complaints.filter((complaint) => !["resolved", "rejected"].includes(complaint.status)).length;

  return <>
    <PageHeading eyebrow="Your citizen overview" title={`Hello, ${session?.user.name.split(" ")[0] ?? "there"}.`} description="Here is the latest on the reports you have shared with your city." action={<Link href="/citizen/complaints/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-800"><span className="text-lg leading-none">+</span> Report an issue</Link>} />
    {error && <div className="mb-6"><Notice onRetry={() => void load()}>{error}</Notice></div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard label="Total complaints" value={complaints.length} detail="Reports shared by you" icon="≡" />
      <StatCard label="Pending response" value={pending} detail="Still moving through the response" icon="◷" tone="mint" />
      <StatCard label="Resolved" value={resolved} detail="Verified and completed" icon="✓" tone="lime" />
    </div>
    <section className="mt-9">
      <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-green-700">Your activity</p><h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-800">Recent complaints</h2></div><Link href="/citizen/complaints" className="text-xs font-semibold text-green-800 hover:text-green-950">View all <span aria-hidden="true">→</span></Link></div>
      {loading ? <div className="space-y-3" aria-label="Loading complaints"><div className="h-24 animate-pulse rounded-2xl bg-white shadow-sm" /><div className="h-24 animate-pulse rounded-2xl bg-white shadow-sm" /></div>
        : !error && complaints.length === 0 ? <EmptyState title="Your first report starts here" description="Share a waste issue in your area and track its progress from this page." action={<Link href="/citizen/complaints/new" className="inline-flex rounded-xl bg-[#15803d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800">Create a complaint</Link>} />
          : !error && <div className="space-y-3">{complaints.slice(0, 4).map((complaint) => <ComplaintCard key={complaint._id} complaint={complaint} />)}</div>}
    </section>
    <div className="mt-8 rounded-2xl border border-emerald-100 bg-[#f0fdf4] p-5 sm:flex sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-green-900">Thank you for looking out for your neighborhood.</p><p className="mt-1 text-xs text-green-900/70">Clear reports help the response team understand what needs attention.</p></div><span className="mt-3 inline-block text-2xl text-[#15803d] sm:mt-0" aria-hidden="true">✳</span></div>
  </>;
}
