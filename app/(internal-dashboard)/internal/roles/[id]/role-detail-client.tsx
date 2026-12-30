"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PermissionMatrix } from "./components/permission-matrix";

interface RoleDetailClientProps {
  roleId: string;
  permissions: string[];
}

export function RoleDetailClient({
  roleId,
  permissions,
}: RoleDetailClientProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
      <Button variant="ghost" size="sm" asChild className="-ml-3">
        <Link href="/internal/roles">
          <ArrowLeft className="mr-2 size-4" />
          Kembali
        </Link>
      </Button>
        <Button asChild variant="outline" size="sm"><Link href="/internal/user-guide/administration#role-list" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link></Button>
      </div>

      <PermissionMatrix roleId={roleId} permissions={permissions} />
    </div>
  );
}
