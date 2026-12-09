import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { uuid } from "./recurrence-contract";
import { canOpenRecurring } from "./recurring-ui-contract";
import { RecurringTasksClient } from "./recurring-tasks-client";
export const metadata:Metadata={title:"Recurring Tasks",description:"Manage recurring task schedules."};
export default async function RecurringTasksPage({searchParams}:{searchParams:Promise<{schedule?:string|string[];archived?:string|string[]}>}){
 const user=await requireInternalUser();
 if(!canOpenRecurring(user.permissions))redirect("/internal/tasks");
 const params=await searchParams;let initialId:string|null=null;try{initialId=uuid(params.schedule);}catch{}
 const initialArchived=params.archived==="true";
 return <RecurringTasksClient key={`${user.id}:${initialId??""}:${initialArchived}`} userId={user.id} permissions={user.permissions} initialId={initialId} initialArchived={initialArchived}/>;
}
