import { apiClient } from "@/lib/api";
import { assertUnreadTaskPage, parseTaskReadResult, type TaskNotificationReadResult } from "@/lib/task-notification-read-contract";
import type { CustomValue } from "./task-custom-fields.service";

export type TaskStatus =
  | "TODO"
  | "IN_PROGRESS"
  | "REVIEW"
  | "BLOCKED"
  | "COMPLETED";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export interface TaskAssignee {
  id: string;
  name: string;
  email: string;
}

export interface TaskActivityResponse {
  data: TaskActivityItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface TaskActivityItem {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  details: Record<string, unknown> | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface TaskProject {
  id: string;
  projectCode: string;
  name: string;
  projectManagerId: string;
}

export type TaskAssignment={userId:string;user:{id:string;name:string;email?:string}};

export interface TaskItem {
  /** User-scoped unread task notifications; absent on older API or mutation payloads. */
  unreadNotificationCount?: number;
  dependencySummary?: { visibleTotal: number; visibleUnfinished: number };
  recurringOccurrence?: { scheduledFor: string } | null;
  customFieldValues?: {fieldId:string;value:CustomValue}[];
  id: string;
  taskCode: string;
  title: string;
  description?: string | null;
  projectId: string;
  workflowInstanceId?: string | null;
  assigneeId?: string | null;
  parentTaskId?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  position: number;
  startDate?: string | null;
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
  project: TaskProject;
  assignments?: TaskAssignment[];
  assignee?: TaskAssignee | null;
  parentTask?: {
    id: string;
    taskCode: string;
    title: string;
  } | null;
  _count: {
    subtasks: number;
    checklists: number;
    comments: number;
    attachments: number;
  };
}

export interface TaskChecklistItem {
  id: string;
  taskId: string;
  description: string;
  isCompleted: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskMentionOption { id: string; name: string; email: string; }
export interface TaskCommentMention { userId: string; label: string; start: number; end: number; }

export interface TaskCommentItem {
  mentions?: TaskCommentMention[] | null;
  parentCommentId?: string | null;
  deletedAt?: string | null;
  canUpdate?: boolean;
  canDelete?: boolean;
  id: string;
  taskId: string;
  userId: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
  user: TaskAssignee;
}

export interface TaskAttachmentItem {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  publicId?: string | null;
  resourceType?: string | null;
  uploadedById: string;
  createdAt: string;
  uploadedBy?: TaskAssignee;
}

export interface TaskSubtask {
  id: string;
  taskCode: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  position: number;
  startDate?: string | null;
  dueDate?: string | null;
  assignments?: TaskAssignment[];
  assignee?: TaskAssignee | null;
  _count?: {
    subtasks: number;
    checklists: number;
  };
}

export interface TaskDetail extends TaskItem {
  /** Snapshot of the specific unread notifications returned with this task detail. */
  notificationReadSnapshot?: { notificationIds: string[]; hasMore: boolean };
  recurringSchedule?: { id: string; name: string; status: string; recurrence: unknown } | null;
  supportsCommentMentions?: boolean;
  canCreateComments?: boolean;
  brief?: string | null;
  briefDocument?: unknown;
  referenceUrls?: string[];
  canEditBrief?: boolean;
  subtasks: TaskSubtask[];
  checklists: TaskChecklistItem[];
  comments: TaskCommentItem[];
  attachments: TaskAttachmentItem[];
}

export interface CalendarPlanningSummary { scheduled:number; unscheduled:number; statuses:Record<TaskStatus,number>; }

export interface TaskListResponse {
  data: TaskItem[];
  meta: {
    calendarSummary?: CalendarPlanningSummary;
    unreadOnly?: boolean;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface TaskClientOption {
  id: string;
  companyName: string;
}

export interface TaskQuery {
  unreadOnly?: "true";
  calendarMonth?: string;
  calendarUnscheduled?: "true";
  calendarSummary?: "true";
  includeCustomFields?: "true";
  customFilters?: string;
  customSortId?: string;
  customSortOrder?: "asc" | "desc";
  clientId?: string;
  search?: string;
  projectId?: string;
  workflowInstanceId?: string;
  assigneeId?: string;
  parentTaskId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  sortBy?: "createdAt" | "dueDate" | "position";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface CreateTaskPayload {
  assigneeIds?: string[];
  publicationDate?: string;
  templateId?: string;
  templateVersion?: string;
  title: string;
  description?: string;
  projectId: string;
  workflowInstanceId?: string | null;
  assigneeId?: string | null;
  parentTaskId?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  startDate?: string | null;
  dueDate?: string | null;
}

export interface UpdateTaskPayload {
  assigneeIds?: string[];
  brief?: string | null;
  briefDocument?: unknown;
  referenceUrls?: string[];
  expectedUpdatedAt?: string;
  title?: string;
  description?: string;
  workflowInstanceId?: string | null;
  assigneeId?: string | null;
  parentTaskId?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  position?: number;
  startDate?: string | null;
  dueDate?: string | null;
}

export interface MoveTaskPayload {
  status: TaskStatus;
  beforeTaskId?: string | null;
  afterTaskId?: string | null;
}

export interface CreateSubtaskPayload {
  title: string;
  description?: string;
  assigneeId?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  startDate?: string | null;
  dueDate?: string | null;
}

export interface CreateTaskChecklistPayload {
  description: string;
  position?: number;
}

export interface UpdateTaskChecklistPayload {
  description?: string;
  isCompleted?: boolean;
  position?: number;
}

export interface CreateTaskCommentPayload {
  mentions?: TaskCommentMention[];
  parentCommentId?: string | null;
  comment: string;
}

export interface UpdateTaskCommentPayload {
  mentions?: TaskCommentMention[];
  expectedUpdatedAt?: string;
  comment: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface ApiMessageResponse {
  success: boolean;
  message: string;
}

function buildQuery(params?: TaskQuery) {
  if (!params) return "";

  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
}

export const taskService = {
  async getClientOptions(signal?: AbortSignal): Promise<TaskClientOption[]> {
    const response = await apiClient<ApiResponse<TaskClientOption[]>>("/tasks/client-options", { signal, cache: "no-store" });
    return response.data;
  },

  async getTasks(query: TaskQuery = {}) {
    const response = await apiClient<TaskListResponse>(`/tasks${buildQuery(query)}`, { cache: "no-store" });
    assertUnreadTaskPage(query.unreadOnly === "true", response.meta?.unreadOnly, response.data);
    return response;
  },

  async getTaskById(id: string): Promise<TaskDetail> {
    const response = await apiClient<ApiResponse<TaskDetail>>(`/tasks/${encodeURIComponent(id)}`, { cache: "no-store" });
    if (response.success !== true || !response.data) throw new Error("Detail task tidak valid.");

    return response.data;
  },

  async markNotificationSnapshotRead(id: string, notificationIds: readonly string[]): Promise<TaskNotificationReadResult> {
    const response = await apiClient<unknown>(`/tasks/${encodeURIComponent(id)}/notification-read`, {
      method: "PATCH",
      cache: "no-store",
      body: { notificationIds: [...notificationIds] },
    });
    return parseTaskReadResult(response, id, notificationIds.length);
  },

  async duplicateTask(id: string, payload: {title:string;expectedUpdatedAt:string;requestId:string;omitBriefImages:boolean}): Promise<TaskItem> {
    const response=await apiClient<ApiResponse<TaskItem>>(`/tasks/${encodeURIComponent(id)}/duplicate`,{method:"POST",body:payload});
    if(response.success!==true||response.data?.id!==payload.requestId)throw Error("Hasil duplicate tidak valid. Coba ulang dengan request yang sama.");
    return response.data;
  },

  async createTask(payload: CreateTaskPayload): Promise<TaskItem> {
    const response = await apiClient<ApiResponse<TaskItem>>("/tasks", {
      method: "POST",
      body: payload,
    });

    return response.data;
  },

  async updateTask(id: string, payload: UpdateTaskPayload): Promise<TaskItem> {
    const response = await apiClient<ApiResponse<TaskItem>>(`/tasks/${id}`, {
      method: "PATCH",
      body: payload,
    });

    return response.data;
  },

  async moveTask(id: string, payload: MoveTaskPayload): Promise<TaskItem> {
    const response = await apiClient<ApiResponse<TaskItem>>(
      `/tasks/${id}/move`,
      {
        method: "PATCH",
        body: payload,
      },
    );

    return response.data;
  },

  deleteTask(id: string) {
    return apiClient<ApiMessageResponse>(`/tasks/${id}`, {
      method: "DELETE",
    });
  },

  async getTaskChecklists(taskId: string): Promise<TaskChecklistItem[]> {
    const response = await apiClient<ApiResponse<TaskChecklistItem[]>>(
      `/tasks/${taskId}/checklists`,
    );

    return response.data;
  },

  async createTaskChecklist(
    taskId: string,
    payload: CreateTaskChecklistPayload,
  ): Promise<TaskChecklistItem> {
    const response = await apiClient<ApiResponse<TaskChecklistItem>>(
      `/tasks/${taskId}/checklists`,
      {
        method: "POST",
        body: payload,
      },
    );

    return response.data;
  },

  async updateTaskChecklist(
    id: string,
    payload: UpdateTaskChecklistPayload,
  ): Promise<TaskChecklistItem> {
    const response = await apiClient<ApiResponse<TaskChecklistItem>>(
      `/task-checklists/${id}`,
      {
        method: "PATCH",
        body: payload,
      },
    );

    return response.data;
  },

  deleteTaskChecklist(id: string) {
    return apiClient<ApiMessageResponse>(`/task-checklists/${id}`, {
      method: "DELETE",
    });
  },

  async getTaskMentionOptions(taskId: string, q: string, signal?: AbortSignal): Promise<TaskMentionOption[]> {
    const response = await apiClient<ApiResponse<TaskMentionOption[]>>(`/tasks/${encodeURIComponent(taskId)}/mention-options?q=${encodeURIComponent(q)}`, { signal });
    return response.data;
  },

  async getTaskComments(taskId: string): Promise<TaskCommentItem[]> {
    const response = await apiClient<ApiResponse<TaskCommentItem[]>>(
      `/tasks/${taskId}/comments`,
    );

    return response.data;
  },

  async createTaskComment(
    taskId: string,
    payload: CreateTaskCommentPayload,
  ): Promise<TaskCommentItem> {
    const response = await apiClient<ApiResponse<TaskCommentItem>>(
      `/tasks/${taskId}/comments`,
      {
        method: "POST",
        body: payload,
      },
    );

    return response.data;
  },

  async updateTaskComment(
    id: string,
    payload: UpdateTaskCommentPayload,
  ): Promise<TaskCommentItem> {
    const response = await apiClient<ApiResponse<TaskCommentItem>>(
      `/task-comments/${id}`,
      {
        method: "PATCH",
        body: payload,
      },
    );

    return response.data;
  },

  deleteTaskComment(id: string) {
    return apiClient<ApiMessageResponse>(`/task-comments/${id}`, {
      method: "DELETE",
    });
  },

  async getTaskAttachments(taskId: string): Promise<TaskAttachmentItem[]> {
    const response = await apiClient<ApiResponse<TaskAttachmentItem[]>>(
      `/tasks/${taskId}/attachments`,
    );

    return response.data;
  },

  async uploadTaskAttachment(
    taskId: string,
    file: File,
  ): Promise<TaskAttachmentItem> {
    const formData = new FormData();

    formData.append("file", file);

    const response = await apiClient<ApiResponse<TaskAttachmentItem>>(
      `/tasks/${taskId}/attachments`,
      {
        method: "POST",
        body: formData,
      },
    );

    return response.data;
  },

  deleteTaskAttachment(id: string) {
    return apiClient<ApiMessageResponse>(`/task-attachments/${id}`, {
      method: "DELETE",
    });
  },

  async createSubtask(
    parentTask: TaskDetail,
    payload: CreateSubtaskPayload,
  ): Promise<TaskItem> {
    const response = await apiClient<ApiResponse<TaskItem>>("/tasks", {
      method: "POST",
      body: {
        ...payload,
        projectId: parentTask.projectId,
        workflowInstanceId: parentTask.workflowInstanceId ?? null,
        parentTaskId: parentTask.id,
      },
    });

    return response.data;
  },

  async getTaskActivity(
    taskId: string,
    page = 1,
    limit = 20,
  ): Promise<TaskActivityResponse> {
    return apiClient<TaskActivityResponse>(
      `/tasks/${taskId}/activity?page=${page}&limit=${limit}`,
    );
  },
};
