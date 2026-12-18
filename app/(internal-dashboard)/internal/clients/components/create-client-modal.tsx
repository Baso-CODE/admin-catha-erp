"use client";

import { useQuickCreateRequest } from "@/hooks/use-quick-create-request";
import { FormDialogContent, FormDialogHeader, FormDialogBody, FormDialogFooter, FormReferenceStatus, FormLabel, FormFieldError } from "@/components/ui/form-dialog";
import { fieldAccessibility, focusFirstInvalidField } from "@/lib/form-presentation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

import {
  CreateClientPayload,
  clientService,
} from "@/app/services/client.service";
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
import { ClientServiceChecklist } from "./client-service-checklist";

const createClientSchema = z.object({
  companyName: z.string().trim().min(2, {
    message: "Nama perusahaan minimal 2 karakter.",
  }),
  industry: z.string().trim().optional(),
  businessType: z.string().trim().optional(),
  website: z
    .string()
    .trim()
    .refine((value) => !value || z.string().url().safeParse(value).success, {
      message: "Website harus berupa URL yang valid.",
    })
    .optional(),
  address: z.string().trim().optional(),
  serviceIds: z.array(z.string()).max(19),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  accountManagerId: z.string().min(1, {
    message: "Account Manager wajib dipilih.",
  }),
});

type CreateClientFormValues = z.infer<typeof createClientSchema>;

interface CreateClientModalProps {
  onSuccess?: () => void | Promise<void>;
}

export function CreateClientModal({ onSuccess }: CreateClientModalProps) {
  const [open, setOpen] = useState(false);
  useQuickCreateRequest("client",setOpen);
  const formRef = useRef<HTMLFormElement>(null);
  const [referenceError,setReferenceError]=useState(false);
  const [referenceRevision,setReferenceRevision]=useState(0);
  const submitLock = useRef(false);
  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [accountManagers, setAccountManagers] = useState<UserOptionItem[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<CreateClientFormValues>({
    resolver: zodResolver(createClientSchema),
    defaultValues: {
      companyName: "",
      industry: "",
      businessType: "",
      website: "",
      address: "",
      status: "ACTIVE",
      accountManagerId: "",
      serviceIds: [],
    },
  });

  const serviceIds = useWatch({ control, name: "serviceIds" });

  const status = useWatch({
    control,
    name: "status",
  });

  const accountManagerId = useWatch({
    control,
    name: "accountManagerId",
  });

  useEffect(() => {
    if (!open) return;
    let active=true;
    setReferenceError(false);
    setAccountManagers([]);

    async function loadAccountManagers() {
      try {
        setLoadingUsers(true);

        const response = await userService.getUserOptions({
          permissions: ["client.read", "client.update"],
          limit: 100,
        });

        if (!active) return;
        if (!response.success) throw new Error("Gagal memuat pilihan Account Manager.");
        if (response.success) {
          setAccountManagers(response.data);
        }
      } catch (error) {
        if (!active) return;
        setReferenceError(true);
        toast.error("Gagal memuat Account Manager", {
          description:
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan pada server.",
        });
      } finally {
        if(active)setLoadingUsers(false);
      }
    }

    void loadAccountManagers();
    return ()=>{active=false;};
  }, [open,referenceRevision]);

  const handleOpenChange = (value: boolean) => {
    setOpen(value);

    if (!value) {
      reset({
        companyName: "",
        industry: "",
        businessType: "",
        website: "",
        address: "",
        status: "ACTIVE",
        accountManagerId: "",
        serviceIds: [],
      });
    }
  };

  const onSubmit = async (values: CreateClientFormValues) => {
    if (submitLock.current || loadingUsers || referenceError) return;
    submitLock.current=true;
    try {
      setLoading(true);

      const payload: CreateClientPayload = {
        companyName: values.companyName.trim(),
        industry: values.industry?.trim() || undefined,
        businessType: values.businessType?.trim() || undefined,
        website: values.website?.trim() || undefined,
        address: values.address?.trim() || undefined,
        status: values.status,
        accountManagerId: values.accountManagerId,
        serviceIds: values.serviceIds,
      };

      const response = await clientService.createClient(payload);

      if (response.success) {
        toast.success("Client berhasil dibuat", {
          description: "Data client baru berhasil ditambahkan.",
        });

        handleOpenChange(false);
        await onSuccess?.();
      }
    } catch (error) {
      toast.error("Gagal membuat client", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat membuat client.",
      });
    } finally {
      submitLock.current=false;
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={value=>{if(!submitLock.current&&!loading) handleOpenChange(value);}}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="size-4" />
          Tambah Client
        </Button>
      </DialogTrigger>

      <FormDialogContent busy={loading} className="sm:max-w-xl">
        <FormDialogHeader>
          <DialogTitle>Tambah Client</DialogTitle>

          <DialogDescription>
            Tambahkan data perusahaan dan tentukan Account Manager yang
            bertanggung jawab.
          </DialogDescription>
        </FormDialogHeader>

        <form ref={formRef} aria-busy={loading}
          onSubmit={handleSubmit(onSubmit,()=>{window.requestAnimationFrame(()=>focusFirstInvalidField(formRef.current));})}
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <FormDialogBody>
          <FormReferenceStatus loading={loadingUsers} error={referenceError} onRetry={()=>setReferenceRevision(n=>n+1)}/>
          <div className="space-y-2">
            <FormLabel htmlFor="companyName" required>Nama Perusahaan</FormLabel>

            <Input
              id="companyName" {...fieldAccessibility("companyName",errors.companyName,true)}
              placeholder="PT Contoh Indonesia"
              disabled={loading}
              {...register("companyName")}
            />

            <FormFieldError id="companyName">{errors.companyName?.message}</FormFieldError>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>

              <Input
                id="industry"
                placeholder="Technology"
                disabled={loading}
                {...register("industry")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="businessType">Business Type</Label>

              <Input
                id="businessType"
                placeholder="B2B"
                disabled={loading}
                {...register("businessType")}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="website">Website</Label>

            <Input
              id="website" {...fieldAccessibility("website",errors.website,false)}
              placeholder="https://company.com"
              disabled={loading}
              {...register("website")}
            />

            <FormFieldError id="website">{errors.website?.message}</FormFieldError>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Alamat</Label>

            <Textarea
              id="address"
              placeholder="Alamat perusahaan"
              disabled={loading}
              {...register("address")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="client-status">Status</Label>

              <Select
                value={status}
                disabled={loading}
                onValueChange={(value) =>
                  setValue("status", value as "ACTIVE" | "INACTIVE", {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }>
                <SelectTrigger id="client-status" className="w-full">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>

                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <FormLabel htmlFor="client-account-manager" required>Account Manager</FormLabel>

              <Select
                value={accountManagerId || undefined}
                disabled={loading || loadingUsers}
                onValueChange={(value) =>
                  setValue("accountManagerId", value, {
                    shouldValidate: true,
                    shouldDirty: true,
                    shouldTouch: true,
                  })
                }>
                <SelectTrigger id="client-account-manager" {...fieldAccessibility("client-account-manager",errors.accountManagerId,true)} className="w-full">
                  <SelectValue
                    placeholder={
                      loadingUsers ? "Memuat..." : "Pilih Account Manager"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {accountManagers.length > 0 ? (
                    accountManagers.map((manager) => (
                      <SelectItem key={manager.id} value={manager.id}>
                        {manager.name} - {manager.email}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="__empty" disabled>
                      Tidak ada user yang eligible
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>

              <FormFieldError id="client-account-manager">{errors.accountManagerId?.message}</FormFieldError>

              {!loadingUsers && !referenceError && accountManagers.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Belum ada user yang memiliki akses sebagai Account Manager.
                </p>
              )}
            </div>
          </div>

          <ClientServiceChecklist
            value={serviceIds ?? []}
            disabled={loading}
            onChange={(ids) => setValue("serviceIds", ids, { shouldDirty: true, shouldValidate: true })}
          />
          <FormFieldError id="client-services">{errors.serviceIds ? "Pilihan layanan tidak valid." : undefined}</FormFieldError>

          </FormDialogBody>
          <FormDialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => handleOpenChange(false)}>
              Batal
            </Button>

            <Button type="submit" disabled={loading || loadingUsers || referenceError}>
              {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
              {loading ? "Menyimpan..." : "Simpan Client"}
            </Button>
          </FormDialogFooter>
        </form>
      </FormDialogContent>
    </Dialog>
  );
}
