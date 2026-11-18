import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import multer from "multer";
import { HttpError } from "../errors/HttpError.js";

export const uploadsDirectory = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadsDirectory, { recursive: true });

const allowedTypes: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
};

export const uploadImage = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadsDirectory),
    filename: (_req, file, callback) =>
      callback(null, `${randomUUID()}${allowedTypes[file.mimetype]}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes[file.mimetype]) {
      callback(new HttpError(400, "Envie uma imagem JPEG, PNG, GIF ou WebP"));
      return;
    }
    callback(null, true);
  },
});

export async function removeStoredImage(
  imagePath?: string | null,
): Promise<void> {
  if (!imagePath?.startsWith("/uploads/")) return;
  const filename = path.basename(imagePath);
  try {
    await fs.promises.unlink(path.join(uploadsDirectory, filename));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}
