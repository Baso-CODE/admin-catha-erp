import type { DashboardFilters } from './adr-filters';
import { validRange } from './adr-filters';
import { performanceAvailability } from './adr-performance';
import { businessAvailability, reportLink } from './adr-business';

export const PAGE_LIMIT = 50;
export type ReportKind = 'revenue'|'revenue-clients'|'revenue-projects'|'project-progress'|'project-timeline'|'profitability'|'workload'|'workload-issues'|'capacity'|'actual-time'|'client-kpi'|'client-ranking'|'client-finance';
export type ReportOption = { id: ReportKind; label: string; description: string; enabled: boolean; reason: string; href?: string };
export type Cell = string | number | null;
export type Column = { label: string; numeric?: boolean };
export type ExportRow = { cells: Cell[]; href?: string };
export type Report = { title: string; basis: string; period: string; scope: string; generatedAt: string; columns: Column[]; rows: ExportRow[]; coverage: string; href?: string };
export function reportOptions(f: DashboardFilters, permissions: string[]): ReportOption[] {
 const b=businessAvailability(f,permissions), p=performanceAvailability(f,permissions);
 const date={dateFrom:f.dateFrom,dateTo:f.dateTo}, entities={clientId:f.clientId||undefined,projectId:f.projectId||undefined};
 const revenue=reportLink('/internal/reports/revenue',{...date,...entities}), project=reportLink('/internal/reports/projects',{...date,clientId:entities.clientId}), workload=reportLink('/internal/reports/team-workload',{projectId:entities.projectId}), client=reportLink('/internal/reports/clients',{...date,clientId:entities.clientId});
 const option=(id:ReportKind,label:string,description:string,enabled:boolean,reason:string,href?:string):ReportOption=>({id,label,description,enabled:enabled&&validRange(f.dateFrom,f.dateTo),reason:validRange(f.dateFrom,f.dateTo)?reason:'Rentang tanggal tidak valid.',href});
 const cohort='Filter project individual tidak didukung. Kosongkan Project.';
 const taskScope='Filter Client membutuhkan Project yang dipilih.';
 const range='Rentang maksimal 31 hari; filter Client membutuhkan Project.';
 const result:ReportOption[]=[];
 if(b.revenue)result.push(option('revenue','Revenue summary','Invoice date dan payment date, UTC; setiap mata uang terpisah.',true,'',revenue),option('revenue-clients','Revenue by Client','Halaman pertama, maksimal 50 baris entity/currency.',true,'',revenue),option('revenue-projects','Revenue by Project','Halaman pertama, maksimal 50 baris entity/currency; termasuk tanpa project.',true,'',revenue));
 if(permissions.includes('project.read'))result.push(option('project-progress','Project delivery progress','Cohort project.createdAt UTC; progres saat ini.',p.project,cohort,project),option('project-timeline','Project delivery timeline','Cohort project.createdAt UTC; status deadline saat ini.',p.project,cohort,project));
 if(b.profit)result.push(option('profitability','Project profitability','Lifetime project financial values; halaman pertama dari cohort createdAt UTC.',b.cohort,cohort,'/internal/finance/profitability'));
 if(permissions.includes('task.read'))result.push(option('workload','Team task load','Snapshot assignee; filter tanggal tidak berlaku.',p.assignees,taskScope,workload),option('workload-issues','Task issues','Snapshot masalah task; filter tanggal tidak berlaku.',p.assignees,taskScope,workload),option('capacity','Estimated effort & capacity','Rentang WIB, maksimal 31 hari; kapasitas hanya jika tersedia dari API.',p.workload,range,workload));
 if(permissions.includes('task.read')&&permissions.includes('task.manage'))result.push(option('actual-time','Actual logged time','Rentang WIB, maksimal 31 hari, hanya entry aktif. Tidak mendukung filter entitas.',p.actual,'Kosongkan Client dan Project, pilih maksimal 31 hari.'));
 if(b.client)result.push(option('client-kpi','Client portfolio & repeat business','Status client snapshot; project.createdAt UTC untuk aktivitas.',b.cohort,cohort,client),option('client-ranking','Client activity ranking','Halaman pertama; ranking berdasarkan project createdAt UTC.',b.cohort,cohort,client));
 if(b.clientFinance)result.push(option('client-finance','Client financial health','Invoice/payment date UTC; outstanding snapshot semua tanggal, halaman pertama.',b.cohort,cohort,reportLink('/internal/reports/clients',{...date,clientId:entities.clientId,tab:'financial'})));
 return result;
}
export function pageCoverage(returned:number,total:number,unit:string){return `${returned} dari ${total} ${unit} (halaman pertama, bukan total seluruh laporan).`;}
export function decimalCell(value:unknown,currency?:string|null):Cell { return currency===null||typeof value!=='string'||!/^[-]?\d+(?:\.\d+)?$/.test(value)?null:value; }
export function checkedNumber(value:unknown):number|null{return typeof value==='number'&&Number.isFinite(value)?value:null;}
// CSV string cells are untrusted. Protect spreadsheet formula injection, including leading whitespace and controls.
export function csvCell(value:Cell,numeric=false):string {
 if(value===null)return '""';
 let text=String(value);
 const isNumeric=numeric&&/^-?\d+(?:\.\d+)?$/.test(text);
 if(!isNumeric&&(/^[\s\u0000-\u001f\u007f-\u009f\uFEFF]*[=+\-@]/u.test(text)||/^[\t\r\n]/.test(text)))text="'"+text;
 return '"'+text.replace(/"/g,'""')+'"';
}
export function reportMetadata(r:Report):[string,string][] {return [['Laporan',r.title],['Periode',r.period],['Basis',r.basis],['Cakupan',r.scope],['Coverage',r.coverage],['Dibuat (UTC)',r.generatedAt]];}
export function toCsv(r:Report){const line=(cells:Cell[],cols?:Column[])=>cells.map((v,i)=>csvCell(v,!!cols?.[i]?.numeric)).join(',');const width=Math.max(2,r.columns.length);const metadata=reportMetadata(r).map(x=>line([...x,...Array<Cell>(width-2).fill(null)]));return '\uFEFF'+[...metadata,'',line(r.columns.map(c=>c.label)),...r.rows.map(row=>line(row.cells,r.columns))].join('\r\n')+'\r\n';}
export function reportFileName(kind:ReportKind,f:DashboardFilters){return `catha-${kind}-${f.dateFrom}-${f.dateTo}.csv`;}
