/**
 * Proposal Service - Penyimpanan proposal dan file Excel terunggah
 *
 * Menggunakan IndexedDB untuk menyimpan file biner (Excel .xlsx / .xls)
 * dan LocalStorage untuk metadata proposal agar tetap persisten setelah refresh/login ulang.
 */

export type Status = "Diajukan" | "Diproses" | "Disetujui" | "Ditolak";

export type ProposalFile = {
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  dataUrl?: string; // Base64 data URL untuk preview/download langsung
};

export type Proposal = {
  id: string;
  title: string;
  type: "Buku Fisik" | "E-BOOK";
  author: string;
  publisher: string;
  year: string;
  price: string;
  reason: string;
  date: string;
  status: Status;
  applicant: string;
  identifier: string;
  faculty: string;
  major: string;
  email: string;
  phone: string;
  adminNote?: string;
  file?: ProposalFile;
};

const PROPOSALS_STORAGE_KEY = "uinssc_proposals_store_v1";

export const seedProposals: Proposal[] = [
  {
    id: "USL-2025-0042",
    title: "Artificial Intelligence: A Modern Approach",
    type: "Buku Fisik",
    author: "Stuart Russell & Peter Norvig",
    publisher: "Pearson",
    year: "2021",
    price: "Rp 685.000",
    reason:
      "Referensi utama untuk mata kuliah Kecerdasan Buatan dan penelitian tugas akhir.",
    date: "18 Juni 2025",
    status: "Diproses",
    applicant: "Ahmad Fauzan",
    identifier: "2205110123",
    faculty: "Fakultas Sains dan Teknologi",
    major: "Teknik Informatika",
    email: "ahmad.fauzan@example.com",
    phone: "0800-0000-0001",
  },
  {
    id: "USL-2025-0038",
    title: "Metodologi Penelitian Kualitatif dalam Pendidikan Islam",
    type: "Buku Fisik",
    author: "Prof. Dr. Sugiyono",
    publisher: "Alfabeta",
    year: "2023",
    price: "Rp 120.000",
    reason: "Membantu penyusunan skripsi mahasiswa tingkat akhir.",
    date: "14 Juni 2025",
    status: "Disetujui",
    applicant: "Siti Nur Aisyah",
    identifier: "2103110045",
    faculty: "Fakultas Tarbiyah dan Keguruan",
    major: "Pendidikan Agama Islam",
    email: "siti.aisyah@example.com",
    phone: "0800-0000-0002",
    adminNote:
      "Buku sangat relevan dengan kurikulum dan kebutuhan akreditasi prodi.",
  },
  {
    id: "USL-2025-0029",
    title: "Deep Learning with Python, Second Edition",
    type: "E-BOOK",
    author: "François Chollet",
    publisher: "Manning",
    year: "2021",
    price: "Rp 450.000",
    reason: "Dibutuhkan untuk praktikum Machine Learning semester ganjil.",
    date: "10 Juni 2025",
    status: "Diajukan",
    applicant: "Muhammad Rizki",
    identifier: "2205110078",
    faculty: "Fakultas Sains dan Teknologi",
    major: "Teknik Informatika",
    email: "m.rizki@example.com",
    phone: "0800-0000-0003",
  },
  {
    id: "USL-2025-0015",
    title: "Pengantar Hukum Bisnis Indonesia",
    type: "Buku Fisik",
    author: "Dr. Zaeni Asyhadie, S.H., M.Hum.",
    publisher: "Rajawali Pers",
    year: "2020",
    price: "Rp 95.000",
    reason:
      "Buku teks pegangan mata kuliah Hukum Bisnis di semester berjalan.",
    date: "02 Juni 2025",
    status: "Ditolak",
    applicant: "Dewi Lestari",
    identifier: "2302110091",
    faculty: "Fakultas Syariah",
    major: "Hukum Ekonomi Syariah",
    email: "dewi.lestari@example.com",
    phone: "0800-0000-0004",
    adminNote:
      "Judul dan edisi yang sama masih tersedia dalam jumlah memadai.",
  },
];

/**
 * Membaca daftar proposal dari local storage (persisten)
 */
export function getSavedProposals(): Proposal[] {
  try {
    const raw = localStorage.getItem(PROPOSALS_STORAGE_KEY);
    if (!raw) {
      saveProposals(seedProposals);
      return seedProposals;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      saveProposals(seedProposals);
      return seedProposals;
    }
    return parsed;
  } catch {
    return seedProposals;
  }
}

/**
 * Menyimpan daftar proposal ke local storage
 */
export function saveProposals(proposals: Proposal[]): void {
  try {
    localStorage.setItem(PROPOSALS_STORAGE_KEY, JSON.stringify(proposals));
  } catch (err) {
    console.error("Gagal menyimpan proposal ke penyimpanan lokal:", err);
  }
}

/**
 * Validasi file Excel sebelum upload
 */
export function validateExcelFile(file: File): { valid: boolean; error?: string } {
  const allowedExtensions = [".xlsx", ".xls"];
  const fileName = file.name.toLowerCase();
  const hasValidExt = allowedExtensions.some((ext) => fileName.endsWith(ext));

  if (!hasValidExt) {
    return {
      valid: false,
      error: "Format file tidak didukung. Harap unggah file Excel berekstensi .xlsx atau .xls.",
    };
  }

  const maxSizeInBytes = 5 * 1024 * 1024; // 5 MB
  if (file.size > maxSizeInBytes) {
    return {
      valid: false,
      error: "Ukuran file terlalu besar. Maksimal ukuran file yang diizinkan adalah 5 MB.",
    };
  }

  return { valid: true };
}

/**
 * Membaca File object menjadi Data URL untuk penyimpanan permanen dan download
 */
export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}
