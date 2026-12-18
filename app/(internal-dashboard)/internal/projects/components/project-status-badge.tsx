import { ProjectStatus } from "@/app/services/project.service";
import { Badge } from "@/components/ui/badge";

interface ProjectStatusBadgeProps {
  status: ProjectStatus;
}

const statusLabel: Record<ProjectStatus, string> = {
  DRAFT: "Draft",
  PLANNING: "Planning",
  IN_PROGRESS: "In Progress",
  INTERNAL_REVIEW: "Internal Review",
  PENDING_CLIENT_APPROVAL: "Pending Client Approval",
  CLIENT_REVISION: "Client Revision",
  APPROVED: "Approved",
  COMPLETED: "Completed",
  ON_HOLD: "On Hold",
  CANCELLED: "Cancelled",
};

type ProjectStatusTone =
  | "status-neutral"
  | "status-info"
  | "status-success"
  | "status-warning"
  | "status-danger";

const statusTone: Record<ProjectStatus, ProjectStatusTone> = {
  DRAFT: "status-neutral",
  PLANNING: "status-info",
  IN_PROGRESS: "status-info",
  INTERNAL_REVIEW: "status-warning",
  PENDING_CLIENT_APPROVAL: "status-warning",
  CLIENT_REVISION: "status-warning",
  APPROVED: "status-success",
  COMPLETED: "status-success",
  ON_HOLD: "status-neutral",
  CANCELLED: "status-danger",
};

export function ProjectStatusBadge({ status }: ProjectStatusBadgeProps) {
  return (
    <Badge variant={statusTone[status]} className="h-auto min-h-5 max-w-full whitespace-normal wrap-anywhere">
      {statusLabel[status]}
    </Badge>
  );
}
