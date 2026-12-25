import { Router, type Request, type Response } from "express";
import mongoose, { isObjectIdOrHexString } from "mongoose";
import { authenticate } from "../../middleware/authenticate";
import { authorizeRoles } from "../../middleware/authorizeRoles";
import { ComplaintModel, COMPLAINT_STATUSES } from "../complaints/complaint.model";
import { TaskModel } from "../tasks/task.model";
import { UserModel } from "../users/user.model";

class AdminApiError extends Error {
  constructor(public readonly statusCode: number, message: string) {
    super(message);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidId(response: Response, label: string): void {
  response.status(400).json({ message: `${label} ID is invalid` });
}

export const adminRouter = Router();
adminRouter.use(authenticate, authorizeRoles("admin"));

adminRouter.get("/workers", async (_request, response) => {
  try {
    const workers = await UserModel.find({ role: "worker", isActive: true })
      .select("name email phone")
      .sort({ name: 1 });
    response.json({ message: "Available workers retrieved", workers });
  } catch {
    response.status(500).json({ message: "Unable to retrieve workers" });
  }
});

adminRouter.get("/complaints", async (request, response) => {
  const statusQuery = request.query.status;
  const categoryQuery = request.query.category;

  if (statusQuery !== undefined && typeof statusQuery !== "string") {
    response.status(400).json({ message: "Status filter must be a single status value" });
    return;
  }
  if (categoryQuery !== undefined && typeof categoryQuery !== "string") {
    response.status(400).json({ message: "Category filter must be a single value" });
    return;
  }

  const status = typeof statusQuery === "string" ? statusQuery.trim() : undefined;
  const category = typeof categoryQuery === "string" ? categoryQuery.trim() : undefined;
  if (status && !COMPLAINT_STATUSES.includes(status as (typeof COMPLAINT_STATUSES)[number])) {
    response.status(400).json({ message: "Status filter is invalid" });
    return;
  }
  if (category !== undefined && (!category || category.length > 80)) {
    response.status(400).json({ message: "Category filter must be between 1 and 80 characters" });
    return;
  }

  try {
    const complaints = await ComplaintModel.find({
      ...(status ? { status } : {}),
      ...(category ? { category } : {}),
    }).sort({ createdAt: -1 });
    response.json({ message: "Complaints retrieved", count: complaints.length, complaints });
  } catch {
    response.status(500).json({ message: "Unable to retrieve complaints" });
  }
});

adminRouter.patch("/complaints/:id/approve", async (request, response) => {
  const { id } = request.params;
  if (!isObjectIdOrHexString(id)) {
    invalidId(response, "Complaint");
    return;
  }

  try {
    const complaint = await ComplaintModel.findOneAndUpdate(
      { _id: id, status: "submitted", approvedAt: { $exists: false } },
      { $set: { approvedAt: new Date(), approvedBy: request.authUser!.userId } },
      { new: true, runValidators: true },
    );
    if (complaint) {
      response.json({ message: "Complaint approved and available for worker assignment", complaint });
      return;
    }

    const existing = await ComplaintModel.findById(id).select("status approvedAt");
    if (!existing) {
      response.status(404).json({ message: "Complaint not found" });
    } else if (existing.status !== "submitted" || existing.approvedAt) {
      response.status(409).json({ message: "Complaint cannot be approved in its current state" });
    } else {
      response.status(409).json({ message: "Complaint approval was already processed" });
    }
  } catch {
    response.status(500).json({ message: "Unable to approve complaint" });
  }
});

adminRouter.patch("/complaints/:id/reject", async (request, response) => {
  const { id } = request.params;
  if (!isObjectIdOrHexString(id)) {
    invalidId(response, "Complaint");
    return;
  }

  const body = isRecord(request.body) ? request.body : {};
  let rejectionReason: string | undefined;
  if (body.reason !== undefined && body.reason !== null) {
    if (typeof body.reason !== "string" || body.reason.trim().length > 500) {
      response.status(400).json({ message: "Rejection reason must be a string of at most 500 characters" });
      return;
    }
    rejectionReason = body.reason.trim() || undefined;
  }

  try {
    const complaint = await ComplaintModel.findOneAndUpdate(
      { _id: id, status: "submitted", approvedAt: { $exists: false } },
      {
        $set: {
          status: "rejected",
          rejectedAt: new Date(),
          rejectedBy: request.authUser!.userId,
          ...(rejectionReason ? { rejectionReason } : {}),
        },
      },
      { new: true, runValidators: true },
    );
    if (complaint) {
      response.json({ message: "Complaint rejected", complaint });
      return;
    }

    const existing = await ComplaintModel.findById(id).select("status approvedAt");
    if (!existing) {
      response.status(404).json({ message: "Complaint not found" });
    } else {
      response.status(409).json({ message: "Only unapproved submitted complaints can be rejected" });
    }
  } catch {
    response.status(500).json({ message: "Unable to reject complaint" });
  }
});

adminRouter.patch("/complaints/:id/assign", async (request: Request, response: Response) => {
  const { id } = request.params;
  if (!isObjectIdOrHexString(id)) {
    invalidId(response, "Complaint");
    return;
  }

  const body = isRecord(request.body) ? request.body : {};
  if (typeof body.workerId !== "string" || !isObjectIdOrHexString(body.workerId)) {
    invalidId(response, "Worker");
    return;
  }

  let activeSession: mongoose.ClientSession | undefined;
  let result: { complaint: unknown; task: unknown } | undefined;
  try {
    const session = await mongoose.startSession();
    activeSession = session;
    await session.withTransaction(async () => {
      const complaint = await ComplaintModel.findById(id).session(session);
      if (!complaint) throw new AdminApiError(404, "Complaint not found");
      if (complaint.status !== "submitted") {
        throw new AdminApiError(409, "Only submitted complaints can be assigned");
      }
      if (!complaint.approvedAt) {
        throw new AdminApiError(409, "Complaint must be approved before worker assignment");
      }
      if (complaint.assignedWorker) {
        throw new AdminApiError(409, "Complaint already has an assigned worker");
      }

      const worker = await UserModel.findOne({
        _id: body.workerId,
        role: "worker",
        isActive: true,
      }).session(session);
      if (!worker) throw new AdminApiError(404, "Active worker not found");

      const existingTask = await TaskModel.exists({ complaint: complaint._id }).session(session);
      if (existingTask) throw new AdminApiError(409, "A task already exists for this complaint");

      const [task] = await TaskModel.create(
        [{ complaint: complaint._id, assignedWorker: worker._id, assignedBy: request.authUser!.userId }],
        { session },
      );
      complaint.status = "assigned";
      complaint.assignedWorker = worker._id;
      await complaint.save({ session });
      result = { complaint: complaint.toObject(), task: task.toObject() };
    });

    if (!result) throw new Error("Assignment did not complete");
    response.json({ message: "Worker assigned", ...result });
  } catch (error) {
    if (error instanceof AdminApiError) {
      response.status(error.statusCode).json({ message: error.message });
      return;
    }
    response.status(500).json({ message: "Unable to assign worker" });
  } finally {
    await activeSession?.endSession();
  }
});
