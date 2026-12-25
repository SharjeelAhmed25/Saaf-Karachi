"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ComplaintCard, EmptyState, Notice, PageHeading, StatCard } from "@/components/citizen-ui";
import { getAdminComplaints } from "@/features/admin/admin-api";
import { useAuth } from "@/features/auth/auth-context";
import { readableApiError } from "@/lib/api";
import type { ComplaintRecord } from "@/types/complaint";

export default function AdminDashboardPage() {
  const { session } = useAuth();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true); setError("");
    try { setComplaints((await getAdminComplaints(session.token)).complaints); }
    catch (loadError) { setError(await readableApiError(loadError)); }
    finally { setLoading(false); }
  }, [session]);
  useEffect(() => { void load(); }, [load]);
  const pending = complaints.filter((item) => item.status === "submitted").length;
  const assigned = complaints.filter((item) => item.status === "assigned" || item.status === "in_progress" || item.status === "completed_pending_review").length;
  const resolved = complaints.filter((item) => item.status === "resolved").length;
  return <>
    <PageHeading eyebrow="City operations" title="Good day, administrator." description="Review community reports and keep the response moving across Karachi." action={<Link href="/admin/complaints" className="rounded-xl bg-[#15803d] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-800">Review complaints →</Link>} />
    {error && <div className="mb-6"><Notice onRetry={() => void load()}>{error}</Notice></div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Total complaints" value={complaints.length} detail="All community reports" icon="≡" /><StatCard label="Pending review" value={pending} detail="Submitted and awaiting decision" icon="◷" tone="mint" /><StatCard label="Assigned / active" value={assigned} detail="With a response team" icon="↗" /><StatCard label="Resolved" value={resolved} detail="Verified as complete" icon="✓" tone="lime" /></div>
    <section className="mt-9"><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-green-700">Latest activity</p><h2 className="mt-1 text-xl font-semibold text-slate-800">Recent complaints</h2></div><Link href="/admin/complaints" className="text-xs font-semibold text-green-800">Open management →</Link></div>
      {loading ? <div className="space-y-3"><div className="h-24 animate-pulse rounded-2xl bg-white" /><div className="h-24 animate-pulse rounded-2xl bg-white" /></div> : !error && complaints.length === 0 ? <EmptyState title="No complaints to review" description="New citizen reports will appear here after they are submitted." /> : !error && <div className="space-y-3">{complaints.slice(0, 5).map((complaint) => <AdminComplaintCard key={complaint._id} complaint={complaint} />)}</div>}
    </section>
  </>;
}

function AdminComplaintCard({ complaint }: { complaint: ComplaintRecord }) {
  return <Link href={`/admin/complaints?focus=${encodeURIComponent(complaint._id)}`} className="group flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-green-700">{complaint.category}</p><h3 className="mt-1 font-semibold text-slate-800 group-hover:text-green-800">{complaint.title}</h3><p className="mt-1 text-xs text-slate-500">{complaint.location.address || complaint.description}</p></div><span className="text-xs font-semibold capitalize text-slate-600">{complaint.status.replaceAll("_", " ")} →</span></Link>;
}
