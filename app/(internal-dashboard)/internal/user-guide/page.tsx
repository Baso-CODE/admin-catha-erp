import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { getVisibleGuideSummaries } from "@/lib/user-guide";
import { GuideIndex } from "./guide-index";

export const metadata: Metadata = { title: "Panduan Pengguna", robots: { index: false, follow: false } };

export default async function UserGuidePage() {
  const user = await requireInternalUser();
  if (!user.isActive) redirect("/internal");
  return <GuideIndex guides={getVisibleGuideSummaries(user.permissions, user.roles, true)} />;
}
