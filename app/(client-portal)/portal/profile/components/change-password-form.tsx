"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

import { clientPortalService } from "@/app/services/client-portal.service";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, {
      message: "Password saat ini wajib diisi.",
    }),
    newPassword: z.string().min(8, {
      message: "Password baru minimal 8 karakter.",
    }),
    confirmPassword: z.string().min(1, {
      message: "Konfirmasi password wajib diisi.",
    }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password tidak sesuai.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Password baru tidak boleh sama dengan password saat ini.",
    path: ["newPassword"],
  });

type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export function ChangePasswordForm() {
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    try {
      setLoading(true);

      const response = await clientPortalService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });

      if (response.success) {
        toast.success("Password berhasil diperbarui", {
          description: "Gunakan password baru untuk login berikutnya.",
        });

        reset();
      }
    } catch (error) {
      toast.error("Gagal memperbarui password", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat memperbarui password.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
            <LockKeyhole className="size-5" />
          </div>

          <div>
            <CardTitle>Ubah Password</CardTitle>
            <CardDescription>
              Perbarui password akun Client Portal Anda.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="currentPassword">Password Saat Ini</Label>

            <PasswordInput
              id="currentPassword"
              passwordLabel="password saat ini"
              autoComplete="current-password"
              disabled={loading}
              {...register("currentPassword")}
            />

            {errors.currentPassword && (
              <p className="text-xs text-destructive">
                {errors.currentPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="newPassword">Password Baru</Label>

            <PasswordInput
              id="newPassword"
              passwordLabel="password baru"
              autoComplete="new-password"
              disabled={loading}
              {...register("newPassword")}
            />

            {errors.newPassword && (
              <p className="text-xs text-destructive">
                {errors.newPassword.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Konfirmasi Password Baru</Label>

            <PasswordInput
              id="confirmPassword"
              passwordLabel="konfirmasi password"
              autoComplete="new-password"
              disabled={loading}
              {...register("confirmPassword")}
            />

            {errors.confirmPassword && (
              <p className="text-xs text-destructive">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
              Ubah Password
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
