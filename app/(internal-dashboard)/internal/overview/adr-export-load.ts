import {taskAssigneeLabel} from "@/app/services/task-assignees";
import { revenueReportService } from '@/app/services/revenue-report.service';
import { projectReportService } from '@/app/services/project-report.service';
import { teamWorkloadReportService } from '@/app/services/team-workload-report.service';
import { getTaskWorkload } from '@/app/services/task-workload.service';
import { taskTimerService } from '@/app/services/task-time-entry.service';
import { clientKpiReportService } from '@/app/services/client-kpi-report.service';
import type { DashboardFilters } from './adr-filters';
import { resourceMetrics, ratio } from './adr-performance';
import { checkedNumber, decimalCell, PAGE_LIMIT, pageCoverage, reportOptions, type ReportKind, type Report, type Column, type ExportRow, type Cell } from './adr-export';
const n=checkedNumber, d=decimalCell;
const col=(label:string,numeric=false):Column=>({label,numeric});
const row=(cells:Cell[],href?:string):ExportRow=>({cells,href});
const projectHref=(id:string)=>`/internal/projects/${encodeURIComponent(id)}`;
const clientHref=(id:string)=>`/internal/clients/${encodeURIComponent(id)}`;
const financialHref=(id:string)=>`/internal/finance/profitability/${encodeURIComponent(id)}`;
export async function loadExport(kind:ReportKind,f:DashboardFilters,permissions:string[]):Promise<Report>{
 const option=reportOptions(f,permissions).find(o=>o.id===kind&&o.enabled);
 if(!option)throw Error('Laporan tidak tersedia untuk filter atau permission ini.');
 const dates={dateFrom:f.dateFrom,dateTo:f.dateTo};
 const entities={clientId:f.clientId||undefined,projectId:f.projectId||undefined};
 const page={page:1,limit:PAGE_LIMIT};
 const cohort={...dates,clientId:entities.clientId,...page};
 const task={projectId:entities.projectId,...page};
 let columns:Column[]=[],rows:ExportRow[]=[],coverage='',basis=option.description;
 const period=kind==='workload'||kind==='workload-issues'?'Snapshot saat laporan dibuat (tanggal filter tidak berlaku)':`${f.dateFrom} – ${f.dateTo}`;
 let scope=`Client: ${f.clientId||'semua dalam izin'}; Project: ${f.projectId||'semua dalam izin'}; akses backend berlaku.`;
 switch(kind){
 case 'revenue':{
  const r=(await revenueReportService.getSummary({...dates,...entities})).data;
  columns=[col('Currency'),col('Net revenue',true),col('Invoiced amount',true),col('Cash collected',true),col('Invoice count',true),col('Payment count',true)];
  rows=r.summaryByCurrency.map(x=>row([x.currency,d(x.netRevenue),d(x.invoicedAmount),d(x.cashCollected),n(x.invoiceCount),n(x.paymentCount)]));coverage='Seluruh bucket currency yang dikembalikan summary; tidak dijumlahkan lintas currency.';break;
 }
 case 'revenue-clients': case 'revenue-projects':{
  const r=(await (kind==='revenue-clients'?revenueReportService.getClients({...dates,...entities,...page}):revenueReportService.getProjects({...dates,...entities,...page}))).data;
  columns=[col('Entity'),col('Code'),col('Currency'),col('Net revenue',true),col('Cash collected',true),col('Invoice count',true),col('Payment count',true)];
  rows=r.data.map(x=>row([x.name,x.code,x.currency,d(x.netRevenue),d(x.cashCollected),n(x.invoiceCount),n(x.paymentCount)],x.id?(kind==='revenue-clients'&&permissions.includes('client.read')?clientHref(x.id):kind==='revenue-projects'&&permissions.includes('project.read')?projectHref(x.id):undefined):undefined));coverage=pageCoverage(r.data.length,r.meta.total,'baris entity/currency');break;
 }
 case 'project-progress':{
  const r=(await projectReportService.getProgress(cohort)).data;
  columns=[col('Project'),col('Code'),col('Client'),col('Status'),col('Tasks total',true),col('Tasks completed',true),col('Task completion %',true),col('Blocked tasks',true),col('Eligible services',true),col('Completed services',true),col('Service completion %',true),col('Cancelled services',true)];
  rows=r.data.map(x=>row([x.name,x.projectCode,x.client.companyName,x.status,n(x.taskProgress.total),n(x.taskProgress.completed),ratio(x.taskProgress.completed,x.taskProgress.total),n(x.taskProgress.blocked),n(x.serviceProgress.eligible),n(x.serviceProgress.completed),ratio(x.serviceProgress.completed,x.serviceProgress.eligible),n(x.serviceProgress.cancelled)],projectHref(x.id)));coverage=pageCoverage(r.data.length,r.meta.total,'project');break;
 }
 case 'project-timeline':{
  const r=(await projectReportService.getTimeline(cohort)).data;
  columns=[col('Project'),col('Code'),col('Client'),col('Status'),col('Timeline status'),col('Start date'),col('Target end'),col('Actual end'),col('Days until deadline',true)];
  rows=r.data.map(x=>row([x.name,x.projectCode,x.client.companyName,x.status,x.timelineStatus,x.startDate,x.targetEndDate,x.actualEndDate,n(x.daysUntilDeadline)],projectHref(x.id)));coverage=pageCoverage(r.data.length,r.meta.total,'project')+` As of ${r.asOfDate} (${r.timezone}).`;break;
 }
 case 'profitability':{
  const r=(await projectReportService.getFinancial(cohort)).data;
  columns=[col('Project'),col('Code'),col('Currency'),col('Budget',true),col('Actual cost',true),col('Budget variance',true),col('Budget utilization %',true),col('Net revenue',true),col('Verified payments',true),col('Gross profit',true),col('Gross margin %',true)];
  rows=r.data.map(x=>row([x.project.name,x.project.projectCode,x.currency,d(x.totalBudget,x.currency),d(x.actualCost,x.currency),d(x.budgetVariance,x.currency),d(x.budgetUtilizationPercent,x.currency),d(x.netRevenue,x.currency),d(x.verifiedPayments,x.currency),d(x.grossProfit,x.currency),d(x.grossMarginPercent,x.currency)],financialHref(x.project.id)));coverage=pageCoverage(r.data.length,r.meta.total,'project');break;
 }
 case 'workload':{
  const r=(await teamWorkloadReportService.getAssignees(task)).data;
  columns=[col('Assignee'),col('Total tasks',true),col('Active',true),col('Completed',true),col('Blocked',true),col('Overdue',true),col('Due soon',true),col('Completion %',true)];
  rows=r.data.map(x=>row([x.assignee.name,n(x.totalTasks),n(x.activeTasks),n(x.completedTasks),n(x.blockedTasks),n(x.overdueTasks),n(x.dueSoonTasks),n(x.completionRate)]));coverage=pageCoverage(r.data.length,r.meta.total,'assignee')+` As of ${r.asOfDate} (${r.timezone}).`;break;
 }
 case 'workload-issues':{
  const r=(await teamWorkloadReportService.getIssues({...task,issueType:'ALL'})).data;
  columns=[col('Task'),col('Code'),col('Project'),col('Assignee'),col('Status'),col('Priority'),col('Due date'),col('Primary issue'),col('Issue tags'),col('Days until due',true)];
  rows=r.data.map(x=>row([x.title,x.taskCode,x.project.name,taskAssigneeLabel(x),x.status,x.priority,x.dueDate,x.primaryIssue,x.issueTags.join('; '),n(x.daysUntilDue)],permissions.includes('project.read')?projectHref(x.project.id):undefined));coverage=pageCoverage(r.data.length,r.meta.total,'task')+` As of ${r.asOfDate} (${r.timezone}).`;break;
 }
 case 'capacity':{
  const r=await getTaskWorkload({from:f.dateFrom,to:f.dateTo,projectId:f.projectId});
  columns=[col('Resource'),col('Known estimated minutes',true),col('Unknown task-days',true),col('Unallocated estimated minutes',true),col('Capacity minutes',true),col('Known overload days',true),col('Estimated utilization %',true)];
  rows=r.rows.map(x=>{const m=resourceMetrics(x,r.fullCapacity);return row([x.name,m?.knownMinutes??null,m?.unknownTaskDays??null,m?.unallocatedMinutes??null,m?.capacityMinutes??null,m?.knownOverDays??null,m?.utilization??null]);});coverage=`${r.rows.length} resource rows; kapasitas ${r.fullCapacity?'sesuai data API, tidak diasumsikan lengkap':'tidak tersedia untuk scope/filter ini'}.`;break;
 }
 case 'actual-time':{
  const r=(await taskTimerService.team(f.dateFrom,f.dateTo)).data;
  columns=[col('User'),col('Task'),col('Task code'),col('Project'),col('Started at (UTC)'),col('Ended at (UTC)'),col('Logged minutes',true)];
  rows=r.rows.filter(x=>!x.voidedAt).map(x=>row([x.user.name,x.task.title,x.task.taskCode,x.task.project.name,x.startedAt,x.endedAt,n(x.minutes)],permissions.includes('project.read')?projectHref(x.task.project.id):undefined));coverage=`${rows.length} active entries; API total ${r.totalMinutes} minutes. Voided entries tidak disertakan.`;scope+=` Timesheet scope: ${r.scope}.`;break;
 }
 case 'client-kpi':{
  const r=(await clientKpiReportService.getOverview(cohort)).data;const s=r.summary;
  columns=[col('Metric'),col('Value',true)];rows=[row(['Total clients (snapshot)',n(s.totalClients)]),row(['Active clients (snapshot)',n(s.activeClients)]),row(['Inactive clients (snapshot)',n(s.inactiveClients)]),row(['Projects created',n(s.totalProjects)]),row(['Clients with projects',n(s.clientsWithProjects)]),row(['Repeat clients',n(s.repeatClients)]),row(['Repeat client rate %',n(s.repeatClientRate)]),row(['Average projects per client',n(s.averageProjectsPerClient)])];coverage='Summary sesuai cakupan API; repeat rate bukan retention.';basis+=` ${r.definitions.repeatClient} ${r.definitions.retention}`;break;
 }
 case 'client-ranking':{
  const r=(await clientKpiReportService.getRanking(cohort)).data;
  columns=[col('Rank',true),col('Client'),col('Code'),col('Status'),col('Total projects',true),col('Repeat client')];rows=r.data.map(x=>row([n(x.rank),x.client.companyName,x.client.clientCode,x.client.status,n(x.totalProjects),x.isRepeatClient?'Yes':'No'],clientHref(x.client.id)));coverage=pageCoverage(r.data.length,r.meta.total,'client');break;
 }
 case 'client-finance':{
  const r=(await clientKpiReportService.getFinancial(cohort)).data;
  columns=[col('Client'),col('Code'),col('Currency'),col('Invoice count',true),col('Invoiced',true),col('Collected',true),col('Outstanding (all dates)',true)];
  rows=r.data.flatMap(x=>x.currencies.length?x.currencies.map(c=>row([x.client.companyName,x.client.clientCode,c.currency,n(c.invoiceCount),d(c.invoiced),d(c.collected),d(c.outstanding)],clientHref(x.client.id))):[row([x.client.companyName,x.client.clientCode,null,null,null,null,null],clientHref(x.client.id))]);coverage=pageCoverage(r.data.length,r.meta.total,'client')+` ${rows.length} baris setelah dipisah per currency.`;break;
 }
 }
 if(rows.some(x=>x.cells.length!==columns.length))throw Error('Struktur laporan tidak valid.');
 return {title:option.label,basis,period,scope,generatedAt:new Date().toISOString(),columns,rows,coverage,href:option.href};
}
