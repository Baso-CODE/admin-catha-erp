import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { PricingWorkspace } from "../components/pricing-workspace";
export const metadata: Metadata = { title: "Quotation Packages" };
export default async function QuotationPricingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireInternalUser();
  if (!user.permissions.includes("crm.quotation.read")) redirect("/internal");
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) redirect("/internal/quotations");
  return <PricingWorkspace key={id} quotationId={id} permissions={user.permissions} />;
}
