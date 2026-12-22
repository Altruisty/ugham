import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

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
