import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { RecurringBillingForm } from "../components/recurring-billing-form";

export default async function CreateRecurringBillingPage() {
  const user = await requireInternalUser();

  if (!user.permissions.includes("recurring_billing.create")) {
    redirect("/internal/finance/recurring-billing");
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Buat Recurring Billing</h1>
          {user.permissions.includes("recurring_billing.read") && user.permissions.includes("recurring_billing.create") && <Button asChild variant="outline"><Link href="/internal/user-guide/recurring-billing-profitability#buat-jadwal" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link></Button>}
        </div>
        <p className="text-sm text-muted-foreground">
          Atur jadwal penagihan otomatis untuk kontrak client.
        </p>
      </div>
      <RecurringBillingForm />
    </div>
  );
}
