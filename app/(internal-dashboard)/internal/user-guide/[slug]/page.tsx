import { requireInternalUser } from "@/app/lib/auth/require-internal-user";
import { Button } from "@/components/ui/button";
import { getAuthorizedGuide } from "@/lib/user-guide";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Panduan Pengguna",
  robots: { index: false, follow: false },
};

export default async function GuideArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await requireInternalUser();
  if (!user.isActive) redirect("/internal");
  const { slug } = await params;
  const guide = getAuthorizedGuide(slug, user.permissions, user.roles, true);
  if (!guide) notFound();
  const canCreateQuotation = [
    "crm.quotation.read",
    "crm.quotation.create",
    "crm.quotation.update",
    "crm.lead.read",
  ].every((permission) => user.permissions.includes(permission));
  const canUpdateQuotation = user.permissions.includes("crm.quotation.update");
  const isOwner = user.roles.includes("OWNER");
  const canCreateLead = user.permissions.includes("crm.lead.create");
  const canUpdateLead = user.permissions.includes("crm.lead.update");
  const canAssignLead = user.permissions.includes("crm.lead.assign");
  const hasSection = (id: string) =>
    guide.sections.some((section) => section.id === id);
  const taskChecklist = [
    "Project, task code, assignee, priority dan tenggat sudah sesuai.",
    "Brief, referensi, checklist, subtask dan dependency sudah diperiksa.",
    "Discussions dan progres aktual sudah ditinjau; waktu kerja dicatat sesuai kenyataan.",
    ...(hasSection("submit-proof-task")
      ? ["Hasil pekerjaan dan versi proof yang benar sudah disiapkan."]
      : []),
    ...(hasSection("reviewer-task")
      ? [
          "Review dilakukan secara independen; feedback dan pin yang diperlukan sudah ditindaklanjuti.",
        ]
      : []),
    ...(hasSection("handoff-client-task")
      ? [
          "Jika client perlu menerima hasil, handoff dikonfirmasi hanya untuk versi final yang berwenang.",
        ]
      : []),
    "Status Completed hanya digunakan bila pekerjaan benar-benar selesai; keputusan client tetap diperiksa terpisah.",
  ];
  const projectChecklist = [
    "Nama, tipe, client, contract, Project Manager dan tanggal project sudah benar.",
    ...(hasSection("import-contract-services")
      ? [
          "Layanan contract yang perlu dikerjakan sudah dipilih, tanpa duplikasi; periode service diperiksa.",
        ]
      : []),
    ...(hasSection("monitor-workflow")
      ? [
          "Workflow dan Current Step telah ditinjau sesuai instance yang berjalan.",
        ]
      : []),
    ...(hasSection("task-project")
      ? [
          "Pekerjaan aktual telah ditinjau melalui Task Workspace pada project yang benar.",
        ]
      : []),
    "Status, approval aktual dan tanggal selesai sesuai bukti; serah terima mengikuti prosedur.",
  ];
  const masterChecklist = [
    ...(hasSection("service-category")
      ? ["Kategori, code, nama, urutan dan status sudah sesuai."]
      : []),
    ...(hasSection("master-service")
      ? ["Service tidak duplikat; status dan kategori sudah diperiksa."]
      : []),
    ...(hasSection("workflow-steps")
      ? ["Workflow Steps memiliki key dan order unik; urutan sesuai proses."]
      : []),
    ...(hasSection("review-workflow")
      ? ["Dampak perubahan terhadap workflow instance lama sudah ditinjau."]
      : []),
    ...(hasSection("hubungkan-workflow")
      ? ["Default Workflow Template sesuai layanan; linkage telah diperiksa."]
      : []),
  ];
  const canCreateClient = user.permissions.includes("client.create");
  const canUpdateClient = user.permissions.includes("client.update");
  const clientsChecklist = [
    "Profil perusahaan, Account Manager, status dan Layanan Klien telah diperiksa.",
    ...(hasSection("contact-person")
      ? ["PIC utama, email, status dan hubungan portal (jika ada) benar."]
      : []),
    ...(hasSection("kontrak-draft")
      ? ["Periode, nilai, mata uang, terms dan dokumen kontrak sudah direview."]
      : []),
    ...(hasSection("kontrak-quotation")
      ? [
          "Source Lead dan Quotation APPROVED sesuai kontrak; tidak ada duplikasi.",
        ]
      : []),
    ...(hasSection("status-kontrak")
      ? ["Status dan Renewal Reminder sesuai kondisi nyata."]
      : []),
  ];
  const crmChecklist = [
    "Lead tidak duplikat; data perusahaan, PIC, kontak dan Sales Assignee benar.",
    "Status pipeline diperbarui sesuai kondisi nyata; Estimated Value tetap perkiraan.",
    ...(hasSection("aktivitas")
      ? [
          "Activity dan jadwal follow-up tercatat; hasil atau perubahan status sudah diperbarui.",
        ]
      : []),
    ...(hasSection("proposal")
      ? ["Status proposal dan masa berlaku sesuai bukti nyata."]
      : []),
    ...(hasSection("quotation")
      ? ["Quotation mengikuti proses paket, penerbitan dan approval aktual."]
      : []),
    "Lead WON/LOST sesuai hasil; pembuatan Client dan Contract merupakan proses terpisah.",
  ];

  return (
    <div className="mx-auto w-full min-w-0  space-y-6">
      <header className="space-y-3 border-b pb-6">
        <Link
          href="/internal/user-guide"
          prefetch={false}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Semua panduan
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-3xl space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              {guide.category} · {guide.readingMinutes} menit baca
            </p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {guide.title}
            </h1>
            <p className="text-sm leading-6 text-muted-foreground">
              {guide.description}
            </p>
          </div>
          {slug === "quotation" && (
            <Button asChild variant="outline">
              <Link href="/internal/quotations" prefetch={false}>
                Buka Quotations{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {slug === "crm-leads" && (
            <Button asChild variant="outline">
              <Link href="/internal/crm" prefetch={false}>
                Buka CRM & Leads{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {slug === "clients-contracts" && (
            <Button asChild variant="outline">
              <Link href="/internal/clients" prefetch={false}>
                Buka Clients &amp; Contracts{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {slug === "master-data-workflow" && (
            <Button asChild variant="outline">
              <Link href="/internal/master-data" prefetch={false}>
                Buka Master Data &amp; Workflow{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {slug === "projects" && (
            <Button asChild variant="outline">
              <Link href="/internal/projects" prefetch={false}>
                Buka Projects{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {slug === "task-management" && (
            <Button asChild variant="outline">
              <Link href="/internal/tasks" prefetch={false}>
                Buka Task Management{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {slug === "task-management" && (
            <Button asChild variant="outline">
              <Link
                href="/internal/user-guide/task-management-advanced"
                prefetch={false}>
                Panduan Lanjutan{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {slug === "task-management-advanced" && (
            <Button asChild variant="outline">
              <Link href="/internal/tasks" prefetch={false}>
                Buka Task Management{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {slug === "task-management-advanced" && (
            <Button asChild variant="outline">
              <Link
                href="/internal/user-guide/task-management"
                prefetch={false}>
                Panduan Dasar
              </Link>
            </Button>
          )}
          {slug === "documents-knowledge-base" && (
            <Button asChild variant="outline">
              <Link href="/internal/knowledge" prefetch={false}>
                Buka Documents &amp; Knowledge Base{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {slug === "finance-billing" && (
            <div className="flex flex-wrap gap-2">
              {user.permissions.includes("invoice.read") && (
                <Button asChild variant="outline">
                  <Link href="/internal/finance" prefetch={false}>
                    Buka Finance Overview{" "}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              {user.permissions.includes("payment.read") && (
                <Button asChild variant="outline">
                  <Link href="/internal/finance/payments" prefetch={false}>
                    Buka Pembayaran{" "}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              {(user.permissions.includes("invoice.read") ||
                user.permissions.includes("payment.read")) && (
                <Button asChild variant="outline">
                  <Link href="/internal/finance/reports" prefetch={false}>
                    Buka Finance Reports{" "}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
            </div>
          )}
          {slug === "finance-billing" &&
            (user.permissions.includes("recurring_billing.read") ||
              user.permissions.includes("profitability.read")) && (
              <Button asChild variant="outline">
                <Link
                  href="/internal/user-guide/recurring-billing-profitability"
                  prefetch={false}>
                  Panduan Finance Lanjutan{" "}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            )}
          {slug === "recurring-billing-profitability" && (
            <div className="flex flex-wrap gap-2">
              {user.permissions.includes("recurring_billing.read") && (
                <Button asChild variant="outline">
                  <Link
                    href="/internal/finance/recurring-billing"
                    prefetch={false}>
                    Buka Recurring Billing{" "}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              {user.permissions.includes("profitability.read") && (
                <Button asChild variant="outline">
                  <Link href="/internal/finance/profitability" prefetch={false}>
                    Buka Profitability{" "}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              {(user.permissions.includes("invoice.read") ||
                user.permissions.includes("payment.read")) && (
                <Button asChild variant="outline">
                  <Link
                    href="/internal/user-guide/finance-billing"
                    prefetch={false}>
                    Panduan Finance Dasar
                  </Link>
                </Button>
              )}
            </div>
          )}
          {slug === "reports-analytics" && (
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href="/internal" prefetch={false}>
                  Buka Overview{" "}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              {hasSection("dashboard-filter") && (
                <Button asChild variant="outline">
                  <Link href="/internal/reports" prefetch={false}>
                    Buka Reporting &amp; Analytics
                  </Link>
                </Button>
              )}
              {hasSection("performance-data") && (
                <Button asChild variant="outline">
                  <Link href="/internal/performance/data" prefetch={false}>
                    Buka Performance Data
                  </Link>
                </Button>
              )}
              {hasSection("performance-integration") && (
                <Button asChild variant="outline">
                  <Link href="/internal/performance" prefetch={false}>
                    Buka Integration
                  </Link>
                </Button>
              )}
            </div>
          )}
          {slug === "administration" && (
            <div className="flex flex-wrap gap-2">
              {hasSection("user-management") && (
                <Button asChild variant="outline">
                  <Link href="/internal/users" prefetch={false}>
                    Buka User Management
                  </Link>
                </Button>
              )}
              {hasSection("team-management") && (
                <Button asChild variant="outline">
                  <Link href="/internal/teams" prefetch={false}>
                    Buka Team Management
                  </Link>
                </Button>
              )}
              {hasSection("role-list") && (
                <Button asChild variant="outline">
                  <Link href="/internal/roles" prefetch={false}>
                    Buka Role &amp; Permission
                  </Link>
                </Button>
              )}
              {hasSection("audit-logs") && (
                <Button asChild variant="outline">
                  <Link href="/internal/audit-logs" prefetch={false}>
                    Buka Audit Logs
                  </Link>
                </Button>
              )}
            </div>
          )}
          {slug === "support-security" && (
            <div className="flex flex-wrap gap-2">
              {hasSection("support-tickets") && (
                <Button asChild variant="outline">
                  <Link href="/internal/support" prefetch={false}>
                    Buka Support Tickets
                  </Link>
                </Button>
              )}
              {process.env.NEXT_PUBLIC_AUTH_REFRESH_ENABLED === "true" && (
                <Button asChild variant="outline">
                  <Link href="/internal/security" prefetch={false}>
                    Buka Security &amp; Sessions
                  </Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </header>
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_14rem] xl:grid-cols-[minmax(0,1fr)_17rem]">
        <nav
          aria-label="Daftar isi"
          className="min-w-0 rounded-xl border bg-card p-4 lg:sticky lg:top-20 lg:order-2 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
          <h2 className="mb-3 text-sm font-semibold">Daftar isi</h2>
          <ol className="space-y-1">
            {guide.sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="block rounded-md px-2 py-2 text-sm leading-5 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
                  {index + 1}. {section.title}
                </a>
              </li>
            ))}
            <li>
              <a
                href="#kendala"
                className="block rounded-md px-2 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                Kendala umum
              </a>
            </li>
          </ol>
        </nav>
        <article className="min-w-0 space-y-5 lg:order-1">
          {slug === "quotation" && (
            <>
              <div className="rounded-xl border bg-card p-4 sm:p-5">
                <h2 className="text-sm font-semibold">Alur quotation</h2>
                <ol className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {[
                    "Lead",
                    "Draft",
                    "Review",
                    "Signature",
                    "SENT",
                    "PDF & kirim",
                    "APPROVED",
                    "Contract",
                  ].map((label, i) => (
                    <li key={label} className="flex items-center gap-2">
                      {i > 0 && (
                        <ArrowRight
                          className="size-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={
                          label === "SENT" || label === "APPROVED"
                            ? "rounded-md border border-primary/50 bg-primary/10 px-2.5 py-1.5 font-medium"
                            : "rounded-md border bg-muted/30 px-2.5 py-1.5"
                        }>
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  Identitas dan gambar signature cukup disiapkan sekali hingga
                  ada perubahan. Persetujuan penggunaan signature diberikan pada
                  setiap penerbitan.
                </p>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
                <h2 className="font-medium">Akses akun Anda</h2>
                <p>
                  {canCreateQuotation
                    ? "Anda memiliki permission untuk membuat quotation paket."
                    : "Anda dapat membaca panduan ini, tetapi permission pembuatan quotation paket belum lengkap."}{" "}
                  {canUpdateQuotation
                    ? "Perubahan dan penerbitan tetap bergantung pada cakupan data, status, dan kewenangan penandatangan."
                    : "Akun Anda tidak memiliki permission update quotation."}{" "}
                  {isOwner
                    ? "Sebagai Owner, Anda dapat mengatur identitas perusahaan sesuai akses."
                    : "Bagian konfigurasi profil perusahaan dilakukan oleh Owner."}
                </p>
              </div>
            </>
          )}
          {slug === "crm-leads" && (
            <>
              <div className="rounded-xl border bg-card p-4 sm:p-5">
                <h2 className="text-sm font-semibold">Alur sales</h2>
                <ol className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {[
                    "NEW",
                    "QUALIFIED",
                    "PROPOSAL",
                    "NEGOTIATION",
                    "WON / LOST",
                  ].map((label, i) => (
                    <li key={label} className="flex items-center gap-2">
                      {i > 0 && (
                        <ArrowRight
                          className="size-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={
                          label === "WON / LOST"
                            ? "rounded-md border border-primary/50 bg-primary/10 px-2.5 py-1.5 font-medium"
                            : "rounded-md border bg-muted/30 px-2.5 py-1.5"
                        }>
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  Contoh tahapan sales; perbarui status sesuai kondisi aktual,
                  bukan urutan wajib. WON tidak otomatis membuat Client.
                </p>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
                <h2 className="font-medium">Akses akun Anda</h2>
                <p>
                  {canCreateLead
                    ? "Anda memiliki permission create lead."
                    : "Akun Anda tidak memiliki permission create lead."}{" "}
                  {canUpdateLead
                    ? "Anda memiliki permission update lead; server tetap memeriksa cakupan data."
                    : "Akun Anda tidak memiliki permission update lead."}{" "}
                  {canAssignLead
                    ? "Anda memiliki permission assignment lead, dengan validasi user tujuan."
                    : "Penugasan ke user lain atau perubahan assignee membutuhkan permission tambahan."}
                </p>
                <p className="mt-2 text-muted-foreground">
                  Bagian Activity, Proposal dan Quotation ditampilkan hanya jika
                  Anda memiliki akses baca terkait; panduan tidak memberikan hak
                  menjalankan tindakan.
                </p>
              </div>
            </>
          )}
          {slug === "clients-contracts" && (
            <>
              <div className="rounded-xl border bg-card p-4 sm:p-5">
                <h2 className="text-sm font-semibold">
                  Alur pengelolaan client
                </h2>
                <ol className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {[
                    "Profil client",
                    ...(hasSection("contact-person") ? ["PIC utama"] : []),
                    ...(hasSection("kontrak-draft")
                      ? ["Contract Draft", "Review & aktifkan", "Tindak lanjut"]
                      : []),
                  ].map((label, i) => (
                    <li key={label} className="flex items-center gap-2">
                      {i > 0 && (
                        <ArrowRight
                          className="size-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span className="rounded-md border bg-muted/30 px-2.5 py-1.5">
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  Tahapan mengikuti kebutuhan klien dan permission. Client
                  Active bukan berarti pembayaran lunas.
                </p>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
                <h2 className="font-medium">Akses akun Anda</h2>
                <p>
                  {canCreateClient
                    ? "Anda memiliki permission membuat client."
                    : "Akun Anda tidak memiliki permission membuat client."}{" "}
                  {canUpdateClient
                    ? "Anda memiliki permission update client; server tetap memeriksa cakupan data."
                    : "Akun Anda tidak memiliki permission update client."}
                </p>
                {hasSection("contact-person") && (
                  <p className="mt-2">
                    {user.permissions.includes("client.contact.create")
                      ? "Anda memiliki permission membuat Contact Person."
                      : "Akun Anda tidak memiliki permission membuat Contact Person."}
                  </p>
                )}
                {hasSection("kontrak-draft") && (
                  <p className="mt-2">
                    {user.permissions.includes("contract.create")
                      ? "Anda memiliki permission membuat Contract."
                      : "Akun Anda tidak memiliki permission membuat Contract."}{" "}
                    {user.permissions.includes("contract.update")
                      ? "Perubahan kontrak tetap mengikuti status dan validasi server."
                      : "Akun Anda tidak memiliki permission update Contract."}
                  </p>
                )}
              </div>
            </>
          )}
          {slug === "master-data-workflow" && (
            <>
              <div className="rounded-xl border bg-card p-4 sm:p-5">
                <h2 className="text-sm font-semibold">
                  Alur data dan template
                </h2>
                <ol className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {[
                    ...(hasSection("service-category")
                      ? ["Service Category", "Master Service"]
                      : []),
                    ...(hasSection("buat-workflow")
                      ? ["Workflow Template", "Review steps"]
                      : []),
                    ...(hasSection("hubungkan-workflow")
                      ? ["Link default template", "Project Service baru"]
                      : []),
                  ].map((label, i) => (
                    <li key={label} className="flex items-center gap-2">
                      {i > 0 && (
                        <ArrowRight
                          className="size-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span className="rounded-md border bg-muted/30 px-2.5 py-1.5">
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  Urutan persiapan bersifat ilustratif. Data master ditinjau
                  sebelum digunakan; akses setiap tahap mengikuti permission.
                </p>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
                <h2 className="font-medium">Akses akun Anda</h2>
                {hasSection("master-service") && (
                  <p>
                    {user.permissions.includes("master.service.create")
                      ? "Anda memiliki permission create Master Service dan kategori."
                      : "Akun Anda tidak memiliki permission create Master Service dan kategori."}{" "}
                    {user.permissions.includes("master.service.update")
                      ? "Anda memiliki permission update Master Service dan kategori."
                      : "Akun Anda tidak memiliki permission update Master Service dan kategori."}
                  </p>
                )}
                {hasSection("buat-workflow") && (
                  <p
                    className={
                      hasSection("master-service") ? "mt-2" : undefined
                    }>
                    {user.permissions.includes("workflow.template.create")
                      ? "Anda memiliki permission create Workflow Template."
                      : "Akun Anda tidak memiliki permission create Workflow Template."}{" "}
                    {user.permissions.includes("workflow.template.update")
                      ? "Anda memiliki permission update Workflow Template."
                      : "Akun Anda tidak memiliki permission update Workflow Template."}
                  </p>
                )}
                <p className="mt-2 text-muted-foreground">
                  Server tetap memeriksa scope ALL dan validasi data. Panduan
                  ini tidak memberikan permission baru.
                </p>
              </div>
            </>
          )}
          {slug === "projects" && (
            <>
              <div className="rounded-xl border bg-card p-4 sm:p-5">
                <h2 className="text-sm font-semibold">Alur project</h2>
                <ol className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {[
                    "Client & contract (bila ada)",
                    "Project Planning",
                    ...(hasSection("import-contract-services")
                      ? ["Services & workflow"]
                      : []),
                    ...(hasSection("task-project") ? ["Task Workspace"] : []),
                    "Review & approval",
                    "Completed",
                  ].map((label, i) => (
                    <li key={label} className="flex items-center gap-2">
                      {i > 0 && (
                        <ArrowRight
                          className="size-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span className="rounded-md border bg-muted/30 px-2.5 py-1.5">
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  Contoh tahapan operasional; status tetap diperbarui sesuai
                  kondisi aktual. Menyimpan project tidak otomatis memasukkan
                  semua layanan contract.
                </p>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
                <h2 className="font-medium">Akses akun Anda</h2>
                <p>
                  {user.permissions.includes("project.create")
                    ? "Anda memiliki permission create Project."
                    : "Akun Anda tidak memiliki permission create Project."}{" "}
                  {user.permissions.includes("project.update")
                    ? "Anda memiliki permission update Project."
                    : "Akun Anda tidak memiliki permission update Project."}{" "}
                  {user.permissions.includes("project.assign")
                    ? "Anda memiliki permission assignment, dengan validasi PM tujuan."
                    : "Menugaskan project kepada user lain memerlukan permission project.assign."}
                </p>
                {hasSection("tambah-service") && (
                  <p className="mt-2">
                    {user.permissions.includes("project.service.create")
                      ? "Anda memiliki permission tambah/import Project Service."
                      : "Akun Anda tidak memiliki permission tambah/import Project Service."}{" "}
                    {user.permissions.includes("project.service.update")
                      ? "Anda memiliki permission update periode layanan."
                      : "Akun Anda tidak memiliki permission update Project Service."}
                  </p>
                )}
                <p className="mt-2 text-muted-foreground">
                  Server tetap memeriksa scope, sumber contract, status dan data
                  terkait. Panduan tidak memberikan permission baru.
                </p>
              </div>
            </>
          )}
          {slug === "task-management" && (
            <>
              <div className="rounded-xl border bg-card p-4 sm:p-5">
                <h2 className="text-sm font-semibold">Alur kerja harian</h2>
                <ol className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  {[
                    "Todo",
                    "In Progress",
                    "Review",
                    "Perbaikan bila diperlukan",
                    "Completed",
                  ].map((label, i) => (
                    <li key={label} className="flex items-center gap-2">
                      {i > 0 && (
                        <ArrowRight
                          className="size-3 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span className="rounded-md border bg-muted/30 px-2.5 py-1.5">
                        {label}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  Ilustrasi proses, bukan transisi otomatis. Gunakan Blocked
                  bila ada hambatan. Status task, Internal Review per versi dan
                  approval client adalah proses terpisah.
                </p>
              </div>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
                <h2 className="font-medium">Akses akun Anda</h2>
                <p>
                  {hasSection("buat-task")
                    ? "Anda memiliki permission create Task."
                    : "Akun Anda tidak memiliki permission create Task."}{" "}
                  {hasSection("update-task")
                    ? "Anda memiliki permission update Task."
                    : "Akun Anda tidak memiliki permission update Task."}{" "}
                  {user.permissions.includes("task.assign")
                    ? "Anda memiliki permission assignment."
                    : "Penugasan kepada orang lain membutuhkan task.assign."}
                </p>
                <p className="mt-2">
                  {hasSection("kelola-board")
                    ? "Anda memiliki permission manage Board; tindakan review mengikuti scope dan independensi."
                    : "Board dan pengelolaan reviewer membutuhkan task.manage."}{" "}
                  {hasSection("handoff-client-task")
                    ? "Permission dasar handoff tersedia; kelayakan versi dan akses project diperiksa server."
                    : "Handoff memerlukan task.manage dan project.update yang sesuai."}
                </p>
                <p className="mt-2 text-muted-foreground">
                  Kontrol aktual tetap bergantung pada scope, data, kesiapan
                  fitur, serta keputusan server. Panduan tidak menambah akses.
                </p>
              </div>
            </>
          )}
          {slug === "task-management-advanced" && (
            <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
              <h2 className="font-medium">Sebelum mengubah rencana kerja</h2>
              <p>
                Publication Date, Start/Due date, effort, capacity dan waktu
                aktual memiliki fungsi berbeda. Pastikan Anda berada pada
                project dan periode yang tepat.
              </p>
              <p className="mt-2 text-muted-foreground">
                Panduan menampilkan bagian sesuai permission akun. Scope,
                kondisi data dan kesiapan server tetap menentukan kontrol yang
                tersedia. Membaca panduan tidak mengaktifkan jadwal atau
                automation.
              </p>
            </div>
          )}
          {slug === "documents-knowledge-base" && (
            <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
              <h2 className="font-medium">
                Dokumen internal, bukan Client Portal
              </h2>
              <p>
                Draft dan Published mengikuti akses folder. Riwayat versi dan
                attachment juga mengikuti akses folder saat ini.
              </p>
              <p className="mt-2 text-muted-foreground">
                Bagian panduan mengikuti permission dan role akun. Scope ALL,
                akses folder, status dokumen dan keputusan server tetap
                menentukan tindakan yang boleh dilakukan.
              </p>
            </div>
          )}
          {slug === "finance-billing" && (
            <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
              <h2 className="font-medium">
                Gunakan hanya transaksi dan bukti yang sah
              </h2>
              <p>
                Pencatatan pembayaran berbeda dari verifikasi dana. Jangan
                membuat, mengirim, membatalkan, menghapus atau memverifikasi
                transaksi sungguhan untuk menguji panduan.
              </p>
              <p className="mt-2 text-muted-foreground">
                Permission dan scope aktual, status, nominal, relasi dan
                validasi server menentukan tindakan yang tersedia. Contoh
                nominal hanya ilustrasi. Recurring Billing dan Profitability
                dibahas terpisah pada panduan lanjutan.
              </p>
            </div>
          )}
          {slug === "recurring-billing-profitability" && (
            <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
              <h2 className="font-medium">
                Pastikan sumber dan persetujuan yang sah
              </h2>
              <p>
                Jangan membuat atau mengaktifkan jadwal, melakukan
                generate/retry, mengubah biaya, atau menyimpan alokasi sungguhan
                untuk menguji panduan. Gunakan data development fiktif bila
                perlu mempraktikkan alur.
              </p>
              <p className="mt-2 text-muted-foreground">
                Permission, scope, kontrak, status, currency, periode dan
                validasi server menentukan tindakan yang tersedia. Panduan tidak
                mengubah akses, data atau konfigurasi worker.
              </p>
            </div>
          )}
          {["reports-analytics", "administration", "support-security"].includes(
            slug,
          ) && (
            <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 text-sm leading-6">
              <h2 className="font-medium">
                Gunakan sumber dan akun yang berwenang
              </h2>
              <p>
                Periksa scope dan data yang sah. Panduan tidak mengubah akses
                atau melakukan tindakan pada sistem. Untuk pengujian gunakan
                akun dan data development fiktif; jangan mengirim email,
                mengubah role atau melakukan tindakan production hanya untuk
                menguji panduan.
              </p>
            </div>
          )}
          {guide.sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="scroll-mt-24 rounded-xl border bg-card p-4 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-sm font-semibold text-brand-ink">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h2
                    id={`${section.id}-title`}
                    className="text-lg font-semibold tracking-tight">
                    {section.title}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {section.audience}
                  </p>
                </div>
              </div>
              <ol className="mt-5 space-y-4">
                {section.steps.map((step, stepIndex) => (
                  <li key={step.title} className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border bg-muted/40 text-xs font-medium text-muted-foreground">
                      {stepIndex + 1}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-sm font-semibold">{step.title}</h3>
                      <p className="break-words text-sm leading-6 text-muted-foreground">
                        {step.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              {section.example && (
                <figure className="mt-5 overflow-hidden rounded-lg border bg-background">
                  <figcaption className="border-b bg-muted/50 px-4 py-2.5 text-xs font-medium">
                    {section.example.title}
                  </figcaption>
                  <dl className="divide-y">
                    {section.example.lines.map((line) => (
                      <div
                        key={line.title}
                        className="grid min-w-0 gap-1 p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-3 sm:p-4">
                        <dt className="break-words text-sm font-medium">
                          {line.title}
                        </dt>
                        <dd className="break-words text-sm leading-5 text-muted-foreground">
                          {line.detail}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </figure>
              )}
              {section.note && (
                <p className="mt-5 rounded-md border-l-2 border-primary bg-muted/40 p-3 text-sm leading-6">
                  <strong>Penting: </strong>
                  {section.note}
                </p>
              )}
              {slug === "quotation" &&
                section.id === "siapkan-lead" &&
                user.permissions.includes("crm.lead.read") && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href="/internal/crm" prefetch={false}>
                        Buka CRM & Leads{" "}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href="/internal/user-guide/crm-leads"
                        prefetch={false}>
                        Panduan CRM & Leads{" "}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                )}
              {slug === "crm-leads" &&
                section.id === "quotation" &&
                user.permissions.includes("crm.quotation.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/quotation"
                      prefetch={false}>
                      Panduan Quotation &amp; Tanda Tangan{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "crm-leads" &&
                section.id === "lanjut-ke-client" &&
                user.permissions.includes("client.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/internal/clients" prefetch={false}>
                      Buka Clients &amp; Contracts{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "crm-leads" &&
                section.id === "lanjut-ke-client" &&
                user.permissions.includes("client.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/clients-contracts"
                      prefetch={false}>
                      Panduan Clients &amp; Contracts{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "quotation" &&
                section.id === "approval" &&
                user.permissions.includes("client.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/clients-contracts"
                      prefetch={false}>
                      Panduan Clients &amp; Contracts{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "clients-contracts" &&
                section.id === "buat-client" &&
                user.permissions.includes("crm.lead.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/crm-leads"
                      prefetch={false}>
                      Panduan CRM &amp; Leads{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "clients-contracts" &&
                section.id === "kontrak-quotation" &&
                user.permissions.includes("crm.quotation.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/quotation"
                      prefetch={false}>
                      Panduan Quotation &amp; Tanda Tangan{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "quotation" &&
                section.id === "harga-draft" &&
                user.permissions.includes("master.service.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/master-data-workflow#master-service"
                      prefetch={false}>
                      Panduan Master Service{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "master-data-workflow" &&
                section.id === "master-service" &&
                user.permissions.includes("crm.quotation.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/quotation#harga-draft"
                      prefetch={false}>
                      Panduan Quotation &amp; Tanda Tangan{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "master-data-workflow" &&
                section.id === "hubungkan-workflow" &&
                user.permissions.includes("project.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/internal/projects" prefetch={false}>
                      Buka Projects{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "clients-contracts" &&
                section.id === "serah-terima" &&
                user.permissions.includes("project.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/internal/user-guide/projects" prefetch={false}>
                      Panduan Projects &amp; Project Services{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "master-data-workflow" &&
                section.id === "hubungkan-workflow" &&
                user.permissions.includes("project.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/internal/user-guide/projects" prefetch={false}>
                      Panduan Projects &amp; Project Services{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "projects" &&
                section.id === "buat-project" &&
                user.permissions.includes("client.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/clients-contracts"
                      prefetch={false}>
                      Panduan Clients &amp; Contracts{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "projects" &&
                section.id === "tambah-service" &&
                user.permissions.includes("master.service.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/master-data-workflow#master-service"
                      prefetch={false}>
                      Panduan Master Service{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "projects" &&
                section.id === "monitor-workflow" &&
                user.permissions.includes("workflow.template.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/master-data-workflow#review-workflow"
                      prefetch={false}>
                      Panduan Workflow Template{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "projects" &&
                section.id === "task-project" &&
                user.permissions.includes("task.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/internal/tasks" prefetch={false}>
                      Buka Task Management{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "projects" &&
                section.id === "task-project" &&
                user.permissions.includes("task.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/task-management"
                      prefetch={false}>
                      Panduan Task Management{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "task-management" &&
                section.id === "buat-task" &&
                user.permissions.includes("project.read") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link
                      href="/internal/user-guide/projects#buat-project"
                      prefetch={false}>
                      Panduan Projects{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "task-management" && section.id === "waktu-task" && (
                <Button asChild variant="outline" size="sm" className="mt-4">
                  <Link
                    href="/internal/user-guide/task-management-advanced"
                    prefetch={false}>
                    Panduan Lanjutan{" "}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              )}
              {slug === "task-management-advanced" &&
                section.id === "recurring-task" &&
                hasSection("recurring-task") && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/internal/tasks/recurring" prefetch={false}>
                      Buka Recurring Tasks{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "quotation" &&
                section.id === "identitas" &&
                isOwner &&
                canUpdateQuotation && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/internal/quotations/identity" prefetch={false}>
                      Buka Company Identity{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              {slug === "quotation" &&
                section.id === "tanda-tangan" &&
                canUpdateQuotation && (
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/internal/quotations/identity" prefetch={false}>
                      Buka Company Identity{" "}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                )}
            </section>
          ))}
          <section
            id="kendala"
            className="scroll-mt-24 rounded-xl border bg-card p-4 sm:p-6"
            aria-labelledby="kendala-title">
            <h2
              id="kendala-title"
              className="text-lg font-semibold tracking-tight">
              Kendala umum
            </h2>
            <div className="mt-4 divide-y rounded-lg border">
              {guide.questions.map((question) => (
                <details key={question.title} className="px-4 py-3">
                  <summary className="cursor-pointer break-words text-sm font-medium">
                    {question.title}
                  </summary>
                  <p className="mt-2 break-words text-sm leading-6 text-muted-foreground">
                    {question.detail}
                  </p>
                </details>
              ))}
            </div>
          </section>
          {slug === "quotation" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">
                Checklist sebelum selesai
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {[
                  "Data lead, paket, harga dan terms sesuai kesepakatan.",
                  "Identitas dan tanda tangan benar pada snapshot yang diterbitkan.",
                  "PDF diperiksa dan benar-benar dikirim secara manual.",
                  "Status approval sesuai bukti persetujuan klien.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Contoh tampilan dan nominal di panduan ini bersifat ilustratif,
                bukan data klien.
              </p>
            </section>
          )}
          {slug === "crm-leads" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">
                Checklist sebelum selesai
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {crmChecklist.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Contoh data dan nominal bersifat ilustratif, bukan data klien.
              </p>
            </section>
          )}
          {slug === "clients-contracts" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">
                Checklist sebelum selesai
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {clientsChecklist.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Contoh menggunakan data dan nominal ilustratif, bukan data
                client.
              </p>
            </section>
          )}
          {slug === "master-data-workflow" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">
                Checklist sebelum selesai
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {masterChecklist.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Contoh data bersifat ilustratif, bukan perubahan konfigurasi
                aktual.
              </p>
            </section>
          )}
          {slug === "projects" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">
                Checklist sebelum selesai
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {projectChecklist.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Contoh data dan hasil import bersifat ilustratif, bukan data
                client.
              </p>
            </section>
          )}
          {slug === "task-management" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">Checklist pekerjaan</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {taskChecklist.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Contoh task hanya ilustrasi; membaca panduan tidak membuat,
                mengubah atau mengirim hasil task.
              </p>
            </section>
          )}
          {slug === "task-management-advanced" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">Checklist perencanaan</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {[
                  "Project, filter dan tanggal sesuai kebutuhan.",
                  "Tanggal publikasi dan tenggat tidak tertukar.",
                  ...(hasSection("recurring-task")
                    ? [
                        "Template, versi dan server preview diperiksa sebelum aktivasi jadwal.",
                      ]
                    : []),
                  ...(hasSection("automation-task")
                    ? [
                        "Kondisi, tindakan dan dampak rule diperiksa sebelum mengaktifkan automation.",
                      ]
                    : []),
                  ...(hasSection("allocation-task")
                    ? [
                        "Resource tujuan, kapasitas dan perubahan jadwal diperiksa sebelum alokasi.",
                      ]
                    : []),
                  "Waktu aktual dicatat sesuai pekerjaan nyata; cek status pengajuan mingguan.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {slug === "documents-knowledge-base" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">
                Checklist penggunaan dokumen
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {[
                  "Dokumen, folder, status dan revisi yang dibaca sudah sesuai.",
                  "Akses dan kerahasiaan attachment maupun salinan unduh diperhatikan.",
                  ...(hasSection("buat-dokumen")
                    ? [
                        "Judul, isi dan klasifikasi folder diperiksa sebelum menyimpan.",
                      ]
                    : []),
                  ...(hasSection("publish-dokumen")
                    ? ["Isi revisi aktif direview sebelum Publish internal."]
                    : []),
                  ...(hasSection("restore-versi")
                    ? [
                        "Versi lama dibandingkan sebelum restore; attachment tidak dianggap ikut berubah.",
                      ]
                    : []),
                  ...(hasSection("arsip-dokumen")
                    ? [
                        "Dokumen atau attachment yang akan diarsipkan sudah benar.",
                      ]
                    : []),
                  ...(hasSection("kelola-akses-folder")
                    ? [
                        "Grant, cakupan pembaca dan dampak bagi seluruh riwayat serta attachment ditinjau sebelum Simpan akses.",
                      ]
                    : []),
                  "Published tidak digunakan sebagai cara berbagi dokumen ke client.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {slug === "finance-billing" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">Checklist rekonsiliasi</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {[
                  "Data, periode, currency dan cakupan akses sesuai kebutuhan.",
                  ...(hasSection("invoice-list")
                    ? ["Invoice, due date, status dan outstanding diperiksa."]
                    : []),
                  ...(hasSection("buat-invoice")
                    ? [
                        "Client, contract/project, item, nominal dan kapasitas tagihan telah diperiksa.",
                      ]
                    : []),
                  ...(hasSection("kirim-invoice")
                    ? [
                        "Penerbitan dilakukan hanya setelah review; komunikasi kepada client dicatat terpisah.",
                      ]
                    : []),
                  ...(hasSection("payment-list")
                    ? ["Status payment dibedakan dari dana yang terverifikasi."]
                    : []),
                  ...(hasSection("buat-payment")
                    ? ["Payment dicatat dari bukti sah tanpa duplikasi."]
                    : []),
                  ...(hasSection("verifikasi-payment")
                    ? [
                        "Keputusan verifikasi mengikuti bukti dan batas outstanding aktual.",
                      ]
                    : []),
                  ...(hasSection("tolak-payment")
                    ? ["Penolakan sesuai fakta dan alasan yang sah."]
                    : []),
                  "Filter laporan diperiksa; hasil export disimpan secara aman dan hanya untuk pihak berwenang.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {slug === "recurring-billing-profitability" && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">
                Checklist pengecekan Finance lanjutan
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {[
                  "Hak akses, sumber data, periode dan currency sudah sesuai.",
                  ...(hasSection("recurring-overview")
                    ? [
                        "Kontrak, tanggal acuan, jadwal dan invoice siklus yang ada telah diperiksa.",
                      ]
                    : []),
                  ...(hasSection("buat-jadwal")
                    ? [
                        "Nominal, periode dan status awal jadwal direview sebelum simpan.",
                      ]
                    : []),
                  ...(hasSection("generate-recurring")
                    ? [
                        "Siklus, kapasitas kontrak, bukti dan persetujuan diperiksa sebelum generate.",
                      ]
                    : []),
                  ...(hasSection("retry-billing")
                    ? [
                        "Status job, error, invoice sebelumnya dan kelayakan retry direview.",
                      ]
                    : []),
                  ...(hasSection("profit-metrik")
                    ? [
                        "Net Revenue, Verified Payments, Budget dan Actual Cost dibedakan; currency tidak dicampur.",
                      ]
                    : []),
                  ...(hasSection("budget-cost-list")
                    ? [
                        "Budget/cost dan service atau biaya umum telah dicocokkan dengan sumber.",
                      ]
                    : []),
                  ...(hasSection("simpan-allocation")
                    ? [
                        "Total alokasi, sisa revenue, service dan versi hasil review sudah benar sebelum simpan.",
                      ]
                    : []),
                  "Tidak melakukan transaksi atau perubahan data production untuk menguji artikel.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {["reports-analytics", "administration", "support-security"].includes(
            slug,
          ) && (
            <section className="rounded-xl border bg-card p-4 sm:p-6">
              <h2 className="text-lg font-semibold">
                Checklist sebelum tindak lanjut
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted-foreground">
                {[
                  "Hak akses, sumber data dan konteks sudah sesuai.",
                  ...(hasSection("dashboard-filter")
                    ? [
                        "Scope, periode, snapshot, mata uang dan batasan filter laporan direview.",
                      ]
                    : []),
                  ...(hasSection("dashboard-export")
                    ? [
                        "Preview dan metadata export sudah benar sebelum unduh atau cetak.",
                      ]
                    : []),
                  ...(hasSection("undangan-individual")
                    ? [
                        "Penerima, role, status undangan dan hasil SMTP telah diperiksa.",
                      ]
                    : []),
                  ...(hasSection("undangan-bulk")
                    ? [
                        "Preview setiap penerima telah direview; tidak mengirim ulang otomatis.",
                      ]
                    : []),
                  ...(hasSection("edit-user")
                    ? ["Perubahan user dan dampak akses telah disetujui."]
                    : []),
                  ...(hasSection("team-members")
                    ? ["Target team, anggota, role dan scope diperiksa."]
                    : []),
                  ...(hasSection("simpan-permission")
                    ? [
                        "Permission minimum, allowedScopes dan dampak pengguna telah direview.",
                      ]
                    : []),
                  ...(hasSection("support-reply")
                    ? [
                        "Tiket, penerima dan isi balasan benar; tidak ada secret.",
                      ]
                    : []),
                  ...(slug === "support-security"
                    ? [
                        "Password dan link reset hanya digunakan sendiri; sesi target diverifikasi terlebih dahulu.",
                      ]
                    : []),
                  "Tidak melakukan perubahan production untuk menguji panduan.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Link
            href="/internal/user-guide"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke semua panduan
          </Link>
        </article>
      </div>
    </div>
  );
}
