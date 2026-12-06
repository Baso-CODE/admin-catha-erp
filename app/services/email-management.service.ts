import { apiClient } from "@/lib/api";
export const emailStatuses=["PENDING","SENDING","SENT","FAILED","UNKNOWN","CANCELLED"] as const;
export type EmailStatus=typeof emailStatuses[number];
export type EmailAction="retry"|"cancel"|"recover"|"confirm"|"redact";
export type EmailRow={id:string;kind:string;entityId:string|null;mode:string;intendedRecipient:string;recipient:string;subject:string;status:EmailStatus;attempts:number;startedAt:string|null;sentAt:string|null;smtpMessageId:string|null;lastError:string|null;createdAt:string;updatedAt:string};
export type EmailDetail=EmailRow & {textBody:string;hasHtml:boolean;actions:EmailAction[]};
export type EmailList={rows:EmailRow[];total:number;page:number;totalPages:number;stats:Record<EmailStatus,number>};
export const emailManagementService={
  list(q:{page:number;search:string;status:string;mode:string;from:string;to:string}){const params=new URLSearchParams({page:String(q.page)});for(const k of ["search","status","mode","from","to"] as const)if(q[k])params.set(k,q[k]);return apiClient<{success:boolean;data:EmailList}>(`/email-deliveries?${params}`,{cache:"no-store"});},
  detail(id:string){return apiClient<{success:boolean;data:EmailDetail}>(`/email-deliveries/${encodeURIComponent(id)}`,{cache:"no-store"});},
  action(id:string,action:EmailAction,expectedUpdatedAt:string,note:string){return apiClient<{success:boolean;data:{outcome:string}}>(`/email-deliveries/${encodeURIComponent(id)}/action`,{method:"POST",body:{action,expectedUpdatedAt,note}});},
};
