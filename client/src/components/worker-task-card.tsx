import Link from "next/link";
import type { WorkerTask } from "@/features/worker/worker-api";

export function WorkerTaskCard({ task }: { task: WorkerTask }) {
  const labels = { assigned: "Assigned", in_progress: "In progress", completed_pending_review: "Awaiting admin review", verified: "Verified", cancelled: "Cancelled" };
  const tones = { assigned: "bg-lime-100 text-lime-800", in_progress: "bg-emerald-100 text-emerald-800", completed_pending_review: "bg-amber-100 text-amber-800", verified: "bg-green-100 text-green-800", cancelled: "bg-slate-100 text-slate-600" };
  return <Link href={`/worker/tasks/${task._id}`} className="group flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-green-700">{task.complaint.category}</p><h3 className="mt-1 truncate font-semibold text-slate-800 group-hover:text-green-800">{task.complaint.title}</h3><p className="mt-1 truncate text-xs text-slate-500">{task.complaint.location.address || "Address not provided"}</p></div><span className={`self-start rounded-full px-3 py-1.5 text-xs font-semibold sm:self-auto ${tones[task.status]}`}>{labels[task.status]}</span></Link>;
}
