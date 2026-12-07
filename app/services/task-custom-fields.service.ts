import { apiClient } from "@/lib/api";
export const CUSTOM_FIELD_TYPES = ["TEXT","NUMBER","SELECT","MULTI_SELECT","DATE","PERSON","CHECKBOX","URL","EMAIL","PHONE"] as const;
export type CustomFieldType = typeof CUSTOM_FIELD_TYPES[number];
export type CustomOption = {id:string;label:string;archived:boolean;platformId?:string};
export type CustomValue = string|number|boolean|string[]|{id:string;label:string};
export type CustomField = {id:string;name:string;type:CustomFieldType;systemKey:string|null;options:CustomOption[];archivedAt:string|null;updatedAt:string};
export type CustomCatalog = {canManage:boolean;fields:CustomField[]};
export type CustomTaskState = CustomCatalog & {canEdit:boolean;updatedAt:string;values:{fieldId:string;value:CustomValue}[]};
export type CustomPerson = {id:string;name:string;email:string};
type Response<T>={success:boolean;data:T};
export const customFieldService={
 async catalog(){return (await apiClient<Response<CustomCatalog>>("/tasks/custom-fields",{cache:"no-store"})).data;},
 async task(taskId:string){return (await apiClient<Response<CustomTaskState>>(`/tasks/${encodeURIComponent(taskId)}/custom-fields`,{cache:"no-store"})).data;},
 async people(taskId:string,q:string){return (await apiClient<Response<CustomPerson[]>>(`/tasks/${encodeURIComponent(taskId)}/custom-fields/people?${new URLSearchParams({q})}`,{cache:"no-store"})).data;},
 async saveDefinition(body:unknown,fieldId?:string){return (await apiClient<Response<CustomField>>(fieldId?`/tasks/custom-fields/${encodeURIComponent(fieldId)}`:"/tasks/custom-fields",{method:fieldId?"PATCH":"POST",body})).data;},
 async saveValues(taskId:string,body:{expectedUpdatedAt:string;values:{fieldId:string;value:CustomValue|null}[]}){return (await apiClient<Response<{updatedAt:string;values:CustomTaskState["values"]}>>(`/tasks/${encodeURIComponent(taskId)}/custom-fields`,{method:"PATCH",body})).data;}
};
