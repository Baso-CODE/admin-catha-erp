"use client";

import {
  ChevronLeft,
  ChevronRight,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { RoleItem, roleService } from "@/app/services/role.service";
import { PermissionGuard } from "@/components/shared/permission-guard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import Link from "next/link";
import { ConfirmDeleteDialog } from "../../crm/[id]/components/confirm-delete-dialog";
import { CreateRoleModal } from "./create-role-modal";
import { EditRoleModal } from "./edit-role-modal";
import {
  filterRoleItems,
  paginateRoleItems,
  ROLE_PAGE_SIZES,
  type RolePageSize,
} from "./role-table-pagination";

interface RoleTableProps {
  permissions: string[];
}

export function RoleTable({ permissions }: RoleTableProps) {
  const [items, setItems] = useState<RoleItem[]>([]);
  const [query, setQuery] = useState<{
    search: string;
    page: number;
    pageSize: RolePageSize;
  }>({ search: "", page: 1, pageSize: 10 });
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);

      const response = await roleService.getRoles();

      setItems(response.data);
      setQuery((current) => ({
        ...current,
        page: paginateRoleItems(
          filterRoleItems(response.data, current.search),
          current.page,
          current.pageSize,
        ).page,
      }));
    } catch (error) {
      toast.error("Gagal mengambil data role.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredItems = filterRoleItems(items, query.search);
  const pagination = paginateRoleItems(filteredItems, query.page, query.pageSize);

  const goToPage = (page: number) => {
    setQuery((current) => ({
      ...current,
      page: paginateRoleItems(
        filterRoleItems(items, current.search),
        page,
        current.pageSize,
      ).page,
    }));
  };

  const handleDelete = async (role: RoleItem) => {
    try {
      await roleService.deleteRole(role.id);

      toast.success("Role berhasil dihapus.");

      await loadData();
    } catch (error) {
      toast.error("Gagal menghapus role.", {
        description:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server.",
      });
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            value={query.search}
            onChange={(event) =>
              setQuery((current) => ({
                ...current,
                search: event.target.value,
                page: 1,
              }))
            }
            placeholder="Cari role..."
            className="pl-9"
          />
        </div>

        <PermissionGuard permissions={permissions} required="admin.role.create">
          <CreateRoleModal onSuccess={loadData} />
        </PermissionGuard>
      </div>

      <div className="min-w-0 overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <p className="text-sm text-muted-foreground" aria-live="polite" aria-atomic="true">
            {isLoading ? (
              "Memuat daftar role..."
            ) : (
              <>
                Menampilkan{" "}
                <span className="font-medium text-foreground">
                  {pagination.startRow}–{pagination.endRow}
                </span>{" "}
                dari{" "}
                <span className="font-medium text-foreground">
                  {pagination.total}
                </span>{" "}
                role
                {query.search.trim() && (
                  <span> (total {items.length} role)</span>
                )}
              </>
            )}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-xs text-muted-foreground">Per halaman</span>
            <Select
              value={String(query.pageSize)}
              onValueChange={(value) => {
                const pageSize = ROLE_PAGE_SIZES.find(
                  (size) => String(size) === value,
                );
                if (pageSize !== undefined) {
                  setQuery((current) => ({ ...current, pageSize, page: 1 }));
                }
              }}
              disabled={isLoading}>
              <SelectTrigger className="w-[76px]" aria-label="Jumlah role per halaman">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Table scrollLabel="Daftar role" scrollControls>
          <TableHeader>
            <TableRow>
              <TableHead>Role</TableHead>
              <TableHead>Deskripsi</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Permission</TableHead>
              <TableHead>User</TableHead>
              <TableHead className="w-16 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-24 text-center text-muted-foreground">
                  Memuat data role...
                </TableCell>
              </TableRow>
            ) : pagination.total === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-24 text-center text-muted-foreground">
                  Role tidak ditemukan.
                </TableCell>
              </TableRow>
            ) : (
              pagination.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="font-medium">{item.name}</div>

                    <div className="font-mono text-xs text-muted-foreground">
                      {item.code}
                    </div>
                  </TableCell>

                  <TableCell className="max-w-80">
                    <p className="truncate text-sm text-muted-foreground">
                      {item.description || "-"}
                    </p>
                  </TableCell>

                  <TableCell>
                    <Badge variant={item.isSystem ? "default" : "outline"}>
                      {item.isSystem ? "System" : "Custom"}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <Badge variant={item.isActive ? "default" : "secondary"}>
                      {item.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="size-4 text-muted-foreground" />

                      {item._count?.permissions ?? 0}
                    </div>
                  </TableCell>

                  <TableCell>{item._count?.users ?? 0}</TableCell>

                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent
                        align="end"
                        className="min-w-[180px]">
                        {" "}
                        <PermissionGuard
                          permissions={permissions}
                          required="admin.role.read">
                          <DropdownMenuItem asChild>
                            <Link href={`/internal/roles/${item.id}`}>
                              <KeyRound className="mr-2 size-4" />
                              Kelola Permission
                            </Link>
                          </DropdownMenuItem>
                        </PermissionGuard>
                        <PermissionGuard
                          permissions={permissions}
                          required="admin.role.update">
                          <EditRoleModal
                            role={item}
                            onSuccess={loadData}
                            trigger={
                              <DropdownMenuItem
                                onSelect={(event) => event.preventDefault()}>
                                <Pencil className="mr-2 size-4" />
                                Edit Role
                              </DropdownMenuItem>
                            }
                          />
                        </PermissionGuard>
                        {!item.isSystem && (
                          <PermissionGuard
                            permissions={permissions}
                            required="admin.role.delete">
                            <ConfirmDeleteDialog
                              title="Hapus Role"
                              description={`Role "${item.name}" akan dihapus. Tindakan ini tidak dapat dibatalkan.`}
                              onConfirm={() => handleDelete(item)}
                              trigger={
                                <DropdownMenuItem
                                  onSelect={(event) => event.preventDefault()}
                                  className="text-destructive focus:text-destructive">
                                  <Trash2 className="mr-2 size-4" />
                                  Hapus Role
                                </DropdownMenuItem>
                              }
                            />
                          </PermissionGuard>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {!isLoading && pagination.total > 0 && (
          <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Halaman <span className="font-medium text-foreground">{pagination.page}</span>{" "}
              dari {pagination.totalPages}
            </p>
            <nav aria-label="Pagination role" className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Halaman sebelumnya"
                disabled={pagination.page <= 1}
                onClick={() => goToPage(pagination.page - 1)}>
                <ChevronLeft className="size-4" aria-hidden="true" />
                <span className="hidden lg:inline">Sebelumnya</span>
              </Button>
              {pagination.links.map((link) =>
                typeof link === "number" ? (
                  <Button
                    key={link}
                    type="button"
                    size="icon-sm"
                    variant={link === pagination.page ? "default" : "outline"}
                    aria-current={link === pagination.page ? "page" : undefined}
                    aria-label={`Halaman ${link}`}
                    onClick={() => goToPage(link)}>
                    {link}
                  </Button>
                ) : (
                  <span key={link} aria-hidden="true" className="px-1 text-muted-foreground">…</span>
                ),
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="Halaman berikutnya"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => goToPage(pagination.page + 1)}>
                <span className="hidden lg:inline">Selanjutnya</span>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
