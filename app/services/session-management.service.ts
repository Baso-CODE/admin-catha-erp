import { apiClient } from "@/lib/api";
export interface ManagedSession { id: string; deviceLabel: string | null; createdAt: string; lastUsedAt: string; expiresAt: string }
export interface SessionList { current: ManagedSession; others: ManagedSession[]; totalOthers: number; page: number; totalPages: number }
type Result<T> = { success: boolean; data: T };
export const sessionManagementService = {
  async list(page = 1, signal?: AbortSignal) {
    const response = await apiClient<Result<SessionList>>(`/auth/sessions?page=${page}`, { cache: "no-store", signal });
    return response.data;
  },
  async revoke(id: string) {
    const response = await apiClient<Result<{ revoked: number }>>(`/auth/sessions/${encodeURIComponent(id)}/revoke`, { method: "POST", cache: "no-store" });
    return response.data;
  },
  async revokeOthers() {
    const response = await apiClient<Result<{ revoked: number }>>("/auth/sessions/revoke-others", { method: "POST", cache: "no-store" });
    return response.data;
  },
};
