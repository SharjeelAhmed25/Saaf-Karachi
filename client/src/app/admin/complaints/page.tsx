"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState, Notice, PageHeading, StatusBadge, formatDate } from "@/components/citizen-ui";
import { useToast } from "@/components/toast-provider";
import { adminComplaintStatuses, approveComplaint, assignWorker, getAdminComplaints, getAdminWorkers, rejectComplaint, type AdminWorker } from "@/features/admin/admin-api";
import { useAuth } from "@/features/auth/auth-context";
import { readableApiError } from "@/lib/api";
import type { ComplaintRecord, ComplaintStatus } from "@/types/complaint";

const statusTitle: Record<ComplaintStatus, string> = { submitted: "Submitted", assigned: "Assigned", in_progress: "In progress", completed_pending_review: "Awaiting review", resolved: "Resolved", rejected: "Rejected" };
type ComplaintAction = "approve" | "reject" | "assign" | "";

export default function AdminComplaintsPage() {
  const { session } = useAuth();
  const toast = useToast();
  const params = useSearchParams();
  const focusId = params.get("focus");
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [workers, setWorkers] = useState<AdminWorker[]>([]);
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [workerError, setWorkerError] = useState("");
  const [workersLoading, setWorkersLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [busyAction, setBusyAction] = useState<ComplaintAction>("");
  const [expandedId, setExpandedId] = useState("");
  const [rejectingId, setRejectingId] = useState("");
  const [reason, setReason] = useState("");
  const [workerChoice, setWorkerChoice] = useState<Record<string, string>>({});
  const actionLock = useRef(false);

  const loadComplaints = useCallback(async (showLoading = true) => {
    if (!session) return;
    if (showLoading) setLoading(true);
    setError("");
    try {
      const result = await getAdminComplaints(session.token, { status, category });
      setComplaints(result.complaints);
      if (focusId) setExpandedId(focusId);
    } catch (loadError) {
      const message = await readableApiError(loadError);
      setError(message);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [session, status, category, focusId]);
  useEffect(() => { void loadComplaints(); }, [loadComplaints]);

  const loadWorkers = useCallback(async () => {
    if (!session) return;
    setWorkersLoading(true);
    setWorkerError("");
    try { setWorkers((await getAdminWorkers(session.token)).workers); }
    catch (loadError) { setWorkerError(await readableApiError(loadError)); }
    finally { setWorkersLoading(false); }
  }, [session]);
  useEffect(() => { void loadWorkers(); }, [loadWorkers]);

  const categories = useMemo(() => [...new Set(complaints.map((complaint) => complaint.category))].sort((a, b) => a.localeCompare(b)), [complaints]);

  async function runAction(id: string, kind: Exclude<ComplaintAction, "">, action: () => Promise<{ message: string }>) {
    if (!session || actionLock.current) return;
    actionLock.current = true;
    setBusyId(id);
    setBusyAction(kind);
    setError("");
    setRejectingId("");
    try {
      const result = await action();
      toast.success(result.message);
      setReason("");
      await loadComplaints(false);
    } catch (actionError) {
      const message = await readableApiError(actionError);
      setError(message);
      toast.error(message);
    } finally {
      actionLock.current = false;
      setBusyId("");
      setBusyAction("");
    }
  }

  function onReject(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    if (!session || actionLock.current) return;
    void runAction(id, "reject", () => rejectComplaint(session.token, id, reason));
  }

  return <>
    <PageHeading eyebrow="Complaint management" title="Community reports" description="Review submissions, record decisions, and assign approved complaints to a cleanup worker." />
    {error && <div className="mb-4"><Notice onRetry={() => void loadComplaints()}>{error}</Notice></div>}
    {workerError && <div className="mb-4"><Notice onRetry={() => void loadWorkers()}>{workerError}</Notice></div>}
    <section className="mb-5 grid gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-600">Filter by status</span><select value={status} onChange={(event) => setStatus(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600 focus:ring-4 focus:ring-green-50">{adminComplaintStatuses.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
      <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-600">Filter by category</span><select value={category} onChange={(event) => setCategory(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600 focus:ring-4 focus:ring-green-50"><option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
      <button type="button" onClick={() => { setStatus(""); setCategory(""); }} className="rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50">Clear filters</button>
    </section>
    {loading ? <div className="space-y-3" aria-label="Loading complaints"><div className="h-32 animate-pulse rounded-2xl bg-white" /><div className="h-32 animate-pulse rounded-2xl bg-white" /><div className="h-32 animate-pulse rounded-2xl bg-white" /></div>
      : !error && complaints.length === 0 ? <EmptyState title="No complaints match these filters" description="Try another status or category. New reports will appear here when citizens submit them." />
        : !error && <div className="space-y-3">{complaints.map((complaint) => {
          const expanded = expandedId === complaint._id;
          const pending = complaint.status === "submitted";
          const isBusy = busyId === complaint._id;
          return <article key={complaint._id} id={`complaint-${complaint._id}`} className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${focusId === complaint._id ? "border-green-300 ring-2 ring-green-100" : "border-slate-100"}`}>
            <button type="button" onClick={() => setExpandedId(expanded ? "" : complaint._id)} aria-expanded={expanded} className="flex w-full flex-col gap-3 p-4 text-left sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0"><div className="mb-1.5 flex flex-wrap items-center gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-green-700">{complaint.category}</span><span className="text-xs text-slate-400">· {formatDate(complaint.createdAt)}</span></div><h2 className="truncate text-sm font-semibold text-slate-800 sm:text-base">{complaint.title}</h2><p className="mt-1 line-clamp-1 text-xs text-slate-500">{complaint.location.address || complaint.description}</p></div>
              <span className="flex shrink-0 items-center gap-3"><StatusBadge status={complaint.status} /><span className="text-slate-400" aria-hidden="true">{expanded ? "−" : "+"}</span></span>
            </button>
            {expanded && <div className="border-t border-slate-100 px-4 pb-5 pt-4 sm:px-5">
              <div className="grid gap-4 md:grid-cols-2"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Description</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{complaint.description}</p>{complaint.imageUrl && <a href={complaint.imageUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-green-800 underline">Open image</a>}</div><div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Location</p><p className="mt-1 text-sm text-slate-700">{complaint.location.address || "Address not provided"}</p><p className="mt-2 font-mono text-[11px] text-slate-500">{complaint.location.latitude}, {complaint.location.longitude}</p><p className="mt-3 text-[10px] text-slate-400">Complaint ID · {complaint._id}</p></div></div>
              {pending && <div className="mt-5 border-t border-slate-100 pt-4">
                {complaint.approvedAt ? <div className="rounded-xl bg-emerald-50 px-4 py-3 text-xs font-medium text-green-900">Approved and ready for assignment.</div> : <div className="flex flex-wrap gap-2"><button type="button" disabled={isBusy || Boolean(busyId)} onClick={() => void runAction(complaint._id, "approve", () => approveComplaint(session!.token, complaint._id))} className="rounded-xl bg-[#15803d] px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60">{isBusy && busyAction === "approve" ? "Approving…" : "Approve complaint"}</button><button type="button" disabled={Boolean(busyId)} onClick={() => { setRejectingId(rejectingId === complaint._id ? "" : complaint._id); setReason(""); }} className="rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">Reject</button></div>}
                {rejectingId === complaint._id && <form onSubmit={(event) => onReject(event, complaint._id)} className="mt-3 rounded-xl border border-rose-100 bg-rose-50/60 p-4"><label className="block"><span className="mb-2 block text-xs font-semibold text-slate-700">Reason <span className="font-normal text-slate-400">(optional, up to 500 characters)</span></span><textarea maxLength={500} rows={2} value={reason} onChange={(event) => setReason(event.target.value)} className="w-full rounded-lg border border-rose-100 bg-white px-3 py-2 text-sm outline-none focus:border-rose-300" /></label><div className="mt-3 flex justify-end gap-2"><button type="button" disabled={Boolean(busyId)} onClick={() => setRejectingId("")} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 disabled:opacity-50">Cancel</button><button disabled={Boolean(busyId)} type="submit" className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">{isBusy && busyAction === "reject" ? "Rejecting…" : "Confirm rejection"}</button></div></form>}
              </div>}
              {pending && complaint.approvedAt && <div className="mt-5 border-t border-slate-100 pt-4"><p className="mb-2 text-xs font-semibold text-slate-700">Assign a cleanup worker</p>{workersLoading ? <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500" role="status">Loading available workers…</p> : workerError ? <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900">Worker list is unavailable. Use the retry message above.</p> : workers.length === 0 ? <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900">No active workers are available.</p> : <div className="flex flex-col gap-2 sm:flex-row"><select aria-label={`Worker for ${complaint.title}`} value={workerChoice[complaint._id] ?? ""} onChange={(event) => setWorkerChoice((current) => ({ ...current, [complaint._id]: event.target.value }))} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600"><option value="">Choose an available worker</option>{workers.map((worker) => <option key={worker._id} value={worker._id}>{worker.name} · {worker.email}</option>)}</select><button type="button" disabled={!workerChoice[complaint._id] || Boolean(busyId)} onClick={() => void runAction(complaint._id, "assign", () => assignWorker(session!.token, complaint._id, workerChoice[complaint._id]))} className="rounded-xl bg-[#15803d] px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50">{isBusy && busyAction === "assign" ? "Assigning…" : "Assign worker"}</button></div>}</div>}
              {!pending && <p className="mt-4 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">Current status: {statusTitle[complaint.status]}</p>}
            </div>}
          </article>;
        })}</div>}
  </>;
}
