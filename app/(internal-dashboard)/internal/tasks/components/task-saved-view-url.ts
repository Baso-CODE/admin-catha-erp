import type { SavedViewConfig } from "@/app/services/task-saved-views.service";

export const SAVED_VIEW_PARAM="savedView";
export const VIEW_QUERY_KEYS=["view","q","status","priority","projectId","clientId","assigneeId","sortBy","sortOrder","customFilters","customSortId","customSortOrder"] as const;
export function captureViewParams(query:string):Record<string,string>{
 const params=new URLSearchParams(query),out:Record<string,string>={};
 for(const key of VIEW_QUERY_KEYS){const v=params.get(key);if(v)out[key]=v;}
 if(!["table","calendar"].includes(out.view??"table")){delete out.customFilters;delete out.customSortId;delete out.customSortOrder;}
 return out;
}
export function applyViewUrl(pathname:string,query:string,view:{id:string;config:SavedViewConfig}|null){
 const params=new URLSearchParams(query);
 for(const key of VIEW_QUERY_KEYS)params.delete(key);
 params.delete("page");params.delete("calendarMonth");params.delete(SAVED_VIEW_PARAM);
 if(view){for(const key of VIEW_QUERY_KEYS){const v=view.config.params[key];if(v)params.set(key,v);}params.set(SAVED_VIEW_PARAM,view.id);}
 return pathname+(params.size?"?"+params.toString():"");
}
