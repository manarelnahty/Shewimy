import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

import { readAdminAccount, writeAdminAccount } from "@/lib/auth/adminAccountStore";
import { clearAttempts, getLockoutSeconds, registerFailedAttempt } from "@/lib/auth/loginRateLimit";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { getAdminSession } from "@/lib/auth/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  getAdminSessionCookieOptions,
} from "@/lib/auth/session";

const SETTINGS_FILE = path.join(process.cwd(), "src", "data", "siteSettings.json");
const MINIMUM_PASSWORD_LENGTH = 10;
const GENERIC_LOGIN_ERROR = "البريد الإلكتروني أو كلمة المرور غير صحيحة";

function updateSiteSettingsEmail(newEmail: string): void {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const parsed: Record<string, unknown> = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8"));
      parsed.adminEmail = newEmail;
      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(parsed, null, 2), "utf8");
    }
  } catch (err) {
    console.error("Error updating siteSettings.json email:", err);
  }
}

function readString(body: unknown, key: string): string {
  if (typeof body !== "object" || body === null) return "";
  const value = (body as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

function getClientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

async function readJsonBody(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

/** Login. */
export async function POST(req: NextRequest) {
  const body = await readJsonBody(req);
  const cleanEmail = readString(body, "email").trim().toLowerCase();
  const password = readString(body, "password");

  const rateLimitKey = `${getClientIp(req)}|${cleanEmail}`;
  const lockoutSeconds = getLockoutSeconds(rateLimitKey);
  if (lockoutSeconds > 0) {
    return NextResponse.json(
      { success: false, error: "محاولات كثيرة خاطئة. يرجى المحاولة لاحقاً." },
      { status: 429, headers: { "Retry-After": String(lockoutSeconds) } }
    );
  }

  const account = readAdminAccount();
  // Always run a hash verification (even for unknown email) to avoid timing differences.
  const dummyHash = "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==";
  const passwordMatches = await verifyPassword(password, account?.passwordHash ?? dummyHash);
  const emailMatches = account !== null && account.email.trim().toLowerCase() === cleanEmail;

  if (!account || !emailMatches || !passwordMatches) {
    registerFailedAttempt(rateLimitKey);
    return NextResponse.json({ success: false, error: GENERIC_LOGIN_ERROR }, { status: 401 });
  }

  clearAttempts(rateLimitKey);
  const sessionUser = {
    uid: account.uid,
    email: account.email,
    displayName: account.displayName,
    role: account.role,
  };
  const response = NextResponse.json({ success: true, user: sessionUser });
  response.cookies.set(ADMIN_SESSION_COOKIE, await createAdminSessionToken(sessionUser), getAdminSessionCookieOptions());
  return response;
}

/** Safe account info (never includes the hash). Requires a session (enforced in proxy.ts). */
export async function GET() {
  const account = readAdminAccount();
  if (!account) {
    return NextResponse.json({ success: false, error: "No admin account configured" }, { status: 404 });
  }
  return NextResponse.json({
    success: true,
    account: {
      uid: account.uid,
      email: account.email,
      displayName: account.displayName,
      role: account.role,
      updatedAt: account.updatedAt,
      passwordUpdatedAt: account.passwordUpdatedAt,
      hasCustomPassword: true,
    },
  });
}

/** Change email / password. Protected by the verified server session cookie. */
export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "غير مصرح. يرجى تسجيل الدخول كمسؤول." }, { status: 401 });
  }

  const body = await readJsonBody(req);
  const action = readString(body, "action");
  const account = readAdminAccount();
  const now = new Date().toISOString();

  if (action === "update_email") {
    const cleanEmail = readString(body, "newEmail").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ success: false, error: "يرجى إدخال بريد إلكتروني صالح" }, { status: 400 });
    }

    const updated = { ...account, email: cleanEmail, updatedAt: now };
    if (!writeAdminAccount(updated)) {
      return NextResponse.json({ success: false, error: "تعذر حفظ التغيير" }, { status: 500 });
    }
    updateSiteSettingsEmail(cleanEmail);

    const response = NextResponse.json({
      success: true,
      message: "تم تحديث البريد الإلكتروني بنجاح",
      email: cleanEmail,
    });
    response.cookies.set(
      ADMIN_SESSION_COOKIE,
      await createAdminSessionToken({
        uid: updated.uid,
        email: updated.email,
        displayName: updated.displayName,
        role: updated.role,
      }),
      getAdminSessionCookieOptions()
    );
    return response;
  }

  if (action === "update_password") {
    const newPassword = readString(body, "newPassword");
    if (newPassword.length < MINIMUM_PASSWORD_LENGTH) {
      return NextResponse.json(
        { success: false, error: `كلمة المرور الجديدة يجب ألا تقل عن ${MINIMUM_PASSWORD_LENGTH} أحرف` },
        { status: 400 }
      );
    }

    const updated = {
      ...account,
      passwordHash: await hashPassword(newPassword),
      passwordUpdatedAt: now,
      updatedAt: now,
    };
    if (!writeAdminAccount(updated)) {
      return NextResponse.json({ success: false, error: "تعذر حفظ التغيير" }, { status: 500 });
    }
    return NextResponse.json({ success: true, message: "تم تحديث كلمة المرور بنجاح" });
  }

  return NextResponse.json({ success: false, error: "إجراء غير معروف" }, { status: 400 });
}
