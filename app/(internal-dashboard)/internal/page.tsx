import type { Metadata } from "next";

import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { OverviewPageClient } from "./overview/overview-page-client";

export const metadata: Metadata = {
  title: "Overview",
  description: "Agency operations overview and business performance dashboard.",
};

export default async function InternalDashboardPage() {
  const user = await requireInternalUser();

  return (
    <OverviewPageClient
      user={{
        id: user.id,
        name: user.name,
        roles: user.roles,
        permissions: user.permissions,
      }}
    />
  );
}
