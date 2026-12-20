/**
 * OPAC Service - Pencarian Buku Perpustakaan
 *
 * Service ini menyediakan antarmuka untuk pencarian buku melalui
 * OPAC (Online Public Access Catalog) Perpustakaan UIN Siber Syekh Nurjati Cirebon.
 *
 * STATUS: Menunggu URL dan akses API OPAC resmi.
 * Saat ini menggunakan mock service sebagai placeholder.
 * Ketika API OPAC tersedia, cukup ganti implementasi fungsi searchBooks()
 * tanpa mengubah komponen UI.
 */

// Konfigurasi URL API OPAC
// Ganti dengan URL API OPAC resmi ketika sudah tersedia
const OPAC_API_URL = import.meta.env.VITE_OPAC_API_URL || "";

export type OPACBookResult = {
  title: string;
  author: string;
  publisher: string;
  year: string;
  /** Status ketersediaan buku di perpustakaan (jika data tersedia dari OPAC) */
  availability?: {
    available: boolean;
    totalCopies?: number;
    availableCopies?: number;
  };
  /** Sumber data: "opac" untuk data asli, "mock" untuk data simulasi */
  source: "opac" | "mock";
};

export type OPACSearchResult = {
  /** Apakah pencarian berhasil terhubung ke OPAC */
  connected: boolean;
  /** Daftar buku yang ditemukan */
  results: OPACBookResult[];
  /** Pesan informasi untuk pengguna */
  message: string;
};

/**
 * Mencari buku berdasarkan judul di katalog OPAC.
 *
 * Ketika API OPAC resmi sudah tersedia:
 * 1. Set environment variable VITE_OPAC_API_URL dengan URL API OPAC
 * 2. Implementasikan pemanggilan API pada bagian yang ditandai di bawah
 * 3. Hapus fallback mock service
 */
export async function searchBooks(query: string): Promise<OPACSearchResult> {
  if (!query.trim()) {
    return {
      connected: false,
      results: [],
      message: "",
    };
  }

  // === INTEGRASI OPAC RESMI ===
  // Ketika URL API OPAC sudah tersedia, aktifkan bagian ini:
  if (OPAC_API_URL) {
    try {
      const response = await fetch(
        `${OPAC_API_URL}/search?q=${encodeURIComponent(query)}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error(`OPAC API error: ${response.status}`);
      }

      const data = await response.json();

      // Sesuaikan mapping data dengan format respons API OPAC resmi
      return {
        connected: true,
        results: (data.results || []).map(
          (item: Record<string, unknown>) => ({
            title: String(item.title || ""),
            author: String(item.author || ""),
            publisher: String(item.publisher || ""),
            year: String(item.year || ""),
            availability: item.availability
              ? {
                  available: Boolean(
                    (item.availability as Record<string, unknown>).available,
                  ),
                  totalCopies: Number(
                    (item.availability as Record<string, unknown>).totalCopies ||
                      0,
                  ),
                  availableCopies: Number(
                    (item.availability as Record<string, unknown>)
                      .availableCopies || 0,
                  ),
                }
              : undefined,
            source: "opac" as const,
          }),
        ),
        message:
          data.results?.length > 0
            ? `Ditemukan ${data.results.length} hasil dari katalog OPAC.`
            : "Buku belum ditemukan dalam katalog perpustakaan.",
      };
    } catch (error) {
      console.warn("[OPAC Service] Gagal terhubung ke API OPAC:", error);
      return {
        connected: false,
        results: [],
        message:
          "Tidak dapat terhubung ke katalog OPAC. Silakan isi data buku secara manual.",
      };
    }
  }

  // === MOCK SERVICE (Data Simulasi) ===
  // Bagian ini hanya digunakan selama pengembangan.
  // BUKAN data OPAC asli. Akan dihapus setelah integrasi OPAC resmi tersedia.
  return {
    connected: false,
    results: [],
    message:
      "Integrasi OPAC belum tersedia. Silakan isi data buku secara manual.",
  };
}

/**
 * Memeriksa apakah service OPAC sudah terkonfigurasi dan terhubung.
 */
export function isOPACConfigured(): boolean {
  return Boolean(OPAC_API_URL);
}

