import fs from "node:fs";
import path from "node:path";

/**
 * Server-only persistence for the admin account.
 *
 * Resolution order:
 * 1. Runtime file `.data/adminAccount.json` (git-ignored) — reflects any email/password changes
 *    made from the dashboard.
 * 2. Initial production seed (scrypt hash ONLY — never a plaintext password), optionally
 *    overridden via `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD_HASH` env vars.
 */

const ACCOUNT_FILE = path.join(process.cwd(), ".data", "adminAccount.json");

const SEEDED_ADMIN_ACCOUNT: StoredAdminAccount = {
  uid: "admin-master",
  email: "admin@shewimy.com",
  // scrypt hash (144-bit random password); plaintext is never stored in source code.
  passwordHash:
    "scrypt$16384$8$1$1r4ACpvc/1+H116obnUjsA==$JZLKYjnxRm7Q9smPRpELjqLf5jejo/3RIPXWLo0Qsv75EVhKgceKifMUxHqGLb9oZ7q5uSC3oFMc6Y5cPBkE8g==",
  displayName: "مدير النظام (الشويمي)",
  role: "super_admin",
  updatedAt: "2026-12-05T14:02:13.007Z",
  passwordUpdatedAt: "2026-12-05T14:02:13.007Z",
};

export interface StoredAdminAccount {
  uid: string;
  email: string;
  passwordHash: string;
  displayName: string;
  role: string;
  updatedAt: string;
  passwordUpdatedAt?: string;
}

function isStoredAdminAccount(value: unknown): value is StoredAdminAccount {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.uid === "string" &&
    typeof candidate.email === "string" &&
    typeof candidate.passwordHash === "string" &&
    candidate.passwordHash.startsWith("scrypt$") &&
    typeof candidate.displayName === "string" &&
    typeof candidate.role === "string"
  );
}

function getSeededAccount(): StoredAdminAccount {
  const envEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const envHash = process.env.SUPER_ADMIN_PASSWORD_HASH?.trim();

  return {
    ...SEEDED_ADMIN_ACCOUNT,
    email: envEmail && envEmail.includes("@") ? envEmail : SEEDED_ADMIN_ACCOUNT.email,
    passwordHash: envHash && envHash.startsWith("scrypt$") ? envHash : SEEDED_ADMIN_ACCOUNT.passwordHash,
  };
}

/**
 * Returns the active admin account. On a fresh production server where `.data/adminAccount.json`
 * does not exist yet, it automatically bootstraps from the seeded scrypt hash.
 */
export function readAdminAccount(): StoredAdminAccount {
  try {
    if (fs.existsSync(ACCOUNT_FILE)) {
      const parsed: unknown = JSON.parse(fs.readFileSync(ACCOUNT_FILE, "utf8"));
      if (isStoredAdminAccount(parsed)) return parsed;
    }
  } catch (error) {
    console.error("Error reading admin account:", error);
  }

  const seeded = getSeededAccount();
  // Best-effort persist to disk on first boot (silently skipped on read-only filesystems).
  writeAdminAccount(seeded);
  return seeded;
}

export function writeAdminAccount(account: StoredAdminAccount): boolean {
  try {
    fs.mkdirSync(path.dirname(ACCOUNT_FILE), { recursive: true });
    fs.writeFileSync(ACCOUNT_FILE, JSON.stringify(account, null, 2), { encoding: "utf8", mode: 0o600 });
    return true;
  } catch (error) {
    console.error("Error writing admin account:", error);
    return false;
  }
}
