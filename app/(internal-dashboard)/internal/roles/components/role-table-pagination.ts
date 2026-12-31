export const ROLE_PAGE_SIZES = [5, 10, 20, 50] as const;
export type RolePageSize = (typeof ROLE_PAGE_SIZES)[number];

type SearchableRole = { name: string; code: string; description?: string | null };

export function filterRoleItems<T extends SearchableRole>(items: readonly T[], search: string) {
  const keyword = search.trim().toLowerCase();
  if (!keyword) return items.slice();
  return items.filter((item) =>
    item.name.toLowerCase().includes(keyword) ||
    item.code.toLowerCase().includes(keyword) ||
    Boolean(item.description?.toLowerCase().includes(keyword)),
  );
}

type RolePageLink = number | "start-ellipsis" | "end-ellipsis";

function paginationLinks(page: number, totalPages: number): RolePageLink[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (page <= 4) {
    return [1, 2, 3, 4, 5, "end-ellipsis", totalPages];
  }
  if (page >= totalPages - 3) {
    return [1, "start-ellipsis", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, "start-ellipsis", page - 1, page, page + 1, "end-ellipsis", totalPages];
}

export function paginateRoleItems<T>(items: readonly T[], requestedPage: number, pageSize: RolePageSize) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(totalPages, Number.isFinite(requestedPage) ? Math.trunc(requestedPage) : 1));
  const start = (page - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  return {
    items: pageItems,
    page,
    total,
    totalPages,
    startRow: total === 0 ? 0 : start + 1,
    endRow: start + pageItems.length,
    links: paginationLinks(page, totalPages),
  };
}
