import { apiRequest } from "@/lib/api";
import type { ComplaintRecord } from "@/types/complaint";

export type WorkerTaskStatus = "assigned" | "in_progress" | "completed_pending_review" | "verified" | "cancelled";

export interface WorkerTask {
  _id: string;
  complaint: ComplaintRecord;
  assignedWorker: string;
  assignedBy: string;
  status: WorkerTaskStatus;
  completionNote?: string;
  evidenceUrl?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface WorkerTasksResponse {
  message: string;
  count: number;
  tasks: WorkerTask[];
}

interface WorkerTaskResponse {
  message: string;
  task: WorkerTask;
}

export function getWorkerTasks(token: string) {
  return apiRequest<WorkerTasksResponse>("/worker/tasks", {}, token);
}

export function getWorkerTask(token: string, id: string) {
  return apiRequest<WorkerTaskResponse>(`/worker/tasks/${encodeURIComponent(id)}`, {}, token);
}

export function startWorkerTask(token: string, id: string) {
  return apiRequest<WorkerTaskResponse>(`/worker/tasks/${encodeURIComponent(id)}/start`, { method: "PATCH" }, token);
}

export function completeWorkerTask(token: string, id: string, completionNote: string, evidenceUrl?: string) {
  return apiRequest<WorkerTaskResponse>(`/worker/tasks/${encodeURIComponent(id)}/complete`, {
    method: "PATCH",
    body: JSON.stringify({ completionNote, ...(evidenceUrl?.trim() ? { evidenceUrl: evidenceUrl.trim() } : {}) }),
  }, token);
}
