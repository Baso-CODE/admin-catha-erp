"use client";

import { Suspense } from "react";
import { TaskClientNav } from "./task-client-nav";

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function NavMain({
  items,
}: {
  items: {
    title: string;
    url: string;
    icon: React.ReactNode;
    isActive?: boolean;
  }[];
}) {
  return (
    <SidebarMenu>
      {items.map((item) => item.url === "/internal/tasks" ? (
        <Suspense key={item.url} fallback={<SidebarMenuItem><SidebarMenuButton asChild isActive={item.isActive}><a href={item.url}>{item.icon}<span>{item.title}</span></a></SidebarMenuButton></SidebarMenuItem>}>
          <TaskClientNav item={item} />
        </Suspense>
      ) : (
        <SidebarMenuItem key={item.title}>
          <SidebarMenuButton isActive={item.isActive} asChild>
            <a href={item.url}>
              {item.icon}
              <span>{item.title}</span>
            </a>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
