"use client";
import {taskAssigneeLabel} from "@/app/services/task-assignees";

import { TaskDetail, taskService } from "@/app/services/task.service";
import { taskReadCandidate, type TaskReadCandidate } from "@/lib/task-notification-read-contract";
import { taskReadSession } from "@/lib/task-notification-read-events";
import { useTaskNotificationRead } from "./use-task-notification-read";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { CalendarDays, UserRound } from "lucide-react";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { taskTrail } from "./dependency-graph-layout";
import { TaskActivitySection } from "./task-activity-section";
import { TaskAttachmentSection } from "./task-attachment-section";
import { TaskAutomationBuilder } from "./task-automation-builder";
import { TaskBriefSection } from "./task-brief-section";
import { TaskChecklistSection } from "./task-checklist-section";
import { TaskCommentSection } from "./task-comment-section";
import { TaskCustomFieldsSection } from "./task-custom-fields-section";
import { TaskDuplicateAction } from "./task-duplicate-action";
import { TaskDependencyGraph } from "./task-dependency-graph";
import { TaskDependencySection } from "./task-dependency-section";
import { TaskProofPanel } from "./task-proof-panel";
import { TaskRecurringProvenance } from "./task-recurring-provenance";
import { TaskSubtaskSection } from "./task-subtask-section";
import { TaskTimeEntryPanel } from "./task-time-entry-panel";

interface TaskDetailModalProps {
  taskId: string;
  permissions: string[];
  trigger?: ReactNode;
  initialOpen?: boolean;
  onClose?: () => void;
}

export function TaskDetailModal({
  taskId,
  trigger,
  permissions,
  initialOpen = false,
  onClose,
}: TaskDetailModalProps) {
  const [open, setOpen] = useState(initialOpen);
  const [navigation, setNavigation] = useState({
    root: taskId,
    trail: [taskId],
  });
  const trail = navigation.root === taskId ? navigation.trail : [taskId];
  const activeTaskId = trail[trail.length - 1];
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const requestVersion = useRef(0);
  const openRef = useRef(initialOpen);
  const detailRef = useRef<HTMLDivElement | null>(null);
  const [readCandidate, setReadCandidate] = useState<TaskReadCandidate | null>(null);
  const fetchTask = useCallback(async () => {
    if (!openRef.current) return;
    const version = ++requestVersion.current;
    const session = taskReadSession();
    setReadCandidate(null);
    setIsLoading(true);
    setLoadError(false);
    try {
      const response = await taskService.getTaskById(activeTaskId);
      if (response.id !== activeTaskId) throw new Error("Task tidak sesuai.");
      if (version === requestVersion.current && openRef.current) {
        setTask(response);
        setReadCandidate(session === taskReadSession() ? taskReadCandidate(response, version, session) : null);
      }
    } catch (error) {
      if (version === requestVersion.current) {
        setTask(null);
        setReadCandidate(null);
        setLoadError(true);
        console.error("Gagal mengambil detail task:", error);
      }
    } finally {
      if (version === requestVersion.current) setIsLoading(false);
    }
  }, [activeTaskId]);

  useEffect(() => {
    if (!open) return;
    void fetchTask();
    return () => {
      requestVersion.current++;
    };
  }, [open, fetchTask]);

  const currentTask = task?.id === activeTaskId ? task : null;
  const readState = useTaskNotificationRead({
    open, ready: currentTask !== null && !isLoading && !loadError,
    activeTaskId, candidate: readCandidate, openRef, requestVersion, detailRef,
  });
  const navigate = (next: string[]) => {
    requestVersion.current++;
    setReadCandidate(null);
    setTask(null);
    setLoadError(false);
    setIsLoading(true);
    setNavigation({ root: taskId, trail: next });
  };
  const openLinked = (id: string) => {
    if (id !== activeTaskId) navigate(taskTrail(trail, id));
  };
  const handleOpenChange = (next: boolean) => {
    openRef.current = next;
    if (!next) {
      requestVersion.current++;
      setNavigation({ root: taskId, trail: [taskId] });
      setReadCandidate(null);
      setTask(null);
      setLoadError(false);
      setIsLoading(false);
    }
    setOpen(next);
    if (!next) onClose?.();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger != null && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent data-catha-task-detail="" className="flex max-h-[90dvh] min-w-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl"
        onCloseAutoFocus={trigger == null ? (event) => {
          event.preventDefault();
          document.getElementById("catha-global-search-trigger")?.focus();
        } : undefined}>
        <DialogHeader className="shrink-0 border-b px-5 py-4 pr-14 text-left sm:px-8 sm:pr-16">
          {trail.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => navigate(trail.slice(0, -1))}>
              ← Kembali ke task sebelumnya
            </Button>
          )}
          {currentTask && (
            <div className="text-xs font-medium text-muted-foreground">
              {currentTask.taskCode}
            </div>
          )}
          <DialogTitle className="break-words text-xl leading-snug [overflow-wrap:anywhere] sm:text-2xl">
            {currentTask?.title ?? "Detail Task"}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Properti, diskusi, referensi, brief, dan aktivitas task.
          </DialogDescription>
          {permissions.includes("task.read") && (
            <Button asChild variant="outline" size="sm" className="self-start">
              <Link href="/internal/user-guide/task-management#detail-task" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link>
            </Button>
          )}
          {isLoading && currentTask && (
            <p role="status" className="text-xs text-muted-foreground">
              Memperbarui detail task...
            </p>
          )}
          {readState.failed && currentTask && (
            <div role="status" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Notifikasi task belum berhasil ditandai sudah dibaca.</span>
              <Button type="button" size="sm" variant="outline" disabled={readState.busy || isLoading} onClick={readState.retryRead}>Coba lagi</Button>
            </div>
          )}
        </DialogHeader>
        {!currentTask ? (
          <div
            className="space-y-3 px-5 py-12 text-center text-sm text-muted-foreground"
            role="status">
            <p>
              {loadError
                ? "Gagal memuat detail task."
                : "Memuat detail task..."}
            </p>
            {loadError && (
              <Button type="button" variant="outline" onClick={fetchTask}>
                Coba lagi
              </Button>
            )}
          </div>
        ) : (
          <div
            key={currentTask.id}
            ref={detailRef}
            className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-8">
            <div className="mx-auto min-w-0 max-w-full space-y-6">
              {!loadError&&["task.read","task.create","task.update"].every(permission=>permissions.includes(permission))&&(
                <TaskDuplicateAction key={currentTask.id} task={currentTask} onOpenTask={id=>{if(openRef.current)openLinked(id);}}/>
              )}
              <section
                aria-label="Task properties"
                className="space-y-2 text-sm">
                <div className="grid grid-cols-[105px_minmax(0,1fr)] items-start gap-3">
                  <span className="text-muted-foreground">Project</span>
                  <span className="min-w-0 break-words font-medium [overflow-wrap:anywhere]">
                    {currentTask.project.name}
                  </span>
                </div>
                <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-3">
                  <span className="text-muted-foreground">Status</span>
                  <div>
                    <Badge variant="outline">{currentTask.status}</Badge>
                  </div>
                </div>
                <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-3">
                  <span className="text-muted-foreground">Priority</span>
                  <div>
                    <Badge variant="secondary">{currentTask.priority}</Badge>
                  </div>
                </div>
                <div className="grid grid-cols-[105px_minmax(0,1fr)] items-start gap-3">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <UserRound className="size-3.5" aria-hidden="true" />
                    Assignee
                  </span>
                  <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                    {taskAssigneeLabel(currentTask)}
                  </span>
                </div>
                <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-3">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    Due Date
                  </span>
                  <span>
                    {currentTask.dueDate
                      ? new Date(currentTask.dueDate).toLocaleDateString(
                          "id-ID",
                        )
                      : "-"}
                  </span>
                </div>
              </section>
              <TaskRecurringProvenance task={currentTask} />
              <TaskDependencySection
                key={currentTask.id}
                taskId={currentTask.id}
                permissions={permissions}
                onOpenTask={openLinked}
              />
              <TaskDependencyGraph
                key={currentTask.id}
                taskId={currentTask.id}
                onOpenTask={openLinked}
              />
              <TaskCustomFieldsSection
                taskId={currentTask.id}
                taskUpdatedAt={currentTask.updatedAt}
                onRefresh={fetchTask}
              />
              <Separator />
              <TaskCommentSection
                taskId={currentTask.id}
                supportsMentions={currentTask.supportsCommentMentions === true}
                canCreateComments={currentTask.canCreateComments === true}
                comments={currentTask.comments}
                permissions={permissions}
                onRefresh={fetchTask}
              />
              <Separator />
              <TaskBriefSection
                task={currentTask}
                permissions={permissions}
                onRefresh={fetchTask}
              />
              <TaskAutomationBuilder
                key={currentTask.id}
                taskId={currentTask.id}
                taskTitle={currentTask.title}
                projectName={currentTask.project.name}
                permissions={permissions}
              />
              <TaskProofPanel
                key={`proof-${currentTask.id}`}
                taskId={currentTask.id}
              />
              <TaskTimeEntryPanel
                key={`time-${currentTask.id}`}
                taskId={currentTask.id}
              />
              <Separator />
              <section className="min-w-0 space-y-2">
                <h3 className="font-medium">Deskripsi</h3>
                <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground [overflow-wrap:anywhere]">
                  {currentTask.description || "Belum ada deskripsi."}
                </p>
              </section>
              <Separator />
              <TaskAttachmentSection
                taskId={currentTask.id}
                permissions={permissions}
                attachments={currentTask.attachments}
                onRefresh={fetchTask}
              />
              <Separator />
              <TaskSubtaskSection
                task={currentTask}
                subtasks={currentTask.subtasks}
                permissions={permissions}
                onRefresh={fetchTask}
              />
              <Separator />
              <TaskChecklistSection
                taskId={currentTask.id}
                items={currentTask.checklists}
                permissions={permissions}
                onRefresh={fetchTask}
              />
              <Separator />
              <TaskActivitySection taskId={currentTask.id} />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
