import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";

import { getCurrentUser } from "@/app/lib/auth/get-current-user";
import AuditLogsPageClient from "./audit-logs-page-client";

export const metadata: Metadata = {
  title: "Audit Logs",
  description: "Riwayat aktivitas dan perubahan data sistem ERP Catha.",
};

export default async function AuditLogsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!user.permissions.includes("admin.audit.read")) {
    redirect("/internal");
  }

  return <div className="min-w-0 space-y-4">{user.isActive && user.roles.includes("OWNER") && <div className="flex justify-end"><Link className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted" href="/internal/email-notifications">Email Notifications</Link></div>}<AuditLogsPageClient /></div>;
}
