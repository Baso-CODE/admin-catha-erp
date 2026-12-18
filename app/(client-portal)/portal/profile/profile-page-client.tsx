"use client";

import { PortalState } from "../components/portal-state";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  ClientProfile,
  clientPortalService,
} from "@/app/services/client-portal.service";
import { AccountCard } from "./components/account-card";
import { ChangePasswordForm } from "./components/change-password-form";
import { CompanyCard } from "./components/company-card";
import { ContactPersonCard } from "./components/contact-person-card";

export function ClientProfilePage() {
  const [profile, setProfile] = useState<ClientProfile | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const request = useRef(0);

  const loadProfile = useCallback(async () => {
    const current = ++request.current;
    try {
      setIsLoading(true);
      setLoadError(false);

      const response = await clientPortalService.getProfile();

      if (request.current !== current) return;

      setProfile(response.data);
    } catch (error) {
      if (request.current !== current) return;
      setLoadError(true);
      toast.error("Gagal mengambil profile.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    } finally {
      if (request.current === current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
    return () => { request.current++; };
  }, [loadProfile]);

  if (isLoading) {
    return <div className="p-3 sm:p-5 lg:p-6"><PortalState kind="loading" title="Memuat profil..." /></div>;
  }

  if (loadError || !profile) {
    return <div className="p-3 sm:p-5 lg:p-6"><PortalState kind="error" title="Profil tidak dapat dimuat" onRetry={() => void loadProfile()} /></div>;
  }

  return (
    <div className="min-w-0 space-y-5 p-3 sm:p-5 lg:p-6">
      <div>
        <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">Profile</h1>

        <p className="break-words text-sm text-muted-foreground">
          Informasi akun, contact person, perusahaan, dan keamanan akun Anda.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AccountCard profile={profile} />

        <ContactPersonCard profile={profile} />
      </div>

      <CompanyCard profile={profile} />

      <ChangePasswordForm />
    </div>
  );
}
