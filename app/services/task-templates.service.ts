import { apiClient } from "@/lib/api";
import type { CustomValue } from "./task-custom-fields.service";
import type { TaskPriority } from "./task.service";
export type TemplateConfig = {title:string;description:string;priority:TaskPriority;briefDocument:unknown;referenceUrls:string[];checklist:string[];customValues:{fieldId:string;value:CustomValue}[]};
export type TemplateSummary = {id:string;name:string;archivedAt:string|null;createdAt:string;updatedAt:string};
export type TaskTemplate = TemplateSummary & {config:TemplateConfig};
export type TemplateCatalog = {canManage:boolean;templates:TemplateSummary[]};
type Response<T>={success:boolean;data:T};
const base="/tasks/task-templates";
export const taskTemplateService={
 async list(){return (await apiClient<Response<TemplateCatalog>>(base,{cache:"no-store"})).data;},
 async get(id:string){return (await apiClient<Response<TaskTemplate>>(`${base}/${encodeURIComponent(id)}`,{cache:"no-store"})).data;},
 async save(body:unknown,id?:string){return (await apiClient<Response<TaskTemplate>>(id?`${base}/${encodeURIComponent(id)}`:base,{method:id?"PATCH":"POST",body})).data;}
};
