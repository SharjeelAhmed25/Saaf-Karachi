"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { EmptyState, Notice, PageHeading, StatCard } from "@/components/citizen-ui";
import { getWorkerTasks, type WorkerTask } from "@/features/worker/worker-api";
import { useAuth } from "@/features/auth/auth-context";
import { readableApiError } from "@/lib/api";
import { WorkerTaskCard } from "@/components/worker-task-card";

export default function WorkerDashboardPage() {
  const { session } = useAuth();
  const [tasks, setTasks] = useState<WorkerTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { if (!session) return; setLoading(true); setError(""); try { setTasks((await getWorkerTasks(session.token)).tasks); } catch (loadError) { setError(await readableApiError(loadError)); } finally { setLoading(false); } }, [session]);
  useEffect(() => { void load(); }, [load]);
  const pending = tasks.filter((task) => task.status === "assigned").length;
  const active = tasks.filter((task) => task.status === "in_progress").length;
  const review = tasks.filter((task) => task.status === "completed_pending_review").length;
  return <>
    <PageHeading eyebrow="Field operations" title={`Hello, ${session?.user.name.split(" ")[0] ?? "there"}.`} description="Here is the current state of the cleanup tasks assigned to you." action={<Link href="/worker/tasks" className="rounded-xl bg-[#15803d] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-800">View my tasks →</Link>} />
    {error && <div className="mb-6"><Notice onRetry={() => void load()}>{error}</Notice></div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Total assigned" value={tasks.length} detail="Tasks assigned to your account" icon="≡" /><StatCard label="Pending tasks" value={pending} detail="Ready for you to start" icon="◷" tone="mint" /><StatCard label="In progress" value={active} detail="Currently being handled" icon="↗" /><StatCard label="Awaiting review" value={review} detail="Submitted to the admin team" icon="✓" tone="lime" /></div>
    <section className="mt-9"><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-green-700">Your queue</p><h2 className="mt-1 text-xl font-semibold text-slate-800">Recent assigned tasks</h2></div><Link href="/worker/tasks" className="text-xs font-semibold text-green-800">All tasks →</Link></div>
      {loading ? <div className="space-y-3"><div className="h-24 animate-pulse rounded-2xl bg-white" /><div className="h-24 animate-pulse rounded-2xl bg-white" /></div> : !error && tasks.length === 0 ? <EmptyState title="No tasks assigned yet" description="Tasks assigned to you by the admin team will appear here." /> : !error && <div className="space-y-3">{tasks.slice(0, 5).map((task) => <WorkerTaskCard key={task._id} task={task} />)}</div>}
    </section>
  </>;
}
