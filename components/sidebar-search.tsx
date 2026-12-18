"use client";

import { ArrowUpRight, Plus, Search } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { InternalNavIcon } from "@/components/internal-nav-icon";
import { getInternalNavigation } from "@/lib/internal-navigation";
import { AUTH_REFRESH_ENABLED } from "@/lib/session-refresh";
import {
  commandMatches, dataSearchEnabled, MAX_QUERY_LENGTH, MIN_QUERY_LENGTH, normalizedQuery,
  permittedActions, permittedSearchSources, quickActionHref, recordHref, SEARCH_DELAY_MS, SEARCH_LIMIT,
  type CommandMode, type SearchKind,
} from "@/lib/global-command";
import { searchCommandRecords, type SearchRecord } from "@/lib/global-command-search";

interface SidebarSearchProps {
  open:boolean;
  initialMode:CommandMode;
  onClose:(executed?:boolean)=>void;
  onCloseAutoFocus:(event:Event)=>void;
  permissions:string[];
}
type SourceResult = {status:"ready";records:SearchRecord[]} | {status:"error"};
type SearchState = {key:string;results:Partial<Record<SearchKind,SourceResult>>};
const modes = [
  {id:"all",label:"Semua"},{id:"menu",label:"Menu"},{id:"data",label:"Data"},{id:"actions",label:"Aksi cepat"},
] as const;

export function SidebarSearch({open,initialMode,onClose,onCloseAutoFocus,permissions}:SidebarSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [mode,setMode] = useState<CommandMode>(initialMode);
  const [raw,setRaw] = useState("");
  const [retry,setRetry] = useState(0);
  const [state,setState] = useState<SearchState | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const query = normalizedQuery(raw);
  // Memoize source identity by permission membership, not the server prop array identity.
  const scope = useMemo(()=>permittedSearchSources(permissions).map(s=>s.kind).join(","),[permissions]);
  const sources = useMemo(()=>scope.split(",").filter(Boolean) as SearchKind[],[scope]);
  const visibleSources = permittedSearchSources(permissions);
  const enabled = dataSearchEnabled(open,mode,query,sources.length);
  const key = JSON.stringify([query,mode,scope,retry]);
  const results: Partial<Record<SearchKind,SourceResult>> = enabled && state?.key===key ? state.results : {};
  const pending = enabled && sources.some(kind=>!results[kind]);
  const failed = enabled && sources.some(kind=>results[kind]?.status==="error");
  const recordCount = enabled ? sources.reduce((sum,kind)=>{
    const result=results[kind];
    return sum+(result?.status==="ready"?result.records.length:0);
  },0) : 0;

  useEffect(()=>{
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;
    function commit(kind:SearchKind,result:SourceResult) {
      if (!active || controller.signal.aborted) return;
      setState(old=>({key,results:{...(old?.key===key?old.results:{}),[kind]:result}}));
    }
    const timer = window.setTimeout(()=>{
      for(const kind of sources) {
        void searchCommandRecords(kind,query,controller.signal)
          .then(records=>commit(kind,{status:"ready",records}))
          .catch(()=>commit(kind,{status:"error"}));
      }
    },SEARCH_DELAY_MS);
    const timeout = window.setTimeout(()=>{
      controller.abort();
      for(const kind of sources) {
        setState(old=>{
          if (!active || (old?.key===key && old.results[kind])) return old;
          return {key,results:{...(old?.key===key?old.results:{}),[kind]:{status:"error"}}};
        });
      }
    },SEARCH_DELAY_MS+15000);
    return ()=>{active=false;window.clearTimeout(timer);window.clearTimeout(timeout);controller.abort();};
  },[enabled,key,query,sources]);

  const groups = (mode==="all" || mode==="menu") ? getInternalNavigation(permissions,AUTH_REFRESH_ENABLED)
    .map(group=>({...group,items:group.items.filter(item=>commandMatches(query,[item.title,group.label,item.href,...(item.aliases??[])]))}))
    .filter(group=>group.items.length>0) : [];
  const actions = (mode==="all" || mode==="actions") ? permittedActions(permissions)
    .filter(action=>commandMatches(query,[action.title,action.description,...action.keywords])) : [];
  const execute = (href:string) => {
    onClose(true);
    router.push(href);
  };
  function switchMode(next:CommandMode) {
    if(next===mode) return;
    setMode(next);
    setRaw("");
    setRetry(n=>n+1);
    input.current?.focus();
  }
  const hasLocal = groups.length>0 || actions.length>0;
  const dataMode = mode==="all" || mode==="data";
  return (
    <CommandDialog open={open} onOpenChange={next=>{if(!next) onClose();}}
      title="Pencarian global Catha ERP" description="Cari menu, data yang dapat diakses, atau buka form melalui aksi cepat."
      className="top-[max(1rem,8dvh)] max-h-[84dvh] translate-y-0 sm:max-w-xl"
      commandProps={{shouldFilter:false,loop:true}}
      contentProps={{onCloseAutoFocus}}>
      <CommandInput ref={input} value={raw} maxLength={MAX_QUERY_LENGTH}
        onValueChange={value=>{setRaw(value);setRetry(n=>n+1);}}
        placeholder="Cari menu, klien, project, task, lead..."
        aria-label="Cari di Catha ERP"/>
      <div role="group" aria-label="Kategori pencarian" className="flex flex-wrap gap-1 border-b px-2 py-2">
        {modes.map(item=><Button key={item.id} type="button" size="sm" variant={mode===item.id?"secondary":"ghost"}
          aria-pressed={mode===item.id} onClick={()=>switchMode(item.id)}>{item.label}</Button>)}
      </div>
      <CommandList className="min-h-0 max-h-[min(52dvh,28rem)] overscroll-contain">
        {enabled && visibleSources.map(source=>{
          const result=results[source.kind];
          if (result?.status!=="ready" || result.records.length===0) return null;
          return <CommandGroup key={source.kind} heading={source.label}>
            {result.records.map(record=><CommandItem key={record.kind+":"+record.id} value={"record:"+record.kind+":"+record.id}
              onSelect={()=>{const href=recordHref(record.kind,record.id,pathname,window.location.search);if(href)execute(href);}}
              className="min-h-11">
              <InternalNavIcon name={source.icon} className="size-4 text-brand-ink"/>
              <div className="min-w-0 flex-1"><div className="truncate font-medium">{record.title}</div>
                <div className="truncate text-xs text-muted-foreground">{record.code}</div></div>
              <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden="true"/>
            </CommandItem>)}
          </CommandGroup>;
        })}
        {actions.length>0 && <CommandGroup heading="Aksi cepat">
          {actions.map(action=><CommandItem key={action.id} value={"action:"+action.id}
            onSelect={()=>execute(quickActionHref(action,pathname,window.location.search))} className="min-h-11">
            <Plus className="size-4 text-brand-ink" aria-hidden="true"/>
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{action.title}</div>
              <div className="truncate text-xs text-muted-foreground">{action.description}</div></div>
          </CommandItem>)}
        </CommandGroup>}
        {groups.map(group=><CommandGroup key={group.id} heading={group.label}>
          {group.items.map(item=><CommandItem key={item.href} value={"menu:"+item.href}
            onSelect={()=>execute(item.href)} className="min-h-9">
            <InternalNavIcon name={item.icon} className="size-4 text-brand-ink"/>
            <span className="min-w-0 flex-1 truncate">{item.title}</span>
          </CommandItem>)}
        </CommandGroup>)}
        {!hasLocal && recordCount===0 && !pending && !failed && <div className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-muted-foreground">
          <Search className="size-5" aria-hidden="true"/>
          {dataMode && !sources.length ? "Tidak ada akses pencarian data." :
            dataMode && query.length<MIN_QUERY_LENGTH ? "Ketik minimal 2 karakter untuk mencari data." :
            "Tidak ada hasil yang ditemukan."}
        </div>}
      </CommandList>
      <div className="space-y-2 border-t p-2">
        <div aria-live="polite" role="status" className="min-w-0 px-1 text-xs text-muted-foreground">
          {pending ? "Mencari data..." :
            enabled && failed ? "Sebagian sumber data tidak tersedia." :
            enabled ? recordCount+" hasil data · Maks. "+SEARCH_LIMIT+" per modul" :
            dataMode && sources.length>0 ? "Ketik minimal 2 karakter untuk mencari data." : null}
        </div>
        {failed && <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <span className="text-muted-foreground">{visibleSources.filter(s=>results[s.kind]?.status==="error").map(s=>s.label).join(", ")}</span>
          <Button type="button" size="xs" variant="outline" onClick={()=>setRetry(n=>n+1)}>Coba lagi</Button>
        </div>}
        <div className="flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
          <span className="hidden sm:inline">↑ ↓ Pilih · Enter Buka</span>
          <Button type="button" size="sm" variant="ghost" className="ml-auto" onClick={()=>onClose()}>Tutup <kbd className="text-[10px]">Esc</kbd></Button>
        </div>
      </div>
    </CommandDialog>
  );
}
