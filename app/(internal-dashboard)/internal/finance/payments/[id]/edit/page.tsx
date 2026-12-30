import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { serverPaymentService } from "@/app/services/server/payment.service";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PaymentForm } from "../../components/payment-form";

interface EditPaymentPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditPaymentPage({
  params,
}: EditPaymentPageProps) {
  const user = await requireInternalUser();

  if (!user.permissions.includes("payment.update")) {
    redirect("/internal/finance/payments");
  }

  const { id } = await params;

  const response = await serverPaymentService.getById(id);
  const payment = response.data;

  if (payment.status !== "PENDING") {
    redirect(`/internal/finance/payments/${id}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Edit Payment</h1>
          {user.permissions.includes("payment.read") && user.permissions.includes("payment.update") && <Button asChild variant="outline"><Link href="/internal/user-guide/finance-billing#edit-payment" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link></Button>}
        </div>

        <p className="text-sm text-muted-foreground">
          Perbarui payment {payment.paymentNo}.
        </p>
      </div>

      <PaymentForm payment={payment} />
    </div>
  );
}
