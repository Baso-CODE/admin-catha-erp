"use client";

import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton,
  SidebarMenuSubItem, useSidebar,
} from "@/components/ui/sidebar";
import { TaskClientNav } from "@/components/task-client-nav";
import { InternalNavIcon } from "@/components/internal-nav-icon";
import type { InternalNavGroup, InternalNavItem } from "@/lib/internal-navigation";

const activeStyle = "data-active:bg-primary/15! data-active:text-brand-ink! data-active:font-semibold! data-active:shadow-[inset_3px_0_0_0_hsl(var(--primary))]!";
const subActiveStyle = "data-active:bg-primary/15! data-active:text-brand-ink! data-active:font-semibold! [&[data-active=true]>svg]:text-brand-ink!";

type NavProps = { item: InternalNavItem; active: boolean; pathname: string };
function DirectNavItem({ item, active, pathname }: NavProps) {
  const { isMobile, setOpenMobile } = useSidebar();
  const closeMobile = () => { if (isMobile) setOpenMobile(false); };
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={item.title} className={activeStyle}>
        <Link href={item.href} prefetch={false} title={item.title} onClick={closeMobile}
          aria-current={active ? pathname === item.href ? "page" : "location" : undefined}>
          <InternalNavIcon name={item.icon} />
          <span>{item.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function NavigationItem({ item, active, pathname }: NavProps) {
  if (item.href !== "/internal/tasks") return <DirectNavItem item={item} active={active} pathname={pathname} />;
  return (
    <Suspense fallback={<DirectNavItem item={item} active={active} pathname={pathname} />}>
      <TaskClientNav
        item={{ title: item.title, url: item.href, icon: <InternalNavIcon name={item.icon} />, isActive: active }}
        menuClassName={activeStyle}
        subMenuClassName={subActiveStyle}
      />
    </Suspense>
  );
}

function CollapsibleNavGroup({ group, activeHref, pathname }: { group: InternalNavGroup; activeHref?: string; pathname: string }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const closeMobile = () => { if (isMobile) setOpenMobile(false); };
  const groupActive = group.items.some(item => item.href === activeHref);
  return (
    <SidebarGroup className="py-1">
      <SidebarMenu>
        <Collapsible asChild defaultOpen={groupActive} className="group/internal-group">
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton type="button" tooltip={group.label} className={groupActive ? "gap-2 font-semibold! text-brand-ink!" : "gap-2"}>
                {group.icon && <InternalNavIcon name={group.icon} />}
                <span className="min-w-0 flex-1 truncate">{group.label}</span>
                <ChevronRight className="ml-auto transition-transform group-data-[state=open]/internal-group:rotate-90" aria-hidden="true" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {group.items.map(item => (
                  <SidebarMenuSubItem key={item.href}>
                    <SidebarMenuSubButton asChild isActive={item.href === activeHref} className={subActiveStyle}>
                      <Link href={item.href} prefetch={false} title={item.title} onClick={closeMobile}
                        aria-current={item.href === activeHref ? pathname === item.href ? "page" : "location" : undefined}>
                        <InternalNavIcon name={item.icon} />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
      </SidebarMenu>
    </SidebarGroup>
  );
}

export function InternalSidebarNavigation({ groups, activeHref, pathname }: { groups: readonly InternalNavGroup[]; activeHref?: string; pathname: string }) {
  return (
    <nav aria-label="Menu internal Catha">
      {groups.filter(group => group.id !== "support").map(group => group.collapsible ? (
        <CollapsibleNavGroup
          key={group.id + (group.items.some(item => item.href === activeHref) ? ":" + activeHref : ":inactive")}
          group={group} activeHref={activeHref} pathname={pathname}
        />
      ) : (
        <SidebarGroup key={group.id} className="py-1">
          {group.id !== "overview" && <SidebarGroupLabel className="h-7 font-semibold">{group.label}</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map(item => <NavigationItem key={item.href} item={item} active={item.href === activeHref} pathname={pathname} />)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </nav>
  );
}

export function InternalSidebarSupport({ group, activeHref, pathname }: { group?: InternalNavGroup; activeHref?: string; pathname: string }) {
  if (!group) return null;
  return (
    <nav aria-label="Bantuan dan keamanan">
      <SidebarMenu>
        {group.items.map(item => <DirectNavItem key={item.href} item={item} active={item.href === activeHref} pathname={pathname} />)}
      </SidebarMenu>
    </nav>
  );
}
