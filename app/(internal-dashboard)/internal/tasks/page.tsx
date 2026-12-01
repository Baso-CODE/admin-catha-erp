import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { TasksClient } from "./tasks-client";

export const metadata: Metadata = {
  title: "Task Management",
  description: "Agency task workspace and workflow management.",
};

export default async function TasksPage() {
  const user = await requireInternalUser();
  if (!user.permissions.includes("task.read")) redirect("/internal");

  return (
    <Suspense
      fallback={
        <div role="status" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Memuat Task Workspace...
          </p>
          <div className="h-12 animate-pulse rounded-lg bg-muted" />
          <div className="h-80 animate-pulse rounded-lg bg-muted" />
        </div>
      }>
      <TasksClient permissions={user.permissions} userId={user.id} />
    </Suspense>
  );
}
