// Static, non-sensitive operational documentation. Module visibility mirrors ERP read permissions.
export interface GuideStep {
  title: string;
  detail: string;
  requiredPermissions?: readonly string[];
}
export interface GuideSection {
  id: string;
  title: string;
  audience: string;
  requiredPermissions?: readonly string[];
  steps: readonly GuideStep[];
  note?: string;
  example?: { title: string; lines: readonly GuideStep[] };
}
export interface GuideArticle {
  slug: string;
  title: string;
  category: string;
  description: string;
  permission: string;
  alternatePermissions?: readonly string[];
  readingMinutes: number;
  keywords: readonly string[];
  sections: readonly GuideSection[];
  questions: readonly GuideStep[];
}
export interface GuideSummary {
  slug: string;
  title: string;
  category: string;
  description: string;
  readingMinutes: number;
  searchText: string;
}

const articles: readonly GuideArticle[] = [
  {
    slug: "quotation",
    title: "Quotation & Tanda Tangan",
    category: "Client & CRM",
    description: "Buat penawaran dari lead, pilih paket dan harga, siapkan tanda tangan perusahaan, terbitkan PDF, lalu catat persetujuan klien.",
    permission: "crm.quotation.read",
    readingMinutes: 7,
    keywords: ["penawaran", "quotation", "signature", "ttd", "lead", "harga", "pdf", "kontrak", "approve"],
    sections: [
      {
        id: "siapkan-lead",
        title: "Siapkan lead calon klien",
        audience: "Sales / user berwenang",
        steps: [
          { title: "Buka CRM & Leads", detail: "Cari calon klien yang sudah ada. Jika belum ada dan memiliki akses membuat lead, klik Tambah Lead." },
          { title: "Lengkapi data", detail: "Isi Nama Perusahaan, PIC / Contact Person, Nomor Telepon dan Sales Assignee. Lengkapi email dan alamat bila tersedia agar identitas pada penawaran benar." },
          { title: "Simpan Lead", detail: "Klik Simpan Lead dan periksa kembali data perusahaan, kontak dan sales assignee. Hindari lead duplikat." },
        ],
        note: "Pembuatan quotation paket membutuhkan akses baca lead, baca quotation, create quotation dan update quotation. Cakupan data tetap diperiksa server.",
      },
      {
        id: "buat-quotation",
        title: "Buat quotation paket",
        audience: "Sales / user berwenang",
        steps: [
          { title: "Tambah Quotation", detail: "Buka Quotations, klik Tambah Quotation, cari lead menggunakan nama perusahaan, PIC atau kode lead, lalu pilih lead yang tepat." },
          { title: "Buat Quotation Paket", detail: "Klik Buat Quotation Paket. Periksa Client information. Gunakan alur paket untuk penawaran yang membutuhkan PDF dan signature." },
          { title: "Pilih Pricing model", detail: "Alternative Packages: klien memilih satu opsi; harga final baru ditentukan setelah approval. Combined Items: semua paket dibeli bersama dan total dijumlahkan." },
        ],
        example: { title: "Contoh model harga (nominal ilustratif)", lines: [
          { title: "Alternative Packages", detail: "Basic Rp3.000.000 atau Premium Rp5.000.000. Jika klien memilih Premium, nilai approval Rp5.000.000, bukan Rp8.000.000." },
          { title: "Combined Items", detail: "Desain Rp2.000.000 + Video Rp3.000.000 = total penawaran Rp5.000.000. Jika hanya satu paket dan total harus langsung terlihat, model ini juga dapat digunakan." },
        ] },
      },
      {
        id: "harga-draft",
        title: "Atur layanan, harga & simpan Draft",
        audience: "Sales / user berwenang",
        steps: [
          { title: "Isi nama paket dan layanan", detail: "Beri nama paket yang jelas. Centang minimal satu layanan per paket dari katalog; gunakan pencarian atau filter kategori. Maksimal 20 paket dan 100 layanan unik per quotation." },
          { title: "Quantity dan Unit Price (IDR)", detail: "Quantity bilangan bulat 1–10.000. Harga diketik 5000000 atau 5000000.00 tanpa Rp/pemisah ribuan. Package Total dihitung otomatis: Quantity × Unit Price." },
          { title: "Add Package dan cek total", detail: "Tambahkan paket sesuai kebutuhan. Combined Items tidak boleh berisi layanan yang tumpang tindih; satu layanan tidak boleh dicentang dua kali dalam satu paket." },
          { title: "Payment Terms & Additional Notes", detail: "Isi syarat pembayaran sesuai kesepakatan internal dan catatan ruang lingkup, periode, revisi atau masa berlaku. Maksimal 5.000 karakter masing-masing; terms tidak dibuat otomatis." },
          { title: "Simpan Draft", detail: "Klik Simpan Draft. Buka Detail & Packages, lalu Edit Packages jika perlu koreksi. Klik Preview Quotation untuk memeriksa dokumen A4. Simpan ulang Draft untuk menyegarkan snapshot pelanggannya." },
        ],
        example: { title: "Contoh isi paket (Combined Items)", lines: [
          { title: "Desain konten", detail: "Quantity 2 × Rp1.500.000 = Rp3.000.000" },
          { title: "Video pendek", detail: "Quantity 1 × Rp2.000.000 = Rp2.000.000" },
          { title: "Combined Total", detail: "Rp5.000.000" },
        ] },
        note: "Preview Draft memang belum bertanda tangan. Periksa nilai final, layanan, data klien dan terms sebelum penerbitan.",
      },
      {
        id: "identitas",
        title: "Atur identitas perusahaan",
        audience: "Owner",
        steps: [
          { title: "Buka Company Identity & Signature", detail: "Di halaman Quotations, klik Company Identity & Signature. Pada detail paket tersedia Company Identity." },
          { title: "Company Profile (OWNER)", detail: "Upload Logo resmi (PNG, JPEG atau WebP maksimal 500 KB), isi Company name, Company email, Company phone dan Company address. Gunakan logo resmi bila tersedia; logo referensi Q4 dapat dipilih bila diperlukan." },
          { title: "Authorized signatory", detail: "Cari user aktif yang berwenang membaca dan mengubah quotation. Pilih Penandatangan aktif, misalnya akun Owner sendiri, lalu isi Jabatan yang sesuai." },
          { title: "Simpan identitas", detail: "Klik Simpan identitas dan tunggu konfirmasi. Untuk setup pertama, logo harus dipilih dahulu agar tombol dapat aktif." },
        ],
        note: "Pengaturan dilakukan sekali hingga ada perubahan. Mengganti penandatangan menghapus signature aktif sebelumnya; tidak mengubah snapshot yang sudah diterbitkan.",
      },
      {
        id: "tanda-tangan",
        title: "Upload tanda tangan sendiri",
        audience: "Penandatangan yang ditunjuk",
        steps: [
          { title: "Gunakan akun penandatangan", detail: "Jika Owner menunjuk dirinya sendiri, tetap gunakan akun Owner. Jika menunjuk user lain, user tersebut wajib login dengan akunnya sendiri." },
          { title: "Buka Tanda tangan saya", detail: "Kembali ke Company Identity & Signature setelah identitas tersimpan. Section Tanda tangan saya muncul untuk penandatangan yang memenuhi syarat." },
          { title: "Upload tanda tangan sendiri", detail: "Pilih PNG, JPEG atau WebP maksimal 500 KB; PNG transparan direkomendasikan. Periksa preview agar tidak terpotong atau buram." },
          { title: "Simpan signature", detail: "Centang Saya mengunggah tanda tangan milik saya sendiri, lalu klik Simpan signature. Pastikan muncul Signature aktif tersedia." },
        ],
        note: "Owner tidak dapat mengunggah signature orang lain. Cabut atau ganti signature hanya berpengaruh pada penerbitan berikutnya.",
      },
      {
        id: "terbitkan",
        title: "Terbitkan quotation bertanda tangan",
        audience: "Penandatangan yang ditunjuk",
        steps: [
          { title: "Buka Draft yang telah direview", detail: "Login sebagai penandatangan yang ditunjuk dengan signature aktif dan akses quotation. Buka Quotations → Detail & Packages." },
          { title: "Klik Mark as Sent", detail: "Pada Quotation Workflow pilih Mark as Sent. Periksa identitas perusahaan yang muncul di dialog." },
          { title: "Pilih persetujuan tanda tangan", detail: "Pilih Saya menyetujui penggunaan tanda tangan saya (...) pada quotation ini. Opsi ini hanya tampil bagi penandatangan yang memenuhi syarat. Klik Konfirmasi." },
          { title: "Pastikan status SENT", detail: "Isi penawaran menjadi terkunci. Identitas dan signature disimpan sebagai snapshot penerbitan. Jangan terbitkan sebelum isi penawaran benar." },
        ],
        example: { title: "Ilustrasi pilihan penerbitan", lines: [
          { title: "Terbitkan tanpa tanda tangan", detail: "Opsi bagi pengguna dengan akses yang sesuai; jangan pilih jika prosedur perusahaan mewajibkan signature." },
          { title: "Saya menyetujui penggunaan tanda tangan saya (...) pada quotation ini.", detail: "Opsi penandatangan aktif yang berwenang, kemudian klik Konfirmasi." },
        ] },
        note: "Mark as Sent bukan tombol kirim email. Status SENT tidak berarti klien telah menerima PDF atau menyetujui penawaran.",
      },
      {
        id: "pdf",
        title: "Unduh PDF dan kirim ke klien",
        audience: "User dengan akses baca quotation",
        steps: [
          { title: "Preview Quotation", detail: "Buka kembali preview setelah status SENT. Jika diterbitkan bertanda tangan, header preview menunjukkan Signed snapshot." },
          { title: "Download PDF atau Print", detail: "Unduh hasilnya dan pastikan nomor/tanggal, identitas klien, layanan, nominal, terms, notes, serta Best Regards dengan tanda tangan dan nama/jabatan sudah benar." },
          { title: "Kirim PDF secara manual", detail: "Bagikan PDF melalui kanal resmi perusahaan, misalnya email bisnis. Simpan bukti pengiriman sesuai prosedur tim." },
        ],
        note: "PDF yang telah diterbitkan tanpa signature tidak berubah setelah upload signature baru. Jika penawaran harus direvisi, proses status lama secara benar (Withdraw bila sesuai) dan buat Draft baru.",
      },
      {
        id: "approval",
        title: "Catat persetujuan klien",
        audience: "User berwenang melakukan approval",
        steps: [
          { title: "Tunggu persetujuan aktual", detail: "Jangan klik approve hanya karena sudah mengirim PDF. Simpan bukti kesepakatan klien sesuai prosedur internal." },
          { title: "Pilih paket yang disetujui", detail: "Buka detail quotation SENT. Alternative Packages: pilih radio paket yang benar-benar disetujui. Combined Items: periksa total keseluruhan." },
          { title: "Approve Quotation", detail: "Klik Approve Quotation → Konfirmasi. Periksa Approved amount dan status APPROVED. Nominal dan layanan menjadi dasar Contract; lanjutkan di modul Clients & Contracts." },
        ],
        note: "Jika klien menolak, gunakan Reject; jika kedaluwarsa, Mark as Expired. Withdraw tersedia untuk DRAFT/SENT sesuai akses dan kondisi. Status terminal tidak kembali ke Draft.",
      },
    ],
    questions: [
      { title: "Kenapa Simpan identitas berwarna abu-abu?", detail: "Pada konfigurasi pertama, pilih logo resmi atau Gunakan logo referensi Q4. Periksa kembali field wajib." },
      { title: "Kenapa Tanda tangan saya tidak muncul?", detail: "Simpan identitas terlebih dahulu, pastikan penandatangan aktif sudah ditetapkan, memiliki akses quotation, dan login sebagai akun yang ditunjuk." },
      { title: "Kenapa tidak ada pilihan signature saat Mark as Sent?", detail: "Periksa akun penandatangan, signature aktif, kewenangan dan status Draft. Opsi tanda tangan tidak dapat dipilih oleh orang lain." },
      { title: "Kenapa PDF masih Unsigned?", detail: "Preview Draft selalu tanpa signature. Quotation yang sudah terbit tanpa signature tidak ikut berubah saat signature baru disimpan." },
      { title: "Kenapa Awaiting Package Selection?", detail: "Normal pada Alternative Packages sebelum satu paket dipilih dan disetujui." },
      { title: "Kenapa tidak ada tombol Buat Quotation Paket?", detail: "Periksa permission baca lead, baca quotation, create dan update quotation serta cakupan data. Hubungi administrator bila diperlukan." },
      { title: "Bagaimana dengan quotation Legacy?", detail: "Jika masih Draft, tanpa contract, dan memiliki akses update, pilih Configure Packages. Periksa ulang harga dan layanan karena konversi mengganti pricing." },
    ],
  },
  {
    slug: "crm-leads",
    title: "CRM & Leads",
    category: "Client & CRM",
    description: "Kelola calon klien, Sales Assignee, status pipeline, riwayat kerja dan tindak lanjut sesuai hak akses Anda.",
    permission: "crm.lead.read",
    readingMinutes: 8,
    keywords: ["crm", "lead", "sales", "prospek", "pipeline", "pic", "assignee", "calon klien", "status", "won", "lost"],
    sections: [
      {
        id: "dashboard-crm",
        title: "Kenali dashboard CRM & Leads",
        audience: "User dengan akses baca lead",
        steps: [
          { title: "Buka CRM & Leads", detail: "Masuk ke menu CRM & Leads. Total Lead menunjukkan jumlah lead dalam cakupan akses akun Anda, bukan selalu seluruh data perusahaan." },
          { title: "Baca ringkasan pipeline", detail: "Lead Baru menghitung NEW, Qualified menghitung QUALIFIED, dan Won menghitung WON. Kartu ringkasan tidak mengikuti filter pencarian tabel." },
          { title: "Cari lead", detail: "Gunakan kolom Cari lead dengan kode LEAD, nama perusahaan, PIC, email atau nomor telepon. Pilih Semua Status atau status tertentu, lalu gunakan pagination untuk melihat hasil lain." },
        ],
        note: "Akses lead mengikuti permission dan cakupan data. OWN berarti lead yang ditugaskan kepada akun Anda; TEAM berarti lead anggota tim yang termasuk cakupan; ALL berarti seluruh lead yang dapat diakses melalui permission tersebut.",
      },
      {
        id: "buat-lead",
        title: "Daftarkan calon klien",
        audience: "Sales / user dengan permission create lead",
        steps: [
          { title: "Periksa apakah sudah ada", detail: "Cari perusahaan, PIC atau kontak dahulu. Jika lead sudah terdaftar, gunakan Lihat Detail atau Edit Lead sesuai hak akses agar tidak terjadi pencatatan ganda." },
          { title: "Klik Tambah Lead", detail: "Pada halaman CRM & Lead Management, klik Tambah Lead. Isi Nama Perusahaan, PIC / Contact Person, Nomor Telepon dan Sales Assignee; semua field tersebut wajib." },
          { title: "Lengkapi informasi tambahan", detail: "Email opsional tetapi harus valid apabila diisi. Isi Industry, Lead Source (Website, Referral, WhatsApp, Instagram, Facebook, Google Ads, Event atau Lainnya), Estimated Value bila diketahui, dan Alamat. Estimated Value tidak boleh negatif." },
          { title: "Pilih Sales Assignee", detail: "Tentukan user aktif yang bertanggung jawab dan memenuhi akses baca serta update lead. Menugaskan kepada user selain diri sendiri memerlukan permission crm.lead.assign; perubahan assignee juga memerlukan permission tersebut." },
          { title: "Klik Simpan Lead", detail: "Tunggu notifikasi berhasil. Sistem membuat Lead Code otomatis. Periksa kembali status awal NEW dan assignee yang tercatat." },
        ],
        example: { title: "Ilustrasi pengisian lead (data fiktif)", lines: [
          { title: "Nama Perusahaan", detail: "PT Contoh Kreatif" },
          { title: "PIC / Contact Person", detail: "Kontak contoh" },
          { title: "Lead Source", detail: "Website" },
          { title: "Estimated Value", detail: "15000000 (Rp15.000.000; perkiraan, bukan invoice atau kontrak)" },
          { title: "Sales Assignee", detail: "Pilih Sales aktif yang berwenang; tidak perlu membuat akun baru hanya untuk mencatat lead." },
        ] },
      },
      {
        id: "detail-lead",
        title: "Buka detail dan perbarui data lead",
        audience: "User dengan akses baca atau update lead",
        steps: [
          { title: "Lihat Detail", detail: "Di tabel CRM, buka menu aksi (titik tiga) pada lead yang tepat, lalu pilih Lihat Detail. Header menunjukkan perusahaan, status, Lead Code, Estimated Value dan Sales." },
          { title: "Periksa Overview", detail: "Tinjau informasi perusahaan, PIC, kontak, lead source, assignee, tanggal dibuat, dan terakhir diupdate. Gunakan tab terkait sesuai permission aktivitas, proposal atau quotation." },
          { title: "Edit Lead", detail: "Kembali ke daftar CRM, buka menu aksi lalu pilih Edit Lead jika memiliki permission update. Koreksi informasi dan Status, atau ubah Sales Assignee jika berwenang. Klik Simpan Perubahan." },
        ],
        note: "Hapus Lead bersifat permanen dan memerlukan permission delete. Server menolak penghapusan jika sudah memiliki proposal atau quotation. Untuk lead yang tidak jadi, gunakan LOST sesuai kondisi sebenarnya; jangan menghapus riwayat hanya untuk merapikan pipeline.",
      },
      {
        id: "pipeline",
        title: "Kelola status pipeline",
        audience: "Sales / user dengan akses update lead",
        steps: [
          { title: "Identifikasi tahap yang benar", detail: "NEW untuk prospek baru; QUALIFIED setelah kebutuhan, relevansi dan potensi telah dikualifikasi; PROPOSAL ketika penawaran dibahas/disiapkan; NEGOTIATION selama pembahasan harga atau ruang lingkup." },
          { title: "Catat hasil aktual", detail: "WON jika calon klien benar-benar setuju untuk menjadi klien; LOST jika kesempatan tidak berlanjut. Status bukan bukti pembayaran dan Estimated Value bukan omzet." },
          { title: "Simpan perubahan", detail: "Buka menu aksi Edit Lead, pilih Status berdasarkan kondisi aktual, lalu Simpan Perubahan. Jangan memajukan status hanya karena sebuah dokumen dibuat." },
        ],
        example: { title: "Contoh alur kerja internal, bukan transisi paksa", lines: [
          { title: "NEW → QUALIFIED", detail: "Prospek masuk dan kebutuhan dikonfirmasi." },
          { title: "PROPOSAL → NEGOTIATION", detail: "Bahas ruang lingkup, penawaran dan revisi sesuai kebutuhan klien." },
          { title: "WON / LOST", detail: "Catat hasil aktual dari kesepakatan atau penolakan." },
        ] },
        note: "Status lead, activity, proposal dan quotation adalah status yang berbeda. Perubahan status lead dilakukan melalui Edit Lead; jangan menganggap semua objek berubah otomatis.",
      },
      {
        id: "aktivitas",
        title: "Catat Activity & jadwalkan Follow Up",
        audience: "User dengan akses Activity; create/update sesuai permission",
        requiredPermissions: ["crm.activity.read"],
        steps: [
          { title: "Buka tab Activity", detail: "Dari Lihat Detail, buka Activity untuk memeriksa Activity Timeline: riwayat komunikasi dan jadwal follow-up. Klik Tambah Activity jika memiliki akses create." },
          { title: "Isi Activity Type, Subject, Description", detail: "Pilih Call, WhatsApp, Email, Meeting, Visit atau Note. Tulis Subject dan Description yang jelas; keduanya wajib. Ini pencatatan, bukan tombol otomatis menghubungi klien." },
          { title: "Pilih Status dan Activity Date", detail: "Scheduled untuk jadwal yang belum terjadi, Completed jika aktivitas sudah dilakukan, Cancelled jika batal. Activity Date wajib diisi dengan waktu yang sesuai. Isi Result bila ada hasil komunikasi." },
          { title: "Tentukan Next Follow Up", detail: "Jika perlu tindak lanjut, isi Next Follow Up. Saat Simpan Activity, sistem juga membuat satu activity baru berstatus SCHEDULED dengan subject Follow Up: diikuti subject awal. Periksa timeline agar tidak membuat jadwal duplikat." },
          { title: "Update activity setelah follow-up", detail: "Gunakan menu aksi Edit Activity sesuai permission, isi hasil dan ubah status ke Completed atau Cancelled sesuai kondisi. Periksa tanggal dan catatan, lalu Simpan Perubahan." },
        ],
        example: { title: "Contoh catatan follow-up (data fiktif)", lines: [
          { title: "Activity Type / Status", detail: "WhatsApp / Completed" },
          { title: "Subject", detail: "Konfirmasi kebutuhan social media" },
          { title: "Description / Result", detail: "Klien membutuhkan pengelolaan konten; minta brief dan akan membahas paket." },
          { title: "Next Follow Up", detail: "Pilih tanggal dan jam berikutnya; activity Scheduled terpisah akan dibuat saat simpan." },
        ] },
        note: "Next Follow Up mencatat jadwal di ERP, bukan otomatis mengirim WhatsApp atau email. Update jadwal/hasil pada activity yang tepat dan periksa kembali timeline.",
      },
      {
        id: "proposal",
        title: "Catat proposal",
        audience: "User dengan akses Proposal; create/update sesuai permission",
        requiredPermissions: ["crm.proposal.read"],
        steps: [
          { title: "Buka tab Proposal", detail: "Dari detail lead, buka Proposal lalu klik Buat Proposal jika diizinkan. Proposal mencatat penawaran/ruang lingkup yang telah disusun, berbeda dengan quotation paket yang memiliki pricing dan dokumen PDF." },
          { title: "Isi data proposal", detail: "Lengkapi Subject, Amount (angka tidak negatif), Proposal Date dan Valid Until. Tanggal berlaku tidak boleh lebih awal dari tanggal proposal. File URL opsional: gunakan tautan dokumen resmi yang boleh dibagikan, bukan tautan dengan credential." },
          { title: "Simpan Proposal", detail: "Klik Simpan Proposal. Nomor PROP dibuat otomatis; periksa detail, amount, masa berlaku dan status DRAFT." },
          { title: "Catat status sesuai keadaan", detail: "Gunakan Edit Proposal dari menu aksi. Pilih Draft, Sent, Approved, Rejected, Expired atau Withdrawn berdasarkan kondisi sebenarnya, kemudian Simpan Perubahan. Periksa bukti pengiriman dan persetujuan; menyimpan status tidak otomatis mengirim dokumen." },
        ],
        note: "Proposal berbeda dari quotation paket dan tidak menggantikan workflow signature quotation. Hapus Proposal hanya diizinkan server untuk DRAFT dengan permission delete dan akses yang sesuai.",
      },
      {
        id: "quotation",
        title: "Lanjutkan ke Quotation Paket",
        audience: "User dengan akses Quotation; create/update sesuai permission",
        requiredPermissions: ["crm.quotation.read"],
        steps: [
          { title: "Buka tab Quotation", detail: "Pada detail lead, pilih Quotation untuk melihat penawaran terkait. Gunakan Buat Quotation Paket jika memiliki permission baca lead, baca quotation, create dan update quotation; cakupan data juga diperiksa server." },
          { title: "Lengkapi isi penawaran", detail: "Pilih pricing model Alternative Packages atau Combined Items, isi paket, harga, terms dan notes. Simpan Draft dan review. Untuk penawaran PDF bertanda tangan gunakan alur Quotation Paket, bukan proposal biasa." },
          { title: "Terbitkan dan catat persetujuan", detail: "Ikuti panduan Quotation & Tanda Tangan untuk penerbitan melalui Mark as Sent, unduh PDF, kirim manual dan catat approval aktual klien. Quotation APPROVED bukan berarti lead otomatis WON." },
        ],
        note: "Pilih paket yang benar-benar disetujui. Jangan mengubah status lead hanya karena quotation telah dibuat atau diterbitkan.",
      },
      {
        id: "lanjut-ke-client",
        title: "Hasil sales: WON atau LOST",
        audience: "Sales / user berwenang",
        steps: [
          { title: "Pastikan kesepakatan aktual", detail: "Periksa komunikasi dan kesepakatan klien. Untuk pekerjaan dari quotation, pastikan dokumen dan nominal yang disetujui sudah tercatat sebelum melanjutkan proses kontrak." },
          { title: "Perbarui status lead", detail: "Jika kesepakatan telah benar-benar tercapai, buka Edit Lead dan pilih Won. Jika kesempatan tidak berlanjut, pilih Lost; simpan perubahan sesuai kondisi." },
          { title: "Serahkan ke proses Clients & Contracts", detail: "Pembuatan Client dari lead merupakan proses terpisah; sumber lead harus WON. Contract yang bersumber dari quotation harus menggunakan quotation APPROVED dari lead yang membentuk Client tersebut. Jangan membuat record duplikat atau menandai pembayaran sebagai lunas tanpa bukti." },
        ],
        note: "Lead WON bukan Client otomatis dan bukan bukti pembayaran. Pengguna yang berwenang melanjutkan proses di Clients & Contracts sesuai permission dan cakupan data.",
      },
    ],
    questions: [
      { title: "Kenapa saya tidak menemukan lead tertentu?", detail: "Periksa pencarian, filter status, pagination dan cakupan akses OWN/TEAM/ALL. Pastikan Sales Assignee benar. Hubungi administrator jika scope perlu disesuaikan." },
      { title: "Kenapa Tambah Lead atau Edit Lead tidak muncul?", detail: "Tombol mengikuti permission create/update lead. Hak baca saja tidak memberi kewenangan mengubah data." },
      { title: "Kenapa pilihan Sales Assignee kosong atau assignment ditolak?", detail: "Daftar Sales memuat user aktif yang memenuhi baca dan update lead. Menetapkan lead ke user lain atau mengganti assignee memerlukan permission crm.lead.assign. Periksa hak akses atau minta bantuan administrator." },
      { title: "Kenapa Estimated Value berbeda dengan nilai kontrak?", detail: "Estimated Value adalah perkiraan nilai potensi lead. Nominal final ditentukan melalui kesepakatan dan quotation/contract yang sesuai." },
      { title: "Kenapa ada dua activity setelah Simpan Activity?", detail: "Saat Next Follow Up diisi, sistem membuat catatan awal dan satu activity Scheduled tambahan. Periksa timeline sebelum membuat follow-up manual lagi.", requiredPermissions: ["crm.activity.read"] },
      { title: "Apakah Proposal Sent otomatis mengirim email?", detail: "Tidak. Status mencatat keadaan proposal; file atau tautan dikirim melalui kanal resmi sesuai prosedur.", requiredPermissions: ["crm.proposal.read"] },
      { title: "Kenapa tidak bisa menghapus lead?", detail: "Server menolak jika lead sudah memiliki proposal atau quotation; penghapusan juga membutuhkan permission delete dan cakupan yang sesuai." },
      { title: "Apakah Quotation APPROVED otomatis membuat Client?", detail: "Tidak. Lead WON diperlukan untuk pembuatan Client dari lead, lalu proses Client dan Contract dilakukan terpisah oleh user berwenang.", requiredPermissions: ["crm.quotation.read"] },
    ],
  },
  {
    slug: "clients-contracts",
    title: "Clients & Contracts",
    category: "Client & CRM",
    description: "Kelola profil klien, Account Manager, Contact Person dan kontrak kerja sesuai hak akses, dari onboarding sampai serah terima operasional.",
    permission: "client.read",
    readingMinutes: 8,
    keywords: ["client", "klien", "account manager", "onboarding", "perusahaan", "layanan klien"],
    sections: [
      {
        id: "daftar-client",
        title: "Buka daftar Client",
        audience: "User dengan akses baca Client",
        steps: [
          { title: "Buka Clients & Contracts", detail: "Menu menampilkan Client Management. Gunakan Cari client dan filter Semua Status, Active atau Inactive. Reset filter mengembalikan pencarian dan halaman awal." },
          { title: "Cek perusahaan yang sudah terdaftar", detail: "Cari sebelum menambah data. Periksa kode client, nama perusahaan, account manager dan status. Gunakan Previous/Next bila hasil lebih dari satu halaman." },
          { title: "Buka detail", detail: "Klik nama perusahaan pada tabel untuk membuka halaman detail (Lihat Detail pada menu aksi membuka ringkasan). Tab Overview menampilkan informasi perusahaan, Layanan Klien, Account Manager dan ringkasan data terkait." },
        ],
        note: "Daftar mengikuti permission dan cakupan akses akun. Jika data tidak muncul, periksa filter serta penanggung jawab; jangan membuat duplikat untuk mengatasi keterbatasan akses.",
      },
      {
        id: "buat-client",
        title: "Tambahkan Client dan pilih Account Manager",
        audience: "User dengan permission client.create",
        steps: [
          { title: "Klik Tambah Client", detail: "Isi Nama Perusahaan (minimal dua karakter). Lengkapi Industry, Business Type, Website (URL valid) dan Alamat jika tersedia." },
          { title: "Tentukan penanggung jawab", detail: "Pilih Account Manager dari pilihan user yang memenuhi akses client.read dan client.update. Pilih Active atau Inactive sesuai hubungan dengan perusahaan." },
          { title: "Centang Layanan Klien", detail: "Checklist opsional Layanan Klien memuat 19 pilihan katalog. Pilih layanan yang benar-benar digunakan klien; ini bukan rincian harga quotation atau kontrak." },
          { title: "Klik Simpan Client", detail: "Periksa data baru dalam daftar dan buka Overview. Form Tambah Client saat ini membuat profil langsung; tidak mempunyai field Source Lead. Jika kontrak harus bersumber dari quotation, ikuti proses linkage yang sah terlebih dahulu." },
        ],
        example: { title: "Contoh profil (data fiktif)", lines: [
          { title: "Nama Perusahaan", detail: "PT Contoh Nusantara" },
          { title: "Industry / Business Type", detail: "Retail / B2C" },
          { title: "Account Manager / Status", detail: "Pilih petugas yang bertanggung jawab / Active" },
        ] },
      },
      {
        id: "detail-client",
        title: "Periksa dan perbarui profil",
        audience: "User dengan akses baca; perubahan memerlukan client.update",
        steps: [
          { title: "Buka Overview", detail: "Periksa Company Name, Industry, Business Type, Website, Address serta kontak Account Manager. Kartu Source Lead hanya ditampilkan bila detail sumber tersedia." },
          { title: "Klik Edit Client", detail: "Ubah field yang diperlukan termasuk status, Account Manager atau Layanan Klien sesuai hak akses dan cakupan data. Simpan perubahan." },
          { title: "Review kembali setelah menyimpan", detail: "Jika sistem meminta memuat ulang karena data berubah, lakukan reload dan cek ulang nilai sebelum mengedit lagi. Perubahan checklist menggunakan versi data client." },
        ],
        note: "Profil Active bukan bukti kontrak aktif atau pembayaran lunas. Hapus data hanya bila benar-benar salah, berwenang, dan tidak memiliki relasi yang diblokir server.",
      },
      {
        id: "contact-person",
        title: "Kelola Contact Person dan PIC utama",
        audience: "User dengan akses Contact Person; create/update sesuai permission",
        requiredPermissions: ["client.contact.read"],
        steps: [
          { title: "Buka tab Contact Person", detail: "Cari PIC yang sudah ada sebelum menambah. Klik Tambah Contact Person bila memiliki permission client.contact.create." },
          { title: "Lengkapi identitas PIC", detail: "Isi Nama Lengkap dan Jabatan (minimal dua karakter), Email yang valid, serta Department, Telepon dan Mobile bila tersedia. Pilih status Active atau Inactive." },
          { title: "Tentukan kontak utama", detail: "Centang Primary Contact jika PIC ini memang kontak utama. Menetapkan primary baru akan menghapus penanda primary pada kontak lain untuk client yang sama." },
          { title: "Akun Login Client Portal", detail: "Opsional: pilih akun portal yang sudah tersedia dan sah untuk perusahaan serta PIC tersebut. Jika belum ada akun yang benar, pilih Tidak dihubungkan. Menghubungkan kontak bukan proses membuat akun atau mengirim undangan." },
          { title: "Simpan dan verifikasi", detail: "Klik Simpan Contact. Pastikan nama, email, status dan penanda primary benar. Gunakan Edit Contact Person sesuai permission untuk koreksi." },
        ],
        note: "Jangan menghubungkan akun login milik perusahaan lain. Server memvalidasi akun portal dan akses; jangan meminjam akun atau membagikan password.",
      },
      {
        id: "kontrak-draft",
        title: "Siapkan kontrak kerja",
        audience: "User dengan akses Contract; pembuatan memerlukan contract.create",
        requiredPermissions: ["contract.read"],
        steps: [
          { title: "Buka tab Contract", detail: "Cari kontrak yang sudah ada, termasuk Draft, Active, Expired dan Terminated. Klik Tambah Contract bila kontrak baru memang diperlukan." },
          { title: "Isi data dasar", detail: "Isi Judul Contract (minimal dua karakter), Contract Type bila tersedia, Start Date dan End Date. End Date wajib lebih besar dari Start Date." },
          { title: "Konfirmasi dasar nilai", detail: "Isi Nilai Contract (angka tidak negatif) dan Currency sesuai perjanjian jika kontrak benar-benar berdiri sendiri. Bila menggunakan penawaran paket yang disetujui, nilai dan mata uang harus mengikuti sumber tersebut; jangan mengisi kontrak manual untuk melewati kontrol quotation." },
          { title: "Lengkapi kesepakatan", detail: "Isi Payment Term, SLA Terms, Terms & Conditions dan Document URL (URL valid, opsional) sesuai dokumen resmi. Jangan memasukkan credential atau tautan publik yang membocorkan dokumen." },
          { title: "Simpan Draft untuk review", detail: "Pilih Draft jika kesepakatan belum siap dijalankan. Klik Simpan Contract; nomor CTR dibuat oleh sistem. Periksa Detail Contract sebelum mengaktifkan." },
        ],
        example: { title: "Contoh kontrak independen (ilustrasi)", lines: [
          { title: "Judul / periode", detail: "Layanan Konten Q1 / 1 Januari – 31 Maret" },
          { title: "Nilai dan Currency", detail: "15000000 / IDR, sesuai dokumen kesepakatan" },
          { title: "Status awal", detail: "Draft, hingga review selesai" },
        ] },
      },
      {
        id: "kontrak-quotation",
        title: "Gunakan Quotation APPROVED sebagai sumber",
        audience: "User dengan akses baca Contract dan Quotation",
        requiredPermissions: ["contract.read", "crm.quotation.read"],
        steps: [
          { title: "Pastikan lead dan client terhubung", detail: "Server mendukung pembuatan Client dari sourceLeadId dengan lead WON dan hanya sekali per lead. Pada UI yang diaudit, Tambah Client dan Edit Client belum menyediakan picker Source Lead; bila client belum terhubung, minta administrator menyiapkan alur konversi resmi. Jangan mengubah database atau membuat Client duplikat." },
          { title: "Pilih Quotation di Tambah Contract", detail: "Dropdown memuat quotation APPROVED dari lead sumber client yang sama. Jika tidak ada pilihan, periksa linkage client, akses quotation, status dan apakah penawaran paket sudah digunakan." },
          { title: "Periksa layanan dan nilai terkunci", detail: "Untuk quotation paket, jumlah diset dari approved amount dengan currency IDR; Input Nilai Contract dan Currency menjadi read-only. Layanan terkait disalin ke contract sebagai snapshot." },
          { title: "Simpan dan periksa sumber", detail: "Lengkapi periode serta terms lalu Simpan Contract. Satu priced quotation hanya dapat digunakan untuk satu contract. Gunakan contract existing atau prosedur renewal yang berlaku jika perlu melanjutkan layanan." },
        ],
        note: "Quotation APPROVED tidak otomatis menciptakan Client maupun Contract. Source Quotation tidak dapat diganti melalui Edit Contract. Jangan mengganti sumber dengan Tanpa Quotation hanya agar proses lolos.",
      },
      {
        id: "status-kontrak",
        title: "Review status, periode dan renewal",
        audience: "User dengan akses Contract; perubahan memerlukan contract.update",
        requiredPermissions: ["contract.read"],
        steps: [
          { title: "Buka Detail Contract", detail: "Periksa judul, periode, nominal, dokumen, terms dan status. Jangan menyamakan nilai kontrak dengan invoice yang telah dibayar." },
          { title: "Gunakan Edit Contract", detail: "Jika berwenang, perbarui informasi yang boleh diubah. Active untuk kontrak yang sudah sah dijalankan; Expired untuk masa kontrak yang sudah berakhir; Terminated untuk penghentian sesuai dokumen. Jangan memilih status hanya untuk meloloskan proses." },
          { title: "Atur Renewal Reminder", detail: "Centang Renewal Reminder bila tim perlu menindaklanjuti perpanjangan. Verifikasi tanggal akhir dan follow-up secara nyata; pengaturan ini bukan bukti email terkirim atau kontrak baru terbit." },
          { title: "Hindari penghapusan berisiko", detail: "Server mempunyai proteksi penghapusan atas data terkait termasuk project, recurring billing, attachment dan invoice. Kontrak dari quotation paket hanya boleh dihapus saat Draft dan tanpa relasi yang diblokir." },
        ],
      },
      {
        id: "serah-terima",
        title: "Serah terima ke tim operasional",
        audience: "Account Manager / user dengan akses Contract",
        requiredPermissions: ["contract.read"],
        steps: [
          { title: "Pastikan data client konsisten", detail: "Periksa perusahaan, penanggung jawab, layanan dan kesepakatan yang berlaku agar tim tidak mengerjakan ruang lingkup yang salah." },
          { title: "Review kontrak resmi", detail: "Periksa status, periode, nilai, payment term dan dokumen. Jangan menggunakan Draft sebagai bukti aktivasi atau menganggap Active sebagai pembayaran." },
          { title: "Koordinasikan pekerjaan dan tagihan", detail: "Serahkan informasi kepada tim Project dan Finance sesuai kewenangan masing-masing. Pembuatan pekerjaan/invoice mengikuti modul dan validasi terpisah; membuka panduan tidak menjalankan proses apa pun." },
        ],
      },
    ],
    questions: [
      { title: "Kenapa Account Manager tidak muncul?", detail: "Pilihan berasal dari user eligible dengan akses client.read dan client.update. Jika terjadi gagal memuat, coba ulang sesuai UI; bila tetap kosong hubungi administrator." },
      { title: "Kenapa profil client tidak terlihat?", detail: "Periksa pencarian, filter status, pagination dan cakupan akses. Pastikan Anda memiliki akses yang sesuai untuk perusahaan tersebut." },
      { title: "Apakah Tambah Client otomatis menghubungkan lead WON?", detail: "Tidak. Form Tambah Client saat ini tidak memiliki field Source Lead. Gunakan proses konversi resmi apabila hubungan sumber diperlukan." },
      { title: "Apakah memilih Akun Login Client Portal mengirim undangan?", detail: "Tidak. Ini menghubungkan Contact Person dengan akun portal yang sudah ada; undangan atau pembuatan akun dilakukan melalui proses lain.", requiredPermissions: ["client.contact.read"] },
      { title: "Kenapa PIC primary berubah?", detail: "Server menghapus penanda primary pada kontak lama ketika kontak baru ditetapkan sebagai primary.", requiredPermissions: ["client.contact.read"] },
      { title: "Kenapa quotation tidak tersedia atau nominal terkunci?", detail: "Dropdown bergantung pada sourceLeadId, quotation APPROVED, cakupan akses dan kontrak existing. Quotation paket mengunci nilai dan IDR sesuai approval.", requiredPermissions: ["contract.read", "crm.quotation.read"] },
      { title: "Kenapa tidak dapat mengubah tanggal atau menghapus kontrak?", detail: "End Date harus setelah Start Date. Penghapusan juga dibatasi oleh relasi dan status kontrak; perubahan bergantung pada izin dan validasi server.", requiredPermissions: ["contract.read"] },
      { title: "Apakah Renewal Reminder mengaktifkan atau memperpanjang kontrak?", detail: "Tidak. Periksa kontrak dan lakukan proses tindak lanjut resmi; reminder tidak membuktikan perpanjangan atau pembayaran.", requiredPermissions: ["contract.read"] },
    ],
  },
  {
    slug: "master-data-workflow",
    title: "Master Data & Workflow",
    category: "Operations",
    description: "Siapkan data referensi operasional, periksa alur standar dan pahami dampak perubahan master sesuai akses Anda.",
    permission: "master.service.read",
    alternatePermissions: ["workflow.template.read"],
    readingMinutes: 7,
    keywords: ["master data", "workflow", "operasional", "referensi", "standardisasi"],
    sections: [
      {
        id: "kenali-master-data",
        title: "Buka Master Data & Workflow",
        audience: "User dengan salah satu akses baca Master Service atau Workflow Template",
        steps: [
          { title: "Buka modul", detail: "Gunakan menu Operations → Master Data & Workflow atau tombol Buka Master Data & Workflow di panduan ini. Akses halaman menggunakan salah satu permission baca Master Service atau Workflow Template." },
          { title: "Pilih tab yang tersedia", detail: "Tab Service Category dan Master Service mengikuti master.service.read; Workflow Template mengikuti workflow.template.read. Jika akun hanya memiliki akses workflow, tab tersebut tetap dapat dibuka melalui panduan walaupun menu sidebar Master Data belum tampil." },
          { title: "Periksa kewenangan sebelum mengubah", detail: "Hak baca tidak otomatis memberi create, update, delete. Operasi master juga memerlukan scope ALL pada permission yang sesuai; bila server menolak, hubungi administrator. Jangan mengubah data referensi hanya untuk mengatasi error akses." },
        ],
        note: "Data master digunakan bersama oleh proses operasional. Rencanakan perubahan dan periksa dampaknya lebih dulu.",
      },
      {
        id: "service-category",
        title: "Buat Service Category",
        audience: "User dengan master.service.read; tambah kategori memerlukan master.service.create",
        requiredPermissions: ["master.service.read"],
        steps: [
          { title: "Buka Service Category", detail: "Cari code, nama atau deskripsi kategori; filter status Aktif/Tidak Aktif. Periksa apakah kategori yang dibutuhkan sudah ada sebelum klik Tambah Kategori." },
          { title: "Isi Category Code dan Nama Kategori", detail: "Code terdiri dari 2–50 karakter huruf besar, angka, underscore atau tanda hubung. Nama 2–150 karakter. Gunakan code dan nama yang unik. Deskripsi opsional maksimal 1.000 karakter." },
          { title: "Atur Sort Order dan Kategori Aktif", detail: "Isi Sort Order bilangan bulat 0–9999; angka lebih kecil muncul lebih dahulu. Centang Kategori Aktif bila siap dipakai sebagai referensi layanan." },
          { title: "Simpan Kategori", detail: "Klik Simpan Kategori dan periksa nama, status dan urutan pada tabel. Gunakan tombol Edit → Simpan Perubahan jika perlu koreksi dan memiliki akses." },
        ],
        example: { title: "Contoh kategori (ilustrasi, bukan data yang harus dibuat)", lines: [
          { title: "Category Code", detail: "CONTENT_PRODUCTION" },
          { title: "Nama Kategori / Sort Order", detail: "Content Production / 20" },
          { title: "Status", detail: "Aktif setelah disetujui tim" },
        ] },
      },
      {
        id: "master-service",
        title: "Buat Master Service",
        audience: "User dengan master.service.read; tambah layanan memerlukan master.service.create",
        requiredPermissions: ["master.service.read"],
        steps: [
          { title: "Cari layanan yang sudah tersedia", detail: "Buka Master Service. Cari code atau nama service, filter status/kategori, lalu periksa halaman berikutnya bila perlu." },
          { title: "Klik Tambah Service", detail: "Isi Code (2–50 karakter, disimpan uppercase), Nama Service (2–150 karakter), dan Deskripsi opsional (maksimal 500 karakter). Gunakan code unik; ini bukan harga jual atau nominal kontrak." },
          { title: "Pilih Service Category", detail: "Pilih kategori aktif yang sesuai atau Tanpa Kategori jika memang tidak perlu pengelompokan. Kategori lama yang sudah tidak aktif dapat tetap terlihat saat edit; jangan memilih kategori tidak aktif sebagai relasi baru." },
          { title: "Periksa Service Aktif dan Simpan Service", detail: "Centang Service Aktif bila layanan siap digunakan. Review seluruh field sebelum klik Simpan Service. Jika perlu alur default, pengaturannya juga ada di form dan memerlukan akses yang sesuai untuk memuat pilihan." },
        ],
        example: { title: "Contoh service (ilustrasi)", lines: [
          { title: "Code / Nama Service", detail: "VIDEO-EDITING / Video Editing" },
          { title: "Service Category", detail: "Content Production, jika kategori tersebut tersedia dan aktif" },
        ] },
        note: "Checklist Layanan Klien pada profil Client adalah daftar referensi tersendiri. Master Service merupakan katalog operasional yang dapat digunakan oleh proses quotation dan project; mengubah satu tidak otomatis mengisi checklist yang lain.",
      },
      {
        id: "kelola-service",
        title: "Review, edit dan nonaktifkan data layanan",
        audience: "User dengan master.service.read; perubahan memerlukan master.service.update/delete",
        requiredPermissions: ["master.service.read"],
        steps: [
          { title: "Lihat Detail Master Service", detail: "Buka menu aksi pada baris service → Lihat Detail. Periksa nama, kategori, status dan relasi yang ditampilkan. Jangan membuat service duplikat untuk sekadar mengganti deskripsinya." },
          { title: "Gunakan Edit Service", detail: "Perbaiki data melalui Edit Service → Simpan Perubahan. Jika mulai berhenti menawarkan layanan, hapus centang Service Aktif sesuai kebijakan tim. Kategori juga dapat dinonaktifkan melalui Edit Service Category; UI kategori tidak mempunyai tombol hapus." },
          { title: "Pahami dampak status", detail: "Kategori tidak aktif mencegah pemilihan kategori baru tersebut; tidak otomatis menonaktifkan seluruh service di dalamnya. Service tidak aktif ditolak untuk penambahan Project Service baru. Periksa status service satu per satu bila ingin menghentikan layanan." },
          { title: "Hapus hanya jika benar-benar aman", detail: "Hapus Service membutuhkan master.service.delete dan scope ALL. Server menolak penghapusan jika service sudah digunakan oleh project, quotation atau contract. Gunakan nonaktifkan service bila sesuai, bukan menghapus relasi historis." },
        ],
      },
      {
        id: "buat-workflow",
        title: "Buat Workflow Template",
        audience: "User dengan workflow.template.read; tambah template memerlukan workflow.template.create",
        requiredPermissions: ["workflow.template.read"],
        steps: [
          { title: "Buka tab Workflow Template", detail: "Cari nama atau deskripsi workflow. Periksa pilihan yang sudah ada sebelum membuat template baru." },
          { title: "Klik Tambah Workflow", detail: "Isi Nama Workflow (2–150 karakter) dan Deskripsi (opsional, maksimal 500 karakter). Template mendefinisikan urutan proses, bukan daftar task yang sudah berjalan." },
          { title: "Isi Workflow Steps", detail: "Minimal satu step. Form awal berisi Brief dengan key brief dan order 1. Ubah sesuai kebutuhan; gunakan Tambah Step untuk langkah berikutnya atau ikon hapus bila ingin membuang langkah tambahan." },
          { title: "Simpan Workflow", detail: "Setelah seluruh key, nama dan order valid, klik Simpan Workflow. Periksa hasil dari menu aksi Lihat Detail." },
        ],
      },
      {
        id: "workflow-steps",
        title: "Susun Key, Nama Step dan Order",
        audience: "User dengan workflow.template.read; konfigurasi memerlukan create/update terkait",
        requiredPermissions: ["workflow.template.read"],
        steps: [
          { title: "Gunakan Key yang stabil", detail: "Key wajib diisi, maksimal 100 karakter. Backend melakukan trim dan mengubahnya menjadi lowercase; key harus unik setelah normalisasi, sehingga Brief dan brief dianggap sama." },
          { title: "Isi Nama Step yang mudah dipahami", detail: "Nama Step wajib diisi dan maksimal 150 karakter. Gunakan nama yang menjelaskan hasil kerja, misalnya Review Internal." },
          { title: "Urutkan langkah", detail: "Order merupakan bilangan bulat minimal 1 dan tidak boleh duplikat. Server mengurutkan step berdasarkan Order; setelah menambah/menghapus langkah, periksa lagi agar angka tidak bentrok." },
        ],
        example: { title: "Contoh alur produksi konten (ilustrasi)", lines: [
          { title: "1 · brief", detail: "Brief & konsep" },
          { title: "2 · production", detail: "Produksi konten" },
          { title: "3 · review", detail: "Review internal" },
          { title: "4 · revision", detail: "Revisi" },
          { title: "5 · delivery", detail: "Final delivery" },
        ] },
        note: "Tidak ada field PIC, tenggat, atau approval otomatis pada form template ini. Atur pekerjaan aktual di modul operasional sesuai alur yang berlaku.",
      },
      {
        id: "review-workflow",
        title: "Review perubahan dan penggunaan template",
        audience: "User dengan workflow.template.read; perubahan memerlukan workflow.template.update/delete",
        requiredPermissions: ["workflow.template.read"],
        steps: [
          { title: "Buka Lihat Detail", detail: "Periksa Workflow Steps yang diurutkan, jumlah Master Service dan Workflow Instance. Jumlah relasi membantu menilai dampak perubahan." },
          { title: "Gunakan Edit Workflow dengan hati-hati", detail: "Bila memiliki akses update, ubah nama/deskripsi/steps lalu Simpan Perubahan. Project Service baru yang memakai template akan menggunakan steps yang tersedia pada waktu dibuat." },
          { title: "Jangan menganggap workflow lama berubah otomatis", detail: "Saat Workflow Instance dibuat, sistem menyimpan stepsSnapshot dan currentStepKey. Edit template tidak mengganti snapshot langkah instance lama. Review perubahan project yang berjalan melalui proses operasional yang sah." },
          { title: "Periksa sebelum Hapus Workflow", detail: "Server menolak penghapusan template yang masih dipakai Master Service atau sudah memiliki Workflow Instance. Jangan melepas relasi sekadar untuk memaksa penghapusan." },
        ],
      },
      {
        id: "hubungkan-workflow",
        title: "Hubungkan workflow default ke service dan project",
        audience: "User dengan akses baca Master Service dan Workflow Template; edit membutuhkan master.service.update",
        requiredPermissions: ["master.service.read", "workflow.template.read"],
        steps: [
          { title: "Siapkan template yang benar", detail: "Buat dan review Workflow Template dahulu, atau pilih template yang sudah sesuai dengan layanan. Pastikan urutan dan langkah masuk akal untuk tim." },
          { title: "Pilih Default Workflow Template", detail: "Pada Tambah Service atau Edit Service, pilih template di dropdown Default Workflow Template. Tanpa Workflow Template sah bila service memang tidak membutuhkan workflow default. Pilihan membutuhkan workflow.template.read dengan scope ALL; form saat ini mengambil hingga 100 template pertama." },
          { title: "Simpan Service dan review linkage", detail: "Simpan Service atau Simpan Perubahan, lalu Lihat Detail untuk memastikan default template benar. Menghubungkan template saja belum membuat project, invoice, task atau instance." },
          { title: "Lanjutkan proses Projects", detail: "Saat Project Service ditambahkan melalui alur yang sah dan master memiliki template default, server membuat Workflow Instance RUNNING, mulai pada step pertama menurut Order dan menyimpan stepsSnapshot. Jika tidak ada template default, instance tidak otomatis dibuat melalui relasi tersebut." },
        ],
        example: { title: "Contoh hubungan master dan pekerjaan", lines: [
          { title: "Service Category", detail: "Content Production" },
          { title: "Master Service", detail: "Video Editing" },
          { title: "Default Workflow Template", detail: "Produksi Konten: Brief → Produksi → Review → Revisi → Delivery" },
          { title: "Project Service baru", detail: "Workflow Instance terpisah dari template; current step pertama dan snapshot langkah tersimpan" },
        ] },
      },
    ],
    questions: [
      { title: "Kenapa tab tertentu atau tombol tambah tidak tersedia?", detail: "Tab mengikuti permission baca masing-masing; tombol mengikuti permission tindakan. Scope ALL juga diperiksa server. Hubungi administrator, bukan mencari cara melewati pembatasan." },
      { title: "Kenapa kategori baru tidak dapat dipilih?", detail: "Periksa Kategori Aktif, status pemuatan referensi dan akses master.service.read. Kategori tidak aktif tidak boleh dipasang sebagai relasi baru.", requiredPermissions: ["master.service.read"] },
      { title: "Apa bedanya menonaktifkan dan menghapus Service?", detail: "Nonaktifkan bila layanan tidak lagi ditawarkan. Hapus hanya bila diizinkan dan tidak terkait project, quotation atau contract; server melindungi histori.", requiredPermissions: ["master.service.read"] },
      { title: "Kenapa Default Workflow Template kosong?", detail: "Periksa akses workflow.template.read dengan scope ALL, template yang tersedia, serta pesan gagal memuat. Form hanya mengambil 100 template pertama. Jangan memilih Tanpa Workflow Template hanya untuk menutup kesalahan pemuatan.", requiredPermissions: ["master.service.read", "workflow.template.read"] },
      { title: "Kenapa Workflow Step ditolak walau semua field diisi?", detail: "Setiap Key harus unik setelah trim/lowercase; setiap Order harus bilangan bulat minimal 1 dan unik. Minimal satu step.", requiredPermissions: ["workflow.template.read"] },
      { title: "Apakah Edit Workflow Template ikut mengubah langkah project yang sedang berjalan?", detail: "Tidak otomatis. Workflow Instance menyimpan stepsSnapshot ketika dibuat. Periksa instance yang berjalan melalui workflow project terkait.", requiredPermissions: ["workflow.template.read"] },
      { title: "Kenapa Hapus Workflow gagal?", detail: "Template tidak dapat dihapus selama dipakai Master Service atau sudah memiliki Workflow Instance, walaupun memiliki permission delete.", requiredPermissions: ["workflow.template.read"] },
      { title: "Kenapa Project Service belum memiliki Workflow Instance?", detail: "Periksa apakah service memiliki Default Workflow Template ketika Project Service tersebut dibuat. Mengatur template setelahnya tidak dengan sendirinya membuat instance lama.", requiredPermissions: ["master.service.read", "workflow.template.read"] },
    ],
  },
  {
    slug: "projects",
    title: "Projects & Project Services",
    category: "Operations",
    description: "Siapkan project client, tentukan Project Manager, atur layanan dan periode, lalu pantau pelaksanaan serta penyelesaian sesuai akses.",
    permission: "project.read",
    readingMinutes: 9,
    keywords: ["project", "proyek", "project manager", "pm", "operasional", "periode", "project management"],
    sections: [
      {
        id: "daftar-project",
        title: "Kenali Project Management",
        audience: "User dengan permission project.read",
        steps: [
          { title: "Buka Projects", detail: "Masuk melalui menu Operations → Projects. Cari project menggunakan kode, nama, Project Type atau nama perusahaan client; kemudian pilih Semua Status atau status tertentu." },
          { title: "Pilih tampilan", detail: "Gunakan Auto, Tabel atau Kartu. Auto memakai tabel pada viewport lebar dan kartu pada viewport sempit. Gunakan Sebelumnya/Selanjutnya untuk halaman lain." },
          { title: "Buka project yang benar", detail: "Klik nama project pada tabel, Lihat Detail pada kartu, atau Lihat Detail Lengkap dari menu aksi. Quick Detail menampilkan ringkasan; untuk mengelola project buka detail lengkap." },
        ],
        note: "Project mengikuti permission dan scope: ALL mencakup seluruh data yang diizinkan; TEAM mengikuti Project Manager anggota tim; OWN/PROJECT pada layanan project utama menggunakan Project Manager akun Anda. Akses data tidak bertambah hanya karena panduan dibuka.",
      },
      {
        id: "buat-project",
        title: "Buat project dan tentukan penanggung jawab",
        audience: "User dengan permission project.create; references dan assignment mengikuti hak akses",
        steps: [
          { title: "Klik Tambah Project", detail: "Isi Nama Project (2–150 karakter), Project Type (2–100 karakter) dan Deskripsi bila diperlukan. Gunakan nama yang mudah dibedakan dari project lain." },
          { title: "Pilih Client dan Contract", detail: "Pilih client Active. Contract bersifat opsional tetapi harus milik client yang sama bila dihubungkan. Pilih contract sah jika kerja berasal dari kontrak; Tanpa Contract hanya untuk pekerjaan yang memang independen. Periksa nomor dan Contracted Services yang muncul ketika contract dipilih." },
          { title: "Tentukan Project Manager", detail: "Pilih user aktif yang memenuhi project.read dan project.update. Menugaskan project ke user lain membutuhkan project.assign; server tetap memvalidasi user dan cakupan data." },
          { title: "Atur periode dan status", detail: "Pilih Start Date dan Target End Date; tanggal target harus setelah tanggal mulai. Status awal yang tersedia: Draft, Planning (default), In Progress, dan On Hold. Gunakan Planning jika masih mempersiapkan pekerjaan." },
          { title: "Klik Simpan Project", detail: "Periksa project yang berhasil dibuat, termasuk nama, kode otomatis, client, contract, PM, periode dan status. Menyimpan project tidak otomatis menambahkan seluruh Contracted Services." },
        ],
        example: { title: "Contoh project (data ilustratif)", lines: [
          { title: "Nama Project", detail: "Produksi Konten Q1 — PT Contoh Nusantara" },
          { title: "Project Type / Status awal", detail: "Content Production / Planning" },
          { title: "Client / Contract / Project Manager", detail: "Pilih data yang benar sesuai kesepakatan dan tanggung jawab tim." },
          { title: "Periode", detail: "1 Januari – 31 Maret, sebagai contoh target pelaksanaan." },
        ] },
        note: "Form mengambil sampai 100 client Active, contract pada client terpilih, dan pilihan PM eligible. Client/contract membutuhkan akses baca terkait. Jika referensi gagal dimuat, coba ulang; jangan memilih data yang tidak sesuai atau membuat duplikat untuk melewati error.",
      },
      {
        id: "detail-project",
        title: "Review detail dan lindungi sumber project",
        audience: "User dengan project.read; perubahan membutuhkan project.update",
        steps: [
          { title: "Lihat Overview", detail: "Periksa Informasi Project, Project Type, Client, Project Manager, Status, Start Date, Target End Date, Actual End Date dan nomor contract yang terhubung. Ringkasan Services, Tasks, Deliverables dan Performance menunjukkan jumlah data terkait, bukan persentase selesai." },
          { title: "Gunakan Edit Project", detail: "Koreksi informasi, PM, tanggal dan status sesuai kewenangan, kemudian Simpan Perubahan. Perubahan PM ke user lain memerlukan project.assign. Jika server menyatakan data telah berubah, muat ulang terlebih dahulu." },
          { title: "Periksa Client dan Contract sebelum pekerjaan dimulai", detail: "Form mengunci Client/Contract ketika project sudah memiliki service. Server juga menolak perubahan sumber jika sudah ada invoice. Jangan menghapus service atau invoice hanya untuk mengganti sumber; lakukan koreksi melalui proses yang sah." },
        ],
      },
      {
        id: "import-contract-services",
        title: "Import layanan yang disepakati dari Contract",
        audience: "User dengan project.service.read; preview/import memerlukan project.service.create",
        requiredPermissions: ["project.service.read"],
        steps: [
          { title: "Buka Services → Import from Contract", detail: "Buka detail project yang terhubung dengan contract. Pada tab Services, klik Import from Contract. Preview dan import membutuhkan project.service.create dengan cakupan project yang didukung server." },
          { title: "Periksa kelayakan sumber", detail: "Import hanya dapat dilakukan jika Contract Active dan project belum Completed atau Cancelled. Contract harus benar-benar terhubung ke project serta milik client yang sama. Jika daftar layanan contract kosong, periksa sumber; jangan mengimpor layanan dari kontrak lain." },
          { title: "Pahami status layanan", detail: "Available berarti layanan dapat dipilih; Already Added / Sudah Ditambahkan berarti sudah ada pada project; Inactive berarti Master Service tidak aktif. Preview menampilkan nama/code/kategori snapshot kesepakatan dan nama saat ini jika berbeda." },
          { title: "Pilih layanan yang akan dikerjakan", detail: "Centang yang Available, maksimal 100 per import. Cari layanan/kategori atau gunakan Kosongkan. Pilih Semua mengambil maksimal 100 layanan Available dari seluruh hasil, bukan hanya yang terlihat pada pencarian; periksa jumlah pilihan." },
          { title: "Klik Import [jumlah] Services", detail: "Periksa ringkasan jumlah service dibuat, workflow dibuat dan service dilewati. Server mencegah duplikasi jika layanan sudah ditambahkan dan memvalidasi status serta sumber lagi saat import. Atur periode service setelah import bila diperlukan." },
        ],
        example: { title: "Contoh hasil preview (ilustrasi)", lines: [
          { title: "Desain Konten — Available", detail: "Boleh dipilih jika termasuk pekerjaan yang akan dikerjakan." },
          { title: "Video Editing — Already Added", detail: "Sudah ada; tidak dipilih ulang." },
          { title: "Layanan lama — Inactive", detail: "Tidak dapat diimpor; koordinasikan dengan penanggung jawab Master Service." },
        ] },
        note: "Import menggunakan template Master Service saat ini untuk Workflow Instance baru, bukan menyalin isi quotation menjadi workflow. Import bukan pengiriman email, invoice, atau persetujuan client.",
      },
      {
        id: "tambah-service",
        title: "Tambahkan layanan manual bila diperlukan",
        audience: "User dengan project.service.read; penambahan membutuhkan project.service.create",
        requiredPermissions: ["project.service.read"],
        steps: [
          { title: "Klik Tambah Service", detail: "Pada tab Services, klik Tambah Service. Pilih Master Service dari daftar yang dikelompokkan berdasarkan kategori. Daftar memuat Master Service aktif yang belum ditambahkan ke project." },
          { title: "Pilih sesuai ruang lingkup", detail: "Periksa kategori dan Default Workflow dari layanan yang dipilih. Jika pekerjaan berasal dari contract, prioritaskan Import from Contract; tambah manual hanya bila disetujui sebagai pekerjaan tambahan atau independen, bukan untuk melewati import yang diblokir." },
          { title: "Atur tanggal service (opsional)", detail: "Isi Start Date dan End Date layanan bila tersedia. Jika keduanya diisi, End Date harus setelah Start Date. Periode service berbeda dari periode project utama." },
          { title: "Klik Tambahkan Service", detail: "Periksa baris baru dan workflow yang terkait. Master Service yang sudah ada pada project ditolak server bila dicoba ditambahkan kembali." },
        ],
      },
      {
        id: "monitor-workflow",
        title: "Pantau workflow dan periode layanan",
        audience: "User dengan project.service.read; perubahan periode membutuhkan project.service.update",
        requiredPermissions: ["project.service.read"],
        steps: [
          { title: "Baca kolom Workflow dan Current Step", detail: "Tab Services menampilkan Service, Category, Periode, Workflow dan Current Step. Workflow dapat berstatus Running, Paused, Completed atau Cancelled; key langkah saat ini menunjukkan posisi workflow. Tanpa workflow berarti belum ada Workflow Instance pada service tersebut." },
          { title: "Pahami snapshot", detail: "Saat Project Service dibuat dengan Master Service yang memiliki Default Workflow Template, instance baru dibuat dengan status RUNNING, langkah awal dan snapshot template saat itu. Mengganti template master tidak otomatis memperbarui instance yang telah ada." },
          { title: "Perbarui periode service", detail: "Menu aksi Edit Service hanya mengubah Start Date dan End Date → Simpan Perubahan. Tidak ada kontrol pemindahan Current Step di form Edit Service ini. Perubahan workflow/pekerjaan aktual mengikuti fitur operasional yang tersedia dan kewenangan terkait." },
          { title: "Jaga data berjalan", detail: "Hapus Service memerlukan project.service.delete. Server menolak menghapus Project Service dengan Workflow Instance RUNNING. Jangan menghentikan workflow atau menghapus histori hanya agar penghapusan lolos." },
        ],
        note: "Scope project service pada backend mendukung ALL dan OWN (berdasarkan Project Manager); hak project utama tidak otomatis memberi akses project service.",
      },
      {
        id: "task-project",
        title: "Lanjutkan pekerjaan di Task Management",
        audience: "User dengan project.read dan task.read",
        requiredPermissions: ["task.read"],
        steps: [
          { title: "Klik Buka Task", detail: "Pada header detail project, gunakan Buka Task. Sistem membuka Task Workspace dengan filter projectId sesuai project yang sedang dilihat." },
          { title: "Periksa filter dan pekerjaan", detail: "Pastikan Tasks yang ditampilkan terkait project benar. Koordinasikan pekerjaan aktual, penanggung jawab serta tenggat sesuai kewenangan Task Management." },
          { title: "Kembali ke Project Management", detail: "Periksa Overview dan status project setelah pekerjaan ditinjau; menyelesaikan atau membuka Task Workspace tidak membuktikan client menyetujui seluruh pekerjaan." },
        ],
      },
      {
        id: "selesaikan-project",
        title: "Review status, approval dan penyelesaian project",
        audience: "User dengan project.read; edit status membutuhkan project.update",
        steps: [
          { title: "Perbarui status sesuai kondisi nyata", detail: "Gunakan Edit Project untuk memilih In Progress, Internal Review, Pending Client Approval, Client Revision, Approved atau Completed sesuai hasil kerja. Draft, Planning, On Hold dan Cancelled juga tersedia. Ini pilihan status sesuai alur kerja organisasi, bukan urutan wajib otomatis." },
          { title: "Pastikan approval benar", detail: "Gunakan Approved hanya bila hasil kerja telah disetujui sesuai prosedur. Status project tidak menggantikan approval quotation, dokumen penerimaan, atau pembayaran yang tercatat." },
          { title: "Selesaikan project secara tertib", detail: "Jika pekerjaan benar-benar selesai, isi Actual End Date yang tidak lebih awal dari Start Date dan pilih Completed, kemudian Simpan Perubahan. Review tanggal aktual; jangan menyamakan Target End Date dengan tanggal penyelesaian sebenarnya." },
          { title: "Hindari menghapus project historis", detail: "Hapus Project membutuhkan project.delete. Server menolak jika sudah memiliki service, task, deliverable atau performance metric; relasi lain juga dapat membatasi penghapusan. Gunakan status yang sesuai untuk project yang dihentikan." },
        ],
        note: "Status dan tanggal pada project merupakan catatan operasional. Audit bukti pekerjaan dan serah terima ke Finance sesuai prosedur; status Completed tidak otomatis berarti invoice lunas.",
      },
    ],
    questions: [
      { title: "Kenapa project tidak ditemukan?", detail: "Periksa pencarian, filter status, pagination serta cakupan akses Project Manager. Hubungi administrator bila perlu penyesuaian scope." },
      { title: "Kenapa Client atau Project Manager tidak tersedia?", detail: "Client harus Active dan dapat dibaca; PM harus user eligible dengan project.read dan project.update. Form memuat hingga 100 opsi per request. Penugasan ke orang lain juga memerlukan project.assign." },
      { title: "Kenapa Client dan Contract tidak bisa diganti?", detail: "Project yang sudah memiliki service dikunci pada UI; server juga melindungi project yang telah memiliki invoice. Jangan melepas data terkait untuk memaksa penggantian." },
      { title: "Kenapa Project Service belum muncul setelah Simpan Project?", detail: "Project dibuat terlebih dahulu. Buka Services dan Import from Contract jika sumber memenuhi syarat; atau Tambah Service untuk pekerjaan yang benar-benar disetujui secara terpisah.", requiredPermissions: ["project.service.read"] },
      { title: "Kenapa Import from Contract tidak bisa dilakukan?", detail: "Periksa contract sumber yang benar, Contract Active, project bukan Completed/Cancelled, project.service.create dan scope terkait serta layanan Available. Already Added atau Inactive tidak dapat dipilih.", requiredPermissions: ["project.service.read"] },
      { title: "Kenapa Current Step atau workflow berbeda dari master?", detail: "Instance mengikuti snapshot template saat dibuat; perubahan master tidak otomatis mengganti snapshot instance lama. Edit Service di halaman ini hanya mengubah periode.", requiredPermissions: ["project.service.read"] },
      { title: "Kenapa tombol Buka Task tidak tersedia?", detail: "Tombol mengikuti project.read dan task.read; jika tersedia, membuka Task Workspace dengan filter project yang sesuai.", requiredPermissions: ["task.read"] },
      { title: "Apa beda Approved dan Completed?", detail: "Approved mencatat persetujuan hasil kerja yang benar-benar diterima; Completed mencatat pekerjaan selesai. Ikuti prosedur organisasi dan isi Actual End Date yang benar." },
    ],
  },
  {
    slug: "task-management",
    title: "Task Management",
    category: "Operations",
    description: "Kelola pekerjaan harian dari pemilihan project, pembagian tugas, kolaborasi, review hasil, hingga penyelesaian yang tercatat.",
    permission: "task.read",
    readingMinutes: 12,
    keywords: ["task", "tugas", "pekerjaan", "deadline", "assignee", "task workspace", "prioritas"],
    sections: [
      {
        id: "workspace-task",
        title: "Temukan pekerjaan di Task Workspace",
        audience: "User dengan task.read",
        steps: [
          { title: "Buka Task Management", detail: "Masuk melalui Operations → Task Management. Cari judul atau task code, pilih Brand / Klien, Project, Assignee, Status dan Priority. Mengganti Brand / Klien mereset pilihan project yang lama; filter lain tetap berlaku." },
          { title: "Pilih tampilan", detail: "Table menampilkan properti task, Board mengelompokkan status, List menampilkan daftar ringkas, Calendar membantu melihat jadwal dan Timeline & Gantt membantu membaca rentang pekerjaan. Ubah filter dan urutan sesuai kebutuhan." },
          { title: "Temukan tugas yang benar", detail: "Gunakan Deadline Terdekat dan filter Assignee untuk memprioritaskan pekerjaan; tombol notifikasi belum dibaca hanya memfilter task yang memiliki notifikasi tersebut. Jika hasil kosong gunakan reset filter atau kembali ke halaman pertama." },
          { title: "Simpan tampilan kerja", detail: "Atur filter, view dan kolom terlebih dahulu, lalu Saved views → Add View. Personal hanya untuk akun Anda; Shared hanya jika diizinkan. View membagikan konfigurasi, bukan data task atau akses baru. Klik All Tasks untuk keluar dari saved view." },
        ],
        note: "Data tetap mengikuti task.read dan scope OWN, TEAM, PROJECT atau ALL. Jangan menyimpan teks pencarian rahasia dalam Shared view. Ketersediaan fungsi tambahan juga bergantung pada konfigurasi dan kesiapan server.",
      },
      {
        id: "buat-task",
        title: "Buat task baru dan tetapkan assignee",
        audience: "User dengan task.create; pilihan referensi dan penugasan mengikuti scope",
        requiredPermissions: ["task.create"],
        steps: [
          { title: "Klik Tambah Task", detail: "Isi Judul Task (2–200 karakter) dan Deskripsi. Pilih Project yang sudah dibuat dan dapat Anda akses. Project wajib dipilih; jika pilihan gagal dimuat, muat ulang referensi, bukan membuat project duplikat." },
          { title: "Tentukan Assignee", detail: "Pilih user eligible dengan task.read dan task.update. Menugaskan user lain pada task baru memerlukan task.assign pada scope project tersebut. Assignee boleh kosong jika pekerjaan belum dialokasikan." },
          { title: "Isi prioritas dan deadline", detail: "Pilih Low, Medium (default) atau High. Status awal default Todo; gunakan In Progress, Review, Blocked atau Completed hanya sesuai keadaan nyata. Due Date opsional, tetapi disarankan untuk pekerjaan bertenggat." },
          { title: "Simpan Task", detail: "Klik Simpan Task dan periksa task code otomatis, project, assignee, priority dan status. Jika memilih Template (opsional) yang aktif, periksa judul/deskripsi dan priority yang diisikan serta data hasil template setelah disimpan. Template tidak menggantikan hak akses." },
        ],
        example: { title: "Contoh task (data ilustratif)", lines: [
          { title: "Judul", detail: "Desain carousel kampanye Januari" },
          { title: "Project / Assignee", detail: "Project produksi konten; pilih desainer yang bertanggung jawab." },
          { title: "Priority / Status", detail: "Medium / Todo; tentukan Due Date sesuai jadwal." },
          { title: "Deskripsi", detail: "Siapkan lima slide, cek brand guideline, dan serahkan hasil untuk review internal." },
        ] },
        note: "Form Tambah Task memuat hingga 100 project dan 100 user eligible per request. Pilihan project membutuhkan akses terkait. Quick create di Table hanya tersedia pada kondisi filter yang didukung; periksa project dan status sebelum menambahkan pekerjaan.",
      },
      {
        id: "detail-task",
        title: "Baca detail, brief dan histori pekerjaan",
        audience: "User dengan task.read",
        steps: [
          { title: "Buka detail task", detail: "Klik judul task atau menu detail dari daftar. Cocokkan task code, project, status, priority, assignee dan Due Date; jangan mengerjakan task dengan judul mirip tetapi project berbeda." },
          { title: "Baca ruang lingkup", detail: "Periksa Deskripsi, Brief & Referensi, References serta Attachments untuk bahan kerja. Gunakan tautan dan file yang benar, jangan unggah atau salin materi rahasia tanpa kewenangan." },
          { title: "Periksa pekerjaan terkait", detail: "Subtasks adalah task turunan tersendiri; Checklist adalah daftar item pada task tersebut. Periksa progres item dan task turunan secara terpisah. Dependencies menunjukkan hubungan yang dapat dibaca." },
          { title: "Baca diskusi dan riwayat", detail: "Discussions berisi komentar/balasan internal. Activity mencatat kejadian task yang tersedia. Version History pada brief memungkinkan membaca snapshot lama; histori brief berbeda dari versi hasil pekerjaan dalam Internal Review." },
        ],
      },
      {
        id: "update-task",
        title: "Edit pekerjaan dan status di Table atau List",
        audience: "User dengan task.update; perubahan assignee memerlukan task.assign",
        requiredPermissions: ["task.update"],
        steps: [
          { title: "Pilih task yang ingin diedit", detail: "Gunakan Edit Task atau kontrol inline pada properti yang mendukung edit. Project di form Edit Task terkunci; jangan mengganti sumber pekerjaan dengan memilih project lain." },
          { title: "Perbarui data sesuai kenyataan", detail: "Ubah judul, deskripsi, priority, status dan Due Date; perubahan assignee termasuk melepas penugasan membutuhkan task.assign selain task.update. Klik Simpan Perubahan pada form, lalu periksa hasil." },
          { title: "Gunakan status dengan benar", detail: "Todo: belum dikerjakan; In Progress: sedang dikerjakan; Review: hasil siap diperiksa; Blocked: ada hambatan yang perlu ditindaklanjuti; Completed: pekerjaan selesai. Ini rekomendasi pemakaian status, bukan urutan wajib yang dijalankan otomatis." },
          { title: "Periksa bulk action", detail: "Di Table, pilih task pada halaman aktif, pilih aksi yang tersedia, periksa daftar dan nilai tujuan sebelum konfirmasi. Ubah status/priority/deadline membutuhkan task.update; assignment juga membutuhkan task.assign; penghapusan membutuhkan task.delete. Baca ringkasan per task (berhasil, gagal atau tidak diproses), jangan mengulang seluruh batch tanpa memeriksa hasil." },
        ],
        note: "Selesaikan prasyarat dan review yang diperlukan sebelum menandai Completed. Status task, persetujuan Internal Review dan persetujuan klien merupakan catatan berbeda. Server memvalidasi scope, konflik data dan hubungan task.",
      },
      {
        id: "kelola-board",
        title: "Atur posisi pekerjaan di Board",
        audience: "User dengan task.manage dalam scope yang diizinkan",
        requiredPermissions: ["task.manage"],
        steps: [
          { title: "Buka Board", detail: "Pilih Board pada Task Workspace. Periksa filter project dan status agar card yang dipindahkan berasal dari project yang benar." },
          { title: "Geser card", detail: "Drag task ke posisi lain dalam project yang sama. Drop pada header kolom untuk memindahkan ke akhir status tujuan; posisi dan status mengikuti aksi Board." },
          { title: "Tunggu penyimpanan", detail: "Periksa apakah task berpindah dan server berhasil menyimpan. Board menjadi read-only tanpa task.manage; jika konflik, muat ulang sebelum mencoba lagi. Jangan memindahkan ke Completed hanya untuk menghilangkan card dari daftar." },
        ],
      },
      {
        id: "brief-task",
        title: "Tulis brief, referensi dan kelola riwayat brief",
        audience: "User dengan task.update dan akses edit brief pada task",
        requiredPermissions: ["task.update"],
        steps: [
          { title: "Buka Brief & Referensi", detail: "Klik Edit, Tambah brief atau Tambah referensi sesuai tombol yang tersedia. Isi arahan pekerjaan, output, ukuran/format, batas revisi dan kriteria selesai yang jelas." },
          { title: "Masukkan referensi yang aman", detail: "Brief maksimal 20.000 karakter. Referensi maksimal 20 URL HTTP/HTTPS yang valid, masing-masing maksimal 2.048 karakter; tidak boleh duplikat atau berisi kredensial. Periksa kembali sebelum Simpan." },
          { title: "Review Version History", detail: "Buka histori brief untuk memilih versi dan membandingkan snapshot bila tersedia. Restore hanya bila memiliki akses dan snapshot sesuai. Muat ulang apabila versi berubah; jangan menimpa revisi rekan kerja." },
        ],
        note: "Edit atau restore mengikuti kemampuan yang dikembalikan server dan kesiapan rich brief/history. Referensi berbeda dari file proof untuk persetujuan hasil.",
      },
      {
        id: "kolaborasi-task",
        title: "Kolaborasi melalui Discussions, Attachments dan Checklist",
        audience: "Semua pembaca task; aksi mengikuti permission masing-masing dan scope",
        steps: [
          { title: "Gunakan Discussions untuk komunikasi", detail: "Tulis konteks dan update yang jelas, lalu Kirim jika task.comment.create tersedia. Ketik @ dan pilih anggota tim yang eligible bila mention didukung. Gunakan balasan pada komentar utama; edit/hapus membutuhkan permission terkait dan hak pada komentar itu." },
          { title: "Kelola Attachments", detail: "Upload File membutuhkan task.attachment.create. Format JPG/JPEG, PNG, WEBP, PDF, DOC, DOCX, XLS dan XLSX, maksimal 10 MB per file. Hapus lampiran hanya dengan task.attachment.delete dan alasan operasional yang sah." },
          { title: "Pecah pekerjaan kecil", detail: "Pada Subtasks, isi Tambah subtask bila memiliki task.create. Task turunan memakai project yang sama, status Todo dan priority Medium pada form ringkas. Gunakan Checklist untuk langkah sederhana; create/update/delete item memerlukan permission task.checklist masing-masing." },
          { title: "Validasi progres", detail: "Centang Checklist hanya jika item benar-benar selesai. Review subtask dan status secara terpisah; jangan mengasumsikan semua pekerjaan selesai dari satu centang. Parent task yang masih memiliki subtask tidak dapat dihapus." },
        ],
        note: "Panduan bisa dibaca oleh user read-only karena komponen detail juga dapat dibaca. Tombol tindakan hanya berlaku bila hak akses terkait dan validasi server terpenuhi.",
      },
      {
        id: "dependency-task",
        title: "Pahami hubungan dan hambatan antar-task",
        audience: "User dengan task.read; mengubah hubungan membutuhkan task.update dan task.manage",
        steps: [
          { title: "Buka Dependencies", detail: "Blocked by berarti task ini menunggu task prasyarat; Blocking berarti task ini menjadi prasyarat task lain; Related tasks adalah hubungan terkait, bukan blokir penyelesaian. Graph dan daftar hanya menampilkan task yang dapat diakses." },
          { title: "Kelola hubungan bila diizinkan", detail: "Jika Tambah dependency tersedia, pilih arah hubungan dan task yang benar dalam project terkait. Server memvalidasi akses, relasi, duplikasi dan siklus. Menghapus hubungan tidak menghapus task lain." },
          { title: "Selesaikan prasyarat dengan benar", detail: "Pekerjaan dapat dimulai sebelum prasyarat selesai, tetapi Completed dapat ditolak bila masih ada prasyarat belum selesai. Membuka kembali prasyarat dari task yang sudah Completed juga dapat ditolak. Koordinasikan dengan PM; jangan menghapus dependency untuk melewati validasi." },
        ],
        note: "Dependencies memerlukan fitur dan database yang siap. Apabila tidak tersedia atau mendapat pesan akses, laporkan ke administrator tanpa mencoba mengaktifkan flag sendiri.",
      },
      {
        id: "baca-review-task",
        title: "Bedakan status task, Internal Review dan persetujuan klien",
        audience: "User dengan task.read pada fitur review yang tersedia",
        steps: [
          { title: "Buka Internal Review", detail: "Pada detail task, klik Buka review. Periksa versi terakhir, reviewer, hasil, feedback dan Version history. Pending internal review berarti belum diputuskan; Internally approved berarti hasil pada versi tertentu diterima internal." },
          { title: "Pahami hasil revisi", detail: "Revision required berarti perlu perbaikan; Withdrawn berarti submission ditarik. Keputusan berlaku untuk versi yang ditinjau, bukan menggantikan histori sebelumnya." },
          { title: "Periksa status client", detail: "Jika versi memiliki handoff, lihat status approval dan feedback client yang tampil. Internal approval tidak otomatis mengirim hasil ke client dan tidak otomatis mengubah status task menjadi Completed. Selesaikan proses bisnis sesuai bukti." },
        ],
      },
      {
        id: "submit-proof-task",
        title: "Ajukan hasil pekerjaan untuk Internal Review",
        audience: "User dengan task.update dan akses submit pada task",
        requiredPermissions: ["task.update"],
        steps: [
          { title: "Siapkan hasil pekerjaan", detail: "Pada Internal Review → Buka review, isi Hasil pekerjaan untuk review (maksimal 4.000 karakter). Jelaskan pekerjaan yang selesai, hasil dan bagian yang harus diperiksa." },
          { title: "Lampirkan File proof jika diperlukan", detail: "Pilih satu JPG/PNG/WEBP/PDF maksimal 5 MiB. File proof berbeda dari Attachments umum; gunakan file final internal yang tepat, bukan file berisi informasi rahasia yang tidak boleh dibagikan." },
          { title: "Submit version", detail: "Klik Submit version lalu Konfirmasi. Baca status Pending internal review. Versi baru hanya dapat diajukan setelah keputusan versi sebelumnya dan tidak sedang menunggu keputusan client; server membatasi hingga 100 versi." },
          { title: "Tanggapi feedback", detail: "Jika perlu revisi, perbaiki hasil lalu ajukan versi berikutnya apabila tombol tersedia. Pengirim dapat menggunakan Withdraw submission pada versi pending jika masih memiliki akses submit; tindakan ini bukan pembatalan handoff client." },
        ],
      },
      {
        id: "reviewer-task",
        title: "Review hasil secara independen dan putuskan revisi",
        audience: "Reviewer yang memenuhi task.manage dan scope review",
        requiredPermissions: ["task.manage"],
        steps: [
          { title: "Tentukan reviewer pada versi pending", detail: "Jika tersedia, buka Atur reviewer, pilih kandidat eligible lalu Simpan reviewer dan Konfirmasi. Assignment hanya untuk versi tersebut dan tidak memberikan permission baru. Jika reviewer ditunjuk, keputusan harus oleh reviewer yang sesuai." },
          { title: "Periksa versi dan file", detail: "Klik Lihat file proof, baca hasil dan brief. Untuk gambar, pin feedback visual tersedia bagi reviewer berwenang bila fitur siap. Tinjau dan selesaikan pin yang belum resolved; approval internal ditolak jika ada pin feedback terbuka." },
          { title: "Putuskan hasil", detail: "Klik Approve internally jika hasil memenuhi kriteria atau Request revision dengan Feedback wajib (maksimal 2.000 karakter). Klik Konfirmasi, cek versi dan status. Pengirim dan assignee tidak boleh menyetujui atau meminta revisi atas hasilnya sendiri." },
        ],
        note: "Scope review server dibatasi pada task.manage ALL atau PROJECT sesuai Project Manager; permission manage saja tidak menjamin boleh memutuskan. Jika versi/reviewer berubah, muat ulang.",
      },
      {
        id: "handoff-client-task",
        title: "Serahkan proof yang sudah disetujui kepada client",
        audience: "Reviewer independen yang memiliki task.manage dan project.update pada scope terkait",
        requiredPermissions: ["task.manage", "project.update"],
        steps: [
          { title: "Periksa syarat handoff", detail: "Send for client approval tersedia hanya pada versi terbaru yang sudah Internally approved, memiliki file proof dan belum pernah dihandoff, dengan izin serta independensi sesuai server." },
          { title: "Siapkan judul dan pesan client", detail: "Isi Judul client (maksimal 200 karakter) dan Pesan untuk client (maksimal 2.000 karakter); keduanya wajib. File asli versi ini beserta judul/pesan akan dibagikan kepada client project, bukan catatan internal atau pin feedback." },
          { title: "Konfirmasi kirim", detail: "Periksa client, versi dan file. Klik Send for client approval → Konfirmasi kirim hanya jika memang berwenang mengirim hasil nyata. Handoff tidak dapat ditarik kembali. Jika respons gagal atau tidak jelas, muat ulang review untuk mengetahui hasil sebelum mengulang." },
          { title: "Pantau keputusan client", detail: "Periksa status dan feedback pada versi handoff. Jangan menganggap persetujuan internal sebagai persetujuan client; tunggu keputusan aktual dan lakukan revisi sesuai feedback. Handoff bukan pengiriman email manual." },
        ],
      },
      {
        id: "waktu-task",
        title: "Catat waktu kerja dan kenali alat perencanaan",
        audience: "User dengan task.read; pencatatan dan review waktu mengikuti hak akses",
        steps: [
          { title: "Buka Time Tracking", detail: "Pada detail task, buka Time Tracking. Jika Anda assignee dengan hak update dan server mengizinkan, catat interval Mulai/Selesai dalam WIB atau gunakan timer bila tersedia. Interval manual harus dalam satu hari WIB, tidak di masa depan dan tidak overlap dengan entry aktif lain." },
          { title: "Review waktu aktual", detail: "Periksa My Timesheet untuk waktu yang telah Anda catat. Gunakan Edit atau Void bila diizinkan; Void membutuhkan alasan, data tetap tersimpan tetapi tidak dihitung dalam total. Timesheet Approval menampilkan proses pengajuan mingguan Senin–Minggu WIB dan review sesuai akses." },
          { title: "Gunakan tampilan jadwal", detail: "Calendar dan Timeline & Gantt membantu melihat waktu terencana; Workload membantu meninjau beban pada rentang tanggal serta project. Jadwal, estimasi dan waktu aktual merupakan data berbeda; jangan mengisi waktu yang tidak benar-benar dikerjakan." },
        ],
        note: "Panduan ini fokus pada operasional harian. Pengaturan lanjutan seperti kapasitas, automation, recurring schedules dan template akan dibahas dalam panduan khusus. Tidak ada fitur baru yang diaktifkan oleh artikel ini.",
      },
    ],
    questions: [
      { title: "Kenapa task tidak muncul?", detail: "Periksa Brand / Klien, Project, Assignee, pencarian, saved view, filter notifikasi, pagination dan task.read beserta scope akun." },
      { title: "Kenapa saya tidak bisa membuat task atau memilih assignee?", detail: "Pembuatan membutuhkan task.create dan project yang sah serta dapat diakses. Assignee harus eligible; penugasan ke orang lain juga memerlukan task.assign.", requiredPermissions: ["task.create"] },
      { title: "Kenapa project pada Edit Task tidak bisa diubah?", detail: "Project terkunci pada form edit. Jangan mengubah project melalui cara lain atau membuat duplikat; koordinasikan koreksi melalui PM." },
      { title: "Kenapa Checklist dan Subtasks berbeda?", detail: "Checklist adalah item sederhana pada satu task, sedangkan subtask adalah task turunan dengan status sendiri. Parent yang masih memiliki subtask tidak dapat dihapus." },
      { title: "Kenapa drag Board gagal?", detail: "Board move membutuhkan task.manage, scope dan posisi dalam project yang sama. Periksa juga proses penyimpanan, konflik atau dependency.", requiredPermissions: ["task.manage"] },
      { title: "Kenapa tidak bisa Completed?", detail: "Prasyarat yang belum selesai atau aturan akses/konflik dapat memblokir perubahan status. Selesaikan pekerjaan terkait secara sah dan muat ulang sebelum mencoba kembali." },
      { title: "Apa beda Brief Version History dan Internal Review?", detail: "Brief history menyimpan snapshot arahan dan referensi. Internal Review menyimpan versi hasil yang diajukan beserta keputusan review." },
      { title: "Kenapa tidak bisa Submit version berikutnya?", detail: "Versi pending harus diputuskan atau ditarik sesuai akses; bila menunggu keputusan client, tunggu keputusan tersebut. Periksa versi dan batas fitur.", requiredPermissions: ["task.update"] },
      { title: "Kenapa Approve internally tidak tersedia?", detail: "Harus reviewer eligible dengan task.manage dan scope review, bukan pengirim/assignee, dan cocok dengan reviewer yang ditunjuk. Pin feedback terbuka harus diselesaikan sebelum approval.", requiredPermissions: ["task.manage"] },
      { title: "Kenapa Send for client approval tidak tersedia?", detail: "Handoff memerlukan file pada versi terakhir yang sudah approved internal, belum dihandoff, independensi reviewer, task.manage dan project.update yang sesuai. Pastikan fitur dan server siap.", requiredPermissions: ["task.manage", "project.update"] },
      { title: "Apakah Completed berarti client sudah menyetujui?", detail: "Tidak. Status task, internal approval, keputusan client dan invoice adalah proses terpisah; periksa bukti masing-masing." },
    ],
  },
  {
    slug: "task-management-advanced",
    title: "Task Management Lanjutan",
    category: "Operations",
    description: "Rencanakan kalender konten dan timeline, gunakan properti dan template, pahami jadwal berulang, automation, workload dan pencatatan waktu sesuai akses.",
    permission: "task.read",
    readingMinutes: 12,
    keywords: ["calendar", "timeline", "gantt", "publication date", "custom properties", "templates", "recurring tasks", "automation", "workload", "timesheet", "live timer", "kapasitas"],
    sections: [
      {
        id: "rencana-task",
        title: "Bedakan jadwal konten, tenggat, effort dan waktu aktual",
        audience: "Semua pengguna Task Management",
        steps: [
          { title: "Publication Date", detail: "Tanggal publikasi konten pada Calendar. Ini bukan deadline pekerjaan dan tidak berarti konten sudah dipublikasikan." },
          { title: "Start date dan Due date", detail: "Tentukan rentang kerja dan batas penyelesaian. Timeline & Gantt menggunakan dua tanggal ini, bukan Publication Date." },
          { title: "Effort, capacity dan actual", detail: "Effort adalah estimasi menit pengerjaan; capacity adalah waktu kerja yang tersedia; actual berasal dari Time Tracking. Jangan menganggap jumlah task sebagai jam kerja." },
        ],
        example: { title: "Contoh rencana konten (ilustrasi)", lines: [
          { title: "Pengerjaan", detail: "Mulai 5 Januari, due 7 Januari, estimasi 120 menit." },
          { title: "Publikasi", detail: "Publication Date 9 Januari. Catat actual berdasarkan waktu kerja nyata, terpisah dari estimasi." },
        ] },
      },
      {
        id: "calendar-task",
        title: "Baca Calendar dan rencana konten",
        audience: "User dengan task.read pada data yang dapat diakses",
        steps: [
          { title: "Buka Calendar", detail: "Pada Task Management, pilih Calendar. Periksa bulan, filter klien/project/assignee dan custom filters yang sedang aktif." },
          { title: "Gunakan Planning filters", detail: "Filter Platform dan Platform Category bila tersedia. Pilihan ini menggunakan custom filters; filter dan sort lainnya tetap dipertahankan." },
          { title: "Periksa Content planning summary", detail: "Task multi-platform dapat dihitung pada setiap platform terkait, sehingga penjumlahan per platform bukan jumlah task unik. Buka detail task untuk memastikan tanggal dan rencana." },
        ],
      },
      {
        id: "jadwalkan-konten",
        title: "Atur atau pindahkan Publication Date",
        audience: "User dengan task.update pada task terkait",
        requiredPermissions: ["task.update"],
        steps: [
          { title: "Unscheduled content", detail: "Cari task tanpa Publication Date pada daftar Unscheduled content. Daftar mengikuti filter workspace, bukan hanya bulan yang sedang dibuka." },
          { title: "Atur jadwal", detail: "Gunakan Atur jadwal atau drag ke tanggal pada kalender bila kontrol tersedia; tinjau Publication Date dan simpan setelah pengecekan izin dan versi." },
          { title: "Ubah atau kosongkan jadwal", detail: "Gunakan Atur Publication Date, pilih tanggal baru atau Kosongkan jadwal. Perubahan ini hanya mengubah Publication Date, bukan Due date atau status. Jika versi berubah, muat ulang." },
        ],
      },
      {
        id: "quick-content",
        title: "Buat task konten langsung dari Calendar",
        audience: "User dengan task.create dan task.update pada project yang sah",
        requiredPermissions: ["task.create", "task.update"],
        steps: [
          { title: "Quick Create Content", detail: "Pilih tanggal kalender dan buka Quick Create Content bila tersedia. Isi Judul, Project, Priority, Publication Date, dan Assignee bila diperlukan." },
          { title: "Simpan dan periksa task", detail: "Pastikan project tepat dan assignee eligible; penugasan ke orang lain memerlukan task.assign. Periksa hasil di Calendar dan detail task. Pembuatan task bukan publikasi konten otomatis." },
        ],
      },
      {
        id: "timeline-task",
        title: "Baca Timeline & Gantt",
        audience: "User dengan task.read pada task dalam scope",
        steps: [
          { title: "Pilih rentang jadwal", detail: "Buka Timeline & Gantt. Atur Dari/Sampai, Terapkan, Zoom Day/Week/Month serta Group by Project, Assignee atau Status sesuai kebutuhan." },
          { title: "Baca bar dan dependency connectors", detail: "Bar menunjukkan start/due; S atau D berarti tanggal parsial. Garis menghubungkan endpoint lengkap yang terlihat di halaman, bukan seluruh dependency project. Maksimal 50 task per halaman dan 93 hari per rentang." },
          { title: "Scheduling intelligence", detail: "Pilih satu project untuk Analisis project bila tersedia. Periksa Critical tasks, slack dan task yang perlu dilengkapi; analisis mencakup project terpilih, bukan hasil filter halaman. Hasil bergantung pada akses, data dan dependency, bukan jaminan penyelesaian." },
          { title: "Cari task tanpa tanggal", detail: "Gunakan pilihan Jadwal → Tanpa tanggal, atau filter Bertanggal. Pilih task untuk melihat dependency yang terlihat; periksa halaman dan filter sebelum menyimpulkan task tidak ada." },
        ],
      },
      {
        id: "ubah-timeline",
        title: "Kelola jadwal pengerjaan dan analisis project",
        audience: "User dengan task.update dalam scope yang diizinkan",
        requiredPermissions: ["task.update"],
        steps: [
          { title: "Atur Start date dan Due date", detail: "Pilih task dan gunakan kontrol Jadwal sebagai alternatif keyboard, atau geser bar/resize bila tersedia. Periksa kedua tanggal sebelum menyimpan; task Completed tidak boleh dijadwalkan ulang melalui timeline." },
          { title: "Konfirmasi perubahan", detail: "Tinjau rencana perubahan atau preview jika tersedia. Jangan mengubah task lain tanpa persetujuan dan scope yang tepat. Jika konflik versi muncul, gunakan Muat ulang timeline dan cek kembali." },
        ],
      },
      {
        id: "custom-values",
        title: "Isi Custom Properties",
        audience: "User dengan task.update pada task terkait",
        requiredPermissions: ["task.update"],
        steps: [
          { title: "Custom properties → Edit values", detail: "Isi nilai sesuai tipe field. Publication Date adalah tanggal publikasi; Platform Category mengikuti platform yang dipilih bila relasinya tersedia." },
          { title: "Simpan values", detail: "Periksa nilai, simpan, dan cek hasil pada detail atau custom table. Jika data/versi berubah, gunakan Muat ulang (buang draft) hanya setelah memastikan draft boleh dibuang." },
        ],
      },
      {
        id: "custom-catalog",
        title: "Kelola katalog Custom Properties",
        audience: "Pengelola dengan task.manage scope ALL",
        requiredPermissions: ["task.manage"],
        steps: [
          { title: "Add Field", detail: "Pada Custom properties, pilih Add Field bila tersedia. Isi Nama field dan Property type; untuk pilihan, lengkapi opsi sesuai kebutuhan bisnis." },
          { title: "Jaga data historis", detail: "Tipe property tidak dapat diganti begitu saja setelah dibuat. Arsipkan pilihan lama agar data sebelumnya tetap tersimpan. Gunakan Field arsip dan Restore bila perlu; jangan membuat field duplikat untuk menutup kesalahan data." },
        ],
        note: "Pengaturan katalog berlaku bersama, bukan hanya untuk task yang sedang dibuka. Aksi manage tetap membutuhkan scope ALL dan validasi server.",
      },
      {
        id: "template-task",
        title: "Buat task menggunakan template",
        audience: "User dengan task.create pada project yang sah",
        requiredPermissions: ["task.create"],
        steps: [
          { title: "Pilih template aktif", detail: "Pada form pembuatan task, gunakan pilihan template bila tersedia. Tinjau judul, priority, brief, references, checklist dan custom values yang disalin." },
          { title: "Sesuaikan task", detail: "Pilih project, atur assignee yang eligible dan tanggal yang sesuai, lengkapi data yang tidak disalin, termasuk Person field. Simpan task hanya setelah meninjau hasil." },
        ],
      },
      {
        id: "kelola-template",
        title: "Kelola Task Templates",
        audience: "Pengelola dengan task.manage scope ALL",
        requiredPermissions: ["task.manage"],
        steps: [
          { title: "Templates → Add Template", detail: "Isi Nama template, Judul task default, Deskripsi, Priority, Rich brief, References (satu URL per baris), Task Checklist (maksimal 50 item) dan nilai default custom property yang tersedia." },
          { title: "Simpan template", detail: "Pastikan template tidak mengandung informasi yang tidak boleh dipakai lintas project. Person diisi setelah task dibuat; field kosong tidak disalin. Rich brief template tidak membawa attachment task." },
          { title: "Edit dan arsip", detail: "Edit template untuk penggunaan berikutnya. Arsipkan template yang tidak digunakan atau pulihkan jika tersedia. Perubahan template tidak otomatis mengubah task yang sudah dibuat." },
        ],
      },
      {
        id: "recurring-task",
        title: "Buat dan kelola Recurring Tasks",
        audience: "Pengelola dengan task.read, task.manage dan task.create, masing-masing scope ALL",
        requiredPermissions: ["task.manage", "task.create"],
        steps: [
          { title: "New schedule", detail: "Buka Recurring Tasks → New schedule. Pilih project, template aktif beserta versi yang benar, serta assignee opsional. Penugasan memerlukan task.assign scope ALL dan kandidat eligible." },
          { title: "Atur Recurrence", detail: "Pilih harian/mingguan/bulanan/tahunan, interval, tanggal mulai dan jam WIB. Untuk mingguan pilih hari; untuk bulan pendek periksa kebijakan tanggal. Tentukan Tanpa batas, Tanggal akhir atau Jumlah occurrence." },
          { title: "Atur tanggal task relatif", detail: "Isi due offset dan Publication Date offset bila diperlukan. Periksa Preview lokal · 5 occurrence berikutnya; jadwal relatif tidak berarti task sudah terbentuk." },
          { title: "Simpan draft dan server preview", detail: "Simpan sebagai draft, pilih schedule, lalu Preview jadwal. Periksa versi dan tanggal hasil server; preview tidak membuat task dan lookback bukan janji backfill." },
          { title: "Kelola lifecycle", detail: "Aktifkan draft hanya setelah pengecekan dan persetujuan. Gunakan Pause untuk menghentikan jadwal, Resume atau Retry bila status mengizinkan, dan Arsipkan bila tidak dipakai. Konfirmasi tindakan; histori tetap tersimpan." },
          { title: "Periksa Execution history", detail: "Periksa Scheduled for dan Task reference. Open Task hanya jika referensi tersedia dan aksesnya sah. Status ACTIVE bukan bukti setiap occurrence berhasil dibuat; worker dan kesiapan server menentukan eksekusi." },
        ],
        note: "Panduan bukan aktivasi scheduler. Jangan mengaktifkan jadwal produksi hanya untuk menguji dokumentasi.",
      },
      {
        id: "automation-task",
        title: "Atur Automation Rules dengan aman",
        audience: "Pengelola dengan task.manage dan akses project-wide yang sah",
        requiredPermissions: ["task.manage"],
        steps: [
          { title: "Periksa Automation Settings", detail: "Project baru nonaktif secara default. Administrator atau PM yang memenuhi scope dapat mengatur project yang diizinkan. Pastikan worker dan fitur siap; pengaturan project dan status rule adalah dua hal berbeda." },
          { title: "Buat rule", detail: "Pada Automation Rules, pilih project yang tepat. Isi Nama automation, WHEN — Trigger, IF — Semua kondisi (AND), lalu THEN — Actions yang tersedia. Tanpa kondisi tambahan dapat mencakup lebih banyak task; periksa dampaknya." },
          { title: "Tinjau sebelum mengaktifkan", detail: "Simpan rule dan aktifkan hanya jika sudah ditinjau serta disetujui. Tindakan yang menyentuh assignment, priority atau data lain tetap memerlukan akses yang sesuai. Template action belum tersedia." },
          { title: "Pantau dan revisi", detail: "Execution History bersifat read-only, maksimum 20 event per halaman. Periksa hasil, pause rule bermasalah. Edit rule aktif akan mem-pause; aktifkan kembali setelah review bila memang diperlukan. Arsipkan atau pulihkan sesuai status." },
        ],
        note: "Server membatasi scope project-wide (ALL atau PROJECT untuk PM yang sah). Jangan mencoba mengaktifkan automation nyata melalui QA panduan.",
      },
      {
        id: "workload-task",
        title: "Baca Workload & Resource Management",
        audience: "User dengan task.read pada scope yang dapat diakses",
        steps: [
          { title: "Atur filter", detail: "Buka Workload, pilih Dari/Sampai dan Project lalu Terapkan. Tinjau task aktif, assignee, jadwal, effort dan kapasitas yang tersedia. Completed tidak termasuk workload aktif." },
          { title: "Baca pengecualian", detail: "Periksa task parsial, backlog, invalid dan overload yang diketahui. Scope terbatas atau filter project bukan total perusahaan; kapasitas/utilization global tidak boleh disimpulkan dari hasil terbatas." },
          { title: "Tinjau drilldown", detail: "Pilih resource atau tanggal pada Workload drilldown & allocation bila tersedia. Bedakan task belum dijadwalkan dan resource yang kelebihan beban sebelum mengalokasikan ulang." },
        ],
      },
      {
        id: "effort-task",
        title: "Catat estimasi effort",
        audience: "User dengan task.update pada task yang diizinkan",
        requiredPermissions: ["task.update"],
        steps: [
          { title: "Effort & Capacity", detail: "Pada Workload → Effort & Capacity, pilih resource dan task yang dapat diedit. Isi estimasi 1–60.000 menit; kosong berarti belum diatur, bukan durasi nol. Simpan dan periksa workload dengan filter yang sama." },
          { title: "Sesuaikan estimasi", detail: "Tinjau perubahan berdasarkan lingkup dan waktu pengerjaan aktual. Pastikan task yang sudah selesai tidak dipakai untuk alokasi baru." },
        ],
      },
      {
        id: "capacity-task",
        title: "Kelola kapasitas resource",
        audience: "Pengelola dengan task.manage scope ALL",
        requiredPermissions: ["task.manage"],
        steps: [
          { title: "Periksa kapasitas", detail: "Pada Workload / Resource Management, gunakan kontrol kapasitas yang tersedia untuk resource. Isi kapasitas 1–1.440 menit per hari kerja sesuai jadwal kerja yang sah. Kapasitas berlaku Senin–Jumat, akhir pekan nol; estimasi dibagi sepanjang hari kalender jadwal lengkap." },
          { title: "Simpan dan tinjau hasil", detail: "Jangan mengartikan kapasitas belum diatur sebagai nol. Tinjau hasil pada scope ALL tanpa filter project untuk melihat perbandingan global." },
        ],
      },
      {
        id: "allocation-task",
        title: "Alokasikan task aktif ke resource",
        audience: "Pengelola dengan task.update, task.assign dan task.manage scope ALL",
        requiredPermissions: ["task.update", "task.assign", "task.manage"],
        steps: [
          { title: "Pilih task", detail: "Pada Workload drilldown & allocation, pilih task aktif, klik Alokasikan, lalu pilih resource tujuan yang eligible dan tanggal bila diperlukan." },
          { title: "Periksa sumber dan tujuan", detail: "Tinjau kapasitas tujuan, jadwal, effort dan perubahan yang disajikan sebelum konfirmasi. Jangan menganggap preview sebagai perubahan tersimpan. Jika konflik data terjadi, Muat ulang sebelum mencoba lagi." },
        ],
      },
      {
        id: "timesheet-task",
        title: "Baca My Timesheet dan ajukan minggu kerja",
        audience: "User dengan task.read pada catatan sendiri",
        steps: [
          { title: "My Timesheet", detail: "Periksa entry dan total waktu aktual Anda. Gunakan rentang tanggal yang benar; catatan yang di-void tidak dihitung pada total. Jangan mengisi waktu yang tidak dikerjakan." },
          { title: "Timesheet Approval → My approval", detail: "Pilih Awal minggu (Senin) WIB. Periksa catatan sendiri Senin–Minggu. Submit week hanya jika catatan lengkap dan seluruh entry yang diperlukan dapat diakses." },
          { title: "Tinjau status", detail: "Pengajuan pending atau approved mengunci entry minggu terkait; ubah catatan hanya bila status dan akses membolehkan. Jika ada Request revision, baca feedback, koreksi catatan yang sah dan ajukan kembali." },
        ],
      },
      {
        id: "timer-task",
        title: "Catat waktu aktual dengan Live Timer",
        audience: "Assignee dengan task.update dan scope yang tepat",
        requiredPermissions: ["task.update"],
        steps: [
          { title: "Start Timer", detail: "Pada Time Tracking task yang Anda kerjakan, buka Live Timer. Pastikan task benar, lalu gunakan Start Timer. Satu pengguna hanya boleh memiliki satu timer aktif." },
          { title: "Stop & Save", detail: "Isi Catatan jika diperlukan, gunakan Stop & Save setelah sesi kerja selesai. Periksa entry pada My Timesheet. Interval harus sah, tidak overlap dan tidak di masa depan. Timer yang melewati tengah malam dipotong pada batas hari WIB awal; catat sesi berikutnya secara terpisah bila diperlukan." },
          { title: "Perbaiki bila salah", detail: "Gunakan Batalkan timer dengan konfirmasi jika sesi tidak seharusnya dicatat. Untuk entry tersimpan, gunakan Edit/Void bila diizinkan, dengan alasan Void. Jangan membatalkan atau mencatat ulang hanya untuk melewati lock timesheet." },
        ],
      },
      {
        id: "review-timesheet",
        title: "Pantau Team Timesheet dan review pengajuan",
        audience: "Manager dengan task.manage untuk keputusan, scope server tetap berlaku",
        requiredPermissions: ["task.manage"],
        steps: [
          { title: "Team Timesheet", detail: "Laporan read-only membutuhkan task.read dan task.manage scope ALL atau PROJECT yang memenuhi syarat, maksimal 31 hari. Pilih user/project dan tanggal; utilization disembunyikan pada scope terbatas atau filter project." },
          { title: "Manager review", detail: "Pada Timesheet Approval, pilih minggu dan pengajuan yang dapat ditinjau. Review detail dan waktu aktual, gunakan Approve atau Request revision dengan Feedback yang sesuai. Keputusan manager membutuhkan scope ALL." },
          { title: "Jaga independensi", detail: "Jangan menyetujui pengajuan sendiri. Tinjau status setelah keputusan; jangan mengubah entry pending/approved untuk memaksa hasil." },
        ],
      },
    ],
    questions: [
      { title: "Apakah Publication Date sama dengan Due date?", detail: "Tidak. Publication Date mengatur kalender konten; Due date mengatur batas penyelesaian. Mengubah tanggal publikasi tidak mengubah tenggat." },
      { title: "Kenapa task tidak terlihat di Calendar atau Timeline?", detail: "Periksa tanggal, filter, halaman, scope dan tampilan unscheduled. Task tanpa tanggal tidak tampil sebagai bar jadwal lengkap." },
      { title: "Apakah template mengubah task lama?", detail: "Tidak. Template dipakai saat pembuatan task berikutnya; periksa versi dan data yang disalin." },
      { title: "Kenapa preview recurring belum menghasilkan task?", detail: "Preview hanya menghitung occurrence. Draft perlu aktivasi terpisah dan worker siap; periksa Execution history, jangan mengulang tanpa pemeriksaan.", requiredPermissions: ["task.manage", "task.create"] },
      { title: "Kenapa automation aktif belum berjalan?", detail: "Periksa status project, rule, worker, kondisi dan Execution History. Aktivasi bukan jaminan keberhasilan setiap event.", requiredPermissions: ["task.manage"] },
      { title: "Kenapa tombol Add Field tidak muncul?", detail: "Pengelolaan katalog membutuhkan task.manage scope ALL, kesiapan fitur dan validasi server.", requiredPermissions: ["task.manage"] },
      { title: "Kenapa utilization kosong?", detail: "Scope terbatas atau filter project dapat menyembunyikan utilization global. Kapasitas belum diatur bukan nol." },
      { title: "Kenapa Alokasikan tidak tersedia?", detail: "Alokasi memerlukan task.update, task.assign dan task.manage scope ALL pada task aktif, serta resource tujuan eligible.", requiredPermissions: ["task.update", "task.assign", "task.manage"] },
      { title: "Kenapa timer atau entry tidak dapat disimpan?", detail: "Periksa assignee, izin update, timer aktif lain, interval WIB, overlap, lock timesheet dan versi data.", requiredPermissions: ["task.update"] },
      { title: "Kenapa tidak bisa mengubah timesheet yang diajukan?", detail: "Pending dan approved mengunci entry minggu terkait. Ikuti alur revision bila koreksi dibutuhkan." },
      { title: "Apakah baca panduan mengaktifkan worker atau rule?", detail: "Tidak. Artikel hanya dokumentasi; scope, readiness, validasi dan lifecycle aktual tetap ditangani ERP." },
    ],
  },
];

function permits(required: readonly string[] | undefined, permissions: readonly string[]) {
  return !required || required.every(permission => permissions.includes(permission));
}

export function getAuthorizedGuide(slug: string, permissions: readonly string[]): GuideArticle | undefined {
  const article = articles.find(item => item.slug === slug && (permissions.includes(item.permission) || item.alternatePermissions?.some(permission => permissions.includes(permission))));
  if (!article) return undefined;
  return {
    ...article,
    sections: article.sections.filter(section => permits(section.requiredPermissions, permissions)),
    questions: article.questions.filter(question => permits(question.requiredPermissions, permissions)),
  };
}

export function getVisibleGuideSummaries(permissions: readonly string[]): GuideSummary[] {
  const authorized = articles.flatMap(article => {
    const filtered = getAuthorizedGuide(article.slug, permissions);
    return filtered ? [filtered] : [];
  });
  return authorized.map(article => ({
    slug: article.slug,
    title: article.title,
    category: article.category,
    description: article.description,
    readingMinutes: article.readingMinutes,
    searchText: [
      article.title, article.category, article.description, ...article.keywords,
      ...article.sections.flatMap(section => [section.title, section.audience, section.note ?? "", ...section.steps.flatMap(step => [step.title, step.detail]), ...(section.example ? [section.example.title, ...section.example.lines.flatMap(line => [line.title, line.detail])] : [])]),
      ...article.questions.flatMap(item => [item.title, item.detail]),
    ].join(" "),
  }));
}
