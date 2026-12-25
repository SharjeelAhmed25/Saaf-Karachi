"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { formatDate, Notice, PageHeading } from "@/components/citizen-ui";
import { completeWorkerTask, getWorkerTask, startWorkerTask, type WorkerTask } from "@/features/worker/worker-api";
import { useAuth } from "@/features/auth/auth-context";
import { readableApiError } from "@/lib/api";
import { useToast } from "@/components/toast-provider";

const taskStatusText = { assigned: "Assigned", in_progress: "In progress", completed_pending_review: "Awaiting admin review", verified: "Verified", cancelled: "Cancelled" };

export default function WorkerTaskDetailsPage() {
  const params = useParams<{ id: string }>();
  const { session } = useAuth();
  const toast = useToast();
  const [task, setTask] = useState<WorkerTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [completionNote, setCompletionNote] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const actionLock = useRef(false);
  const load = useCallback(async () => { if (!session) return; setLoading(true); setError(""); try { setTask((await getWorkerTask(session.token, params.id)).task); } catch (loadError) { setTask(null); setError(await readableApiError(loadError)); } finally { setLoading(false); } }, [params.id, session]);
  useEffect(() => { void load(); }, [load]);

  async function startTask() {
    if (!session || actionLock.current) return; actionLock.current = true; setBusy(true); setError(""); setFeedback("");
    try { const result = await startWorkerTask(session.token, params.id); setTask(result.task); setFeedback(result.message); toast.success(result.message); }
    catch (actionError) { const message = await readableApiError(actionError); setError(message); toast.error(message); }
    finally { actionLock.current = false; setBusy(false); }
  }

  async function completeTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!session || actionLock.current) return; actionLock.current = true; setBusy(true); setError(""); setFeedback("");
    try { const result = await completeWorkerTask(session.token, params.id, completionNote.trim(), evidenceUrl); setTask(result.task); setFeedback(result.message); toast.success(result.message); }
    catch (actionError) { const message = await readableApiError(actionError); setError(message); toast.error(message); }
    finally { actionLock.current = false; setBusy(false); }
  }

  if (loading) return <div className="space-y-4"><div className="h-10 w-2/3 animate-pulse rounded-xl bg-white" /><div className="h-64 animate-pulse rounded-2xl bg-white" /></div>;
  if (error && !task) return <><PageHeading eyebrow="Task details" title="Task unavailable" description="This task could not be loaded." /><div className="mb-5"><Notice onRetry={() => void load()}>{error}</Notice></div><Link href="/worker/tasks" className="text-sm font-semibold text-green-800">← Back to tasks</Link></>;
  if (!task) return null;
  return <>
    <Link href="/worker/tasks" className="mb-5 inline-flex text-xs font-semibold text-slate-500 hover:text-green-800">← Back to my tasks</Link>
    <PageHeading eyebrow={`${task.complaint.category} · Task ${task._id.slice(-6)}`} title={task.complaint.title} description={`Assigned ${formatDate(task.createdAt)} · ${taskStatusText[task.status]}`} />
    {error && <div className="mb-4"><Notice>{error}</Notice></div>}{feedback && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-green-900">{feedback}</div>}
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7"><h2 className="text-base font-semibold text-slate-800">Complaint details</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{task.complaint.description}</p>{task.complaint.imageUrl && <div className="mt-5"><p className="mb-2 text-xs font-semibold text-slate-600">Citizen image</p><a href={task.complaint.imageUrl} target="_blank" rel="noreferrer" className="break-all text-xs font-semibold text-green-800 underline">Open complaint image</a></div>}</section>
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7"><h2 className="text-base font-semibold text-slate-800">Cleanup location</h2><p className="mt-2 text-sm text-slate-600">{task.complaint.location.address || "Address not provided"}</p><div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Latitude</p><p className="mt-1 font-mono text-sm text-slate-700">{task.complaint.location.latitude}</p></div><div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Longitude</p><p className="mt-1 font-mono text-sm text-slate-700">{task.complaint.location.longitude}</p></div></div></section>
        {task.status === "assigned" && <section className="rounded-2xl border border-emerald-100 bg-[#f0fdf4] p-5 sm:p-6"><h2 className="font-semibold text-green-950">Ready to begin?</h2><p className="mt-1 text-sm text-green-900/70">Starting the task updates its status for the admin and citizen.</p><button disabled={busy} onClick={() => void startTask()} className="mt-4 rounded-xl bg-[#15803d] px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60">{busy ? "Starting…" : "Start task"}</button></section>}
        {task.status === "in_progress" && <form onSubmit={completeTask} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7"><p className="text-xs font-bold uppercase tracking-[0.15em] text-green-700">Submit for verification</p><h2 className="mt-1 text-lg font-semibold text-slate-800">Record the completed cleanup</h2><p className="mt-1 text-xs leading-5 text-slate-500">The task and complaint will move to completed pending review. An admin will verify the work.</p><label className="mt-5 block"><span className="mb-2 block text-sm font-semibold text-slate-700">Completion note</span><textarea required minLength={1} maxLength={2000} rows={4} value={completionNote} onChange={(event) => setCompletionNote(event.target.value)} placeholder="Describe the cleanup work completed…" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-50" /></label><label className="mt-4 block"><span className="mb-2 block text-sm font-semibold text-slate-700">Evidence image URL <span className="font-normal text-slate-400">(optional)</span></span><input type="url" value={evidenceUrl} onChange={(event) => setEvidenceUrl(event.target.value)} placeholder="https://…" className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none placeholder:text-slate-400 focus:border-green-600 focus:ring-4 focus:ring-green-50" /></label><button disabled={busy} type="submit" className="mt-5 rounded-xl bg-[#15803d] px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60">{busy ? "Submitting…" : "Submit completion for review"}</button></form>}
        {task.status === "completed_pending_review" && <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="text-sm font-semibold text-amber-950">Completion submitted for admin review</h2>{task.completionNote && <p className="mt-2 text-sm leading-6 text-amber-900/80">{task.completionNote}</p>}{task.evidenceUrl && <a href={task.evidenceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-semibold text-amber-900 underline">Open submitted evidence</a>}</section>}
        {task.status === "verified" && <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-medium text-green-900">This task has been verified by an administrator.</section>}
      </div>
      <aside className="h-fit rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6"><p className="text-xs font-bold uppercase tracking-[0.15em] text-green-700">Task progress</p><h2 className="mb-5 mt-1 text-lg font-semibold text-slate-800">{taskStatusText[task.status]}</h2><ol className="space-y-4"><li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-green-700 text-xs font-bold text-white">✓</span><div><p className="text-xs font-semibold text-slate-800">Assigned to you</p><p className="mt-1 text-[11px] text-slate-500">{formatDate(task.createdAt)}</p></div></li><li className="flex gap-3"><span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${task.startedAt ? "bg-green-700 text-white" : "border border-slate-200 text-slate-400"}`}>{task.startedAt ? "✓" : "2"}</span><div><p className={`text-xs font-semibold ${task.startedAt ? "text-slate-800" : "text-slate-400"}`}>Work started</p>{task.startedAt && <p className="mt-1 text-[11px] text-slate-500">{formatDate(task.startedAt)}</p>}</div></li><li className="flex gap-3"><span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${task.completedAt ? "bg-green-700 text-white" : "border border-slate-200 text-slate-400"}`}>{task.completedAt ? "✓" : "3"}</span><div><p className={`text-xs font-semibold ${task.completedAt ? "text-slate-800" : "text-slate-400"}`}>Submitted for review</p>{task.completedAt && <p className="mt-1 text-[11px] text-slate-500">{formatDate(task.completedAt)}</p>}</div></li></ol><p className="mt-5 border-t border-slate-100 pt-4 text-[11px] leading-5 text-slate-400">Only an administrator can verify completion and resolve the complaint.</p></aside>
    </div>
  </>;
}
