import { model, models, Schema, Types, type InferSchemaType } from "mongoose";

export const COMPLAINT_STATUSES = [
  "submitted",
  "assigned",
  "in_progress",
  "completed_pending_review",
  "resolved",
  "rejected",
] as const;

const complaintSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [160, "Title cannot exceed 160 characters"],
    },
    reporter: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Reporter is required"],
    },
    assignedWorker: { type: Schema.Types.ObjectId, ref: "User" },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    approvedAt: Date,
    rejectedBy: { type: Schema.Types.ObjectId, ref: "User" },
    rejectedAt: Date,
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [5, "Description must be at least 5 characters"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      maxlength: 80,
    },
    imageUrl: { type: String, trim: true },
    location: {
      latitude: {
        type: Number,
        required: [true, "Latitude is required"],
        min: [-90, "Latitude must be at least -90"],
        max: [90, "Latitude cannot exceed 90"],
      },
      longitude: {
        type: Number,
        required: [true, "Longitude is required"],
        min: [-180, "Longitude must be at least -180"],
        max: [180, "Longitude cannot exceed 180"],
      },
      address: { type: String, trim: true, maxlength: 300 },
    },
    status: {
      type: String,
      enum: {
        values: COMPLAINT_STATUSES,
        message: "Status must be a valid complaint status",
      },
      required: true,
      default: "submitted",
    },
  },
  { timestamps: true },
);

export type Complaint = Omit<InferSchemaType<typeof complaintSchema>, "reporter" | "assignedWorker"> & {
  reporter: Types.ObjectId;
  assignedWorker?: Types.ObjectId;
};

export const ComplaintModel = models.Complaint ?? model("Complaint", complaintSchema);
