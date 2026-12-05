import type { ReactNode } from "react";

/** Bare wrapper for /admin/login (the dashboard has its own server-guarded layout). */
export default function AdminLoginLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-[#fbf9f5] text-[#1b1c1a]">{children}</div>;
}
