"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { taskService } from "@/app/services/task.service";
import { createVisibleReadScheduler, isCurrentTaskRead, TaskReadAttemptGate, type TaskReadCandidate } from "@/lib/task-notification-read-contract";
import { publishTaskReadCommitted, scheduleTaskReadReconciliation, taskReadSession } from "@/lib/task-notification-read-events";

interface ReadOptions {
  open: boolean;
  ready: boolean;
  activeTaskId: string;
  candidate: TaskReadCandidate | null;
  openRef: RefObject<boolean>;
  requestVersion: RefObject<number>;
  detailRef: RefObject<HTMLDivElement | null>;
}

function detailIsVisible(body: HTMLDivElement | null): boolean {
  if (document.visibilityState !== "visible" || !body?.isConnected || !body.getClientRects().length) return false;
  const dialog = body.closest('[data-catha-task-detail][data-state="open"]');
  if (!dialog || body.closest('[aria-hidden="true"]')) return false;
  const dialogs = document.querySelectorAll('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]');
  return dialogs.length > 0 && dialogs[dialogs.length - 1] === dialog;
}

export function useTaskNotificationRead({ open, ready, activeTaskId, candidate, openRef, requestVersion, detailRef }: ReadOptions) {
  const mounted = useRef(false);
  const gate = useRef(new TaskReadAttemptGate());
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [failedVersion, setFailedVersion] = useState<number | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; scheduleTaskReadReconciliation(); };
  }, []);
  useEffect(() => {
    if (!open) scheduleTaskReadReconciliation();
  }, [open]);

  useEffect(() => {
    if (!open || !ready || !candidate || busy) return;
    const key = `${candidate.requestVersion}:${retry}`;
    const current = () => mounted.current && isCurrentTaskRead(candidate, {
      open: openRef.current, ready, activeTaskId,
      requestVersion: requestVersion.current, session: taskReadSession(),
    });
    const visible = () => current() && detailIsVisible(detailRef.current);
    const scheduler = createVisibleReadScheduler({
      canStart: () => visible() && gate.current.canBegin(key),
      requestFrame: callback => window.requestAnimationFrame(callback),
      cancelFrame: id => window.cancelAnimationFrame(id),
      // Two frames have elapsed since committed content; the scheduler
      // rechecks active task, session, dialog and tab at send.
      start: () => {
        if (!gate.current.begin(key)) return;
        setBusy(true);
        setFailedVersion(null);
        // Exact IDs only. Once sent, do not abort/replay a valid write merely
        // because the user closes the already-visible detail.
        void taskService.markNotificationSnapshotRead(candidate.taskId, candidate.notificationIds)
          .then(() => publishTaskReadCommitted(candidate.session))
          .catch(() => { if (current()) setFailedVersion(candidate.requestVersion); })
          .finally(() => {
            gate.current.finish(key);
            if (mounted.current) setBusy(false);
          });
      },
    });
    const { schedule, cancel } = scheduler;
    const onVisibility = () => {
      if (document.visibilityState === "visible") schedule();
      else cancel();
    };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("focusin", schedule);
    window.addEventListener("focus", schedule);
    schedule();
    return () => {
      scheduler.dispose();
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("focusin", schedule);
      window.removeEventListener("focus", schedule);
    };
  }, [open, ready, candidate, busy, retry, activeTaskId, openRef, requestVersion, detailRef]);

  const failed = candidate !== null && failedVersion === candidate.requestVersion;
  return { failed, busy, retryRead: () => { if (failed && !busy) setRetry(n => n + 1); } };
}
