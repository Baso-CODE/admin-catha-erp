"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { GuideSummary } from "@/lib/user-guide";
import { searchGuides } from "@/lib/user-guide-search";
import { ArrowRight, FileText, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function GuideIndex({ guides }: { guides: GuideSummary[] }) {
  const [query, setQuery] = useState("");
  const visible = searchGuides(guides, query);
  return (
    <div className="mx-auto w-full min-w-0  space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Panduan Pengguna
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          Pelajari cara menjalankan pekerjaan di Catha ERP, dari awal hingga
          selesai.
        </p>
      </header>
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <label
          htmlFor="guide-search"
          className="mb-2 block text-sm font-medium">
          Cari panduan
        </label>
        <div className="relative flex items-center gap-2">
          <Search
            className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="guide-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={200}
            placeholder="Contoh: quotation, tanda tangan, PDF"
            className="h-11 pl-9"
          />
          {query && (
            <Button variant="ghost" type="button" onClick={() => setQuery("")}>
              Reset
            </Button>
          )}
        </div>
        <p
          className="mt-3 text-xs text-muted-foreground"
          role="status"
          aria-live="polite">
          {visible.length} panduan ditemukan
        </p>
      </div>
      {visible.length ? (
        <section
          aria-label="Panduan yang tersedia"
          className="grid min-w-0 gap-4 md:grid-cols-2">
          {visible.map((guide) => (
            <Link
              key={guide.slug}
              href={`/internal/user-guide/${guide.slug}`}
              prefetch={false}
              className="group flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/15 text-brand-ink">
                  <FileText className="size-5" aria-hidden="true" />
                </span>
                <span className="text-xs text-muted-foreground">
                  {guide.readingMinutes} menit baca
                </span>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  {guide.category}
                </p>
                <h2 className="text-lg font-semibold tracking-tight">
                  {guide.title}
                </h2>
                <p className="text-sm leading-6 text-muted-foreground">
                  {guide.description}
                </p>
              </div>
              <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-brand-ink">
                Baca panduan{" "}
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </section>
      ) : (
        <div className="rounded-xl border border-dashed bg-card p-8 text-center">
          <p className="font-medium">
            {guides.length
              ? "Tidak ada panduan yang cocok"
              : "Belum ada panduan untuk akses Anda"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {guides.length
              ? "Coba kata kunci lain atau reset pencarian."
              : "Panduan tambahan akan tersedia sesuai modul dan hak akses Anda."}
          </p>
        </div>
      )}
    </div>
  );
}
