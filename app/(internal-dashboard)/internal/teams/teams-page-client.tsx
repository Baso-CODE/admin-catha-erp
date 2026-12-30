"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";

import { TeamTable } from "./components/team-table";

interface TeamsPageClientProps {
  permissions: string[];
}

export function TeamsPageClient({ permissions }: TeamsPageClientProps) {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-semibold tracking-tight">
          Team Management
        </h1><Button asChild variant="outline" size="sm"><Link href="/internal/user-guide/administration#team-management" prefetch={false} target="_blank" rel="noopener noreferrer">Lihat Panduan</Link></Button></div>

        <p className="text-sm text-muted-foreground">
          Kelola struktur team dan anggota untuk mendukung akses data berbasis
          TEAM.
        </p>
      </div>

      <TeamTable permissions={permissions} />
    </div>
  );
}
