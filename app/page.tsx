import { redirect } from "next/navigation";
import { AUTH_REFRESH_ENABLED } from "@/lib/session-refresh";
import { getAuthDestination } from "@/app/lib/auth/get-auth-destination";

export default async function Home() {
  if (!AUTH_REFRESH_ENABLED) redirect("/login");
  const destination = await getAuthDestination();
  redirect(destination === "/login" ? "/session-restore?entry=1" : destination);
}
