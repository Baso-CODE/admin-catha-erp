import { redirect } from "next/navigation";

import { getCurrentUser } from "@/app/lib/auth/get-current-user";
import { Metadata } from "next";
import { RolesPageClient } from "./roles-page-client";

export const metadata: Metadata = {
  title: "Role & Permission",
};

export default async function RolesPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const permissions = (user.permissions ?? []).filter(code => user.roles.includes("OWNER") || !["admin.role.create", "admin.role.update", "admin.role.delete"].includes(code));

  if (!permissions.includes("admin.role.read")) {
    redirect("/internal");
  }

  return <RolesPageClient permissions={permissions} />;
}
