/**
 * Server-side input & file upload validation helpers.
 */

export function isValidEmail(email: string): boolean {
  const clean = String(email || "").trim();
  return clean.length <= 180 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
}

export function isValidPhone(phone: string): boolean {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidHttpUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeR2Key(key: string): boolean {
  const clean = String(key || "").trim();
  if (!clean || clean.length > 400) return false;
  if (clean.includes("..") || clean.includes("\\") || clean.startsWith("/")) return false;
  return /^[a-zA-Z0-9._\-\/@]+$/.test(clean);
}

export function isPrivateR2Key(key: string): boolean {
  const clean = key.trim().toLowerCase().replace(/^\/+/, "");
  return (
    clean.startsWith("private/") ||
    clean.includes("/avatars/") ||
    clean.includes("/resumes/") ||
    clean.startsWith("avatars/") ||
    clean.startsWith("resumes/")
  );
}

export function sanitizeText(value: unknown, maxLen = 500): string {
  return String(value ?? "").trim().slice(0, maxLen);
}

/**
 * Validates actual file magic bytes against expected upload extensions.
 * Prevents renaming executable/HTML/SVG payloads as .pdf/.png/.jpg.
 */
export function validateUploadMagicBytes(
  buffer: Buffer,
  ext: string
): { ok: boolean; error?: string } {
  const lower = ext.toLowerCase();
  if (buffer.length < 4) {
    return { ok: false, error: "File is empty or corrupted." };
  }

  // Block SVG/HTML scriptable uploads unconditionally on document upload
  if (lower === ".svg" || lower === ".html" || lower === ".htm" || lower === ".js") {
    return { ok: false, error: `File type ${lower} is not permitted for upload.` };
  }

  const h = buffer.subarray(0, 12);

  if (lower === ".pdf") {
    const isPdf = h.subarray(0, 4).toString("ascii") === "%PDF";
    return isPdf ? { ok: true } : { ok: false, error: "Invalid PDF file signature." };
  }

  if (lower === ".png") {
    const isPng = h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47;
    return isPng ? { ok: true } : { ok: false, error: "Invalid PNG file signature." };
  }

  if (lower === ".jpg" || lower === ".jpeg") {
    const isJpg = h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff;
    return isJpg ? { ok: true } : { ok: false, error: "Invalid JPEG file signature." };
  }

  if (lower === ".webp") {
    const isWebp =
      h.subarray(0, 4).toString("ascii") === "RIFF" &&
      h.subarray(8, 12).toString("ascii") === "WEBP";
    return isWebp ? { ok: true } : { ok: false, error: "Invalid WebP file signature." };
  }

  if (lower === ".pptx" || lower === ".docx") {
    const isZip = h[0] === 0x50 && h[1] === 0x4b && (h[2] === 0x03 || h[2] === 0x05);
    return isZip ? { ok: true } : { ok: false, error: `Invalid ${lower.toUpperCase()} archive signature.` };
  }

  if (lower === ".ppt" || lower === ".doc") {
    const isOle = h[0] === 0xd0 && h[1] === 0xcf && h[2] === 0x11 && h[3] === 0xe0;
    return isOle ? { ok: true } : { ok: false, error: `Invalid ${lower.toUpperCase()} document signature.` };
  }

  return { ok: false, error: `Unsupported file extension "${lower}".` };
}
