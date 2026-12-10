import { apiClient } from "@/lib/api";

export interface BriefVersionMetadata {
  id: string;
  version: number;
  source: "BASELINE" | "EDIT" | "TEMPLATE" | "RECURRING" | "RESTORE";
  actorName: string | null;
  createdAt: string;
}
export interface BriefVersionDetail extends BriefVersionMetadata {
  brief: string | null;
  briefDocument: unknown;
}
export interface BriefVersionPage { rows: BriefVersionMetadata[]; nextBefore: number | null }
export interface BriefRestoreResult { changed: boolean; version: number; updatedAt: string }
interface Response<T> { success: boolean; data: T }
const base = (id: string) => `/tasks/${encodeURIComponent(id)}/brief-versions`;
export const taskBriefHistoryService = {
  async list(id: string, before?: number, signal?: AbortSignal) {
    const query = new URLSearchParams({ limit: "20" });
    if (before !== undefined) query.set("before", String(before));
    const result = await apiClient<Response<BriefVersionPage>>(`${base(id)}?${query}`, { signal, cache: "no-store" });
    return result.data;
  },
  async restore(id: string, version: number, expectedUpdatedAt: string) {
    const result = await apiClient<Response<BriefRestoreResult>>(`${base(id)}/${encodeURIComponent(String(version))}/restore`, { method: "POST", body: { expectedUpdatedAt }, cache: "no-store" });
    return result.data;
  },
  async detail(id: string, version: number, signal?: AbortSignal) {
    const result = await apiClient<Response<BriefVersionDetail>>(`${base(id)}/${encodeURIComponent(String(version))}`, { signal, cache: "no-store" });
    return result.data;
  },
};
