import { CLIENT_SERVICE_CATALOG, CLIENT_SERVICE_IDS } from "./client-service-catalog";

export function ClientServiceSummary({ serviceIds }: { serviceIds?: string[] }) {
  if (serviceIds === undefined) return <p className="text-sm text-muted-foreground">Data layanan belum tersedia. Muat ulang setelah API diperbarui.</p>;
  if (serviceIds.length === 0) return <p className="text-sm text-muted-foreground">Belum ada layanan yang dipilih.</p>;
  const selected = new Set(serviceIds);
  const unknown = serviceIds.filter((id) => !CLIENT_SERVICE_IDS.includes(id));
  return (
    <div className="min-w-0 space-y-3">
      <p className="text-xs text-muted-foreground">{CLIENT_SERVICE_IDS.filter((id) => selected.has(id)).length} layanan dipilih</p>
      {CLIENT_SERVICE_CATALOG.map((pillar) => {
        const groups = pillar.groups.filter((group) => group.services.some((service) => selected.has(service.id)));
        if (!groups.length) return null;
        return <div key={pillar.name} className="space-y-2 rounded-md border p-3">
          <h4 className="break-words text-sm font-semibold">{pillar.name}</h4>
          {groups.map((group) => <div key={group.name} className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{group.name}</p>
            <ul className="list-disc space-y-1 pl-5 text-sm">{group.services.filter((service) => selected.has(service.id)).map((service) => <li key={service.id} className="break-words">{service.name}</li>)}</ul>
          </div>)}
        </div>;
      })}
      {unknown.length > 0 && <p className="break-all text-xs text-destructive">ID layanan tidak dikenal: {unknown.join(", ")}</p>}
    </div>
  );
}
