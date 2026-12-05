import { NextResponse } from "next/server";

import { getAdminSession } from "@/lib/auth/server";
import { ADMIN_SESSION_COOKIE, getAdminSessionCookieOptions } from "@/lib/auth/session";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

/** Returns the currently authenticated admin (from the httpOnly cookie), or 401. */
export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401, headers: NO_STORE_HEADERS });
  }
  return NextResponse.json(
    {
      authenticated: true,
      user: {
        uid: session.uid,
        email: session.email,
        displayName: session.displayName,
        role: session.role,
      },
    },
    { headers: NO_STORE_HEADERS }
  );
}

/** Logout: destroys the session cookie on the server. */
export async function DELETE() {
  const response = NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", { ...getAdminSessionCookieOptions(), maxAge: 0 });
  return response;
}
