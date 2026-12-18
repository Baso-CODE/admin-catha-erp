"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { QUICK_CREATE_PARAM, TASK_DETAIL_PARAM, quickCreatePaths, withoutCommandParam, type QuickCreateId } from "@/lib/global-command";

// Called only in the existing, permission-guarded create forms.
// Consume the URL marker once; refresh/back cannot create or reopen the form automatically.
export function useQuickCreateRequest(action: QuickCreateId, setOpen: (open:boolean)=>void) {
  const pathname = usePathname();
  const request = useSearchParams().get(QUICK_CREATE_PARAM);
  useEffect(() => {
    if (pathname !== quickCreatePaths[action] || window.location.pathname !== pathname || request !== action) return;
    const next = withoutCommandParam(pathname,window.location.search,QUICK_CREATE_PARAM,action);
    if (next === null) return;
    const url = new URL(next,window.location.origin);
    url.searchParams.delete(TASK_DETAIL_PARAM);
    window.history.replaceState(null,"",url.pathname+url.search+window.location.hash);
    setOpen(true);
  }, [pathname,request,action,setOpen]);
}
