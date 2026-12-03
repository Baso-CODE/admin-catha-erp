import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { QuotationsClient } from "./quotations-client";

export const metadata: Metadata = { title: "Quotations" };

export default async function QuotationsPage() {
  const user = await requireInternalUser();
  if (!user.permissions.includes("crm.quotation.read")) {
    redirect("/internal");
  }
  return <QuotationsClient key={user.id} permissions={user.permissions} />;
}
