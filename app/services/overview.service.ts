import { apiClient } from "@/lib/api";

import type { TaskPriority, TaskStatus } from "./task.service";

import type { ProjectStatus } from "./project.service";

export interface OverviewPeriod {
  todayStart: string;
  upcomingEndExclusive: string;
}

export interface OverviewTask {
  unreadNotificationCount?: number;
  id: string;
  taskCode: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;

  project: {
    id: string;
    name: string;
    projectCode: string;
  };

assignments?: {userId:string;user:{id:string;name:string}}[];
  assignee: {
    id: string;
    name: string;
  } | null;
}

export interface TaskOverview {
  timezone: string;

  summary: {
    total: number;
    openCount: number;
    completedCount: number;
    blockedCount: number;
    overdueCount: number;
    upcomingCount: number;
    myTasksCount: number;
    completionRate: number | null;
  };

  counts: Record<TaskStatus, number>;

  recentTasks: OverviewTask[];
  upcomingTasks: OverviewTask[];
  myTasks: OverviewTask[];

  period: OverviewPeriod;
}

export interface OverviewProject {
  id: string;
  projectCode: string;
  name: string;
  status: ProjectStatus;
  targetEndDate: string;

  client: {
    id: string;
    companyName: string;
  };

  projectManager: {
    id: string;
    name: string;
  };
}

export interface ProjectOverview {
  timezone: string;

  summary: {
    total: number;
    activeCount: number;
    overdueCount: number;
    upcomingCount: number;
    onHoldCount: number;
  };

  attentionProjects: OverviewProject[];

  period: OverviewPeriod;
}

interface OverviewResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const overviewService = {
  async getTaskOverview() {
    const response = await apiClient<OverviewResponse<TaskOverview>>(
      "/tasks/overview",
      {
        method: "GET",
        cache: "no-store",
      },
    );

    return response.data;
  },

  async getProjectOverview() {
    const response = await apiClient<OverviewResponse<ProjectOverview>>(
      "/projects/overview",
      {
        method: "GET",
        cache: "no-store",
      },
    );

    return response.data;
  },
};
