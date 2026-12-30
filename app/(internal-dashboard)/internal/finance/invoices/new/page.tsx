import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { InvoiceForm } from "../components/invoice-form";

export default async function CreateInvoicePage() {
  const user = await requireInternalUser();

  if (!user.permissions.includes("invoice.create")) {
    redirect("/internal/finance/invoices");
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Buat Invoice</h1>
          {user.permissions.includes("invoice.read") && user.permissions.includes("invoice.create") && <Button asChild variant="outline"><Link href="/internal/user-guide/finance-billing#buat-invoice" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link></Button>}
        </div>

        <p className="text-sm text-muted-foreground">
          Buat invoice baru untuk client, contract, atau project.
        </p>
      </div>

      <InvoiceForm />
    </div>
  );
}
