import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PaymentForm } from "../components/payment-form";

export default async function CreatePaymentPage() {
  const user = await requireInternalUser();

  if (!user.permissions.includes("payment.create")) {
    redirect("/internal/finance/payments");
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Buat Payment</h1>
          {user.permissions.includes("payment.read") && user.permissions.includes("payment.create") && user.permissions.includes("invoice.read") && <Button asChild variant="outline"><Link href="/internal/user-guide/finance-billing#buat-payment" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link></Button>}
        </div>

        <p className="text-sm text-muted-foreground">
          Catat pembayaran baru untuk invoice client.
        </p>
      </div>

      <PaymentForm />
    </div>
  );
}
