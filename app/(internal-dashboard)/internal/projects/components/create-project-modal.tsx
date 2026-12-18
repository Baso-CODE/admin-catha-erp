"use client";

import { useQuickCreateRequest } from "@/hooks/use-quick-create-request";
import { FormDialogContent, FormDialogHeader, FormDialogBody, FormDialogFooter, FormReferenceStatus, FormLabel, FormFieldError } from "@/components/ui/form-dialog";
import { fieldAccessibility, focusFirstInvalidField } from "@/lib/form-presentation";

import { AdminDatePicker } from "@/components/ui/admin-date-picker";
import { Controller as CathaDateController } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ClientItem, clientService } from "@/app/services/client.service";
import { ContractItem, contractService } from "@/app/services/contract.service";
import { ProjectStatus, projectService } from "@/app/services/project.service";
import {
  UserOptionItem,
  userService,
} from "@/app/services/userManagement.service";
import { Badge } from "@/components/ui/badge";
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
import { QuotationServiceSummary } from "../../crm/[id]/components/quotation-service-summary";

interface UserItem {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
}

interface UserListResponse {
  success: boolean;
  data: UserItem[];
}

const schema = z
  .object({
    name: z.string().min(2, "Nama project minimal 2 karakter.").max(150),
    projectType: z.string().min(2, "Project type wajib diisi.").max(100),
    description: z.string().optional(),
    clientId: z.string().min(1, "Client wajib dipilih."),
    contractId: z.string().optional(),
    projectManagerId: z.string().min(1, "Project manager wajib dipilih."),
    startDate: z.string().min(1, "Start date wajib diisi."),
    targetEndDate: z.string().min(1, "Target end date wajib diisi."),
    status: z.custom<ProjectStatus>(),
  })
  .refine(
    (values) => new Date(values.targetEndDate) > new Date(values.startDate),
    {
      message: "Target end date harus setelah start date.",
      path: ["targetEndDate"],
    },
  );

type FormValues = z.infer<typeof schema>;

interface CreateProjectModalProps {
  onSuccess?: () => void | Promise<void>;
}

export function CreateProjectModal({ onSuccess }: CreateProjectModalProps) {
  const [open, setOpen] = useState(false);
  useQuickCreateRequest("project",setOpen);
  const formRef = useRef<HTMLFormElement>(null);
  const [referenceError,setReferenceError]=useState(false);
  const [referenceRevision,setReferenceRevision]=useState(0);
  const submitLock = useRef(false);
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [projectManagers, setProjectManagers] = useState<UserOptionItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isLoadingContracts, setIsLoadingContracts] = useState(false);
  const [contractError,setContractError]=useState(false);
  const [contractRevision,setContractRevision]=useState(0);

  const {
    control: cathaDateControl,
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      projectType: "",
      description: "",
      clientId: "",
      contractId: "",
      projectManagerId: "",
      startDate: "",
      targetEndDate: "",
      status: "PLANNING",
    },
  });

  const clientId = watch("clientId");
  const contractId = watch("contractId");
  const selectedContract = contracts.find(
    (contract) => contract.id === contractId && contract.clientId === clientId,
  );
  const projectManagerId = watch("projectManagerId");
  const status = watch("status");

  useEffect(() => {
    if (!open) return;
    let active=true;
    setReferenceError(false);
    setClients([]);setProjectManagers([]);

    const loadInitialData = async () => {
      try {
        setIsLoadingData(true);

        const [clientResponse, userResponse] = await Promise.all([
          clientService.getClients({
            status: "ACTIVE",
            page: 1,
            limit: 100,
          }),
          userService.getUserOptions({
            permissions: ["project.read", "project.update"],
            limit: 100,
          }),
        ]);

        if (!active) return;
        setClients(clientResponse.data);
        setProjectManagers(userResponse.data);
      } catch (error) {
        if (!active) return;
        setReferenceError(true);
        toast.error("Gagal mengambil data project.", {
          description:
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan pada server.",
        });
      } finally {
        if(active)setIsLoadingData(false);
      }
    };

    void loadInitialData();
    return ()=>{active=false;};
  }, [open,referenceRevision]);

  useEffect(() => {
    if (!open || !clientId) {
      setContracts([]);
      setIsLoadingContracts(false);
      setContractError(false);
      return;
    }

    let active=true;
    setContracts([]);
    setContractError(false);
    const selectedClientId = clientId;

    const loadContracts = async () => {
      try {
        setIsLoadingContracts(true);

        const response = await contractService.getContracts({
          clientId: selectedClientId,
          page: 1,
          limit: 100,
        });

        if(active)setContracts(response.data);
      } catch (error) {
        if(!active)return;
        setContractError(true);
        toast.error("Gagal mengambil contract client.", {
          description:
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan pada server.",
        });
      } finally {
        if(active)setIsLoadingContracts(false);
      }
    };

    setValue("contractId", "");
    void loadContracts();
    return ()=>{active=false;};
  }, [open, clientId, setValue,contractRevision]);

  const handleOpenChange = (value: boolean) => {
    setOpen(value);

    if (!value) {
      reset();
      setContracts([]);
    }
  };

  const onSubmit = async (values: FormValues) => {
    if (submitLock.current || isLoadingData || referenceError) return;
    submitLock.current=true;
    try {
      await projectService.create({
        name: values.name.trim(),
        projectType: values.projectType.trim(),
        description: values.description?.trim() || undefined,
        clientId: values.clientId,
        contractId: values.contractId || undefined,
        projectManagerId: values.projectManagerId,
        startDate: values.startDate,
        targetEndDate: values.targetEndDate,
        status: values.status,
      });

      toast.success("Project berhasil dibuat.");

      setOpen(false);
      reset();

      await onSuccess?.();
    } catch (error) {
      toast.error("Gagal membuat project.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    } finally {
      submitLock.current=false;
    }
  };

  return (
    <Dialog open={open} onOpenChange={value=>{if(!submitLock.current&&!isSubmitting) handleOpenChange(value);}}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" />
          Tambah Project
        </Button>
      </DialogTrigger>

      <FormDialogContent busy={isSubmitting} className="sm:max-w-2xl">
        <FormDialogHeader>
          <DialogTitle>Tambah Project</DialogTitle>

          <DialogDescription>
            Buat project baru dan tentukan client, contract, serta project
            manager.
          </DialogDescription>
        </FormDialogHeader>

        <form ref={formRef} aria-busy={isSubmitting}
          onSubmit={handleSubmit(onSubmit,()=>{window.requestAnimationFrame(()=>focusFirstInvalidField(formRef.current));})}
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <FormDialogBody>
          <FormReferenceStatus loading={isLoadingData} error={referenceError} onRetry={()=>setReferenceRevision(n=>n+1)}/>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <FormLabel htmlFor="project-name" required>Nama Project</FormLabel>

              <Input
                id="project-name" {...fieldAccessibility("project-name",errors.name,true)}
                placeholder="Google Ads Q4 Campaign"
                {...register("name")}
              />

              <FormFieldError id="project-name">{errors.name?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <FormLabel htmlFor="project-type" required>Project Type</FormLabel>

              <Input
                id="project-type" {...fieldAccessibility("project-type",errors.projectType,true)}
                placeholder="Client Project"
                {...register("projectType")}
              />

              <FormFieldError id="project-type">{errors.projectType?.message}</FormFieldError>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-description">Deskripsi</Label>

            <Textarea
              id="project-description"
              rows={3}
              placeholder="Deskripsi project..."
              {...register("description")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <FormLabel htmlFor="project-client" required>Client</FormLabel>

              <Select
                value={clientId || undefined}
                onValueChange={(value) =>
                  setValue("clientId", value, {
                    shouldValidate: true,
                  })
                }
                disabled={isLoadingData}>
                <SelectTrigger className="w-full min-w-0" id="project-client" {...fieldAccessibility("project-client",errors.clientId,true)}>
                  <SelectValue placeholder="Pilih client" />
                </SelectTrigger>

                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.companyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <FormFieldError id="project-client">{errors.clientId?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <Label htmlFor="project-contract">Contract</Label>
              <FormReferenceStatus loading={isLoadingContracts} error={contractError} onRetry={()=>setContractRevision(n=>n+1)}/>

              <Select
                value={contractId || "none"}
                onValueChange={(value) =>
                  setValue("contractId", value === "none" ? "" : value)
                }
                disabled={!clientId || isLoadingContracts}>
                <SelectTrigger className="w-full min-w-0" id="project-contract">
                  <SelectValue
                    placeholder={
                      isLoadingContracts
                        ? "Memuat contract..."
                        : "Pilih contract"
                    }
                  />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="none">Tanpa Contract</SelectItem>

                  {contracts.map((contract) => (
                    <SelectItem key={contract.id} value={contract.id}>
                      {contract.contractNo} - {contract.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedContract && (
            <div className="space-y-4 rounded-xl border bg-muted/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Contracted Services</h3>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Layanan yang telah disepakati pada contract ini.
                  </p>
                </div>

                <Badge variant="outline">
                  {selectedContract.serviceItems?.length ?? 0} Services
                </Badge>
              </div>

              <QuotationServiceSummary
                items={selectedContract.serviceItems ?? []}
              />

              <div className="rounded-lg border bg-background p-3 text-xs text-muted-foreground">
                {selectedContract.status === "ACTIVE"
                  ? "Setelah project dibuat, buka tab Services dan gunakan Import from Contract untuk memilih layanan yang akan dikerjakan."
                  : "Project dapat dipersiapkan terlebih dahulu. Import layanan tersedia setelah contract berstatus Active."}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <FormLabel htmlFor="project-manager" required>Project Manager</FormLabel>

            <Select
              value={projectManagerId || undefined}
              onValueChange={(value) =>
                setValue("projectManagerId", value, {
                  shouldValidate: true,
                })
              }
              disabled={isLoadingData}>
              <SelectTrigger className="w-full min-w-0" id="project-manager" {...fieldAccessibility("project-manager",errors.projectManagerId,true)}>
                <SelectValue placeholder="Pilih project manager" />
              </SelectTrigger>

              <SelectContent>
                {projectManagers.length > 0 ? (
                  projectManagers.map((user) => (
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

            <FormFieldError id="project-manager">{errors.projectManagerId?.message}</FormFieldError>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <FormLabel htmlFor="start-date" required>Start Date</FormLabel>

              <CathaDateController control={cathaDateControl} name={"startDate"} render={({field: dateField, fieldState: dateState}) => <AdminDatePicker kind="date" id="start-date" aria-required="true" aria-describedby={errors.startDate ? "start-date-error" : undefined} name={dateField.name} value={dateField.value ?? ""} onValueChange={dateField.onChange} onBlur={dateField.onBlur} ref={dateField.ref} aria-invalid={dateState.invalid} />} />

              <FormFieldError id="start-date">{errors.startDate?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <FormLabel htmlFor="target-end-date" required>Target End Date</FormLabel>

              <CathaDateController control={cathaDateControl} name={"targetEndDate"} render={({field: dateField, fieldState: dateState}) => <AdminDatePicker kind="date" id="target-end-date" aria-required="true" aria-describedby={errors.targetEndDate ? "target-end-date-error" : undefined} name={dateField.name} value={dateField.value ?? ""} onValueChange={dateField.onChange} onBlur={dateField.onBlur} ref={dateField.ref} aria-invalid={dateState.invalid} />} />

              <FormFieldError id="target-end-date">{errors.targetEndDate?.message}</FormFieldError>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-status">Status</Label>

            <Select
              value={status}
              onValueChange={(value) =>
                setValue("status", value as ProjectStatus)
              }>
              <SelectTrigger className="w-full min-w-0" id="project-status">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="DRAFT">Draft</SelectItem>

                <SelectItem value="PLANNING">Planning</SelectItem>

                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>

                <SelectItem value="ON_HOLD">On Hold</SelectItem>
              </SelectContent>
            </Select>
          </div>

          </FormDialogBody>
          <FormDialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}>
              Batal
            </Button>

            <Button type="submit" disabled={isSubmitting || isLoadingData || referenceError}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? "Menyimpan..." : "Simpan Project"}
            </Button>
          </FormDialogFooter>
        </form>
      </FormDialogContent>
    </Dialog>
  );
}
