import { SessionRestore } from "@/components/session-restore";

export default async function SessionRestorePage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; entry?: string | string[] }> }) {
  const { next, entry } = await searchParams;
  return <SessionRestore next={typeof next === "string" ? next : undefined} entry={entry === "1"} />;
}
