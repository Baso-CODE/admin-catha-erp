import { apiClient } from "@/lib/api";
export type ViewVisibility="PERSONAL"|"SHARED";
export type ColumnSnapshot={order:string[];hidden:string[];widths:Record<string,number>};
export type SavedViewConfig={params:Record<string,string>;columns:{builtin:ColumnSnapshot;custom:ColumnSnapshot}};
export type SavedView={id:string;name:string;visibility:ViewVisibility;config:SavedViewConfig;createdAt:string;updatedAt:string;canEdit:boolean;isOwner:boolean};
export type SavedViewCatalog={canManageShared:boolean;views:SavedView[]};
interface Response<T>{success:boolean;data:T}
const base="/tasks/saved-views";
export const savedViewService={
 async list(signal?:AbortSignal){return (await apiClient<Response<SavedViewCatalog>>(base,{signal,cache:"no-store"})).data;},
 async create(body:{name:string;visibility:ViewVisibility;config:SavedViewConfig}){return (await apiClient<Response<SavedView>>(base,{method:"POST",body})).data;},
 async update(view:SavedView,body:{name?:string;config?:SavedViewConfig}){return (await apiClient<Response<SavedView>>(`${base}/${encodeURIComponent(view.id)}`,{method:"PATCH",body:{...body,expectedUpdatedAt:view.updatedAt}})).data;},
 async remove(view:SavedView){return (await apiClient<Response<{message:string}>>(`${base}/${encodeURIComponent(view.id)}`,{method:"DELETE",body:{expectedUpdatedAt:view.updatedAt}})).data;},
};
