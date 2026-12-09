import { GitBranch, LockKeyhole } from "lucide-react";
import type { TaskItem } from "@/app/services/task.service";
export function TaskDependencyIndicator({task}:{task:TaskItem}){
  const s=task.dependencySummary;
  if(!s||s.visibleTotal<=0)return null;
  const blocked=s.visibleUnfinished>0;
  const Icon=blocked?LockKeyhole:GitBranch;
  return <span className={`inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[10px] font-medium ${blocked?"border-amber-500/40 text-amber-700 dark:text-amber-300":"text-muted-foreground"}`} title={blocked?"Memiliki prasyarat terlihat yang belum selesai":"Memiliki dependency yang dapat Anda lihat"}><Icon className="size-3" aria-hidden="true"/>{blocked?"Blocked by dependency":"Dependencies"}</span>;
}
