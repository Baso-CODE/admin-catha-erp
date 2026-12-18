"use client";

import { useQuickCreateRequest } from "@/hooks/use-quick-create-request";
import { FormDialogContent, FormDialogHeader, FormDialogBody, FormDialogFooter, FormReferenceStatus, FormLabel, FormFieldError } from "@/components/ui/form-dialog";
import { fieldAccessibility, focusFirstInvalidField } from "@/lib/form-presentation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import {
  CreateLeadPayload,
  leadService,
} from "@/app/services/crm/lead.service";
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

import { CreateLeadFormValues, createLeadSchema } from "./lead-form-schema";

interface CreateLeadModalProps {
  onSuccess?: () => void | Promise<void>;
}

export function CreateLeadModal({ onSuccess }: CreateLeadModalProps) {
  const [open, setOpen] = useState(false);
  useQuickCreateRequest("lead",setOpen);
  const formRef = useRef<HTMLFormElement>(null);
  const [referenceError,setReferenceError]=useState(false);
  const [referenceRevision,setReferenceRevision]=useState(0);
  const submitLock = useRef(false);
  const [loading, setLoading] = useState(false);
  const [loadingSales, setLoadingSales] = useState(false);
  const [salesUsers, setSalesUsers] = useState<UserOptionItem[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<CreateLeadFormValues>({
    resolver: zodResolver(createLeadSchema),
    defaultValues: {
      company: "",
      pic: "",
      phone: "",
      email: "",
      industry: "",
      address: "",
      estimatedValue: undefined,
      source: "",
      assigneeId: "",
    },
  });

  const selectedSource = useWatch({
    control,
    name: "source",
  });

  const selectedAssigneeId = useWatch({
    control,
    name: "assigneeId",
  });

  useEffect(() => {
    if (!open) return;
    let active=true;
    setReferenceError(false);
    setSalesUsers([]);

    const loadSalesUsers = async () => {
      try {
        setLoadingSales(true);

        const response = await userService.getUserOptions({
          permissions: ["crm.lead.read", "crm.lead.update"],
          limit: 100,
        });

        if (!active) return;
        if (!response.success) throw new Error("Gagal memuat pilihan Sales.");

        setSalesUsers(response.data);
      } catch (error) {
        if (!active) return;
        setReferenceError(true);
        toast.error("Gagal memuat Sales", {
          description:
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan pada server.",
        });
      } finally {
        if(active)setLoadingSales(false);
      }
    };

    void loadSalesUsers();
    return ()=>{active=false;};
  }, [open,referenceRevision]);

  const handleOpenChange = (value: boolean) => {
    setOpen(value);

    if (!value) {
      reset();
    }
  };

  const onSubmit = async (values: CreateLeadFormValues) => {
    if (submitLock.current || loadingSales || referenceError) return;
    submitLock.current=true;
    try {
      setLoading(true);

      const payload: CreateLeadPayload = {
        company: values.company.trim(),
        pic: values.pic.trim(),
        phone: values.phone.trim(),
        assigneeId: values.assigneeId,
        ...(values.email?.trim() && { email: values.email.trim() }),
        ...(values.industry?.trim() && { industry: values.industry.trim() }),
        ...(values.address?.trim() && { address: values.address.trim() }),
        ...(values.source && { source: values.source }),
        ...(values.estimatedValue !== undefined && {
          estimatedValue: values.estimatedValue,
        }),
      };

      const response = await leadService.create(payload);

      toast.success("Lead berhasil dibuat", {
        description: `${response.data.leadCode} - ${response.data.company}`,
      });

      reset();
      setOpen(false);

      await onSuccess?.();
    } catch (error) {
      toast.error("Gagal membuat lead", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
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
          Tambah Lead
        </Button>
      </DialogTrigger>

      <FormDialogContent busy={loading} className="sm:max-w-2xl">
        <FormDialogHeader>
          <DialogTitle>Tambah Lead Baru</DialogTitle>
          <DialogDescription>
            Masukkan informasi calon client dan tentukan Sales yang bertanggung
            jawab.
          </DialogDescription>
        </FormDialogHeader>

        <form ref={formRef} aria-busy={loading}
          onSubmit={handleSubmit(onSubmit,()=>{window.requestAnimationFrame(()=>focusFirstInvalidField(formRef.current));})}
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <FormDialogBody>
          <FormReferenceStatus loading={loadingSales} error={referenceError} onRetry={()=>setReferenceRevision(n=>n+1)}/>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <FormLabel htmlFor="company" required>Nama Perusahaan</FormLabel>

              <Input
                id="company" {...fieldAccessibility("company",errors.company,true)}
                placeholder="PT Catha Indonesia"
                disabled={loading}
                {...register("company")}
              />

              <FormFieldError id="company">{errors.company?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <FormLabel htmlFor="pic" required>PIC / Contact Person</FormLabel>

              <Input
                id="pic" {...fieldAccessibility("pic",errors.pic,true)}
                placeholder="Budi Santoso"
                disabled={loading}
                {...register("pic")}
              />

              <FormFieldError id="pic">{errors.pic?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <FormLabel htmlFor="phone" required>Nomor Telepon</FormLabel>

              <Input
                id="phone" {...fieldAccessibility("phone",errors.phone,true)}
                type="tel"
                placeholder="081234567890"
                disabled={loading}
                {...register("phone")}
              />

              <FormFieldError id="phone">{errors.phone?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>

              <Input
                id="email" {...fieldAccessibility("email",errors.email,false)}
                type="email"
                placeholder="client@company.com"
                disabled={loading}
                {...register("email")}
              />

              <FormFieldError id="email">{errors.email?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>

              <Input
                id="industry" {...fieldAccessibility("industry",errors.industry,false)}
                placeholder="Education"
                disabled={loading}
                {...register("industry")}
              />

              <FormFieldError id="industry">{errors.industry?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <Label htmlFor="source">Lead Source</Label>

              <Select
                value={selectedSource}
                onValueChange={(value) =>
                  setValue("source", value ?? "", {
                    shouldValidate: true,
                  })
                }>
                <SelectTrigger id="source" {...fieldAccessibility("source",errors.source,false)} className="w-full">
                  <SelectValue placeholder="Pilih sumber lead" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="Website">Website</SelectItem>
                  <SelectItem value="Referral">Referral</SelectItem>
                  <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                  <SelectItem value="Instagram">Instagram</SelectItem>
                  <SelectItem value="Facebook">Facebook</SelectItem>
                  <SelectItem value="Google Ads">Google Ads</SelectItem>
                  <SelectItem value="Event">Event</SelectItem>
                  <SelectItem value="Other">Lainnya</SelectItem>
                </SelectContent>
              </Select>

              <FormFieldError id="source">{errors.source?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <Label htmlFor="estimatedValue">Estimated Value</Label>

              <Input
                id="estimatedValue" {...fieldAccessibility("estimatedValue",errors.estimatedValue,false)}
                type="number"
                min={0}
                step={1000}
                placeholder="10000000"
                disabled={loading}
                {...register("estimatedValue", {
                  setValueAs: (value) =>
                    value === "" ? undefined : Number(value),
                })}
              />

              <FormFieldError id="estimatedValue">{errors.estimatedValue?.message}</FormFieldError>
            </div>

            <div className="space-y-2">
              <FormLabel htmlFor="assigneeId" required>Sales Assignee</FormLabel>

              <Select
                value={selectedAssigneeId}
                disabled={loading || loadingSales}
                onValueChange={(value) =>
                  setValue("assigneeId", value ?? "", {
                    shouldValidate: true,
                  })
                }>
                <SelectTrigger id="assigneeId" {...fieldAccessibility("assigneeId",errors.assigneeId,true)} className="w-full">
                  <SelectValue
                    placeholder={
                      loadingSales ? "Memuat Sales..." : "Pilih Sales"
                    }
                  />
                </SelectTrigger>

                <SelectContent>
                  {salesUsers.length > 0 ? (
                    salesUsers.map((user) => (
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

              <FormFieldError id="assigneeId">{errors.assigneeId?.message}</FormFieldError>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="address">Alamat</Label>

              <Textarea
                id="address" {...fieldAccessibility("address",errors.address,false)}
                rows={3}
                placeholder="Alamat perusahaan..."
                disabled={loading}
                {...register("address")}
              />

              <FormFieldError id="address">{errors.address?.message}</FormFieldError>
            </div>
          </div>

          </FormDialogBody>
          <FormDialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => handleOpenChange(false)}>
              Batal
            </Button>

            <Button type="submit" disabled={loading || loadingSales || referenceError}>
              {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
              {loading ? "Menyimpan..." : "Simpan Lead"}
            </Button>
          </FormDialogFooter>
        </form>
      </FormDialogContent>
    </Dialog>
  );
}
