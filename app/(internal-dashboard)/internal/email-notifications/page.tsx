import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import EmailManagementClient from "./email-management-client";
export const metadata:Metadata={title:"Email Notifications",robots:{index:false,follow:false}};
export default async function Page(){const user=await requireInternalUser();if(!user.isActive||!user.roles.includes("OWNER"))redirect("/internal");return <EmailManagementClient/>;}
