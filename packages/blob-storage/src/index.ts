import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const PACKAGE_ROOT = path.resolve(__dirname, "..");
const STORAGE_DIR = path.resolve(PACKAGE_ROOT, "data", "blob_storage");

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
  "application/json": "json",
  "application/zip": "zip",
  "text/plain": "txt",
  "text/html": "html",
  "text/csv": "csv",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "video/mp4": "mp4",
};

// Detects the real MIME type from a file's magic bytes (header signature),
// falling back to undefined when the buffer doesn't match a known type. This
// guards against sources that mislabel content (e.g. JPEG bytes reported as
// application/octet-stream).
function sniffMimeType(data: Buffer): string | undefined {
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    data.length >= 8 &&
    data[0] === 0x89 &&
    data[1] === 0x50 &&
    data[2] === 0x4e &&
    data[3] === 0x47 &&
    data[4] === 0x0d &&
    data[5] === 0x0a &&
    data[6] === 0x1a &&
    data[7] === 0x0a
  ) {
    return "image/png";
  }
  if (data.length >= 4 && data.toString("ascii", 0, 4) === "GIF8") {
    return "image/gif";
  }
  if (data.length >= 12 && data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  if (data.length >= 5 && data.toString("ascii", 0, 5) === "%PDF-") {
    return "application/pdf";
  }
  return undefined;
}

function extForMime(mimeType: string): string {
  const known = MIME_TO_EXT[mimeType.toLowerCase()];
  if (known) return known;
  // Fall back to the subtype (e.g. "application/octet-stream" → "octet-stream")
  const subtype = mimeType.split("/")[1] ?? "bin";
  return subtype.replace(/[^a-z0-9]/gi, "");
}

async function ensureStorageDir(): Promise<void> {
  await fs.mkdir(STORAGE_DIR, { recursive: true });
}

class BlobStorage {
  async put(blob: Buffer, mimeType: string): Promise<string> {
    await ensureStorageDir();
    const id = crypto.randomUUID();
    // Trust the file's bytes over the declared type so extensions stay accurate.
    const realMimeType = sniffMimeType(blob) ?? mimeType;
    const ext = extForMime(realMimeType);
    await fs.writeFile(path.join(STORAGE_DIR, `${id}.${ext}`), blob);
    return id;
  }

  async get(id: string): Promise<{ data: Buffer; mimeType: string }> {
    await ensureStorageDir();
    const files = await fs.readdir(STORAGE_DIR);
    const match = files.find((f) => f.startsWith(`${id}.`));
    if (!match) throw new Error(`Blob not found: ${id}`);

    const data = await fs.readFile(path.join(STORAGE_DIR, match));

    // Re-sniff at read time too: blobs written before sniffing existed may
    // carry a misleading extension, but their bytes are still accurate.
    const mimeType =
      sniffMimeType(data) ??
      Object.entries(MIME_TO_EXT).find(([, e]) => e === path.extname(match).slice(1).toLowerCase())?.[0] ??
      `application/octet-stream`;

    return { data, mimeType };
  }
}

const blobStorage = new BlobStorage();

export default blobStorage;
