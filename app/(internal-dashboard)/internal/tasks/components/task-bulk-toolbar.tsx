"use client";

import { AdminDatePicker } from "@/components/ui/admin-date-picker";
import { useState } from "react";
import { ListChecks, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { TaskItem, TaskStatus, TaskPriority } from "@/app/services/task.service";
import type { BulkTaskAction } from "@/app/services/task-bulk.service";
import type { TaskAssigneeOption } from "./task-inline-assignee";
import { TASK_STATUS_META, TASK_PRIORITY_META } from "./task-property-badge";

type ActionName = BulkTaskAction["action"];
interface Props {
  selected: TaskItem[];
  assignees: TaskAssigneeOption[];
  canUpdate: boolean;
  canAssign: boolean;
  canDelete: boolean;
  disabled: boolean;
  onClear: () => void;
  onExecute: (tasks: TaskItem[], action: BulkTaskAction) => Promise<void>;
}
export function TaskBulkToolbar({ selected, assignees, canUpdate, canAssign, canDelete, disabled, onClear, onExecute }: Props) {
  const [action, setAction] = useState<ActionName | "">("");
  const [value, setValue] = useState("");
  const [clearDeadline, setClearDeadline] = useState(false);
  const [confirm, setConfirm] = useState<{ tasks: TaskItem[]; action: BulkTaskAction; description: string } | null>(null);
  const actions: { id: ActionName; label: string; allowed: boolean }[] = [
    { id: "status", label: "Ubah status", allowed: canUpdate },
    { id: "priority", label: "Ubah priority", allowed: canUpdate },
    { id: "assignee", label: "Ubah assignee tunggal", allowed: canAssign },
    { id: "deadline", label: "Ubah deadline", allowed: canUpdate },
    { id: "delete", label: "Hapus task", allowed: canDelete },
  ];
  const actionAllowed = actions.some((item) => item.id === action && item.allowed);
  const valid = actionAllowed && (action === "delete" || (action === "deadline" ? clearDeadline || /^\d{4}-\d{2}-\d{2}$/.test(value) : Boolean(value)));
  const currentSnapshot = JSON.stringify(selected.map((t) => [t.id, t.updatedAt]));
  const confirmSnapshot = confirm ? JSON.stringify(confirm.tasks.map((t) => [t.id, t.updatedAt])) : "";
  const confirmedAllowed = !!confirm && actions.some((item) => item.id === confirm.action.action && item.allowed);

  function prepare() {
    if (disabled || !valid || !selected.length) return;
    let payload: BulkTaskAction;
    let description: string;
    switch (action) {
      case "status":
        if (!Object.prototype.hasOwnProperty.call(TASK_STATUS_META, value)) return;
        payload = { action, value: value as TaskStatus };
        description = `Status menjadi ${TASK_STATUS_META[payload.value].label}.`; break;
      case "priority":
        if (!Object.prototype.hasOwnProperty.call(TASK_PRIORITY_META, value)) return;
        payload = { action, value: value as TaskPriority };
        description = `Priority menjadi ${TASK_PRIORITY_META[payload.value].label}.`; break;
      case "assignee":
        if (value !== "__unassigned" && !assignees.some((option) => option.value === value)) return;
        payload = { action, value: value === "__unassigned" ? null : value };
        description = payload.value === null ? "Assignee tunggal akan dihapus. Task dengan beberapa assignee harus diedit satu per satu." : `Assignee menjadi ${assignees.find((option) => option.value === value)?.label}.`; break;
      case "deadline":
        payload = { action, value: clearDeadline ? null : value };
        description = clearDeadline ? "Deadline akan dihapus." : `Deadline menjadi ${value}.`; break;
      case "delete":
        payload = { action };
        description = "Task akan dihapus secara permanen. Task yang masih memiliki subtask akan ditolak oleh server saat diproses."; break;
      default: return;
    }
    setConfirm({ tasks: [...selected], action: payload, description });
  }
  return (
    <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium"><ListChecks className="size-4" aria-hidden="true" /> {selected.length} task dipilih <span className="text-xs font-normal text-muted-foreground">· halaman ini</span></p>
        <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onClear}><X className="size-4" aria-hidden="true" /> Clear</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={action || undefined} disabled={disabled} onValueChange={(next) => { setAction(next as ActionName); setValue(""); setClearDeadline(false); }}>
          <SelectTrigger aria-label="Pilih bulk action" className="w-full sm:w-44"><SelectValue placeholder="Pilih aksi" /></SelectTrigger>
          <SelectContent>{actions.filter((item) => item.allowed).map((item) => <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>)}</SelectContent>
        </Select>
        {(action === "status" || action === "priority" || action === "assignee") && (
          <Select key={action} value={value || undefined} disabled={disabled} onValueChange={setValue}>
            <SelectTrigger aria-label="Nilai bulk action" className="w-full sm:w-52"><SelectValue placeholder="Pilih nilai" /></SelectTrigger>
            <SelectContent>
              {action === "status" && Object.entries(TASK_STATUS_META).map(([id, meta]) => <SelectItem key={id} value={id}>{meta.label}</SelectItem>)}
              {action === "priority" && Object.entries(TASK_PRIORITY_META).map(([id, meta]) => <SelectItem key={id} value={id}>{meta.label}</SelectItem>)}
              {action === "assignee" && <><SelectItem value="__unassigned">Unassigned</SelectItem>{assignees.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</>}
            </SelectContent>
          </Select>
        )}
        {action === "deadline" && <>
          <AdminDatePicker kind="date" aria-label="Deadline baru" className="w-full sm:w-44" disabled={disabled || clearDeadline} value={value} onValueChange={cathaDateValue => setValue(cathaDateValue)} />
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={clearDeadline} onChange={(event) => setClearDeadline(event.target.checked)} disabled={disabled} /> Hapus deadline</label>
        </>}
        <Button type="button" variant={action === "delete" ? "destructive" : "default"} size="sm" disabled={disabled || !valid} onClick={prepare}>
          {action === "delete" && <Trash2 className="size-4" aria-hidden="true" />} {action === "delete" ? "Hapus" : "Apply"}
        </Button>
      </div>
      <AlertDialog open={!!confirm} onOpenChange={(open) => { if (!open) setConfirm(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.action.action === "delete" ? "Hapus" : "Perbarui"} {confirm?.tasks.length ?? 0} task?</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.description} Setiap task diproses terpisah; sebagian dapat gagal. Periksa pilihan sebelum melanjutkan.</AlertDialogDescription>
          </AlertDialogHeader>
          <ul aria-label="Task yang dipilih" className="max-h-44 space-y-1 overflow-y-auto rounded-md border p-3 text-xs">
            {confirm?.tasks.map((task) => <li key={task.id} className="break-words">{task.taskCode} · {task.title}</li>)}
          </ul>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction variant={confirm?.action.action === "delete" ? "destructive" : "default"} disabled={disabled || !confirmedAllowed || currentSnapshot !== confirmSnapshot} onClick={() => {
              if (!confirm || disabled || !confirmedAllowed || currentSnapshot !== confirmSnapshot) return;
              const request = confirm; setConfirm(null); void onExecute(request.tasks, request.action);
            }}>Konfirmasi</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
