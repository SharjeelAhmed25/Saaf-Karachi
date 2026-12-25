import { v2 as cloudinary } from "cloudinary";

export class CloudinaryConfigurationError extends Error {}
export class CloudinaryUploadError extends Error {}

function getCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const isPlaceholder = (value: string | undefined) => !value || /^(your_|replace_|<)/i.test(value);
  if (isPlaceholder(cloudName) || isPlaceholder(apiKey) || isPlaceholder(apiSecret)) {
    throw new CloudinaryConfigurationError("Cloudinary image uploads are not configured");
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  return cloudinary;
}

export function uploadComplaintImage(buffer: Buffer, mimetype: string): Promise<{ url: string; publicId: string }> {
  const client = getCloudinary();
  return new Promise((resolve, reject) => {
    const upload = client.uploader.upload_stream(
      { folder: "saaf-karachi/complaints", resource_type: "image", allowed_formats: ["jpg", "jpeg", "png", "webp"], format: mimetype === "image/jpeg" ? "jpg" : mimetype.split("/")[1] },
      (error, result) => {
        if (error || !result?.secure_url || !result.public_id) {
          reject(new CloudinaryUploadError("Cloudinary could not store the complaint image"));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    upload.end(buffer);
  });
}

export async function removeComplaintImage(publicId: string): Promise<void> {
  try {
    await getCloudinary().uploader.destroy(publicId, { resource_type: "image" });
  } catch {
    // Cleanup is best effort; never replace the original complaint error.
  }
}
