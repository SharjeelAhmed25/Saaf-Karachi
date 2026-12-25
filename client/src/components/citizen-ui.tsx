import Link from "next/link";
import type { ReactNode } from "react";
import type { ComplaintRecord, ComplaintStatus } from "@/types/complaint";

const statusLabels: Record<ComplaintStatus, string> = {
  submitted: "Submitted",
  assigned: "Worker assigned",
  in_progress: "Cleanup in progress",
  completed_pending_review: "Awaiting review",
  resolved: "Resolved",
  rejected: "Rejected",
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const tone = status === "resolved"
    ? "bg-emerald-100 text-emerald-800"
    : status === "rejected"
      ? "bg-rose-100 text-rose-700"
      : "bg-lime-100 text-lime-800";
  return <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${tone}`}>
    <span className="size-1.5 rounded-full bg-current" />{statusLabels[status]}
  </span>;
}

export function ComplaintCard({ complaint }: { complaint: ComplaintRecord }) {
  return (
    <Link href={`/citizen/complaints/${complaint._id}`} className="group flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{complaint.category}</span>
          <span className="text-xs text-slate-400">·</span>
          <span className="text-xs text-slate-500">{formatDate(complaint.createdAt)}</span>
        </div>
        <h3 className="truncate font-semibold text-slate-800 group-hover:text-emerald-800">{complaint.title}</h3>
        <p className="mt-1 line-clamp-1 text-sm text-slate-500">{complaint.location.address || complaint.description}</p>
      </div>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <StatusBadge status={complaint.status} />
        <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-700" aria-hidden="true">→</span>
      </div>
    </Link>
  );
}

export function StatCard({ label, value, detail, icon, tone = "green" }: {
  label: string;
  value: number;
  detail: string;
  icon: string;
  tone?: "green" | "mint" | "lime";
}) {
  const iconTone = tone === "mint" ? "bg-emerald-50 text-emerald-700" : tone === "lime" ? "bg-lime-50 text-lime-700" : "bg-green-50 text-green-700";
  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`grid size-10 place-items-center rounded-xl text-lg ${iconTone}`} aria-hidden="true">{icon}</span>
      </div>
      <p className="mt-5 text-3xl font-semibold tracking-tight text-slate-800">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </section>
  );
}

export function PageHeading({ eyebrow, title, description, action }: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-green-700">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold tracking-tight text-slate-800 sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-emerald-50 text-2xl text-emerald-700" aria-hidden="true">✳</span>
      <h3 className="mt-4 font-semibold text-slate-800">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
      <p>{children}</p>
      {onRetry && <button type="button" onClick={onRetry} className="shrink-0 rounded-xl border border-amber-300 px-3 py-2 text-xs font-semibold hover:bg-amber-100">Try again</button>}
    </div>
  );
}

export function ProgressTimeline({ complaint }: { complaint: ComplaintRecord }) {
  const steps: Array<{ key: ComplaintStatus; title: string; copy: string }> = [
    { key: "submitted", title: "Report submitted", copy: "Your complaint is in the city response queue." },
    { key: "assigned", title: "Worker assigned", copy: "A cleanup team has been assigned to this location." },
    { key: "in_progress", title: "Cleanup in progress", copy: "The assigned worker is handling the cleanup." },
    { key: "completed_pending_review", title: "Completion under review", copy: "The cleanup evidence is waiting for verification." },
    { key: "resolved", title: "Resolved", copy: "The cleanup has been verified and completed." },
  ];
  const currentIndex = complaint.status === "rejected" ? -1 : steps.findIndex((step) => step.key === complaint.status);
  return (
    <ol className="space-y-0">
      {steps.map((step, index) => {
        const complete = currentIndex >= index;
        const current = currentIndex === index;
        return (
          <li key={step.key} className="relative flex gap-4 pb-6 last:pb-0">
            {index < steps.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-1.25rem)] w-px ${currentIndex > index ? "bg-green-500" : "bg-slate-200"}`} />}
            <span className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full border text-xs font-bold ${complete ? "border-green-700 bg-green-700 text-white" : "border-slate-200 bg-white text-slate-400"}`}>
              {complete ? "✓" : String(index + 1).padStart(2, "0")}
            </span>
            <div className="pt-0.5">
              <p className={`text-sm font-semibold ${current ? "text-green-800" : complete ? "text-slate-800" : "text-slate-400"}`}>{step.title}</p>
              <p className={`mt-1 text-xs leading-5 ${complete ? "text-slate-500" : "text-slate-400"}`}>{step.copy}</p>
            </div>
          </li>
        );
      })}
      {complaint.status === "rejected" && (
        <li className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-800">
          <p className="font-semibold">This report was not approved</p>
          {complaint.rejectionReason && <p className="mt-1 text-xs leading-5">{complaint.rejectionReason}</p>}
        </li>
      )}
    </ol>
  );
}

export function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(date);
}
