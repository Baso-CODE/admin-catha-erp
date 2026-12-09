import { Repeat } from "lucide-react";
import type { TaskItem } from "@/app/services/task.service";
export function TaskRecurringIndicator({task}:{task:TaskItem}) {
 if(!task.recurringOccurrence)return null;
 return <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground" title="Dibuat oleh Recurring Tasks"><Repeat className="size-3" aria-hidden="true"/> Recurring</span>;
}
