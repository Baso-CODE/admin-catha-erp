import { apiClient } from "@/lib/api";
import type { TaskStatus } from "./task.service";
export type DependencyDirection = "BLOCKING" | "BLOCKED_BY" | "RELATED";
export interface DependencyTask { id:string; taskCode:string; title:string; status:TaskStatus }
export interface TaskDependency { id:string; kind:"BLOCKS"|"RELATED"; sourceTaskId:string; targetTaskId:string; createdAt:string; sourceTask:DependencyTask; targetTask:DependencyTask; canRemove?:boolean }
export interface DependencyPage<T> { rows:T[]; total:number; page:number; limit:number }
export interface DependencyList extends DependencyPage<TaskDependency> { canEdit:boolean }
export interface DependencyGraphNode extends DependencyTask { startDate:string|null; dueDate:string|null }
export interface DependencyGraphEdge { id:string; kind:"BLOCKS"|"RELATED"; sourceTaskId:string; targetTaskId:string }
export interface DependencyGraph { rootId:string; nodes:DependencyGraphNode[]; edges:DependencyGraphEdge[] }
export interface DependencySummary { visibleTotal:number; visibleUnfinished:number }
export const DEPENDENCIES_CHANGED="catha:task-dependencies-changed";
interface Response<T> { success:boolean; data:T }
const base=(id:string)=>`/tasks/${encodeURIComponent(id)}`;
export const taskDependencyService={
  async graph(id:string,signal?:AbortSignal){
    const r=await apiClient<Response<DependencyGraph>>(`${base(id)}/dependency-graph`,{signal,cache:"no-store"});return r.data;
  },
  async list(id:string,page=1,signal?:AbortSignal){
    const r=await apiClient<Response<DependencyList>>(`${base(id)}/dependencies?page=${page}&limit=50`,{signal,cache:"no-store"});return r.data;
  },
  async options(id:string,search:string,page=1,signal?:AbortSignal){
    const q=new URLSearchParams({search,page:String(page),limit:"20"});
    const r=await apiClient<Response<DependencyPage<DependencyTask>>>(`${base(id)}/dependency-options?${q}`,{signal,cache:"no-store"});return r.data;
  },
  async create(id:string,taskId:string,direction:DependencyDirection){
    const r=await apiClient<Response<TaskDependency>>(`${base(id)}/dependencies`,{method:"POST",body:{taskId,direction}});return r.data;
  },
  async remove(id:string,edgeId:string){
    const r=await apiClient<Response<{id:string}>>(`${base(id)}/dependencies/${encodeURIComponent(edgeId)}`,{method:"DELETE"});return r.data;
  }
};
