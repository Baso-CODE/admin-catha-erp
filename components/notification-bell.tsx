"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, ChevronLeft, ChevronRight, CircleAlert, Loader2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { notificationService, type NotificationItem } from "@/app/services/notification.service";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SessionExpiredError } from "@/lib/session-expiry";
import { safeReturnPath } from "@/lib/session-refresh";
import { isTaskNotification, taskNotificationHref } from "@/lib/task-notification-read-contract";
import {
  isCurrentTaskReadEvent, observeTaskUnreadRevision, publishTaskReadCommitted,
  receiveTaskReadSync, scheduleTaskReadReconciliation, taskReadSession, TASK_READ_COMMITTED,
} from "@/lib/task-notification-read-events";
import {
  countBadge, formatNotificationDate, markListRead, notificationListParams, notificationPageBounds,
  notificationQueryKey, NotificationRequestGate, type NotificationQuery, type NotificationFilter,
} from "@/lib/notification-presentation";

type ListResult = Awaited<ReturnType<typeof notificationService.getAll>>;
type Snapshot = {key:string;items:NotificationItem[];meta:ListResult["meta"]};
type LoadState = {key:string;status:"loading"|"ready"|"error"};

export function NotificationBell() {
  const router=useRouter();
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState<NotificationQuery>({filter:"all",page:1});
  const currentQuery=useRef(query);
  const gate=useRef(new NotificationRequestGate());
  const mounted=useRef(false);
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [state,setState]=useState<LoadState|null>(null);
  const [unreadCount,setUnreadCount]=useState<number|null>(null);
  const [pending,setPending]=useState<string|null>(null);

  const key=notificationQueryKey(query);
  const current=snapshot?.key===key?snapshot:null;
  const loading=state?.key!==key||state.status==="loading";
  const loadError=state?.key===key&&state.status==="error";
  const count=countBadge(unreadCount);
  const pages=Math.max(1,current?.meta.totalPages??1);

  const fetchNotifications=useCallback(async(force=false)=>{
    if(!mounted.current)return;
    const controller=gate.current.beginRead(force);
    if(!controller)return;
    const session=taskReadSession();
    const target=currentQuery.current;
    const requestKey=notificationQueryKey(target);
    setState({key:requestKey,status:"loading"});
    try{
      const response=await notificationService.getAll(notificationListParams(target),controller.signal);
      if(!mounted.current||!gate.current.isCurrent(controller))return;
      if(!response.success||!Array.isArray(response.data)||!Number.isSafeInteger(response.meta.unreadCount)||response.meta.unreadCount<0||
        !Number.isSafeInteger(response.meta.totalPages)||response.meta.totalPages<0)throw new Error("Invalid notification response");
      if(session!==taskReadSession())return;
      if(session)observeTaskUnreadRevision(session,response.meta.taskUnreadRevision,response.meta.unreadCount);
      setUnreadCount(response.meta.unreadCount);
      const page=notificationPageBounds(response.meta.totalPages,target.page);
      if(page!==target.page){
        const next={...target,page};
        currentQuery.current=next;
        setQuery(next);
        return;
      }
      setSnapshot({key:requestKey,items:response.data,meta:response.meta});
      setState({key:requestKey,status:"ready"});
    }catch(error){
      if(mounted.current&&gate.current.isCurrent(controller)&&!(error instanceof SessionExpiredError)){
        setState({key:requestKey,status:"error"});
      }
    }finally{
      gate.current.finishRead(controller);
    }
  },[]);

  useEffect(()=>{
    mounted.current=true;
    const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void fetchNotifications();},60_000);
    const onVisible=()=>{if(document.visibilityState==="visible"){scheduleTaskReadReconciliation();void fetchNotifications(true);}};
    document.addEventListener("visibilitychange",onVisible);
    const onTaskRead=(event:Event)=>{if(document.visibilityState==="visible"&&isCurrentTaskReadEvent(event))void fetchNotifications(true);};
    window.addEventListener("storage",receiveTaskReadSync);
    window.addEventListener(TASK_READ_COMMITTED,onTaskRead);
    return ()=>{
      mounted.current=false;gate.current.invalidateRead();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange",onVisible);
      window.removeEventListener(TASK_READ_COMMITTED,onTaskRead);
      window.removeEventListener("storage",receiveTaskReadSync);
    };
  },[fetchNotifications]);
  useEffect(()=>{void fetchNotifications();},[query,fetchNotifications]);

  function changeQuery(filter:NotificationFilter,page:number){
    if(gate.current.writePending)return;
    const next={filter,page};
    if(notificationQueryKey(next)===notificationQueryKey(currentQuery.current))return;
    gate.current.invalidateRead();
    currentQuery.current=next;
    setQuery(next);
  }
  function navigate(notification:NotificationItem){
    if(!notification.actionUrl)return;
    const href=safeReturnPath(notification.actionUrl);
    if(!href){toast.error("Tautan notifikasi tidak tersedia.");return;}
    setOpen(false);
    router.push(href);
  }
  async function markRead(notification?:NotificationItem){
    // Task clicks navigate only. A failed/forbidden/hidden detail must never
    // be marked read just because the notification was clicked.
    if(notification&&isTaskNotification(notification)){
      if(gate.current.writePending)return;
      const href=taskNotificationHref(notification);
      if(!href){toast.error("Tautan task tidak tersedia.");return;}
      setOpen(false);
      router.push(href);
      return;
    }
    if(notification?.isRead){if(!gate.current.writePending)navigate(notification);return;}
    if(!notification&&(!unreadCount||unreadCount<=0))return;
    if(!gate.current.beginWrite())return;
    const session=taskReadSession();
    const target=notification?.id??"all";
    setPending(target);
    try{
      const response=notification
        ? await notificationService.markAsRead(notification.id)
        : await notificationService.markAllAsRead();
      if(!response.success)throw new Error("Notification update failed");
      if(session!==taskReadSession())return;
      if(session)publishTaskReadCommitted(session);
      if(!mounted.current)return;
      const readAt=new Date().toISOString();
      setSnapshot(previous=>previous?.key===notificationQueryKey(currentQuery.current)?{...previous,items:markListRead(previous.items,currentQuery.current.filter,target,readAt)}:previous);
      setUnreadCount(previous=>notification?(previous===null?null:Math.max(0,previous-1)):0);
      if(notification)navigate(notification);
    }catch(error){
      if(mounted.current&&!(error instanceof SessionExpiredError))toast.error(notification?"Gagal menandai notifikasi.":"Gagal menandai semua notifikasi.");
    }finally{
      gate.current.finishWrite();
      if(mounted.current){
        setPending(null);
        // Always reconcile with the server; never automatically replay a write.
        void fetchNotifications(true);
      }
    }
  }
  return <Popover open={open} onOpenChange={value=>{setOpen(value);if(value)void fetchNotifications();}}>
    <PopoverTrigger asChild>
      <Button type="button" variant="ghost" size="icon" className="relative size-9"
        aria-label={unreadCount===null?"Notifikasi":`Notifikasi, ${unreadCount} belum dibaca`}>
        <Bell className="size-4" aria-hidden="true"/>
        {count&&<span aria-hidden="true" className="absolute -right-1 -top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">{count}</span>}
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" sideOffset={8} collisionPadding={12} aria-label="Pusat notifikasi"
      className="w-[min(24rem,calc(100vw-1.5rem))] max-h-[min(36rem,var(--radix-popover-content-available-height))] gap-0 overflow-hidden rounded-xl p-0">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b px-3 py-3 sm:px-4">
        <div className="min-w-0">
          <h2 className="font-semibold">Notifikasi</h2>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {unreadCount===null?"Jumlah belum tersedia":unreadCount>0?`${unreadCount} belum dibaca`:"Semua sudah dibaca"}
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm" disabled={!unreadCount||pending!==null}
          onClick={()=>void markRead()} className="shrink-0 gap-1 text-xs" aria-label="Tandai semua sudah dibaca">
          {pending==="all"?<Loader2 className="size-4 animate-spin" aria-hidden="true"/>:<CheckCheck className="size-4" aria-hidden="true"/>}
          Tandai semua
        </Button>
      </div>
      <div className="flex shrink-0 items-center gap-1 border-b px-3 py-2" role="group" aria-label="Filter notifikasi">
        <Button type="button" size="sm" variant={query.filter==="all"?"secondary":"ghost"} aria-pressed={query.filter==="all"}
          disabled={pending!==null} onClick={()=>changeQuery("all",1)}>Semua</Button>
        <Button type="button" size="sm" variant={query.filter==="unread"?"secondary":"ghost"} aria-pressed={query.filter==="unread"}
          disabled={pending!==null} onClick={()=>changeQuery("unread",1)}>Belum dibaca</Button>
        <Button type="button" variant="ghost" size="icon-sm" className="ml-auto" aria-label="Muat ulang notifikasi" title="Muat ulang"
          disabled={pending!==null||loading} onClick={()=>void fetchNotifications(true)}>
          <RefreshCw className={loading?"animate-spin":undefined} aria-hidden="true"/>
        </Button>
      </div>
      {loadError&&<div role="status" className="flex shrink-0 items-center justify-between gap-2 border-b bg-status-danger px-3 py-2 text-xs text-status-danger-foreground">
        <span>{current?"Gagal memperbarui. Menampilkan data terakhir.":"Gagal memuat notifikasi."}</span>
        <Button type="button" size="xs" variant="outline" disabled={pending!==null} onClick={()=>void fetchNotifications(true)}>Coba lagi</Button>
      </div>}
      <div className="min-h-0 max-h-[min(24rem,50dvh)] flex-1 overflow-y-auto overscroll-contain" aria-busy={loading||pending!==null}>
        {!current&&loading?<div role="status" className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true"/>Memuat notifikasi...</div>:
          !current&&loadError?<div className="px-4 py-8 text-center text-sm text-muted-foreground">Notifikasi belum tersedia.</div>:
          current&&current.items.length===0?<div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <Bell className="size-6 text-muted-foreground" aria-hidden="true"/>
            <p className="text-sm font-medium">{loading?"Memperbarui notifikasi...":query.filter==="unread"?"Tidak ada notifikasi belum dibaca":"Belum ada notifikasi"}</p>
          </div>:
          current?.items.map(notification=><button key={notification.id} type="button"
            disabled={pending!==null||(notification.isRead&&!notification.actionUrl&&!taskNotificationHref(notification))}
            onClick={()=>void markRead(notification)}
            className={`flex w-full min-w-0 gap-3 border-b px-3 py-3 text-left transition-colors last:border-b-0 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-default sm:px-4 ${notification.isRead?"":"bg-primary/5"}`}>
            <div className="mt-0.5 shrink-0">
              {pending===notification.id?<Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true"/>:notification.isRead?<Bell className="size-4 text-muted-foreground" aria-hidden="true"/>:<CircleAlert className="size-4 text-brand-ink" aria-hidden="true"/>}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`break-words text-sm ${notification.isRead?"font-medium":"font-semibold"}`}>{notification.title}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-xs text-muted-foreground">{notification.message}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                <span>{formatNotificationDate(notification.createdAt)}</span>
                {!notification.isRead&&<span className="rounded-full bg-status-warning px-2 py-0.5 font-medium text-status-warning-foreground">Belum dibaca</span>}
              </div>
            </div>
          </button>)}
      </div>
      {current&&pages>1&&<div className="flex shrink-0 items-center justify-between gap-2 border-t px-3 py-2">
        <Button type="button" size="icon-sm" variant="outline" aria-label="Halaman notifikasi sebelumnya" disabled={query.page<=1||pending!==null||loading} onClick={()=>changeQuery(query.filter,query.page-1)}><ChevronLeft aria-hidden="true"/></Button>
        <span className="text-xs tabular-nums text-muted-foreground">Halaman {query.page} / {pages}</span>
        <Button type="button" size="icon-sm" variant="outline" aria-label="Halaman notifikasi berikutnya" disabled={query.page>=pages||pending!==null||loading} onClick={()=>changeQuery(query.filter,query.page+1)}><ChevronRight aria-hidden="true"/></Button>
      </div>}
    </PopoverContent>
  </Popover>;
}
