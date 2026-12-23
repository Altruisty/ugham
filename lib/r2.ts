import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface R2UploadResult {
  key: string;
  url: string;
}

export function getR2Config() {
  const accountId = (process.env.R2_ACCOUNT_ID || "").trim();
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || "").trim();
  const bucketName = (process.env.R2_BUCKET_NAME || "").trim();
  const publicUrl = (process.env.R2_PUBLIC_URL || "").trim().replace(/\/+$/, "");

  const configured = Boolean(accountId && accessKeyId && secretAccessKey && bucketName);
  return { accountId, accessKeyId, secretAccessKey, bucketName, publicUrl, configured };
}

function createR2Client() {
  const cfg = getR2Config();
  if (!cfg.configured) {
    throw new Error(
      "Cloudflare R2 is not configured. Please set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME in .env.local."
    );
  }
  return new S3Client({
    region: "auto",
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
}

export async function uploadToR2(params: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<R2UploadResult> {
  const cfg = getR2Config();
  const client = createR2Client();
  const cleanKey = params.key.replace(/^\/+/, "");

  await client.send(
    new PutObjectCommand({
      Bucket: cfg.bucketName,
      Key: cleanKey,
      Body: params.body,
      ContentType: params.contentType || "application/octet-stream",
    })
  );

  // Never emit private *.r2.cloudflarestorage.com URLs to browsers (causes InvalidArgument Authorization XML error).
  // Use public r2.dev/custom domain if explicitly configured and public; otherwise stream via our authenticated /api/r2/file proxy.
  const hasPublicCustomUrl =
    Boolean(cfg.publicUrl) && !cfg.publicUrl.includes("r2.cloudflarestorage.com");

  const url = hasPublicCustomUrl
    ? `${cfg.publicUrl}/${cleanKey}`
    : `/api/r2/file?key=${encodeURIComponent(cleanKey)}`;

  return {
    key: cleanKey,
    url,
  };
}

export async function getFromR2(key: string): Promise<{
  body: Uint8Array;
  contentType: string;
  contentLength?: number;
}> {
  const cfg = getR2Config();
  const client = createR2Client();
  const cleanKey = key.replace(/^\/+/, "");

  const res = await client.send(
    new GetObjectCommand({
      Bucket: cfg.bucketName,
      Key: cleanKey,
    })
  );

  if (!res.Body) {
    throw new Error("Object not found in Cloudflare R2.");
  }

  const byteArray = await res.Body.transformToByteArray();
  return {
    body: byteArray,
    contentType: res.ContentType || "application/octet-stream",
    contentLength: res.ContentLength,
  };
}

export async function deleteFromR2(key: string): Promise<void> {
  const cfg = getR2Config();
  const client = createR2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: cfg.bucketName,
      Key: key.replace(/^\/+/, ""),
    })
  );
}

export function buildR2DisplayUrl(cleanKey: string): string {
  const cfg = getR2Config();
  const hasPublicCustomUrl =
    Boolean(cfg.publicUrl) && !cfg.publicUrl.includes("r2.cloudflarestorage.com");
  return hasPublicCustomUrl
    ? `${cfg.publicUrl}/${cleanKey}`
    : `/api/r2/file?key=${encodeURIComponent(cleanKey)}`;
}

/**
 * Generates a short-lived SigV4 presigned PUT URL for direct browser-to-R2 uploads.
 * Keeps large uploads off Vercel serverless request body limits (4.5 MB).
 */
export async function createPresignedPutUrl(params: {
  key: string;
  contentType: string;
  expiresInSec?: number;
}): Promise<{ uploadUrl: string; key: string; publicUrl: string; expiresInSec: number }> {
  const cfg = getR2Config();
  const client = createR2Client();
  const cleanKey = params.key.replace(/^\/+/, "");
  const expiresInSec = Math.min(Math.max(60, params.expiresInSec || 300), 900);

  const uploadUrl = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: cfg.bucketName,
      Key: cleanKey,
      ContentType: params.contentType || "application/octet-stream",
    }),
    { expiresIn: expiresInSec }
  );

  return {
    uploadUrl,
    key: cleanKey,
    publicUrl: buildR2DisplayUrl(cleanKey),
    expiresInSec,
  };
}

/**
 * Generates a short-lived SigV4 presigned GET URL for private object downloads.
 */
export async function createPresignedGetUrl(
  key: string,
  expiresInSec = 300
): Promise<string> {
  const cfg = getR2Config();
  const client = createR2Client();
  const cleanKey = key.replace(/^\/+/, "");
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: cfg.bucketName, Key: cleanKey }),
    { expiresIn: Math.min(Math.max(60, expiresInSec), 3600) }
  );
}

export async function verifyR2ObjectExists(key: string): Promise<number | null> {
  const cfg = getR2Config();
  const client = createR2Client();
  try {
    const head = await client.send(
      new HeadObjectCommand({ Bucket: cfg.bucketName, Key: key.replace(/^\/+/, "") })
    );
    return Number(head.ContentLength || 0);
  } catch {
    return null;
  }
}
