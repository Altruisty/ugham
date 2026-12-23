import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export type SessionRole = "admin" | "participant" | "jury" | "volunteer" | "college";

export interface SessionPayload {
  role: SessionRole;
  sub: string; // email (participant/admin) or username (jury/volunteer/college)
  name?: string;
  eventSlug?: string;
  collegeName?: string;
  iat: number;
  exp: number;
}

export const SESSION_COOKIE_NAME = "ugham_session";
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

type GlobalWithSecret = typeof globalThis & {
  __ughamEphemeralSessionSecret?: string;
  __ughamSessionSecretWarned?: boolean;
};

const g = globalThis as GlobalWithSecret;

function getSessionSecret(): string {
  const configured = (process.env.SESSION_SECRET || "").trim();
  if (configured.length >= 16) return configured;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET environment variable must be set (min 16 characters) in production."
    );
  }

  if (!g.__ughamEphemeralSessionSecret) {
    g.__ughamEphemeralSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  if (!g.__ughamSessionSecretWarned) {
    g.__ughamSessionSecretWarned = true;
    console.warn(
      "[session] SESSION_SECRET not set; using ephemeral dev secret (sessions reset on restart). Set SESSION_SECRET in .env.local / Vercel."
    );
  }
  return g.__ughamEphemeralSessionSecret;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64");
}

function signToken(data: string, secret: string): string {
  return base64UrlEncode(crypto.createHmac("sha256", secret).update(data).digest());
}

export function createSessionToken(
  input: Omit<SessionPayload, "iat" | "exp">,
  ttlSeconds = DEFAULT_TTL_SECONDS
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    ...input,
    sub: input.sub.trim().toLowerCase(),
    iat: now,
    exp: now + ttlSeconds,
  };
  const headerPart = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  const sigPart = signToken(`${headerPart}.${payloadPart}`, getSessionSecret());
  return `${headerPart}.${payloadPart}.${sigPart}`;
}

export function verifySessionToken(token?: string | null): SessionPayload | null {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerPart, payloadPart, sigPart] = parts;
    const expectedSig = signToken(`${headerPart}.${payloadPart}`, getSessionSecret());
    const bufA = Buffer.from(sigPart);
    const bufB = Buffer.from(expectedSig);
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      return null;
    }
    const payload = JSON.parse(base64UrlDecode(payloadPart).toString("utf8")) as SessionPayload;
    if (!payload || !payload.role || !payload.sub || !payload.exp) return null;
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getSessionFromRequest(req: Request | NextRequest): SessionPayload | null {
  let token: string | undefined;
  if ("cookies" in req && typeof req.cookies?.get === "function") {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  } else {
    const cookieHeader = req.headers.get("cookie") || "";
    const parts = cookieHeader.split(";").map((c) => c.trim());
    for (const p of parts) {
      if (p.startsWith(`${SESSION_COOKIE_NAME}=`)) {
        token = decodeURIComponent(p.slice(SESSION_COOKIE_NAME.length + 1));
        break;
      }
    }
  }
  return verifySessionToken(token);
}

export function setSessionCookie(
  res: NextResponse,
  payload: Omit<SessionPayload, "iat" | "exp">,
  ttlSeconds = DEFAULT_TTL_SECONDS
): NextResponse {
  const token = createSessionToken(payload, ttlSeconds);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ttlSeconds,
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export function requireSession(
  req: Request | NextRequest
): { session: SessionPayload; error?: undefined } | { session?: undefined; error: NextResponse } {
  const session = getSessionFromRequest(req);
  if (!session) {
    return {
      error: NextResponse.json(
        { success: false, error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }
  return { session };
}

export function requireRole(
  req: Request | NextRequest,
  allowedRoles: SessionRole[]
): { session: SessionPayload; error?: undefined } | { session?: undefined; error: NextResponse } {
  const checked = requireSession(req);
  if (checked.error) return checked;
  if (!allowedRoles.includes(checked.session.role)) {
    return {
      error: NextResponse.json(
        { success: false, error: "Forbidden: insufficient permissions for this action." },
        { status: 403 }
      ),
    };
  }
  return checked;
}
