import { apiClient } from "@/lib/api";
export interface InvitationItem {id:string;email:string;name:string|null;roleIds:string[];status:"PENDING"|"ACCEPTED"|"CANCELLED";revision:number;deliveryStatus:"ACCEPTED_BY_SMTP"|"UNCONFIRMED";expiresAt:string;lastIssuedAt:string;}
type Response<T>={success:boolean;data:T};
type Delivery={id:string;deliveryStatus:InvitationItem["deliveryStatus"]};
export const invitationService={
 list:()=>apiClient<Response<{items:InvitationItem[];truncated:boolean}>>("/rbac/invitations",{method:"GET",cache:"no-store"}),
 lookupBulk:(body:{emails:string[]})=>apiClient<unknown>("/rbac/invitations/bulk/status",{method:"POST",body,cache:"no-store"}),
 createBulk:(body:{rows:{email:string;roleIds:string[]}[]})=>apiClient<unknown>("/rbac/invitations/bulk",{method:"POST",body}),
 create:(body:{name:string;email:string;roleIds:string[]})=>apiClient<Response<Delivery>>("/rbac/invitations",{method:"POST",body}),
 resend:(id:string,expectedRevision:number)=>apiClient<Response<Delivery>>(`/rbac/invitations/${encodeURIComponent(id)}/resend`,{method:"POST",body:{expectedRevision}}),
 cancel:(id:string,expectedRevision:number)=>apiClient<Response<InvitationItem>>(`/rbac/invitations/${encodeURIComponent(id)}/cancel`,{method:"POST",body:{expectedRevision}}),
};
