import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateEmail,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  User,
  Auth,
} from "firebase/auth";
import { firebaseConfig, isFirebaseConfigured, getFirebaseApp } from "./config";
import { syncAdminAccountToFirestore } from "./firestore";

let cachedAuth: Auth | null = null;

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured()) return null;
  if (cachedAuth) return cachedAuth;
  try {
    const app = getFirebaseApp();
    if (!app) return null;
    cachedAuth = getAuth(app);
    return cachedAuth;
  } catch (err) {
    console.warn("Firebase Auth initialization error:", err);
    return null;
  }
}

/**
 * Sign in admin user using Email and Password.
 *
 * The server (`POST /api/admin/account`) is the ONLY authority: on success it sets a signed,
 * httpOnly session cookie. Nothing auth-related is stored in localStorage anymore, because
 * anything in localStorage can be read/forged by any script running in the page.
 */
export async function signInAdmin(
  email: string,
  pass: string
): Promise<{ success: boolean; user?: AdminClientUser; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = pass.trim();

  if (!cleanEmail || !cleanPass) {
    return { success: false, error: "برجاء إدخال البريد الإلكتروني وكلمة المرور" };
  }

  try {
    const res = await fetch("/api/admin/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ email: cleanEmail, password: cleanPass }),
    });
    const data: unknown = await res.json();
    const parsed = (typeof data === "object" && data !== null ? data : {}) as {
      success?: unknown;
      user?: unknown;
      error?: unknown;
    };

    if (res.ok && parsed.success === true && isAdminClientUser(parsed.user)) {
      // Optional: also sign into Firebase Auth (for Firestore rules) when configured.
      const auth = getFirebaseAuth();
      if (auth && isFirebaseConfigured()) {
        signInWithEmailAndPassword(auth, cleanEmail, cleanPass).catch(() => {});
      }
      return { success: true, user: parsed.user };
    }

    return {
      success: false,
      error: typeof parsed.error === "string" ? parsed.error : "البريد الإلكتروني أو كلمة المرور غير صحيحة",
    };
  } catch {
    return { success: false, error: "تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى" };
  }
}

export interface AdminClientUser {
  readonly uid: string;
  readonly email: string;
  readonly displayName: string;
  readonly role?: string;
}

function isAdminClientUser(value: unknown): value is AdminClientUser {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.uid === "string" && typeof candidate.email === "string" && typeof candidate.displayName === "string";
}

/**
 * Asks the server who is logged in (reads the httpOnly cookie server-side).
 * Fails closed: any error => not authenticated.
 */
export async function fetchAdminSession(): Promise<AdminClientUser | null> {
  try {
    const res = await fetch("/api/admin/session", { credentials: "same-origin", cache: "no-store" });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const user = typeof data === "object" && data !== null ? (data as { user?: unknown }).user : undefined;
    return isAdminClientUser(user) ? user : null;
  } catch {
    return null;
  }
}

/**
 * Change Admin Email (protected by the active server session).
 */
export async function changeAdminEmail(
  newEmail: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  const cleanEmail = newEmail.trim().toLowerCase();

  if (!cleanEmail || !cleanEmail.includes("@") || !cleanEmail.includes(".")) {
    return { success: false, error: "يرجى إدخال بريد إلكتروني صالح" };
  }

  try {
    const res = await fetch("/api/admin/account", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        action: "update_email",
        newEmail: cleanEmail,
      }),
    });
    const data = await res.json();
    if (!data.success) {
      return { success: false, error: data.error || "فشل تحديث البريد الإلكتروني" };
    }
  } catch (err: any) {
    return { success: false, error: err?.message || "فشل الاتصال بالخادم" };
  }

  const auth = getFirebaseAuth();
  if (auth && auth.currentUser && isFirebaseConfigured()) {
    try {
      await updateEmail(auth.currentUser, cleanEmail);
    } catch (fbErr: any) {
      console.warn("Firebase Auth updateEmail warning:", fbErr?.message);
    }
  }

  await syncAdminAccountToFirestore({
    uid: auth?.currentUser?.uid || "admin-master",
    email: cleanEmail,
    displayName: "مدير النظام (الشويمي)",
    role: "super_admin",
  });

  if (typeof window !== "undefined") {
    const session = {
      uid: auth?.currentUser?.uid || "admin-master",
      email: cleanEmail,
      displayName: "مدير النظام (الشويمي)",
    };
    window.dispatchEvent(new CustomEvent("shewimy_admin_updated", { detail: session }));
    window.dispatchEvent(new CustomEvent("shewimy_settings_updated", { detail: { adminEmail: cleanEmail } }));
  }

  return {
    success: true,
    message: "تم تحديث البريد الإلكتروني بنجاح",
  };
}

/**
 * Change Admin Password (protected by the active server session).
 */
export async function changeAdminPassword(
  newPassword: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  const cleanNew = newPassword.trim();

  if (!cleanNew || cleanNew.length < 10) {
    return { success: false, error: "كلمة المرور الجديدة يجب ألا تقل عن 10 أحرف" };
  }

  try {
    const res = await fetch("/api/admin/account", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        action: "update_password",
        newPassword: cleanNew,
      }),
    });
    const data = await res.json();
    if (!data.success) {
      return { success: false, error: data.error || "فشل تحديث كلمة المرور" };
    }
  } catch (err: any) {
    return { success: false, error: err?.message || "فشل الاتصال بالخادم" };
  }

  const auth = getFirebaseAuth();
  if (auth && auth.currentUser && isFirebaseConfigured()) {
    try {
      await updatePassword(auth.currentUser, cleanNew);
    } catch (fbErr: any) {
      console.warn("Firebase Auth updatePassword warning:", fbErr?.message);
    }
  }

  await syncAdminAccountToFirestore({
    uid: auth?.currentUser?.uid || "admin-master",
    email: auth?.currentUser?.email || "admin@shewimy.com",
    passwordUpdatedAt: new Date().toISOString(),
  });

  return {
    success: true,
    message: "تم تحديث كلمة المرور بنجاح",
  };
}

/**
 * Register a new admin user in Firebase Auth.
 */
export async function registerAdmin(
  email: string,
  pass: string
): Promise<{ success: boolean; user?: any; error?: string }> {
  const auth = getFirebaseAuth();
  if (!auth) {
    return { success: false, error: "خدمة المصادقة غير متصلة" };
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), pass.trim());
    return { success: true, user: userCredential.user };
  } catch (error: any) {
    let message = "فشل إنشاء الحساب في فايربيس.";
    if (error.code === "auth/email-already-in-use") {
      message = "هذا البريد الإلكتروني مسجل بالفعل. يمكنك تسجيل الدخول به.";
    } else if (error.code === "auth/weak-password") {
      message = "كلمة المرور ضعيفة. يرجى اختيار كلمة مرور أطول من 6 أحرف.";
    } else if (error.code === "auth/operation-not-allowed") {
      message = "يرجى تفعيل (Email/Password) في كونسول فايربيس تحت تبويب Authentication -> Sign-in method.";
    }
    return { success: false, error: message };
  }
}

/**
 * Sign out current admin user: destroys the server session cookie, then Firebase Auth.
 */
export async function signOutAdmin(): Promise<void> {
  try {
    await fetch("/api/admin/session", { method: "DELETE", credentials: "same-origin" });
  } catch (e) {
    console.error("Server logout error:", e);
  }
  const auth = getFirebaseAuth();
  if (auth) {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("SignOut error:", e);
    }
  }
  if (typeof window !== "undefined") {
    // Clean up the legacy (insecure) client-side flag from older versions.
    localStorage.removeItem("shewimy_admin_session");
    window.dispatchEvent(new CustomEvent("shewimy_admin_updated", { detail: null }));
  }
}
