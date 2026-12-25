export type ComplaintStatus =
  | "submitted"
  | "assigned"
  | "in_progress"
  | "completed_pending_review"
  | "resolved"
  | "rejected";

export interface ComplaintLocation {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface ComplaintRecord {
  _id: string;
  title: string;
  description: string;
  category: string;
  location: ComplaintLocation;
  imageUrl?: string;
  status: ComplaintStatus;
  approvedAt?: string;
  approvedBy?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintListResponse {
  message: string;
  complaints: ComplaintRecord[];
}

export interface ComplaintResponse {
  message: string;
  complaint: ComplaintRecord;
}
