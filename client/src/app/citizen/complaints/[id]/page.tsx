"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatDate, Notice, PageHeading, ProgressTimeline, StatusBadge } from "@/components/citizen-ui";
import { useAuth } from "@/features/auth/auth-context";
import { getComplaint } from "@/features/complaints/complaint-api";
import { readableApiError } from "@/lib/api";
import type { ComplaintRecord } from "@/types/complaint";

export default function ComplaintDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { session } = useAuth();
  const [complaint, setComplaint] = useState<ComplaintRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!session || !id) return;
    setLoading(true); setError("");
    try { setComplaint((await getComplaint(id, session.token)).complaint); }
    catch (loadError) { setComplaint(null); setError(await readableApiError(loadError)); }
    finally { setLoading(false); }
  }, [id, session]);
  useEffect(() => { void load(); }, [load]);

  if (loading) return <div className="space-y-4"><div className="h-10 w-2/3 animate-pulse rounded-xl bg-white" /><div className="h-64 animate-pulse rounded-2xl bg-white" /></div>;
  if (error) return <><PageHeading eyebrow="Complaint details" title="Report details" description="The latest report information could not be loaded." /><Notice onRetry={() => void load()}>{error}</Notice><Link href="/citizen/complaints" className="mt-5 inline-block text-sm font-semibold text-green-800">← Back to my complaints</Link></>;
  if (!complaint) return null;

  return <>
    <Link href="/citizen/complaints" className="mb-5 inline-flex text-xs font-semibold text-slate-500 hover:text-green-800">← Back to my complaints</Link>
    <PageHeading eyebrow={`Report · ${formatDate(complaint.createdAt)}`} title={complaint.title} description="Follow the response and see the information attached to your report." action={<StatusBadge status={complaint.status} />} />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7"><div className="flex flex-wrap items-center gap-2"><span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-green-800">{complaint.category}</span><span className="text-xs text-slate-400">Updated {formatDate(complaint.updatedAt)}</span></div><h2 className="mt-6 text-sm font-semibold text-slate-800">What you reported</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{complaint.description}</p>{complaint.imageUrl && <div className="mt-6"><h3 className="mb-2 text-xs font-semibold text-slate-600">Attached image</h3><a href={complaint.imageUrl} target="_blank" rel="noreferrer" className="break-all text-xs font-medium text-green-800 underline underline-offset-2">Open submitted image</a></div>}</section>
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7"><h2 className="text-base font-semibold text-slate-800">Location</h2><p className="mt-2 text-sm text-slate-600">{complaint.location.address || "Address not provided"}</p><div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Latitude</p><p className="mt-1 font-mono text-sm text-slate-700">{complaint.location.latitude}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Longitude</p><p className="mt-1 font-mono text-sm text-slate-700">{complaint.location.longitude}</p></div></div></section>
      </div>
      <aside className="h-fit rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7"><p className="text-xs font-bold uppercase tracking-[0.15em] text-green-700">Progress</p><h2 className="mb-6 mt-1 text-lg font-semibold text-slate-800">Your report journey</h2><ProgressTimeline complaint={complaint} /></aside>
    </div>
  </>;
}
