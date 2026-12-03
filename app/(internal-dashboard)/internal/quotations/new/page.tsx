import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { PricingWorkspace } from "../components/pricing-workspace";
export const metadata: Metadata = { title: "Create Quotation" };
export default async function NewQuotationPage({ searchParams }: { searchParams: Promise<{ leadId?: string | string[] }> }) {
  const user = await requireInternalUser();
  if (!["crm.quotation.read", "crm.quotation.create", "crm.quotation.update", "crm.lead.read"].every(p => user.permissions.includes(p))) redirect("/internal/quotations");
  const { leadId } = await searchParams;
  if (typeof leadId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(leadId)) redirect("/internal/quotations");
  return <PricingWorkspace key={leadId} leadId={leadId} permissions={user.permissions} />;
}
