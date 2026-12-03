import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { IdentitySettingsClient } from "./identity-settings-client";
export const metadata:Metadata={title:"Quotation Company Identity",robots:{index:false,follow:false}};
export default async function Page(){const user=await requireInternalUser();if(!user.permissions.includes("crm.quotation.read"))redirect("/internal");return <IdentitySettingsClient/>;}
