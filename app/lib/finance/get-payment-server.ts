import { cookies } from "next/headers";
import { AUTH_REFRESH_ENABLED } from "@/lib/session-refresh";
import { redirectMissingSession } from "@/lib/server-session-redirect";
import { isAuthFailure } from "@/lib/session-expiry";

import { Payment } from "@/app/services/payment.service";

interface PaymentResponse {
  success: boolean;
  data: Payment;
}

export async function getPaymentServer(id: string): Promise<Payment | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) {
    if (AUTH_REFRESH_ENABLED) return redirectMissingSession();
    return null;
  }

  const apiUrl =
    process.env.API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:8000";

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/payments/${encodeURIComponent(id)}`, {
      method: "GET",
      headers: {
        Cookie: `token=${token}`,
      },
      cache: "no-store",
      redirect: "error",
    });
  } catch { return null; }

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    if (AUTH_REFRESH_ENABLED && isAuthFailure(response.status, error)) return redirectMissingSession();
    return null;
  }
  try {

    const result: PaymentResponse = await response.json();

    if (!result.success) {
      return null;
    }

    return result.data;
  } catch {
    return null;
  }
}
