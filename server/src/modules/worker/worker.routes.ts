import { Router } from "express";
import mongoose, { isObjectIdOrHexString } from "mongoose";
import { authenticate } from "../../middleware/authenticate";
import { authorizeRoles } from "../../middleware/authorizeRoles";
import { ComplaintModel } from "../complaints/complaint.model";
import { TaskModel } from "../tasks/task.model";

class WorkerApiError extends Error {
  constructor(public readonly statusCode: number, message: string) {
    super(message);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export const workerRouter = Router();
workerRouter.use(authenticate, authorizeRoles("worker"));

const complaintFields = "title description category imageUrl location status createdAt updatedAt";

workerRouter.get("/tasks", async (request, response) => {
  try {
    const tasks = await TaskModel.find({ assignedWorker: request.authUser!.userId })
      .populate("complaint", complaintFields)
      .sort({ createdAt: -1 });
    response.json({ message: "Assigned tasks retrieved", count: tasks.length, tasks });
  } catch {
    response.status(500).json({ message: "Unable to retrieve assigned tasks" });
  }
});

workerRouter.get("/tasks/:id", async (request, response) => {
  const { id } = request.params;
  if (!isObjectIdOrHexString(id)) {
    response.status(400).json({ message: "Task ID is invalid" });
    return;
  }

  try {
    const task = await TaskModel.findOne({ _id: id, assignedWorker: request.authUser!.userId })
      .populate("complaint", complaintFields);
    if (!task) {
      response.status(404).json({ message: "Assigned task not found" });
      return;
    }
    response.json({ message: "Task retrieved", task });
  } catch {
    response.status(500).json({ message: "Unable to retrieve task" });
  }
});

workerRouter.patch("/tasks/:id/start", async (request, response) => {
  const { id } = request.params;
  if (!isObjectIdOrHexString(id)) {
    response.status(400).json({ message: "Task ID is invalid" });
    return;
  }

  let activeSession: mongoose.ClientSession | undefined;
  try {
    const session = await mongoose.startSession();
    activeSession = session;
    let taskId: mongoose.Types.ObjectId | undefined;
    await session.withTransaction(async () => {
      const task = await TaskModel.findOne({ _id: id, assignedWorker: request.authUser!.userId }).session(session);
      if (!task) throw new WorkerApiError(404, "Assigned task not found");
      if (task.status !== "assigned") throw new WorkerApiError(409, "Only assigned tasks can be started");

      const complaint = await ComplaintModel.findById(task.complaint).session(session);
      if (!complaint || complaint.status !== "assigned" || complaint.assignedWorker?.toString() !== request.authUser!.userId) {
        throw new WorkerApiError(409, "Complaint is not in an assignable state");
      }

      task.status = "in_progress";
      task.startedAt = new Date();
      complaint.status = "in_progress";
      await task.save({ session });
      await complaint.save({ session });
      taskId = task._id;
    });

    const task = taskId
      ? await TaskModel.findOne({ _id: taskId, assignedWorker: request.authUser!.userId }).populate("complaint", complaintFields)
      : null;
    response.json({ message: "Task started", task });
  } catch (error) {
    if (error instanceof WorkerApiError) {
      response.status(error.statusCode).json({ message: error.message });
      return;
    }
    response.status(500).json({ message: "Unable to start task" });
  } finally {
    await activeSession?.endSession();
  }
});

workerRouter.patch("/tasks/:id/complete", async (request, response) => {
  const { id } = request.params;
  if (!isObjectIdOrHexString(id)) {
    response.status(400).json({ message: "Task ID is invalid" });
    return;
  }

  const body = isRecord(request.body) ? request.body : {};
  if (typeof body.completionNote !== "string" || !body.completionNote.trim() || body.completionNote.trim().length > 2000) {
    response.status(400).json({ message: "Completion note is required and must be at most 2000 characters" });
    return;
  }
  const completionNote = body.completionNote.trim();

  let evidenceUrl: string | undefined;
  if (body.evidenceUrl !== undefined && body.evidenceUrl !== null && body.evidenceUrl !== "") {
    if (typeof body.evidenceUrl !== "string") {
      response.status(400).json({ message: "Evidence URL must be a valid HTTP or HTTPS URL" });
      return;
    }
    try {
      const url = new URL(body.evidenceUrl.trim());
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("invalid protocol");
      evidenceUrl = url.toString();
    } catch {
      response.status(400).json({ message: "Evidence URL must be a valid HTTP or HTTPS URL" });
      return;
    }
  }

  let activeSession: mongoose.ClientSession | undefined;
  try {
    const session = await mongoose.startSession();
    activeSession = session;
    let taskId: mongoose.Types.ObjectId | undefined;
    await session.withTransaction(async () => {
      const task = await TaskModel.findOne({ _id: id, assignedWorker: request.authUser!.userId }).session(session);
      if (!task) throw new WorkerApiError(404, "Assigned task not found");
      if (task.status !== "in_progress") throw new WorkerApiError(409, "Only in-progress tasks can be submitted for review");

      const complaint = await ComplaintModel.findById(task.complaint).session(session);
      if (!complaint || complaint.status !== "in_progress" || complaint.assignedWorker?.toString() !== request.authUser!.userId) {
        throw new WorkerApiError(409, "Complaint is not in progress for this worker");
      }

      task.status = "completed_pending_review";
      task.completionNote = completionNote;
      task.evidenceUrl = evidenceUrl;
      task.completedAt = new Date();
      complaint.status = "completed_pending_review";
      await task.save({ session });
      await complaint.save({ session });
      taskId = task._id;
    });

    const task = taskId
      ? await TaskModel.findOne({ _id: taskId, assignedWorker: request.authUser!.userId }).populate("complaint", complaintFields)
      : null;
    response.json({ message: "Task submitted for admin review", task });
  } catch (error) {
    if (error instanceof WorkerApiError) {
      response.status(error.statusCode).json({ message: error.message });
      return;
    }
    response.status(500).json({ message: "Unable to submit task for review" });
  } finally {
    await activeSession?.endSession();
  }
});
