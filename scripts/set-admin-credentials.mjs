// Creates / resets the admin account (stores ONLY a scrypt hash in .data/adminAccount.json).
// Usage: node scripts/set-admin-credentials.mjs <email> [password]
// If no password is given, a strong random one is generated and printed once.
import { randomBytes, scryptSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const [emailArg, passwordArg] = process.argv.slice(2);
if (!emailArg || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailArg)) {
  console.error("Usage: node scripts/set-admin-credentials.mjs <email> [password]");
  process.exit(1);
}

const password = passwordArg ?? randomBytes(18).toString("base64url");
if (password.length < 10) {
  console.error("Password must be at least 10 characters.");
  process.exit(1);
}

const N = 16384, r = 8, p = 1;
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64, { N, r, p });
const passwordHash = ["scrypt", N, r, p, salt.toString("base64"), hash.toString("base64")].join("$");

const file = path.join(process.cwd(), ".data", "adminAccount.json");
fs.mkdirSync(path.dirname(file), { recursive: true });
const now = new Date().toISOString();
fs.writeFileSync(
  file,
  JSON.stringify(
    {
      uid: "admin-master",
      email: emailArg.trim().toLowerCase(),
      passwordHash,
      displayName: "مدير النظام (الشويمي)",
      role: "super_admin",
      updatedAt: now,
      passwordUpdatedAt: now,
    },
    null,
    2
  ),
  { encoding: "utf8", mode: 0o600 }
);

console.log(`Admin account saved to ${file}`);
console.log(`Email:    ${emailArg.trim().toLowerCase()}`);
if (!passwordArg) console.log(`Password: ${password}`);
