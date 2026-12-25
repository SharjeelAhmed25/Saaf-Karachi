import { model, models, Schema, Types, type InferSchemaType } from "mongoose";

export const TASK_STATUSES = [
  "assigned",
  "in_progress",
  "completed_pending_review",
  "verified",
  "cancelled",
] as const;

const taskSchema = new Schema(
  {
    complaint: {
      type: Schema.Types.ObjectId,
      ref: "Complaint",
      required: [true, "Complaint is required"],
    },
    assignedWorker: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Assigned worker is required"],
    },
    assignedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Assigning administrator is required"],
    },
    status: {
      type: String,
      enum: { values: TASK_STATUSES, message: "Status must be a valid task status" },
      required: true,
      default: "assigned",
    },
    completionNote: { type: String, trim: true, maxlength: 2000 },
    evidenceUrl: { type: String, trim: true },
    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true },
);

export type Task = Omit<InferSchemaType<typeof taskSchema>, "complaint" | "assignedWorker" | "assignedBy"> & {
  complaint: Types.ObjectId;
  assignedWorker: Types.ObjectId;
  assignedBy: Types.ObjectId;
};

export const TaskModel = models.Task ?? model("Task", taskSchema);
