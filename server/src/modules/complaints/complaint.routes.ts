import { Router, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import mongoose, { isValidObjectId } from "mongoose";
import { authenticate } from "../../middleware/authenticate";
import { authorizeRoles } from "../../middleware/authorizeRoles";
import { ComplaintModel } from "./complaint.model";
import { CloudinaryConfigurationError, CloudinaryUploadError, removeComplaintImage, uploadComplaintImage } from "../uploads/cloudinary.service";

interface ComplaintInput {
  title?: unknown;
  description?: unknown;
  category?: unknown;
  imageUrl?: unknown;
  location?: unknown;
}

interface ComplaintLocationInput {
  latitude?: unknown;
  longitude?: unknown;
  address?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const complaintRouter = Router();

const uploadComplaintPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) callback(null, true);
    else callback(new Error("Choose a JPEG, PNG, or WebP image"));
  },
}).single("image");

function parseComplaintUpload(request: Request, response: Response, next: NextFunction) {
  uploadComplaintPhoto(request, response, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      response.status(400).json({ message: "Image must be 5 MB or smaller" });
    } else {
      response.status(400).json({ message: error.message || "Invalid image upload" });
    }
  });
}

function hasValidImageSignature(file: Express.Multer.File): boolean {
  const b = file.buffer;
  if (file.mimetype === "image/jpeg") return b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (file.mimetype === "image/png") return b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (file.mimetype === "image/webp") return b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
  return false;
}

complaintRouter.post(
  "/",
  authenticate,
  authorizeRoles("citizen"),
  parseComplaintUpload,
  async (request: Request, response: Response) => {
    const rawBody = isRecord(request.body) ? request.body : {};
    let parsedLocation = rawBody.location;
    if (typeof parsedLocation === "string") {
      try { parsedLocation = JSON.parse(parsedLocation) as unknown; }
      catch { parsedLocation = undefined; }
    }
    const body = { ...rawBody, location: parsedLocation } as ComplaintInput;
    const errors: string[] = [];

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : "";

    if (title.length < 3 || title.length > 160) errors.push("Title must be between 3 and 160 characters");
    if (description.length < 5 || description.length > 2000) {
      errors.push("Description must be between 5 and 2000 characters");
    }
    if (!category || category.length > 80) errors.push("Category is required and cannot exceed 80 characters");

    let location: { latitude: number; longitude: number; address?: string } | undefined;
    if (!isRecord(body.location)) {
      errors.push("Location is required and must contain latitude and longitude");
    } else {
      const inputLocation = body.location as ComplaintLocationInput;
      const latitude = inputLocation.latitude;
      const longitude = inputLocation.longitude;
      const validLatitude = typeof latitude === "number" && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90;
      const validLongitude = typeof longitude === "number" && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
      if (!validLatitude) errors.push("Location latitude must be a number between -90 and 90");
      if (!validLongitude) errors.push("Location longitude must be a number between -180 and 180");
      if (inputLocation.address !== undefined && typeof inputLocation.address !== "string") {
        errors.push("Location address must be a string");
      } else if (typeof inputLocation.address === "string" && inputLocation.address.trim().length > 300) {
        errors.push("Location address cannot exceed 300 characters");
      }
      if (validLatitude && validLongitude) {
        location = {
          latitude,
          longitude,
          ...(typeof inputLocation.address === "string" && inputLocation.address.trim()
            ? { address: inputLocation.address.trim() }
            : {}),
        };
      }
    }

    let imageUrl: string | undefined;
    if (request.file && body.imageUrl) errors.push("Send an image file or image URL, not both");
    if (body.imageUrl !== undefined && body.imageUrl !== null && body.imageUrl !== "") {
      if (typeof body.imageUrl !== "string" || !isHttpUrl(body.imageUrl.trim())) {
        errors.push("Image URL must be a valid HTTP or HTTPS URL");
      } else {
        imageUrl = body.imageUrl.trim();
      }
    }

    if (errors.length || !location) {
      response.status(400).json({ message: "Complaint details are invalid", errors });
      return;
    }

    if (request.file && !hasValidImageSignature(request.file)) {
      response.status(400).json({ message: "Image content does not match a supported JPEG, PNG, or WebP file" });
      return;
    }

    let uploadedImage: { url: string; publicId: string } | undefined;
    try {
      if (request.file) uploadedImage = await uploadComplaintImage(request.file.buffer, request.file.mimetype);
      const complaint = await ComplaintModel.create({
        title,
        description,
        category,
        location,
        imageUrl: uploadedImage?.url ?? imageUrl,
        reporter: request.authUser!.userId,
      });
      response.status(201).json({ message: "Complaint submitted", complaint });
    } catch (error) {
      if (uploadedImage) await removeComplaintImage(uploadedImage.publicId);
      if (error instanceof CloudinaryConfigurationError) {
        response.status(503).json({ message: "Photo uploads are temporarily unavailable. Contact support or submit without a photo." });
        return;
      }
      if (error instanceof CloudinaryUploadError) {
        response.status(502).json({ message: "Photo upload failed. No complaint was created; please try again." });
        return;
      }
      if (error instanceof mongoose.Error.ValidationError) {
        response.status(400).json({
          message: "Complaint details are invalid",
          errors: Object.values(error.errors).map((validationError) => validationError.message),
        });
        return;
      }
      response.status(500).json({ message: "Unable to submit complaint" });
    }
  },
);

complaintRouter.get("/my", authenticate, authorizeRoles("citizen"), async (request, response) => {
  try {
    const complaints = await ComplaintModel.find({ reporter: request.authUser!.userId }).sort({ createdAt: -1 });
    response.json({ message: "Citizen complaints retrieved", complaints });
  } catch {
    response.status(500).json({ message: "Unable to retrieve complaints" });
  }
});

complaintRouter.get("/:id", authenticate, async (request, response) => {
  const { id } = request.params;
  if (!isValidObjectId(id)) {
    response.status(400).json({ message: "Complaint ID is invalid" });
    return;
  }

  try {
    const complaint = await ComplaintModel.findById(id);
    if (!complaint) {
      response.status(404).json({ message: "Complaint not found" });
      return;
    }

    const authUser = request.authUser!;
    const isReporter = complaint.reporter.toString() === authUser.userId;
    const isAssignedWorker = complaint.assignedWorker?.toString() === authUser.userId;
    const canView = authUser.role === "admin" || (authUser.role === "citizen" && isReporter) ||
      (authUser.role === "worker" && isAssignedWorker);

    if (!canView) {
      response.status(403).json({ message: "You are not allowed to view this complaint" });
      return;
    }

    response.json({ message: "Complaint retrieved", complaint });
  } catch {
    response.status(500).json({ message: "Unable to retrieve complaint" });
  }
});
