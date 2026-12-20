/**
 * Auth Service - Autentikasi Pengguna & Integrasi Portal UIN (Bridge API v2)
 *
 * Menggunakan server resmi: https://bridge.uinssc.ac.id
 *
 * 1. Login: POST /api/v2/portal/login
 *    - Header: Accept: application/json, Content-Type: application/json
 *    - Request body: { username, password }
 *    - Response sukses: status: true, data: { token: "..." }
 * 2. Profil: GET /api/v2/profil
 *    - Header: Authorization: Bearer {token}, Accept: application/json
 *    - Response: Data asli profil mahasiswa/dosen dari database kampus
 * 3. Logout: POST /api/v2/logout
 *    - Header: Authorization: Bearer {token}, Accept: application/json
 */

const PORTAL_UIN_API_URL =
  import.meta.env.VITE_PORTAL_UIN_API_URL || "https://bridge.uinssc.ac.id";

export type UserRole = "admin" | "mahasiswa" | "dosen";

export type AuthUser = {
  name: string;
  identifier: string;
  role: UserRole;
  email?: string;
  faculty?: string;
  major?: string;
  token?: string;
};

export type LoginResult = {
  success: boolean;
  user?: AuthUser;
  message: string;
};

const TOKEN_STORAGE_KEY = "portal_uin_token";
const USER_STORAGE_KEY = "portal_uin_user";

const ADMIN_USERNAME = (import.meta.env.VITE_ADMIN_USERNAME || "").trim();
const ADMIN_PASSWORD = (import.meta.env.VITE_ADMIN_PASSWORD || "").trim();
const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || "").trim();

/**
 * Akun internal admin perpustakaan (dibaca dari environment variable .env)
 * Tidak ada kredensial yang di-hardcode di kode sumber.
 */
const LOCAL_ACCOUNTS: Array<{
  identifier: string;
  password: string;
  user: AuthUser;
}> =
  ADMIN_USERNAME && ADMIN_PASSWORD
    ? [
        {
          identifier: ADMIN_USERNAME,
          password: ADMIN_PASSWORD,
          user: {
            name: "Admin",
            identifier: ADMIN_USERNAME,
            role: "admin",
            email: ADMIN_EMAIL || undefined,
          },
        },
      ]
    : [];

/**
 * Mengekstrak data profil resmi dari endpoint /api/v2/profil dan /api/v2/portal/login
 */
function extractProfile(
  profilePayload: any,
  loginDataPayload: any,
  identifier: string,
): AuthUser {
  const p = profilePayload?.data || profilePayload || {};
  const loginData = loginDataPayload?.data || loginDataPayload || {};

  // Nama asli dosen/mahasiswa:
  // Cek nama di profile endpoint (bisa bergelar lengkap untuk dosen e.g. "Dr. Dosen Tes Sistem, M.Kom")
  // atau dari data.nama saat login e.g. "Dosen Tes Sistem"
  const rawName =
    p?.nama ||
    p?.nama_lengkap ||
    p?.name ||
    p?.full_name ||
    p?.dosen?.nama ||
    p?.mahasiswa?.nama ||
    loginData?.nama ||
    loginData?.name ||
    "";

  // NIM / NIP
  const rawIdentifier =
    p?.nip ||
    p?.nim ||
    p?.nidn ||
    p?.nomor_induk ||
    loginData?.username ||
    identifier;

  // Role: Ambil dari loginData atau profile
  const rawRole =
    loginData?.role ||
    p?.role ||
    p?.tipe_user ||
    p?.jenis_pengguna ||
    p?.status_keanggotaan ||
    (p?.nip || p?.status?.toLowerCase()?.includes("dosen") ? "dosen" : "mahasiswa");

  const role = mapPortalRole(rawRole);

  // Email
  const email =
    (p?.email && p?.email !== "-" ? p?.email : "") ||
    (p?.email_kampus && p?.email_kampus !== "-" ? p?.email_kampus : "") ||
    (role === "dosen"
      ? `${rawIdentifier}@uinssc.ac.id`
      : `${rawIdentifier}@student.uinssc.ac.id`);

  // Fakultas
  const faculty =
    p?.fakultas?.nama ||
    p?.nama_fakultas ||
    p?.fakultas ||
    p?.fakultas_nama ||
    "";

  // Program Studi
  const major =
    p?.prodi?.nama ||
    p?.nama_prodi ||
    p?.program_studi ||
    p?.prodi ||
    p?.jurusan ||
    "";

  return {
    name: rawName || (role === "dosen" ? `Dosen (${rawIdentifier})` : rawIdentifier),
    identifier: rawIdentifier,
    role,
    email,
    faculty,
    major,
  };
}

function mapPortalRole(portalRole: string): UserRole {
  const normalized = String(portalRole || "").toLowerCase();
  if (normalized.includes("admin") || normalized.includes("pustakawan")) {
    return "admin";
  }
  if (
    normalized.includes("dosen") ||
    normalized.includes("lecturer") ||
    normalized.includes("pegawai") ||
    normalized.includes("karyawan")
  ) {
    return "dosen";
  }
  return "mahasiswa";
}

/**
 * Fungsi Login Utama: Terhubung langsung ke Bridge API v2 UIN SSC
 */
export async function login(
  identifier: string,
  password: string,
): Promise<LoginResult> {
  const cleanId = identifier.trim();
  const cleanPass = password.trim();

  if (!cleanId || !cleanPass) {
    return {
      success: false,
      message: "Username / NIM / NIP dan kata sandi wajib diisi.",
    };
  }

  // 1. Akun Khusus Admin Perpustakaan
  const localAdmin = LOCAL_ACCOUNTS.find(
    (acc) => acc.identifier.toLowerCase() === cleanId.toLowerCase(),
  );
  if (localAdmin) {
    if (cleanPass === localAdmin.password) {
      const adminUser = localAdmin.user;
      sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(adminUser));
      return {
        success: true,
        user: { ...adminUser },
        message: "Login admin berhasil.",
      };
    }
    return {
      success: false,
      message: "Kata sandi admin salah.",
    };
  }

  // 2. Hubungi Server Bridge API v2 Portal UIN SSC
  try {
    const baseUrl = PORTAL_UIN_API_URL.replace(/\/+$/, "");

    // Request login ke Bridge API v2 Portal UIN
    // Kirim x-www-form-urlencoded sesuai Postman Bridge API v2
    const loginBody = new URLSearchParams();
    loginBody.append("username", cleanId);
    loginBody.append("password", cleanPass);

    const loginRes = await fetch(`${baseUrl}/api/v2/portal/login`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: loginBody.toString(),
    });

    const loginData = await loginRes.json().catch(() => null);

    // Cek apakah response menandakan kegagalan login
    if (!loginRes.ok || loginData?.status === false) {
      return {
        success: false,
        message:
          loginData?.message ||
          "NIM/NIP atau kata sandi Portal UIN tidak cocok.",
      };
    }

    // Ambil token otentikasi dari response API
    const token =
      loginData?.data?.token || loginData?.token || loginData?.access_token;

    if (!token) {
      return {
        success: false,
        message: "Gagal mendapatkan token autentikasi dari Portal UIN.",
      };
    }

    // Simpan token ke sessionStorage
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);

    // 3. Panggil GET /api/v2/profil dengan Bearer Token
    let profileData: any = null;
    try {
      const profileRes = await fetch(`${baseUrl}/api/v2/profil`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (profileRes.ok) {
        profileData = await profileRes.json().catch(() => null);
      }
    } catch {
      // Abaikan jika endpoint profil timeout/gagal, fallback ke data dari login response
    }

    // Ekstraksi data profil asli (mengutamakan profil lengkap, lalu data login)
    const parsedUser = extractProfile(profileData, loginData, cleanId);
    parsedUser.token = token;

    // Simpan data user ke sessionStorage
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(parsedUser));

    return {
      success: true,
      user: parsedUser,
      message: "Login Portal UIN SSC berhasil.",
    };
  } catch (err: any) {
    return {
      success: false,
      message:
        err.name === "TypeError" && err.message.includes("fetch")
          ? "Gagal terhubung ke server Portal UIN SSC. Periksa koneksi internet Anda."
          : err.message || "Terjadi kesalahan saat menghubungi Portal UIN SSC.",
    };
  }
}

export function getSavedSession(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function logout(): Promise<void> {
  const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(USER_STORAGE_KEY);

  if (token && PORTAL_UIN_API_URL) {
    try {
      const baseUrl = PORTAL_UIN_API_URL.replace(/\/+$/, "");
      await fetch(`${baseUrl}/api/v2/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });
    } catch {
      // Abaikan error saat logout
    }
  }
}

export function isPortalConfigured(): boolean {
  return Boolean(PORTAL_UIN_API_URL);
}

export function getDemoAccounts(): Array<{
  label: string;
  identifier: string;
  role: string;
}> {
  return LOCAL_ACCOUNTS.map((acc) => ({
    label: `${acc.user.name} (${acc.user.role === "admin" ? "Admin" : acc.user.role === "dosen" ? "Dosen" : "Mahasiswa"})`,
    identifier: acc.identifier,
    role: acc.user.role,
  }));
}
