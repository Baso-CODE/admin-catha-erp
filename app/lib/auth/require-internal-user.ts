import { redirect } from "next/navigation";
import { redirectMissingSession } from "@/lib/server-session-redirect";

import { getClientPortalContext } from "./get-client-portal-context";
import { getCurrentUser } from "./get-current-user";

export async function requireInternalUser() {
  const user = await getCurrentUser();

  if (!user) {
    return redirectMissingSession();
  }

  const clientContext = await getClientPortalContext();

  if (clientContext) {
    redirect("/portal");
  }

  return user;
}
