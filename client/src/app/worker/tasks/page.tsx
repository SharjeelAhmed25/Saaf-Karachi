"use client";

import { useCallback, useEffect, useState } from "react";
import { EmptyState, Notice, PageHeading } from "@/components/citizen-ui";
import { WorkerTaskCard } from "@/components/worker-task-card";
import { getWorkerTasks, type WorkerTask } from "@/features/worker/worker-api";
import { useAuth } from "@/features/auth/auth-context";
import { readableApiError } from "@/lib/api";

export default function WorkerTasksPage() {
  const { session } = useAuth();
  const [tasks, setTasks] = useState<WorkerTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => { if (!session) return; setLoading(true); setError(""); try { setTasks((await getWorkerTasks(session.token)).tasks); } catch (loadError) { setError(await readableApiError(loadError)); } finally { setLoading(false); } }, [session]);
  useEffect(() => { void load(); }, [load]);
  return <><PageHeading eyebrow="Assigned work" title="My tasks" description="Review cleanup locations and update task progress as you work." />{error && <div className="mb-5"><Notice onRetry={() => void load()}>{error}</Notice></div>}{loading ? <div className="space-y-3"><div className="h-24 animate-pulse rounded-2xl bg-white" /><div className="h-24 animate-pulse rounded-2xl bg-white" /><div className="h-24 animate-pulse rounded-2xl bg-white" /></div> : !error && tasks.length === 0 ? <EmptyState title="No tasks assigned yet" description="When the admin assigns a cleanup task to you, it will show up here." /> : !error && <div className="space-y-3">{tasks.map((task) => <WorkerTaskCard key={task._id} task={task} />)}</div>}</>;
}
