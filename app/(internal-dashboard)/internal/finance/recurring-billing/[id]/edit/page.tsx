import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { serverRecurringBillingService } from "@/app/services/server/recurring-billing.service";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { RecurringBillingForm } from "../../components/recurring-billing-form";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditRecurringBillingPage({ params }: Props) {
  const user = await requireInternalUser();

  if (!user.permissions.includes("recurring_billing.update")) {
    redirect("/internal/finance/recurring-billing");
  }

  const { id } = await params;
  const response = await serverRecurringBillingService.getById(id);
  const billing = response.data;

  if (billing.lastRunDate) {
    redirect(`/internal/finance/recurring-billing/${id}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Edit Recurring Billing</h1>
          {user.permissions.includes("recurring_billing.read") && user.permissions.includes("recurring_billing.update") && <Button asChild variant="outline"><Link href="/internal/user-guide/recurring-billing-profitability#edit-jadwal" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link></Button>}
        </div>
        <p className="text-sm text-muted-foreground">
          Perbarui konfigurasi penagihan kontrak {billing.contract.contractNo}.
        </p>
      </div>
      <RecurringBillingForm billing={billing} />
    </div>
  );
}
