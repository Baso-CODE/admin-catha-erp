"use client";

import { CLIENT_SERVICE_CATALOG, CLIENT_SERVICE_IDS } from "./client-service-catalog";

interface Props {
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

export function ClientServiceChecklist({ value, onChange, disabled }: Props) {
  const selected = new Set(value);
  const unknown = value.filter((id) => !CLIENT_SERVICE_IDS.includes(id));
  const count = CLIENT_SERVICE_IDS.filter((id) => selected.has(id)).length;
  function toggle(id: string, checked: boolean) {
    const next = new Set(value);
    if (checked) next.add(id); else next.delete(id);
    onChange([...CLIENT_SERVICE_IDS.filter((key) => next.has(key)), ...unknown]);
  }
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 rounded-lg border p-3">
      <legend className="px-1 text-sm font-semibold">Layanan Klien (opsional)</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{count}/19 layanan dipilih</p>
        <button type="button" disabled={disabled || value.length === 0} onClick={() => onChange([])} className="text-xs font-medium underline underline-offset-2 disabled:opacity-50">Kosongkan pilihan</button>
      </div>
      {unknown.length > 0 && <p className="break-words text-xs text-destructive">Ada ID layanan yang tidak dikenal. Hapus pilihan tersebut sebelum memperbarui checklist. <button type="button" disabled={disabled} className="underline" onClick={() => onChange(value.filter((id) => CLIENT_SERVICE_IDS.includes(id)))}>Hapus ID tidak dikenal</button></p>}
      {CLIENT_SERVICE_CATALOG.map((pillar) => (
        <div key={pillar.name} className="min-w-0 space-y-3 rounded-md border p-3">
          <h4 className="break-words text-sm font-semibold">{pillar.name}</h4>
          {pillar.groups.map((group) => (
            <fieldset key={group.name} className="min-w-0 space-y-2 border-t pt-2">
              <legend className="break-words pr-2 text-xs font-medium text-muted-foreground">{group.name}</legend>
              {group.services.map((service) => (
                <label key={service.id} className="flex cursor-pointer items-start gap-2 text-sm leading-relaxed">
                  <input type="checkbox" checked={selected.has(service.id)} onChange={(event) => toggle(service.id, event.target.checked)} className="mt-1 size-4 shrink-0 accent-primary" />
                  <span className="min-w-0 break-words">{service.name}</span>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
      ))}
    </fieldset>
  );
}
