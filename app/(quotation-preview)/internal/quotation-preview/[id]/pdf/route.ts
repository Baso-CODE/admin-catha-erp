import { cookies } from "next/headers";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getCurrentUser } from "@/app/lib/auth/get-current-user";
import { getClientPortalContext } from "@/app/lib/auth/get-client-portal-context";
import type { QuotationItem } from "@/app/services/crm/quotation.service";
import { buildDocument } from "../document-model";
import type { DocumentIdentity } from "@/app/services/crm/quotation-identity.service";
import { attachIdentity, type IdentityDocumentModel } from "../identity-model";
import { pdfFilename, standaloneDocumentHtml } from "../document-html";
import { renderPdf } from "../pdf-renderer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noCache = { "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" };
let rendering = false; // one expensive renderer per server process; no in-memory queue
function fail(status: number, message: string) {
  return Response.json({ success: false, message, ...(status === 401 ? { code: "AUTH_TOKEN_INVALID" } : {}) }, { status, headers: noCache });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return fail(400, "ID quotation tidak valid.");
  const expected = new URL(request.url).searchParams.get("expectedUpdatedAt");
  if (!expected || !Number.isFinite(Date.parse(expected))) return fail(400, "Versi preview tidak valid. Refresh preview.");
  const identityVersion = new URL(request.url).searchParams.get("identityVersion");
  if (!identityVersion || identityVersion.length > 100) return fail(400,"Versi identitas tidak valid. Refresh preview.");
  try {
    const user = await getCurrentUser();
    if (!user) return fail(401, "Sesi berakhir. Silakan login kembali.");
    if (!user.isActive || !user.permissions.includes("crm.quotation.read") || await getClientPortalContext()) return fail(403, "Anda tidak memiliki akses quotation.");
    const token = (await cookies()).get("token")?.value;
    if (!token) return fail(401, "Sesi berakhir. Silakan login kembali.");
    const base = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
    // Fixed configured upstream, not a user-supplied URL. Never follow redirects with credentials.
    const response = await fetch(`${base.replace(/\/+$/, "")}/quotations/${encodeURIComponent(id)}`, { headers: { Cookie: `token=${token}` }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return fail(response.status === 401 ? 401 : response.status === 403 || response.status === 404 ? 404 : 502, "Quotation tidak tersedia atau tidak dapat diakses.");
    const result = await response.json() as { success: boolean; data?: QuotationItem };
    if (!result.success || result.data?.id !== id) return fail(404, "Quotation tidak tersedia atau tidak dapat diakses.");
    if (Date.parse(result.data.updatedAt) !== Date.parse(expected)) return fail(409, "Quotation sudah berubah. Refresh preview sebelum mengunduh PDF.");
    const identityResponse = await fetch(`${base.replace(/\/+$/, "")}/quotations/${encodeURIComponent(id)}/document-identity`, {headers:{Cookie:`token=${token}`},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(10000)});
    if(!identityResponse.ok) return fail(identityResponse.status===401?401:[403,404].includes(identityResponse.status)?404:502,"Identity quotation tidak tersedia atau tidak dapat diakses.");
    const identity = await identityResponse.json() as {success:boolean;data:DocumentIdentity};
    if(!identity.success || !identity.data || identity.data.version!==identityVersion || identity.data.quotationUpdatedAt!==result.data.updatedAt) return fail(409,"Quotation atau identitas berubah. Refresh preview.");
    let model: IdentityDocumentModel;
    try { model = attachIdentity(buildDocument(result.data),identity.data,result.data.updatedAt); } catch { return fail(422,"Pricing atau identity document tidak lengkap atau tidak konsisten."); }
    if (rendering) return fail(429, "PDF lain sedang diproses. Coba lagi.");
    rendering = true;
    try {
      const logo = await readFile(join(process.cwd(), "public", "quotation", "catha-logo.png"));
      if (logo.length === 0 || logo.length > 2 * 1024 * 1024) throw new Error("Invalid logo asset");
      const html = standaloneDocumentHtml(model, `data:image/png;base64,${logo.toString("base64")}`);
      const pdf = await renderPdf(html);
      return new Response(new Uint8Array(pdf), { headers: { ...noCache, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${pdfFilename(model.number)}"`, "Content-Length": String(pdf.length) } });
    } finally { rendering = false; }
  } catch (error) {
    console.error("Quotation PDF generation failed", error instanceof Error ? error.name : "UnknownError");
    return fail(503, "PDF belum dapat dibuat. Pastikan layanan PDF tersedia, lalu coba lagi.");
  }
}
