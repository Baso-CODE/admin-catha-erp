import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { serverInvoiceService } from "@/app/services/server/invoice.service";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { InvoiceForm } from "../../components/invoice-form";

interface EditInvoicePageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditInvoicePage({
  params,
}: EditInvoicePageProps) {
  const user = await requireInternalUser();

  if (!user.permissions.includes("invoice.update")) {
    redirect("/internal/finance/invoices");
  }

  const { id } = await params;

  const response = await serverInvoiceService.getById(id);
  const invoice = response.data;

  if (invoice.status !== "DRAFT") {
    redirect(`/internal/finance/invoices/${id}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Edit Invoice</h1>
          {user.permissions.includes("invoice.read") && user.permissions.includes("invoice.update") && <Button asChild variant="outline"><Link href="/internal/user-guide/finance-billing#edit-invoice" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link></Button>}
        </div>

        <p className="text-sm text-muted-foreground">
          Perbarui invoice {invoice.invoiceNo}.
        </p>
      </div>

      <InvoiceForm invoice={invoice} />
    </div>
  );
}
