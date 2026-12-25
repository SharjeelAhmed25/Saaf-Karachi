import { apiRequest } from "@/lib/api";
import type { ComplaintRecord, ComplaintStatus } from "@/types/complaint";

export interface AdminComplaintListResponse {
  message: string;
  count: number;
  complaints: ComplaintRecord[];
}

export interface AdminWorker {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

export interface AdminWorkersResponse {
  message: string;
  workers: AdminWorker[];
}

interface ComplaintActionResponse {
  message: string;
  complaint: ComplaintRecord;
  task?: { _id: string };
}

export function getAdminComplaints(token: string, filters: { status?: string; category?: string } = {}) {
  const query = new URLSearchParams();
  if (filters.status) query.set("status", filters.status);
  if (filters.category) query.set("category", filters.category);
  const suffix = query.size ? `?${query.toString()}` : "";
  return apiRequest<AdminComplaintListResponse>(`/admin/complaints${suffix}`, {}, token);
}

export function getAdminWorkers(token: string) {
  return apiRequest<AdminWorkersResponse>("/admin/workers", {}, token);
}

export function approveComplaint(token: string, id: string) {
  return apiRequest<ComplaintActionResponse>(`/admin/complaints/${encodeURIComponent(id)}/approve`, { method: "PATCH" }, token);
}

export function rejectComplaint(token: string, id: string, reason?: string) {
  return apiRequest<ComplaintActionResponse>(`/admin/complaints/${encodeURIComponent(id)}/reject`, {
    method: "PATCH",
    body: JSON.stringify(reason?.trim() ? { reason: reason.trim() } : {}),
  }, token);
}

export function assignWorker(token: string, id: string, workerId: string) {
  return apiRequest<ComplaintActionResponse>(`/admin/complaints/${encodeURIComponent(id)}/assign`, {
    method: "PATCH",
    body: JSON.stringify({ workerId }),
  }, token);
}

export const adminComplaintStatuses: Array<{ value: ComplaintStatus | ""; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "submitted", label: "Submitted" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In progress" },
  { value: "completed_pending_review", label: "Awaiting review" },
  { value: "resolved", label: "Resolved" },
  { value: "rejected", label: "Rejected" },
];
