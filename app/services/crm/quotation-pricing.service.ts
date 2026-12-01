import { apiClient } from "@/lib/api";
import type { QuotationItem } from "./quotation.service";

export type PricingMode = "ALTERNATIVE" | "COMBINED";
export interface PricingServiceSnapshot {
  masterServiceId: string;
  serviceCodeSnapshot: string;
  serviceNameSnapshot: string;
  serviceDescriptionSnapshot: string | null;
  categoryIdSnapshot: string | null;
  categoryCodeSnapshot: string | null;
  categoryNameSnapshot: string | null;
  categorySortOrderSnapshot: number | null;
}
export interface PricingPackage {
  id: string;
  name: string;
  quantity: number;
  unitPrice: string;
  total: string;
  services: PricingServiceSnapshot[];
}
export interface PricingDocument {
  schemaVersion: 1;
  mode: PricingMode;
  currency: "IDR";
  clientSnapshot: { name: string; businessName: string; address: string | null; email: string | null; phone: string };
  notes: string;
  paymentTerms: string;
  packages: PricingPackage[];
  offeredTotal: string | null;
  selectedPackageId: string | null;
  approvedAmount: string | null;
  approvedAt: string | null;
  approvedById: string | null;
}
export interface PricingInput {
  mode: PricingMode;
  currency: "IDR";
  notes: string;
  paymentTerms: string;
  packages: { name: string; quantity: number; unitPrice: string; masterServiceIds: string[] }[];
}
type Response = { success: boolean; message?: string; data: QuotationItem };
export const quotationPricingService = {
  create(leadId: string, input: PricingInput) {
    return apiClient<Response>("/quotations/priced", { method: "POST", body: { leadId, ...input } });
  },
  save(id: string, expectedUpdatedAt: string, input: PricingInput) {
    return apiClient<Response>(`/quotations/${encodeURIComponent(id)}/pricing`, { method: "PUT", body: { expectedUpdatedAt, ...input } });
  },
  approve(id: string, expectedUpdatedAt: string, selectedPackageId: string | null) {
    return apiClient<Response>(`/quotations/${encodeURIComponent(id)}/pricing/approve`, { method: "POST", body: { expectedUpdatedAt, selectedPackageId } });
  },
  changeStatus(id: string, expectedUpdatedAt: string, status: string) {
    return apiClient<Response>(`/quotations/${encodeURIComponent(id)}`, { method: "PATCH", body: { expectedUpdatedAt, status } });
  },
};
