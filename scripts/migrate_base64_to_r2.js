/**
 * Safe Base64 -> Cloudflare R2 Migration Script (Non-Destructive)
 *
 * - Default mode is DRY-RUN (zero DB writes, zero R2 uploads).
 * - With --apply: uploads each data: URI found in student_profiles
 *   (avatarUrl, resumeDataUrl, certificates[].fileDataUrl) to Cloudflare R2,
 *   verifies it via HeadObjectCommand, preserves the original data URI under
 *   legacy_avatarUrl / legacy_resumeDataUrl / legacy_fileDataUrl so NO original
 *   data is ever deleted, and swaps the active URL to /api/r2/file?key=... (or public R2 URL).
 * - With --rollback: restores legacy_* back to the active fields.
 *
 * Usage:
 *   node scripts/migrate_base64_to_r2.js           # dry-run report
 *   node scripts/migrate_base64_to_r2.js --apply   # migrate safely (preserves originals)
 *   node scripts/migrate_base64_to_r2.js --rollback
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { Pool } = require(path.join(process.cwd(), "node_modules", "pg"));
const { S3Client, PutObjectCommand, HeadObjectCommand } = require(
  path.join(process.cwd(), "node_modules", "@aws-sdk", "client-s3")
);

function loadEnv() {
  const out = {};
  const p = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return out;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i > 0) out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

const MIME_EXT = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
};

function parseDataUri(uri) {
  const match = /^data:([^;,]+);base64,(.+)$/s.exec(uri);
  if (!match) return null;
  const contentType = match[1].toLowerCase().trim();
  const buffer = Buffer.from(match[2], "base64");
  const ext = MIME_EXT[contentType] || ".bin";
  return { contentType, buffer, ext };
}

(async () => {
  const apply = process.argv.includes("--apply");
  const rollback = process.argv.includes("--rollback");
  const env = loadEnv();
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL missing.");

  const pool = new Pool({
    connectionString: env.DATABASE_URL.split("?")[0].trim(),
    ssl: { rejectUnauthorized: false },
  });

  const hasR2 = Boolean(
    env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET_NAME
  );
  const s3 =
    apply && hasR2
      ? new S3Client({
          region: "auto",
          endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          credentials: {
            accessKeyId: env.R2_ACCESS_KEY_ID,
            secretAccessKey: env.R2_SECRET_ACCESS_KEY,
          },
        })
      : null;

  if (apply && !s3) {
    throw new Error("Cloudflare R2 env vars required for --apply.");
  }

  const publicBase = (env.R2_PUBLIC_URL || "").trim().replace(/\/+$/, "");
  const usePublic = Boolean(publicBase && !publicBase.includes("r2.cloudflarestorage.com"));

  async function uploadAndVerify(emailHash, folder, dataUri) {
    const parsed = parseDataUri(dataUri);
    if (!parsed) return null;
    const key = `migrated/${folder}/${emailHash}/${Date.now()}_${crypto.randomBytes(3).toString("hex")}${parsed.ext}`;
    await s3.send(
      new PutObjectCommand({
        Bucket: env.R2_BUCKET_NAME,
        Key: key,
        Body: parsed.buffer,
        ContentType: parsed.contentType,
      })
    );
    const head = await s3.send(
      new HeadObjectCommand({ Bucket: env.R2_BUCKET_NAME, Key: key })
    );
    if (Number(head.ContentLength) !== parsed.buffer.length) {
      throw new Error(`R2 size mismatch for ${key}`);
    }
    return usePublic ? `${publicBase}/${key}` : `/api/r2/file?key=${encodeURIComponent(key)}`;
  }

  const res = await pool.query(`SELECT email, profile_data FROM student_profiles`);
  let found = 0;
  let migrated = 0;
  let restored = 0;
  let totalBytes = 0;

  for (const row of res.rows) {
    const pd = typeof row.profile_data === "string" ? JSON.parse(row.profile_data) : { ...(row.profile_data || {}) };
    const emailHash = crypto.createHash("sha256").update(String(row.email).toLowerCase()).digest("hex").slice(0, 16);
    let dirty = false;

    if (rollback) {
      if (pd.legacy_avatarUrl) { pd.avatarUrl = pd.legacy_avatarUrl; delete pd.legacy_avatarUrl; dirty = true; restored++; }
      if (pd.legacy_resumeDataUrl) { pd.resumeDataUrl = pd.legacy_resumeDataUrl; delete pd.legacy_resumeDataUrl; dirty = true; restored++; }
      if (Array.isArray(pd.certificates)) {
        for (const c of pd.certificates) {
          if (c?.legacy_fileDataUrl) { c.fileDataUrl = c.legacy_fileDataUrl; delete c.legacy_fileDataUrl; dirty = true; restored++; }
        }
      }
    } else {
      for (const field of [
        { prop: "avatarUrl", legacy: "legacy_avatarUrl", folder: "avatars" },
        { prop: "resumeDataUrl", legacy: "legacy_resumeDataUrl", folder: "resumes" },
      ]) {
        const val = pd[field.prop];
        if (typeof val === "string" && val.startsWith("data:")) {
          found++;
          totalBytes += val.length;
          if (apply) {
            const newUrl = await uploadAndVerify(emailHash, field.folder, val);
            if (newUrl) {
              pd[field.legacy] = val; // preserve original non-destructively
              pd[field.prop] = newUrl;
              dirty = true;
              migrated++;
            }
          }
        }
      }
      if (Array.isArray(pd.certificates)) {
        for (const c of pd.certificates) {
          if (typeof c?.fileDataUrl === "string" && c.fileDataUrl.startsWith("data:")) {
            found++;
            totalBytes += c.fileDataUrl.length;
            if (apply) {
              const newUrl = await uploadAndVerify(emailHash, "certificates", c.fileDataUrl);
              if (newUrl) {
                c.legacy_fileDataUrl = c.fileDataUrl;
                c.fileDataUrl = newUrl;
                dirty = true;
                migrated++;
              }
            }
          }
        }
      }
    }

    if (dirty && (apply || rollback)) {
      await pool.query(
        `UPDATE student_profiles SET profile_data = $1::jsonb, updated_at = CURRENT_TIMESTAMP WHERE email = $2`,
        [JSON.stringify(pd), row.email]
      );
    }
  }

  console.log(
    JSON.stringify({
      mode: rollback ? "rollback" : apply ? "apply" : "dry-run",
      profileRowsScanned: res.rows.length,
      base64FieldsFound: found,
      totalBase64Bytes: totalBytes,
      migratedFields: migrated,
      restoredFields: restored,
    })
  );
  await pool.end();
})().catch((err) => {
  console.error("MIGRATE_BASE64_ERROR:", err.message);
  process.exit(1);
});
