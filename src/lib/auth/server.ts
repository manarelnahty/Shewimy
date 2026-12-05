import { cookies } from "next/headers";

import { ADMIN_SESSION_COOKIE, type AdminSession, verifyAdminSessionToken } from "./session";

/**
 * Reads and verifies the admin session from the request cookies.
 * For Server Components and Route Handlers only.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  return verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
}
