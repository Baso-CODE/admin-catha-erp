"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Plus, Search } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { restoreVisibleFocus } from "@/lib/uep-accessibility";
import { Button } from "@/components/ui/button";
import { permittedActions, type CommandMode } from "@/lib/global-command";
import { SidebarSearch } from "./sidebar-search";

interface CommandContextValue { openCommand: (mode?:CommandMode)=>void; hasActions:boolean; }
const CommandContext = createContext<CommandContextValue | null>(null);

export function useGlobalCommand() {
  const context = useContext(CommandContext);
  if (!context) throw new Error("GlobalCommandProvider is required");
  return context;
}

export function GlobalCommandProvider({permissions,children}: {permissions:string[];children:ReactNode}) {
  const {isMobile,setOpenMobile} = useSidebar();
  const [session,setSession] = useState<{open:boolean;mode:CommandMode;sequence:number}>({open:false,mode:"all",sequence:0});
  const opener = useRef<HTMLElement|null>(null);
  const navigated = useRef(false);
  const openCommand = useCallback((mode:CommandMode="all") => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    navigated.current = false;
    if (isMobile) setOpenMobile(false);
    setSession(state=>({open:true,mode,sequence:state.sequence+1}));
  },[isMobile,setOpenMobile]);
  const close = useCallback((executed=false) => {
    navigated.current = executed;
    setSession(state=>({...state,open:false}));
  },[]);
  const restoreFocus = useCallback((event:Event) => {
    event.preventDefault();
    if (navigated.current) return;
    const target = opener.current;
    if (!restoreVisibleFocus(target)) restoreVisibleFocus(document.getElementById("catha-global-search-trigger"));
  },[]);
  useEffect(()=>{
    function down(event:KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.repeat || event.isComposing || event.defaultPrevented) return;
      // No competing modal over an existing form or confirmation dialog.
      if (!session.open && document.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]')) return;
      event.preventDefault();
      if (session.open) close();
      else openCommand();
    }
    document.addEventListener("keydown",down);
    return ()=>document.removeEventListener("keydown",down);
  },[session.open,openCommand,close]);

  return <CommandContext.Provider value={{openCommand,hasActions:permittedActions(permissions).length>0}}>
    {children}
    <SidebarSearch key={session.sequence} open={session.open} initialMode={session.mode}
      permissions={permissions} onClose={close} onCloseAutoFocus={restoreFocus}/>
  </CommandContext.Provider>;
}

export function GlobalCommandButtons() {
  const {openCommand,hasActions} = useGlobalCommand();
  return <div className="flex shrink-0 items-center gap-1">
    <Button id="catha-global-search-trigger" type="button" variant="ghost" size="icon"
      aria-label="Pencarian global" title="Pencarian global (Ctrl/⌘ K)" aria-keyshortcuts="Control+K Meta+K"
      onClick={()=>openCommand()}>
      <Search aria-hidden="true"/>
    </Button>
    {hasActions && <Button type="button" variant="outline" size="icon" aria-label="Aksi cepat" title="Aksi cepat"
      onClick={()=>openCommand("actions")}>
      <Plus aria-hidden="true"/>
    </Button>}
  </div>;
}
