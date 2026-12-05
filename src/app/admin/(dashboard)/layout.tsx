import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth/server";
import AdminShell from "./AdminShell";

/**
 * Server-side guard for every dashboard page (/admin, /admin/products, ...).
 *
 * The session (signed httpOnly cookie) is verified on the server BEFORE any dashboard UI or
 * page content is rendered. Only a neutral skeleton is part of the static shell; the dashboard
 * itself (including `children`) lives inside <AdminGate>, behind the Suspense boundary
 * (required with Cache Components, since reading cookies is request-time data).
 */
export default function AdminDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminDashboardSkeleton />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <AdminShell adminEmail={session.email} adminDisplayName={session.displayName}>
      {children}
    </AdminShell>
  );
}

function AdminDashboardSkeleton() {
  return (
    <div
      className="min-h-screen bg-[#fbf9f5] flex flex-col lg:flex-row"
      aria-busy="true"
      aria-label="جاري التحقق من الجلسة"
    >
      <div className="hidden lg:block lg:w-72 h-screen bg-white border-l border-[#e7e5e0] p-6 space-y-4">
        <div className="h-11 w-40 rounded-xl bg-[#f0eee9] animate-pulse" />
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="h-10 rounded-xl bg-[#f5f3ef] animate-pulse" />
        ))}
      </div>
      <div className="flex-1 p-5 sm:p-8 lg:p-10 space-y-6">
        <div className="h-8 w-64 rounded-lg bg-[#f0eee9] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-28 rounded-2xl bg-white border border-[#e7e5e0] animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
