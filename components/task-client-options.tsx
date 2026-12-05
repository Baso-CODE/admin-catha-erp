"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { taskService, type TaskClientOption } from "@/app/services/task.service";

type OptionsState = { options: TaskClientOption[]; loading: boolean; error: string | null };
type ContextValue = OptionsState & { enabled: boolean; retry: () => void };
const Context = createContext<ContextValue | null>(null);

export function TaskClientOptionsProvider({ children, permissions }: { children: ReactNode; permissions: string[] }) {
  const enabled = permissions.includes("task.read") && permissions.includes("client.read");
  const pathname = usePathname();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<OptionsState>({ options: [], loading: enabled, error: null });
  useEffect(() => {
    if (!enabled) return;
    const onFocus = () => setRevision(v => v + 1);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [enabled]);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;
    setState({ options: [], loading: true, error: null });
    taskService.getClientOptions(controller.signal).then(options => {
      if (active) setState({ options, loading: false, error: null });
    }).catch((error: unknown) => {
      if (active) setState({ options: [], loading: false, error: error instanceof Error ? error.message : "Gagal memuat klien." });
    });
    return () => { active = false; controller.abort(); };
  }, [enabled, pathname, revision]);
  const visibleState = enabled ? state : { options: [], loading: false, error: null };
  return <Context.Provider value={{ ...visibleState, enabled, retry: () => setRevision(v => v + 1) }}>{children}</Context.Provider>;
}

export function useTaskClientOptions() {
  const context = useContext(Context);
  if (!context) throw new Error("TaskClientOptionsProvider is required");
  return context;
}
