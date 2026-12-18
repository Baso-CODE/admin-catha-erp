// Only the internal shell can use these descriptors. API and page RBAC remain authoritative.
export type CommandMode = "all" | "menu" | "data" | "actions";
export type SearchKind = "clients" | "projects" | "tasks" | "leads";
export type QuickCreateId = "project" | "task" | "client" | "lead";
export const QUICK_CREATE_PARAM = "uepCreate";
export const TASK_DETAIL_PARAM = "uepTask";
export const SEARCH_LIMIT = 5;
export const MIN_QUERY_LENGTH = 2;
export const MAX_QUERY_LENGTH = 120;
export const SEARCH_DELAY_MS = 400;

export interface SearchSource {
  kind: SearchKind;
  label: string;
  permission: string;
  icon: "building" | "projects" | "tasks" | "users";
}
const sources: readonly SearchSource[] = [
  {kind:"clients", label:"Klien", permission:"client.read", icon:"building"},
  {kind:"projects", label:"Projects", permission:"project.read", icon:"projects"},
  {kind:"tasks", label:"Tasks", permission:"task.read", icon:"tasks"},
  {kind:"leads", label:"CRM & Leads", permission:"crm.lead.read", icon:"users"},
];
export function permittedSearchSources(permissions: readonly string[]): SearchSource[] {
  return sources.filter(source => permissions.includes(source.permission));
}

export const quickCreatePaths: Record<QuickCreateId, string> = {
  project: "/internal/projects",
  task: "/internal/tasks",
  client: "/internal/clients",
  lead: "/internal/crm",
};

export interface QuickAction {
  id: string;
  title: string;
  description: string;
  href: string;
  keywords: readonly string[];
  permissions: readonly string[];
  create?: QuickCreateId;
}
const actions: readonly QuickAction[] = [
  {id:"create-project",title:"Tambah Project",description:"Buka form project",href:quickCreatePaths.project,create:"project",keywords:["new","buat","proyek"],permissions:["project.read","project.create"]},
  {id:"create-task",title:"Tambah Task",description:"Buka form task",href:quickCreatePaths.task,create:"task",keywords:["new","buat","tugas","pekerjaan"],permissions:["task.read","task.create"]},
  {id:"create-client",title:"Tambah Client",description:"Buka form klien",href:quickCreatePaths.client,create:"client",keywords:["new","buat","klien"],permissions:["client.read","client.create"]},
  {id:"create-lead",title:"Tambah Lead",description:"Buka form CRM",href:quickCreatePaths.lead,create:"lead",keywords:["new","buat","prospek","crm"],permissions:["crm.lead.read","crm.lead.create"]},
  {id:"create-invoice",title:"Buat Invoice",description:"Buka form invoice",href:"/internal/finance/invoices/new",keywords:["tambah","new","tagihan"],permissions:["invoice.read","invoice.create"]},
  {id:"create-payment",title:"Catat Pembayaran",description:"Buka form payment",href:"/internal/finance/payments/new",keywords:["tambah","new","buat","payment"],permissions:["payment.read","payment.create"]},
];
export function permittedActions(permissions: readonly string[]): QuickAction[] {
  return actions.filter(action => action.permissions.every(permission => permissions.includes(permission)));
}
export function normalizedQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0,MAX_QUERY_LENGTH);
}
function comparable(raw: string): string {
  return raw.normalize("NFKD").replace(/\p{Mark}/gu,"").toLocaleLowerCase().trim();
}
export function commandMatches(query: string, fields: readonly string[]): boolean {
  const target = comparable(fields.join(" "));
  return comparable(query).split(/\s+/).every(token => target.includes(token));
}
export function dataSearchEnabled(open: boolean, mode: CommandMode, query: string, sourceCount: number): boolean {
  return open && (mode === "all" || mode === "data") && normalizedQuery(query).length >= MIN_QUERY_LENGTH && sourceCount > 0;
}
export function withCommandParam(path: string, currentPath: string, currentSearch: string, key: string, value: string): string {
  const params = new URLSearchParams(path === currentPath ? currentSearch : "");
  params.delete(QUICK_CREATE_PARAM);
  params.delete(TASK_DETAIL_PARAM);
  params.set(key,value);
  return path+"?"+params.toString();
}
export function quickActionHref(action: QuickAction, currentPath: string, currentSearch: string): string {
  return action.create ? withCommandParam(action.href,currentPath,currentSearch,QUICK_CREATE_PARAM,action.create) : action.href;
}
// Only UUID record IDs are used for a detail route; never trust a URL supplied by a record.
export function validRecordId(id: unknown): id is string {
  return typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
export function recordHref(kind: SearchKind, id: string, currentPath = "", currentSearch = ""): string | null {
  if (!validRecordId(id)) return null;
  if (kind === "tasks") return withCommandParam("/internal/tasks",currentPath,currentSearch,TASK_DETAIL_PARAM,id);
  const path = kind === "leads" ? "/internal/crm" : kind === "clients" ? "/internal/clients" : "/internal/projects";
  return path+"/"+id;
}
export function withoutCommandParam(path: string, currentSearch: string, key: string, expected: string): string | null {
  const params = new URLSearchParams(currentSearch);
  if (params.get(key) !== expected) return null;
  params.delete(key);
  return path+(params.size ? "?"+params.toString() : "");
}

// UI-only markers must not invalidate saved views, bulk selections, or query cache keys.
export function workspaceQueryWithoutCommand(raw: string): string {
  const params = new URLSearchParams(raw);
  params.delete(QUICK_CREATE_PARAM);
  params.delete(TASK_DETAIL_PARAM);
  return params.toString();
}
