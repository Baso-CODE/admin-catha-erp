import { apiClient } from "@/lib/api";
import type { TaskPriority, TaskStatus } from "./task.service";

export type BulkTaskAction =
  | { action: "status"; value: TaskStatus }
  | { action: "priority"; value: TaskPriority }
  | { action: "assignee"; value: string | null }
  | { action: "deadline"; value: string | null }
  | { action: "delete" };
export type BulkTaskOutcome = "succeeded" | "failed" | "unknown" | "skipped";
export interface BulkTaskResult {
  requested: number;
  succeeded: number;
  failed: number;
  unknown: number;
  skipped: number;
  results: { id: string; outcome: BulkTaskOutcome; message?: string }[];
}
export const taskBulkService = {
  async execute(tasks: { id: string; updatedAt: string }[], action: BulkTaskAction) {
    const response = await apiClient<{ success: boolean; data: BulkTaskResult }>("/tasks/bulk", {
      method: "POST",
      body: { tasks, ...action },
    });
    if (!response.success || !response.data || !Array.isArray(response.data.results)) {
      throw new Error("Respons bulk tidak valid.");
    }
    return response.data;
  },
};
