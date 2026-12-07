import type { SavedViewConfig } from "@/app/services/task-saved-views.service";
import { normalizeTablePreferences } from "./task-table-preferences";
import { normalizeCustomColumns } from "./task-custom-table";

export { SAVED_VIEW_PARAM, captureViewParams, applyViewUrl } from "./task-saved-view-url";
export function normalizeViewColumns(columns:SavedViewConfig["columns"],ids:string[]):SavedViewConfig["columns"]{
 return {builtin:normalizeTablePreferences(columns.builtin),custom:normalizeCustomColumns(columns.custom,ids)};
}
export function readBrowserColumns(userId:string,ids:string[]):SavedViewConfig["columns"]{
 function read(key:string){const value=window.localStorage.getItem(key);if(!value)return undefined;try{return JSON.parse(value) as unknown;}catch{return undefined;}}
 return {builtin:normalizeTablePreferences(read(`catha:task-table:v1:${userId}`)),custom:normalizeCustomColumns(read(`catha:custom-columns:${userId}`),ids)};
}
