import { apiRequest, apiUpload } from "@/lib/api";
import type { ComplaintListResponse, ComplaintResponse } from "@/types/complaint";

export interface CreateComplaintInput {
  title: string;
  description: string;
  category: string;
  location: { latitude: number; longitude: number; address?: string };
  image?: File;
}

export function getMyComplaints(token: string) {
  return apiRequest<ComplaintListResponse>("/complaints/my", {}, token);
}

export function getComplaint(id: string, token: string) {
  return apiRequest<ComplaintResponse>(`/complaints/${encodeURIComponent(id)}`, {}, token);
}

export function submitComplaint(input: CreateComplaintInput, token: string, onProgress?: (percentage: number) => void) {
  const form = new FormData();
  form.set("title", input.title);
  form.set("description", input.description);
  form.set("category", input.category);
  form.set("location", JSON.stringify(input.location));
  if (input.image) form.set("image", input.image);
  return apiUpload<ComplaintResponse>("/complaints", form, token, onProgress);
}
