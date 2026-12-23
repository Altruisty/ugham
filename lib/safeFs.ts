import fs from "fs";
import path from "path";

const isServerless = Boolean(
  process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.cwd().startsWith("/var/task")
);

const g = globalThis as typeof globalThis & {
  __ughamMemFiles?: Map<string, string>;
};

function getMemFiles(): Map<string, string> {
  if (!g.__ughamMemFiles) g.__ughamMemFiles = new Map();
  return g.__ughamMemFiles;
}

/**
 * Safe read that works on Vercel's read-only /var/task filesystem without ever throwing EROFS.
 * Prefers in-memory copy on serverless if written during the instance lifetime, then disk if present.
 */
export function safeReadJson<T>(filePath: string, fallback: T): T {
  const mem = getMemFiles().get(filePath);
  if (mem !== undefined) {
    try {
      return JSON.parse(mem) as T;
    } catch {
      return fallback;
    }
  }
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8");
      if (raw && raw.trim()) {
        return JSON.parse(raw) as T;
      }
    }
  } catch {
    // ignore read errors and return fallback
  }
  return fallback;
}

/**
 * Safe write that NEVER throws EROFS on Vercel / read-only filesystems.
 * Always updates the in-memory store on serverless; only writes to disk outside serverless.
 */
export function safeWriteJson<T>(filePath: string, data: T): boolean {
  const serialized = JSON.stringify(data, null, 2);
  getMemFiles().set(filePath, serialized);

  if (isServerless) {
    return false;
  }

  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, serialized, "utf-8");
    return true;
  } catch {
    return false;
  }
}

export function safeWriteFileRaw(filePath: string, content: string): boolean {
  getMemFiles().set(filePath, content);
  if (isServerless) return false;
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, content, "utf-8");
    return true;
  } catch {
    return false;
  }
}
