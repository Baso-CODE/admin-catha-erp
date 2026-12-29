import type { GuideSummary } from "./user-guide";

function normalize(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("id-ID");
}

// Search only within the already-authorized summaries supplied by the server.
export function searchGuides(guides: readonly GuideSummary[], query: string): GuideSummary[] {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return guides.filter(guide => {
    const searchable = normalize(guide.searchText);
    return terms.every(term => searchable.includes(term));
  });
}
