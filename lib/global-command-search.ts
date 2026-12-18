import { apiClient } from "@/lib/api";
import type { ClientItem } from "@/app/services/client.service";
import type { ProjectItem } from "@/app/services/project.service";
import type { TaskItem } from "@/app/services/task.service";
import type { LeadListItem } from "@/app/services/crm/lead.service";
import { SEARCH_LIMIT, validRecordId, type SearchKind } from "./global-command";

export interface SearchRecord {
  id: string;
  kind: SearchKind;
  title: string;
  code: string;
}
interface RecordList<T> { data: T[]; success?: boolean }
// Same scoped GET endpoints and search/page/limit contract as the existing list services.
// We use apiClient directly to pass a cancellation signal and prevent browser caching.
export async function searchCommandRecords(kind: SearchKind, search: string, signal: AbortSignal): Promise<SearchRecord[]> {
  const query = new URLSearchParams({search, page:"1", limit:String(SEARCH_LIMIT)});
  const options = { method:"GET", signal, cache:"no-store" as const };
  function map<T>(response: RecordList<T>, convert: (item:T)=>SearchRecord): SearchRecord[] {
    if (response.success === false || !Array.isArray(response.data)) throw new Error("Pencarian gagal");
    const unique = new Map<string,SearchRecord>();
    for (const item of response.data) {
      const record = convert(item);
      if (validRecordId(record.id) && typeof record.title === "string" && record.title.trim() && typeof record.code === "string") unique.set(record.id,record);
      if (unique.size >= SEARCH_LIMIT) break;
    }
    return [...unique.values()];
  }
  switch(kind) {
    case "clients":
      return map(await apiClient<RecordList<ClientItem>>("/clients?"+query,options), row=>({kind,id:row.id,title:row.companyName,code:row.clientCode}));
    case "projects":
      return map(await apiClient<RecordList<ProjectItem>>("/projects?"+query,options), row=>({kind,id:row.id,title:row.name,code:row.projectCode}));
    case "tasks":
      return map(await apiClient<RecordList<TaskItem>>("/tasks?"+query,options), row=>({kind,id:row.id,title:row.title,code:row.taskCode}));
    case "leads":
      return map(await apiClient<RecordList<LeadListItem>>("/leads?"+query,options), row=>({kind,id:row.id,title:row.company,code:row.leadCode}));
  }
}
