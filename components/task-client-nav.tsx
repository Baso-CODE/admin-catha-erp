"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Building2, ChevronRight } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { SidebarMenuButton, SidebarMenuAction, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton, useSidebar } from "@/components/ui/sidebar";
import { useTaskClientOptions } from "@/components/task-client-options";
import { taskClientHref } from "@/app/(internal-dashboard)/internal/tasks/task-workspace-url";

export function TaskClientNav({ item }: { item: { title: string; url: string; icon: React.ReactNode; isActive?: boolean } }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const onTasks = pathname === item.url;
  const selected = onTasks ? params.get("clientId") || "" : "";
  const { options, enabled, loading, error, retry } = useTaskClientOptions();
  const [open, setOpen] = useState(onTasks);
  useEffect(() => { if (selected) setOpen(true); }, [selected]);
  const { isMobile, setOpenMobile } = useSidebar();
  const closeMobile = () => { if (isMobile) setOpenMobile(false); };
  return (
    <Collapsible asChild open={open} onOpenChange={setOpen} className="group/task-clients">
      <SidebarMenuItem>
        <SidebarMenuButton asChild isActive={!!item.isActive && !selected} tooltip={item.title} className={enabled ? "pr-8" : undefined}>
          <Link href={item.url} onClick={closeMobile} aria-current={onTasks && !selected ? "page" : undefined}>
            {item.icon}<span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
        {enabled && <>
          <CollapsibleTrigger asChild>
            <SidebarMenuAction type="button" aria-label={open ? "Tutup submenu Klien" : "Buka submenu Klien"} title="Klien">
              <ChevronRight className="transition-transform group-data-[state=open]/task-clients:rotate-90" />
            </SidebarMenuAction>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub className="max-h-56 overflow-y-auto overflow-x-hidden">
              <SidebarMenuSubItem><span className="px-2 text-xs font-medium text-muted-foreground">Klien</span></SidebarMenuSubItem>
              {loading ? <SidebarMenuSubItem><span role="status" className="px-2 text-xs text-muted-foreground">Memuat klien...</span></SidebarMenuSubItem> : error ? <SidebarMenuSubItem><button type="button" className="px-2 text-left text-xs text-destructive underline" onClick={retry}>Gagal memuat. Coba lagi</button></SidebarMenuSubItem> : options.length === 0 ? <SidebarMenuSubItem><span className="px-2 text-xs text-muted-foreground">Tidak ada klien.</span></SidebarMenuSubItem> : options.map(client => (
                <SidebarMenuSubItem key={client.id}>
                  <SidebarMenuSubButton asChild isActive={onTasks && selected === client.id}>
                    <Link prefetch={false} href={taskClientHref(client.id, onTasks ? new URLSearchParams(params.toString()) : new URLSearchParams())} title={client.companyName} onClick={closeMobile} aria-current={onTasks && selected === client.id ? "page" : undefined}>
                      <Building2 className="size-4 shrink-0"/><span className="truncate">{client.companyName}</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </>}
      </SidebarMenuItem>
    </Collapsible>
  );
}
