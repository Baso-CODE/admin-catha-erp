"use client";

import { useQuickCreateRequest } from "@/hooks/use-quick-create-request";
import { FormDialogContent, FormDialogHeader, FormDialogBody, FormDialogFooter, FormReferenceStatus } from "@/components/ui/form-dialog";
import { focusFirstInvalidField } from "@/lib/form-presentation";

import { AdminDatePicker } from "@/components/ui/admin-date-picker";
import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { taskTemplateService, type TaskTemplate, type TemplateSummary } from "@/app/services/task-templates.service";
import { toast } from "sonner";

import { projectService } from "@/app/services/project.service";
import {
  TaskPriority,
  TaskStatus,
  taskService,
} from "@/app/services/task.service";

import {
  UserOptionItem,
  userService,
} from "@/app/services/userManagement.service";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface CreateTaskModalProps {
  onSuccess?: () => void;
}

export function CreateTaskModal({ onSuccess }: CreateTaskModalProps) {
  const [open, setOpen] = useState(false);
  useQuickCreateRequest("task",setOpen);
  const formRef = useRef<HTMLFormElement>(null);
  const [referenceError,setReferenceError]=useState(false);
  const [referenceRevision,setReferenceRevision]=useState(0);
  const [optionsLoading,setOptionsLoading]=useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [projects, setProjects] = useState<any[]>([]);
  const [users, setUsers] = useState<UserOptionItem[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [dueDate, setDueDate] = useState("");

  const [submitted, setSubmitted] = useState(false);
  const [templates,setTemplates]=useState<TemplateSummary[]>([]);
  const [template,setTemplate]=useState<TaskTemplate|null>(null);
  const [templateLoading,setTemplateLoading]=useState(false);
  const [templateError,setTemplateError]=useState("");
  const templateSeq=useRef(0),templateLock=useRef(false);
  const submitLock=useRef(false);
  useEffect(()=>{
    if(!open)return;
    let active=true;setTemplates([]);setTemplateError("");
    taskTemplateService.list().then(result=>{if(active)setTemplates(result.templates.filter(t=>!t.archivedAt));}).catch(e=>{if(active)setTemplateError(e instanceof Error?e.message:"Gagal memuat templates.");});
    return()=>{active=false;templateSeq.current++;templateLock.current=false;};
  },[open]);
  async function selectTemplate(id:string){
    if(templateLock.current||submitLock.current)return;
    if(!id){setTemplate(null);setTemplateError("");return;}
    const n=++templateSeq.current;templateLock.current=true;setTemplateLoading(true);setTemplateError("");setTemplate(null);
    try{const next=await taskTemplateService.get(id);if(n!==templateSeq.current)return;if(next.archivedAt)throw Error("Template sudah diarsipkan.");setTemplate(next);setTitle(next.config.title);setDescription(next.config.description);setPriority(next.config.priority);setStatus("TODO");}
    catch(e){if(n===templateSeq.current)setTemplateError(e instanceof Error?e.message:"Gagal memuat template.");}
    finally{if(n===templateSeq.current){templateLock.current=false;setTemplateLoading(false);}}
  }

  const titleError = submitted
    ? title.trim().length < 2
      ? "Judul task minimal 2 karakter."
      : title.trim().length > 200
        ? "Judul task maksimal 200 karakter."
        : undefined
    : undefined;

  const projectError =
    submitted && !projectId ? "Project wajib dipilih." : undefined;

  useEffect(() => {
    if (!open) return;
    let active=true;
    setReferenceError(false);
    setProjects([]);setUsers([]);

    const fetchOptions = async () => {
      try {
        setOptionsLoading(true);
        const [projectResponse, userResponse] = await Promise.all([
          projectService.getAll({
            page: 1,
            limit: 100,
          }),
          userService.getUserOptions({
            permissions: ["task.read", "task.update"],
            limit: 100,
          }),
        ]);

        if (!active) return;
        setProjects(projectResponse.data);
        setUsers(userResponse.data);
      } catch (error) {
        if (!active) return;
        setReferenceError(true);
        console.error("Gagal mengambil option task:", error);
        toast.error("Gagal memuat option task");
      } finally {if(active)setOptionsLoading(false);}
    };

    void fetchOptions();
    return ()=>{active=false;};
  }, [open,referenceRevision]);

  const resetForm = () => {
    templateSeq.current++;templateLock.current=false;setTemplate(null);setTemplateLoading(false);setTemplateError("");
    setTitle("");
    setDescription("");
    setProjectId("");
    setAssigneeId("");
    setPriority("MEDIUM");
    setStatus("TODO");
    setDueDate("");
    setSubmitted(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isSubmitting || submitLock.current || templateLock.current || optionsLoading || referenceError) return;

    setSubmitted(true);

    const normalizedTitle = title.trim();

    if (
      normalizedTitle.length < 2 ||
      normalizedTitle.length > 200 ||
      !projectId
    ) {
      toast.error("Lengkapi field yang wajib diisi.");
      window.requestAnimationFrame(()=>focusFirstInvalidField(formRef.current));
      return;
    }

    try {
      submitLock.current=true;
      setIsSubmitting(true);

      await taskService.createTask({
        ...(template?{templateId:template.id,templateVersion:template.updatedAt}:{}),
        title: normalizedTitle,
        description: description.trim() || undefined,
        projectId,
        assigneeId: assigneeId || undefined,
        priority,
        status,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      });

      toast.success("Task berhasil dibuat");

      resetForm();
      setOpen(false);
    } catch (error) {
      toast.error("Gagal membuat task", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });

      return;
    } finally {
      submitLock.current=false;
      setIsSubmitting(false);
    }

    await onSuccess?.();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (isSubmitting || submitLock.current || templateLock.current) return;

        setOpen(value);

        if (!value) {
          resetForm();
        }
      }}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 size-4" />
          Tambah Task
        </Button>
      </DialogTrigger>

      <FormDialogContent busy={isSubmitting||templateLoading} className="sm:max-w-xl">
        <FormDialogHeader>
          <DialogTitle>Tambah Task</DialogTitle>
          <DialogDescription className="text-xs">
            Isi informasi pekerjaan dan pilih project yang sesuai.
          </DialogDescription>
        </FormDialogHeader>

        <form
          ref={formRef}
          aria-busy={isSubmitting||templateLoading}
          noValidate
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <FormDialogBody className="space-y-4">
          <FormReferenceStatus loading={optionsLoading} error={referenceError} onRetry={()=>setReferenceRevision(n=>n+1)}/>
            <section className="space-y-2 rounded-lg border bg-muted/20 p-3 text-sm">
              <Label htmlFor="task-template">Template (opsional)</Label>
              <select id="task-template" className="w-full rounded-md border bg-background px-3 py-2" value={template?.id??""} disabled={isSubmitting||templateLoading} onChange={e=>void selectTemplate(e.target.value)}>
                <option value="">Tanpa template</option>{templates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              {templateLoading&&<p role="status">Memuat template...</p>}
              {templateError&&<p role="alert" className="text-destructive">{templateError}</p>}
              {template&&<p className="break-words text-xs text-muted-foreground">{template.config.checklist.length} checklist · {template.config.customValues.length} custom defaults · {template.config.referenceUrls.length} references{template.config.briefDocument?" · Rich brief":""}. Judul, deskripsi dan priority dapat disesuaikan. Pilih project dan assignee secara manual.</p>}
              <p className="text-xs text-muted-foreground">Menghapus pilihan template mempertahankan isian form, tetapi tidak menyalin brief, checklist, referensi atau defaults.</p>
            </section>
            <div className="min-w-0 space-y-2">
              <Label htmlFor="title">
                Judul Task <span className="text-destructive">*</span>
              </Label>

              <Input
                id="title"
                value={title}
                maxLength={200}
                disabled={isSubmitting||templateLoading}
                aria-required="true"
                aria-invalid={!!titleError}
                aria-describedby={titleError ? "task-title-error" : undefined}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Contoh: Setup Meta Ads"
              />

              {titleError && (
                <p
                  id="task-title-error"
                  role="alert"
                  className="text-xs text-destructive">
                  {titleError}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Deskripsi</Label>

              <Textarea
                id="description"
                value={description}
                rows={5}
                disabled={isSubmitting||templateLoading}
                className="h-32 max-h-48 resize-y overflow-y-auto [field-sizing:fixed]"
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Deskripsi task..."
              />
            </div>

            <div className="min-w-0 space-y-2">
              <Label htmlFor="task-project">
                Project <span className="text-destructive">*</span>
              </Label>

              <Select
                value={projectId}
                onValueChange={setProjectId}
                disabled={isSubmitting||templateLoading||optionsLoading||referenceError}>
                <SelectTrigger
                  id="task-project"
                  className="w-full min-w-0 [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:truncate"
                  aria-required="true"
                  aria-invalid={!!projectError}
                  aria-describedby={
                    projectError ? "task-project-error" : undefined
                  }>
                  <SelectValue placeholder="Pilih project" />
                </SelectTrigger>

                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {projectError && (
                <p
                  id="task-project-error"
                  role="alert"
                  className="text-xs text-destructive">
                  {projectError}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="task-assignee">Assignee</Label>

              <Select
                value={assigneeId}
                onValueChange={setAssigneeId}
                disabled={isSubmitting||templateLoading||optionsLoading||referenceError}>
                <SelectTrigger
                  id="task-assignee"
                  className="w-full min-w-0 [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:truncate">
                  <SelectValue placeholder="Pilih assignee" />
                </SelectTrigger>

                <SelectContent>
                  {users.length > 0 ? (
                    users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name} - {user.email}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="__empty" disabled>
                      Tidak ada user yang eligible
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="task-priority">Priority</Label>

                <Select
                  value={priority}
                  onValueChange={(value) => setPriority(value as TaskPriority)}
                  disabled={isSubmitting||templateLoading}>
                  <SelectTrigger
                    id="task-priority"
                    className="w-full min-w-0 [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:truncate">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="task-status">Status</Label>

                <Select
                  value={status}
                  onValueChange={(value) => setStatus(value as TaskStatus)}
                  disabled={isSubmitting||templateLoading}>
                  <SelectTrigger
                    id="task-status"
                    className="w-full min-w-0 [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:truncate">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="TODO">Todo</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="REVIEW">Review</SelectItem>
                    <SelectItem value="BLOCKED">Blocked</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dueDate">Due Date</Label>

              <AdminDatePicker kind="date" id="dueDate" disabled={isSubmitting||templateLoading} value={dueDate} onValueChange={cathaDateValue => setDueDate(cathaDateValue)} />
            </div>
          </FormDialogBody>

          <FormDialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting||templateLoading}
              onClick={() => {
                resetForm();
                setOpen(false);
              }}>
              Batal
            </Button>

            <Button type="submit" disabled={isSubmitting||templateLoading||optionsLoading||referenceError}>
              {isSubmitting ? "Menyimpan..." : "Simpan Task"}
            </Button>
          </FormDialogFooter>
        </form>
      </FormDialogContent>
    </Dialog>
  );
}
