import type { NotificationItem } from "@/app/services/notification.service";

export type NotificationFilter = "all" | "unread";
export const NOTIFICATION_PAGE_SIZE = 20;
export interface NotificationQuery {filter:NotificationFilter;page:number}
export const notificationQueryKey = (query:NotificationQuery)=>query.filter+":"+query.page;
export function notificationListParams(query:NotificationQuery) {
  return {page:query.page,limit:NOTIFICATION_PAGE_SIZE,...(query.filter==="unread"?{isRead:false}:{})};
}
export function countBadge(count:number|null) {
  return count===null||count<=0 ? null : count>99 ? "99+" : String(count);
}
export function formatNotificationDate(value:string) {
  const date = new Date(value);
  if(Number.isNaN(date.getTime()))return "Waktu tidak tersedia";
  return new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(date)+" WIB";
}
export function notificationPageBounds(totalPages:number,page:number) {
  return Math.max(1,Math.min(Math.max(1,totalPages),page));
}
export function markListRead(items:readonly NotificationItem[],filter:NotificationFilter,target:"all"|string,readAt:string) {
  const updated = items.map(item=>(target==="all"||item.id===target)?{...item,isRead:true,readAt:item.readAt??readAt}:item);
  return filter==="unread"?updated.filter(item=>!item.isRead):updated;
}
// One read at a time. Mutations invalidate and abort older reads before starting;
// a late response cannot restore an obsolete unread badge or row.
export class NotificationRequestGate {
  private read:AbortController|null=null;
  private writing=false;
  get writePending(){return this.writing;}
  invalidateRead(){this.read?.abort();this.read=null;}
  beginRead(force=false){
    if(this.writing||(!force&&this.read))return null;
    this.invalidateRead();
    this.read=new AbortController();
    return this.read;
  }
  isCurrent(controller:AbortController){
    return !this.writing&&this.read===controller&&!controller.signal.aborted;
  }
  finishRead(controller:AbortController){if(this.read===controller)this.read=null;}
  beginWrite(){
    if(this.writing)return false;
    this.writing=true;this.invalidateRead();return true;
  }
  finishWrite(){this.writing=false;}
}
