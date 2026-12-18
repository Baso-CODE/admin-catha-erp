export type ProjectViewPreference = "auto" | "table" | "cards";
export type ProjectView = Exclude<ProjectViewPreference, "auto">;

export function resolveProjectView(preference: ProjectViewPreference, wide: boolean): ProjectView {
  return preference === "auto" ? wide ? "table" : "cards" : preference;
}

// Reuse the existing Task Workspace URL contract, never include unrelated filters.
export function projectTaskHref(projectId: string): string {
  return `/internal/tasks?${new URLSearchParams({ projectId }).toString()}`;
}

export function canOpenProjectTasks(permissions: readonly string[]): boolean {
  return permissions.includes("project.read") && permissions.includes("task.read");
}
