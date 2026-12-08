import { cookies } from "next/headers";

interface ClientPortalContext {
  userId: string;
  contact: {
    id: string;
    name: string;
    email: string;
    isPrimary: boolean;
  };
  client: {
    id: string;
    clientCode: string;
    companyName: string;
    status: string;
  };
}

export async function getClientPortalContext(): Promise<ClientPortalContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) {
    return null;
  }

  const baseUrl = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_API_URL belum dikonfigurasi.");
  }

  const response = await fetch(`${baseUrl}/client/context`, {
    method: "GET",
    headers: {
      Cookie: `token=${token}`,
    },
    cache: "no-store",
    redirect: "error",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    // Only the explicit absence of a client contact is an internal-user signal.
    if (response.status === 403 && error?.message === "Akun ini belum terhubung ke client portal.") return null;
    throw new Error("Konteks akses client tidak tersedia atau tidak aktif.");
  }

  const result = (await response.json()) as {
    success: boolean;
    data: ClientPortalContext;
  };

  if (!result.success || !result.data?.userId || !result.data?.client?.id) throw new Error("Respons konteks client tidak valid.");
  return result.data;
}
