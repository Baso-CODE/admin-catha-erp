import { cookies } from "next/headers";
import "server-only";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  roles: string[];
  permissions: string[];
}

interface CurrentUserResponse {
  success: boolean;
  data: CurrentUser;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get("token")?.value;
  if (!token) return null;
  const apiUrl = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
  try {
    const response = await fetch(`${apiUrl}/auth/me`, {
      method: "GET", headers: { Cookie: `token=${token}` }, cache: "no-store", redirect: "error",
    });
    if (response.status === 401) return null;
    if (!response.ok) throw new Error("Pemeriksaan sesi belum tersedia.");
    const result = await response.json() as CurrentUserResponse;
    if (!result.success || !result.data?.id) throw new Error("Respons sesi tidak valid.");
    return result.data;
  } catch {
    throw new Error("Pemeriksaan sesi belum tersedia. Coba lagi.");
  }
}
