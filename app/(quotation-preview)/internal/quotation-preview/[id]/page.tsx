import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { QuotationPreview } from "./quotation-preview";
import { SessionIdentity } from "@/components/session-identity";

export const metadata: Metadata = {
  title: "Quotation Preview",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireInternalUser();
  if (!user.permissions.includes("crm.quotation.read")) redirect("/internal");
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) redirect("/internal/quotations");
  return <><SessionIdentity userId={user.id} /><QuotationPreview key={id} quotationId={id} /></>;
}
