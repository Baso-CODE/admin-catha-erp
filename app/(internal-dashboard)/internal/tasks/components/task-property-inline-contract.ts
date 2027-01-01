import type { CustomField, CustomValue } from "@/app/services/task-custom-fields.service";

type PropertyValues = Record<string, CustomValue | null>;
export type PropertyDraft = {
  fieldId: string;
  expectedUpdatedAt: string;
  original: PropertyValues;
  values: PropertyValues;
};

const selectedIds = (value: CustomValue | null | undefined): string[] =>
  Array.isArray(value) ? value : typeof value === "string" ? [value] : [];

export function startPropertyEdit(fieldId: string, expectedUpdatedAt: string, initial: PropertyValues): PropertyDraft {
  return {fieldId, expectedUpdatedAt, original: {...initial}, values: {...initial}};
}

export function changePropertyValue(draft: PropertyDraft, field: CustomField, value: CustomValue | null, category?: CustomField): PropertyDraft {
  if(field.id!==draft.fieldId)return draft;
  const values={...draft.values,[field.id]:value};
  if(field.systemKey==="PLATFORM"&&category){
    // Filter against the original category snapshot, so unselecting and
    // reselecting a platform before saving does not silently lose categories.
    const platformIds=selectedIds(value);
    const kept=selectedIds(draft.original[category.id]).filter(id=>platformIds.includes(category.options.find(o=>o.id===id)?.platformId??""));
    values[category.id]=kept.length?kept:null;
  }
  return {...draft,values};
}

export function dependentCategoryRemovalCount(draft: PropertyDraft, category?: CustomField): number {
  if(!category||draft.fieldId===category.id)return 0;
  const before=selectedIds(draft.original[category.id]);
  const after=selectedIds(draft.values[category.id]);
  return before.filter(id=>!after.includes(id)).length;
}

const comparable=(value:CustomValue|null|undefined)=>value??null;

export function propertyChanges(draft: PropertyDraft, fields: CustomField[]) {
  const active=fields.find(f=>f.id===draft.fieldId&&!f.archivedAt);
  if(!active)throw Error("Property tidak tersedia atau sudah diarsipkan. Muat ulang.");
  const allowed=new Set([active.id]);
  if(active.systemKey==="PLATFORM"){
    const category=fields.find(f=>f.systemKey==="PLATFORM_CATEGORY"&&!f.archivedAt);
    if(category)allowed.add(category.id);
  }
  const candidates=fields.filter(f=>!f.archivedAt&&allowed.has(f.id));
  for(const f of candidates){
    const value=comparable(draft.values[f.id]);
    if(typeof value==="number"&&!Number.isFinite(value))throw Error("Angka tidak valid.");
    if(f.type==="TEXT"&&typeof value==="string"&&value.length>2000)throw Error("Teks maksimal 2000 karakter.");
  }
  return candidates.filter(f=>JSON.stringify(comparable(draft.values[f.id]))!==JSON.stringify(comparable(draft.original[f.id]))).map(f=>{
    const value=comparable(draft.values[f.id]);
    return {fieldId:f.id,value:f.type==="PERSON"&&value&&typeof value==="object"&&!Array.isArray(value)?value.id:value};
  });
}
