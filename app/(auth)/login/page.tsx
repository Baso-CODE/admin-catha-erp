import { redirect } from "next/navigation";
import { getAuthDestination } from "@/app/lib/auth/get-auth-destination";
import LoginForm from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string | string[] }>;
}) {
  const destination = await getAuthDestination();
  if (destination !== "/login") redirect(destination);
  const { reason } = await searchParams;
  return <LoginForm sessionExpired={reason === "session-expired"} />;
}
