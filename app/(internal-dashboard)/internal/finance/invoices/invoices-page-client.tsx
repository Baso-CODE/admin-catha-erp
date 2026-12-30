"use client";

import { Plus, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  Invoice,
  InvoiceStatus,
  invoiceService,
} from "@/app/services/invoice.service";
import { PermissionGuard } from "@/components/shared/permission-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InvoiceTable } from "./components/invoice-table";

interface InvoicesPageClientProps {
  permissions: string[];
}

export default function InvoicesPageClient({
  permissions,
}: InvoicesPageClientProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const request = useRef(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [status, setStatus] = useState<InvoiceStatus | "ALL">("ALL");

  const [page, setPage] = useState(1);

  const [meta, setMeta] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);

    return () => clearTimeout(timeout);
  }, [search]);

  const loadInvoices = useCallback(async () => {
    const revision = ++request.current;
    try {
      setLoading(true);
      setLoadError(false);

      const response = await invoiceService.getAll({
        search: debouncedSearch || undefined,
        status: status === "ALL" ? undefined : status,
        page,
        limit: 10,
      });

      if (revision !== request.current) return;
      if (response.success) {
        setInvoices(response.data);
        setMeta(response.meta);
      } else {
        setLoadError(true);
      }
    } catch (error) {
      if (revision !== request.current) return;
      setLoadError(true);
      toast.error("Gagal memuat invoice", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    } finally {
      if (revision === request.current) setLoading(false);
    }
  }, [debouncedSearch, status, page]);

  useEffect(() => {
    void loadInvoices();
    return () => { request.current += 1; };
  }, [loadInvoices, refreshKey]);

  const refreshList = useCallback(async () => {
    setRefreshKey(value => value + 1);
  }, []);

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Invoice Management</h1>

          <p className="text-sm text-muted-foreground">
            Kelola invoice, status pembayaran, dan outstanding client.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permissions.includes("invoice.read") && <Button asChild variant="outline"><Link href="/internal/user-guide/finance-billing#invoice-list" prefetch={false}>Lihat Panduan</Link></Button>}
        <PermissionGuard permissions={permissions} required="invoice.create">
          <Button asChild>
            <Link href="/internal/finance/invoices/new">
              <Plus className="size-4" />
              Buat Invoice
            </Link>
          </Button>
        </PermissionGuard>
        </div>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border bg-card p-3 sm:p-4">
        <Input
          aria-label="Cari invoice" placeholder="Cari invoice, client, project..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="min-w-0 flex-1 basis-48 sm:max-w-sm"
        />

        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value as InvoiceStatus | "ALL");
            setPage(1);
          }}>
          <SelectTrigger aria-label="Filter status invoice" className="w-full min-w-0 sm:w-48">
            <SelectValue />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">Semua Status</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="SENT">Sent</SelectItem>
            <SelectItem value="PARTIALLY_PAID">Partially Paid</SelectItem>
            <SelectItem value="PAID">Paid</SelectItem>
            <SelectItem value="OVERDUE">Overdue</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" disabled={!(search || status !== "ALL")} onClick={() => { setSearch(""); setDebouncedSearch(""); setStatus("ALL"); setPage(1); }}><RotateCcw className="size-4" aria-hidden="true" /> Reset filter</Button>
      </div>

      {loading ? (
        <div role="status" className="flex min-h-60 items-center justify-center rounded-xl border text-sm text-muted-foreground">
          Memuat data invoice...
        </div>
      ) : loadError ? (
        <div role="alert" className="space-y-3 rounded-xl border bg-card p-6 text-center">
          <p className="font-medium">Gagal memuat data invoice</p>
          <Button type="button" variant="outline" onClick={() => void refreshList()}>Coba lagi</Button>
        </div>
      ) : invoices.length === 0 ? (
        <div className="flex min-h-60 items-center justify-center rounded-xl border text-sm text-muted-foreground">
          {search || status !== "ALL" ? "Tidak ada invoice yang sesuai filter." : "Belum ada data invoice."}
        </div>
      ) : (
        <InvoiceTable
          invoices={invoices}
          permissions={permissions}
          onRefresh={refreshList}
        />
      )}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {loadError ? "Data tidak tersedia" : loading ? "Memuat..." : `Total ${meta.total} invoice`}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || loading || loadError}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}>
            Previous
          </Button>

          <span className="text-sm">
            {loadError ? "—" : `${meta.page} / ${Math.max(meta.totalPages, 1)}`}
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={
              page >= meta.totalPages || loading || loadError || meta.totalPages === 0
            }
            onClick={() => setPage((prev) => prev + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
