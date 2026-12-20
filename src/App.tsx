import {
  FormEvent,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  login as authLogin,
  logout as authLogout,
  getDemoAccounts,
  getSavedSession,
  isPortalConfigured,
  type AuthUser,
} from "./services/authService";
import {
  searchBooks,
  isOPACConfigured,
  type OPACSearchResult,
} from "./services/opacService";
import {
  type Proposal,
  type Status,
  type ProposalFile,
  seedProposals,
  getSavedProposals,
  saveProposals,
  validateExcelFile,
  readFileAsDataURL,
} from "./services/proposalService";

type Page = "home" | "login" | "form" | "status" | "admin" | "detail";

const iconPaths: Record<string, ReactNode> = {
  home: <path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M9 20v-6h6v6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  history: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2-5.5L3 9" />
      <path d="M3 4v5h5M12 7v5l3 2" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  list: (
    <>
      <path d="M9 6h12M9 12h12M9 18h12" />
      <circle cx="4" cy="6" r=".7" fill="currentColor" />
      <circle cx="4" cy="12" r=".7" fill="currentColor" />
      <circle cx="4" cy="18" r=".7" fill="currentColor" />
    </>
  ),
  verify: (
    <>
      <path d="M9 11l2 2 4-4" />
      <path d="M12 3 4.5 6v5c0 4.7 3.2 8.5 7.5 10 4.3-1.5 7.5-5.3 7.5-10V6z" />
    </>
  ),
  logout: (
    <>
      <path d="M10 5H5v14h5M14 8l4 4-4 4M9 12h9" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  arrow: <path d="M5 12h14M14 7l5 5-5 5" />,
  external: (
    <>
      <path d="M14 4h6v6M20 4l-9 9" />
      <path d="M18 13v6H5V6h6" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H20v17H7.5A3.5 3.5 0 0 0 4 22z" />
      <path d="M4 5.5v13A3.5 3.5 0 0 1 7.5 15H20" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4M7.5 8.5 12 4l4.5 4.5" />
      <path d="M4 15v5h16v-5" />
    </>
  ),
  chevron: <path d="m9 18 6-6-6-6" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  bell: (
    <>
      <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  eye: (
    <>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  file: (
    <>
      <path d="M6 2h8l4 4v16H6z" />
      <path d="M14 2v5h5M9 13h6M9 17h6" />
    </>
  ),
  warning: (
    <>
      <path d="M12 9v4" />
      <circle cx="12" cy="16" r=".5" fill="currentColor" />
      <path d="M10.3 3.5 1.6 19a2 2 0 0 0 1.7 3h17.4a2 2 0 0 0 1.7-3L13.7 3.5a2 2 0 0 0-3.4 0z" />
    </>
  ),
};

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  );
}

function Button({
  children,
  variant = "primary",
  icon,
  onClick,
  type = "button",
  className = "",
  disabled = false,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "light";
  icon?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
      {icon && <Icon name={icon} size={18} />}
    </button>
  );
}

function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <div className={`brand ${inverse ? "brand-inverse" : ""}`}>
      <div className="brand-mark">
        <Icon name="book" size={25} />
      </div>
      <div>
        <strong>PERPUSTAKAAN</strong>
        <span>UIN Siber Syekh Nurjati Cirebon</span>
      </div>
    </div>
  );
}

function PublicNav({
  page,
  navigate,
  user,
  onLogout,
}: {
  page: Page;
  navigate: (page: Page) => void;
  user?: AuthUser | null;
  onLogout?: () => void;
}) {
  const nav = [
    ["Beranda", "home"],
    ["Ajukan Usulan", "form"],
    ["Status & Riwayat", "status"],
  ] as const;
  return (
    <header className="public-header">
      <Logo />
      <nav>
        {nav.map(([label, target]) => (
          <button
            key={label}
            className={page === target ? "active" : ""}
            onClick={() => navigate(target)}
          >
            {label}
          </button>
        ))}
      </nav>
      {user ? (
        <div className="nav-account">
          <div className="avatar small">
            {user.name
              .split(" ")
              .map((word) => word[0])
              .slice(0, 2)
              .join("")}
          </div>
          <div>
            <b>{user.name}</b>
            <span>
              {user.role === "dosen"
                ? "Dosen"
                : user.role === "mahasiswa"
                  ? "Mahasiswa"
                  : "Admin"}
            </span>
          </div>
          <button onClick={onLogout}>Keluar</button>
        </div>
      ) : (
        <Button variant="secondary" onClick={() => navigate("login")}>
          Login
        </Button>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer>
      <Logo inverse />
      <p>
        Jl. Perjuangan By Pass Sunyaragi, Cirebon · (0231) 8491642
      </p>
      <p>© 2025 Perpustakaan UIN SSC</p>
    </footer>
  );
}

function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`badge badge-${status.toLowerCase()}`}>
      <span />
      {status}
    </span>
  );
}

/* =====================================================
   HALAMAN BERANDA
   Revisi E: Menghapus bagian katalog buku / koleksi perpustakaan.
   ===================================================== */
function Home({
  navigate,
  user,
  onLogout,
}: {
  navigate: (page: Page) => void;
  user: AuthUser | null;
  onLogout: () => void;
}) {
  return (
    <div className="page">
      <PublicNav
        page="home"
        navigate={navigate}
        user={user}
        onLogout={onLogout}
      />
      <main>
        <section className="hero">
          <div className="hero-overlay" />
          <div className="hero-content">
            <span className="eyebrow light">
              LAYANAN PENGADAAN KOLEKSI
            </span>
            <h1>
              Temukan belum tersedia?
              <br />
              <em>Usulkan untuk diadakan.</em>
            </h1>
            <p>
              Sampaikan kebutuhan referensi Anda untuk mendukung
              pembelajaran, penelitian, dan pengembangan keilmuan di
              UIN Siber Syekh Nurjati Cirebon.
            </p>
            <div className="hero-actions">
              <Button
                variant="light"
                icon="arrow"
                onClick={() => navigate("form")}
              >
                Ajukan Usulan Buku
              </Button>
              <Button
                variant="ghost"
                icon="external"
                onClick={() =>
                  window.open(
                    "https://opac.uinssc.ac.id/perpuspusat/",
                    "_blank",
                  )
                }
              >
                Cek Katalog OPAC
              </Button>
            </div>
          </div>
          <div className="hero-photo-credit">
            Foto: Dan Meyers / Unsplash
          </div>
        </section>

        <section className="steps-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">ALUR PENGUSULAN</span>
              <h2>Tiga langkah mudah</h2>
            </div>
            <p>
              Pastikan buku belum tersedia atau jumlah eksemplarnya
              belum mencukupi sebelum mengajukan.
            </p>
          </div>
          <div className="steps">
            {[
              [
                "01",
                "search",
                "Cari di OPAC",
                "Periksa judul dan ketersediaan koleksi pada katalog perpustakaan.",
              ],
              [
                "02",
                "plus",
                "Ajukan buku",
                "Lengkapi data buku serta alasan kebutuhan pengadaan koleksi.",
              ],
              [
                "03",
                "clock",
                "Pantau status",
                "Ikuti proses verifikasi hingga keputusan pengadaan diumumkan.",
              ],
            ].map(([num, icon, title, copy]) => (
              <article className="step-card" key={num}>
                <span className="step-num">{num}</span>
                <div className="step-icon">
                  <Icon name={icon} size={24} />
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="opac-callout">
          <div className="callout-icon">
            <Icon name="book" size={30} />
          </div>
          <div>
            <h3>OPAC tetap menjadi rujukan utama</h3>
            <p>
              Sistem ini khusus untuk pengusulan pengadaan. Pencarian
              dan pengecekan koleksi tetap dilakukan melalui Katalog
              Online Perpustakaan.
            </p>
          </div>
          <Button
            variant="secondary"
            icon="external"
            onClick={() =>
              window.open(
                "https://opac.uinssc.ac.id/perpuspusat/",
                "_blank",
              )
            }
          >
            Buka OPAC
          </Button>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Field({
  label,
  required,
  children,
  hint,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="field">
      <span>
        {label}
        {required && <b> *</b>}
      </span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

/* =====================================================
   HALAMAN LOGIN
   Revisi B: Menghapus pilihan role. Pengguna cukup memasukkan
   username/email dan password. Role ditentukan oleh sistem.
   ===================================================== */
function LoginPage({
  navigate,
  onLogin,
}: {
  navigate: (page: Page) => void;
  onLogin: (user: AuthUser) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const demoAccounts = getDemoAccounts();
  const portalActive = isPortalConfigured();

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const data = new FormData(event.currentTarget);
    const identifier = String(data.get("identifier")).trim();
    const password = String(data.get("password")).trim();

    try {
      const result = await authLogin(identifier, password);
      if (result.success && result.user) {
        onLogin(result.user);
      } else {
        setError(result.message);
      }
    } catch {
      setError(
        "Terjadi kesalahan saat login. Silakan coba beberapa saat lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-visual">
        <button className="back-home" onClick={() => navigate("home")}>
          <Icon name="arrow" size={17} /> Kembali ke beranda
        </button>
        <div className="login-quote">
          <Logo inverse />
          <span className="eyebrow light">
            AKSES KHUSUS CIVITAS AKADEMIKA
          </span>
          <h1>
            Referensi yang tepat,
            <br />
            untuk ilmu yang terus tumbuh.
          </h1>
          <p>
            Gunakan akun akademik UIN SSC untuk mengajukan kebutuhan
            koleksi perpustakaan.
          </p>
        </div>
        <small>Foto: Dan Meyers / Unsplash</small>
      </div>
      <main className="login-panel">
        <div className="login-box">
          <span className="eyebrow">AUTENTIKASI PENGGUNA</span>
          <h1>Masuk ke sistem</h1>
          <p>
            Layanan pengusulan hanya tersedia untuk mahasiswa, dosen,
            dan admin aktif UIN Siber Syekh Nurjati Cirebon.
          </p>
          <form onSubmit={handleLogin}>
            <Field label="Username / NIM / NIP" required>
              <input
                name="identifier"
                required
                placeholder="Masukkan username, NIM, atau NIP"
                autoComplete="username"
              />
            </Field>
            <Field label="Kata sandi" required>
              <input
                name="password"
                type="password"
                required
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
              />
            </Field>
            {error && (
              <div className="login-error">
                <Icon name="warning" size={16} />
                <span>{error}</span>
              </div>
            )}
            <div className="login-helper">
              <label>
                <input type="checkbox" /> Ingat saya
              </label>
              <button type="button">Lupa kata sandi?</button>
            </div>
            <Button
              className="full"
              type="submit"
              icon="arrow"
              disabled={loading}
            >
              {loading ? "Memproses..." : "Masuk"}
            </Button>
          </form>
          {!portalActive && demoAccounts.length > 0 && (
            <div className="demo-note">
              <Icon name="verify" size={18} />
              <span>
                <b>Mode pengembangan</b>
                Akun demo tersedia:{" "}
                {demoAccounts.map((acc) => (
                  <span key={acc.identifier} className="demo-account">
                    {acc.label} — {acc.identifier}
                  </span>
                ))}
              </span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

/* =====================================================
   FORM PENGAJUAN USULAN BUKU
   Revisi C: Menghapus pengecekan ketersediaan manual pada bagian Data Buku.
   Revisi D: Menambahkan pencarian otomatis dengan debounce.
   ===================================================== */
function ProposalForm({
  navigate,
  submitProposal,
  user,
  onLogout,
}: {
  navigate: (page: Page) => void;
  submitProposal: (proposal: Proposal) => void;
  user: AuthUser;
  onLogout: () => void;
}) {
  const [type, setType] = useState<"Buku Fisik" | "E-BOOK">("Buku Fisik");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [year, setYear] = useState("");
  const [opacResult, setOpacResult] = useState<OPACSearchResult | null>(
    null,
  );
  const [opacLoading, setOpacLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const opacConfigured = isOPACConfigured();

  // Pencarian otomatis dengan debounce
  const performSearch = useCallback(async (query: string) => {
    if (query.trim().length < 3) {
      setOpacResult(null);
      setOpacLoading(false);
      return;
    }
    setOpacLoading(true);
    try {
      const result = await searchBooks(query);
      setOpacResult(result);

      // Auto-fill data buku jika ditemukan dari OPAC
      if (result.connected && result.results.length > 0) {
        const firstResult = result.results[0];
        setAuthor(firstResult.author);
        setPublisher(firstResult.publisher);
        setYear(firstResult.year);
      }
    } catch {
      setOpacResult({
        connected: false,
        results: [],
        message: "Gagal melakukan pencarian. Silakan isi data secara manual.",
      });
    } finally {
      setOpacLoading(false);
    }
  }, []);

  // Debounced search ketika judul berubah
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    if (title.trim().length >= 3) {
      debounceRef.current = setTimeout(() => {
        performSearch(title);
      }, 600);
    } else {
      setOpacResult(null);
    }
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [title, performSearch]);

  function downloadTemplate() {
    const link = document.createElement("a");
    link.href = "/FORMULIR usulan judul buku.xlsx";
    link.download = "FORMULIR usulan judul buku.xlsx";
    link.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError("");
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const validation = validateExcelFile(file);
    if (!validation.valid) {
      setFileError(validation.error || "File tidak valid.");
      setSelectedFile(null);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    setSelectedFile(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    let proposalFile: ProposalFile | undefined = undefined;
    if (selectedFile) {
      const validation = validateExcelFile(selectedFile);
      if (!validation.valid) {
        setFileError(validation.error || "File tidak valid.");
        return;
      }

      try {
        const dataUrl = await readFileAsDataURL(selectedFile);
        proposalFile = {
          name: selectedFile.name,
          size: selectedFile.size,
          type: selectedFile.type || "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          uploadedAt: new Date().toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
          }),
          dataUrl,
        };
      } catch (err) {
        console.error("Gagal membaca file:", err);
      }
    }

    const todayStr = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    submitProposal({
      id: `USL-2025-${String(43 + Math.floor(Math.random() * 50)).padStart(4, "0")}`,
      title: String(data.get("title")),
      type,
      author: String(data.get("author")),
      publisher: String(data.get("publisher")),
      year: String(data.get("year")),
      price: String(data.get("price") || "Belum diisi"),
      reason: String(data.get("reason")),
      date: todayStr,
      status: "Diajukan",
      applicant: String(data.get("applicant")),
      identifier: String(data.get("identifier")),
      faculty: String(data.get("faculty")),
      major: String(data.get("major")),
      email: String(data.get("email")),
      phone: String(data.get("phone")),
      file: proposalFile,
    });
  }

  return (
    <div className="page form-page">
      <PublicNav
        page="form"
        navigate={navigate}
        user={user}
        onLogout={onLogout}
      />
      <main className="inner">
        <div className="breadcrumbs">
          <button onClick={() => navigate("home")}>Beranda</button>
          <Icon name="chevron" size={14} />
          <span>Ajukan Usulan</span>
        </div>
        <div className="page-title">
          <div>
            <span className="eyebrow">FORMULIR PENGADAAN</span>
            <h1>Ajukan usulan buku</h1>
            <p>
              Lengkapi informasi berikut secara akurat agar proses
              verifikasi berjalan lebih cepat.
            </p>
          </div>
          <div className="requirement-note">
            <b>*</b> Wajib diisi
          </div>
        </div>
        <form onSubmit={handleSubmit}>
          {/* Bagian 01: Identitas Pemohon */}
          <section className="form-card">
            <div className="form-section-title">
              <span>01</span>
              <div>
                <h2>Identitas pemohon</h2>
                <p>
                  Informasi akan digunakan untuk keperluan verifikasi
                  usulan.
                </p>
              </div>
            </div>
            <div className="form-grid">
              <Field label="Nama pemohon" required>
                <input
                  name="applicant"
                  required
                  defaultValue={user.name}
                  placeholder="Masukkan nama lengkap pemohon"
                />
              </Field>
              <Field label="NIM / NIP" required>
                <input
                  name="identifier"
                  required
                  readOnly
                  value={user.identifier}
                />
              </Field>
              <Field label="Fakultas" required>
                <select name="faculty" required defaultValue={user.faculty || ""}>
                  <option value="" disabled>Pilih Fakultas</option>
                  <option value="Fakultas Ilmu Tarbiyah dan Keguruan">Fakultas Ilmu Tarbiyah dan Keguruan</option>
                  <option value="Fakultas Ushuluddin dan Adab">Fakultas Ushuluddin dan Adab</option>
                  <option value="Fakultas Syariah">Fakultas Syariah</option>
                  <option value="Fakultas Ekonomi dan Bisnis Islam">Fakultas Ekonomi dan Bisnis Islam</option>
                  <option value="Fakultas Dakwah dan Komunikasi Islam">Fakultas Dakwah dan Komunikasi Islam</option>
                  <option value="Pascasarjana">Pascasarjana</option>
                </select>
              </Field>
              <Field label="Jurusan / Program Studi" required>
                <input
                  name="major"
                  required
                  defaultValue={user.major || ""}
                  placeholder="Masukkan jurusan / program studi"
                />
              </Field>
              <Field label="Alamat email" required>
                <input
                  name="email"
                  type="email"
                  required
                  defaultValue={user.email || ""}
                  placeholder="nama@student.uinssc.ac.id"
                />
              </Field>
              <Field label="Nomor HP / WhatsApp" required>
                <input
                  name="phone"
                  required
                  placeholder="08xxxxxxxxxx"
                />
              </Field>
            </div>
          </section>

          {/* Bagian 02: Data Buku — Revisi C & D */}
          <section className="form-card">
            <div className="form-section-title">
              <span>02</span>
              <div>
                <h2>Data buku</h2>
                <p>Berikan informasi buku selengkap mungkin.</p>
              </div>
            </div>
            <Field label="Jenis koleksi pengadaan" required>
              <div className="type-options">
                {(["Buku Fisik", "E-BOOK"] as const).map((item) => (
                  <button
                    type="button"
                    className={type === item ? "selected" : ""}
                    onClick={() => setType(item)}
                    key={item}
                  >
                    <span className="radio">
                      {type === item && <i />}
                    </span>
                    <Icon
                      name={item === "Buku Fisik" ? "book" : "file"}
                    />
                    <span>
                      <b>{item}</b>
                      <small>
                        {item === "Buku Fisik"
                          ? "Koleksi cetak perpustakaan"
                          : "Koleksi digital berlisensi"}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            </Field>
            <div className="form-grid">
              <Field
                label="Judul buku"
                required
                hint={
                  opacConfigured
                    ? "Ketik minimal 3 karakter untuk mencari di katalog OPAC."
                    : "Masukkan judul buku yang akan diusulkan."
                }
              >
                <div className="title-search-wrap">
                  <input
                    name="title"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Masukkan judul buku"
                  />
                  {opacLoading && (
                    <span className="search-indicator">
                      Mencari...
                    </span>
                  )}
                </div>
              </Field>
              <Field label="Pengarang" required>
                <input
                  name="author"
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Nama pengarang"
                />
              </Field>
              <Field label="Penerbit" required>
                <input
                  name="publisher"
                  required
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="Nama penerbit"
                />
              </Field>
              <Field label="Tahun terbit" required>
                <input
                  name="year"
                  type="number"
                  min="1900"
                  max="2026"
                  required
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="Contoh: 2024"
                />
              </Field>
              <Field label="Harga perkiraan">
                <input
                  name="price"
                  placeholder="Contoh: Rp 150.000"
                />
              </Field>
            </div>

            {/* Hasil pencarian OPAC otomatis */}
            {opacResult && (
              <div className="opac-search-result">
                {opacResult.connected &&
                  opacResult.results.length > 0 ? (
                  <div className="catalog-result available">
                    <Icon name="check" />
                    <div>
                      <b>
                        Buku ditemukan di katalog OPAC
                      </b>
                      <span>
                        {opacResult.results[0].availability
                          ? `Tersedia ${opacResult.results[0].availability.availableCopies} dari ${opacResult.results[0].availability.totalCopies} eksemplar.`
                          : "Data buku telah diisi otomatis dari katalog."}{" "}
                        Anda tetap dapat mengusulkan penambahan stok
                        dengan menyertakan alasan.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        window.open(
                          "https://opac.uinssc.ac.id/perpuspusat/",
                          "_blank",
                        )
                      }
                    >
                      Lihat detail{" "}
                      <Icon name="external" size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="catalog-result unavailable">
                    <Icon name="plus" />
                    <div>
                      <b>
                        {opacResult.connected
                          ? "Buku belum ditemukan di katalog OPAC"
                          : "Pencarian katalog belum tersedia"}
                      </b>
                      <span>{opacResult.message}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!opacConfigured && !opacResult && title.trim().length >= 3 && !opacLoading && (
              <div className="opac-notice">
                <Icon name="warning" size={16} />
                <span>
                  Integrasi OPAC belum tersedia. Data buku dapat diisi
                  secara manual.
                </span>
              </div>
            )}

            <Field
              label="Catatan / alasan kebutuhan buku"
              required
              hint="Jelaskan alasan pengadaan buku. Jika buku sudah tersedia di OPAC, jelaskan kebutuhan penambahan stok."
            >
              <textarea
                name="reason"
                required
                rows={5}
                placeholder="Jelaskan relevansi buku terhadap pembelajaran, penelitian, atau kebutuhan penambahan eksemplar..."
              />
            </Field>
          </section>

          {/* Bagian 03: Upload Excel */}
          <section className="form-card upload-card">
            <div className="form-section-title">
              <span>03</span>
              <div>
                <h2>Usulan lebih dari satu judul</h2>
                <p>
                  Gunakan templat Excel resmi agar beberapa judul
                  dapat diproses dalam satu pengajuan.
                </p>
              </div>
            </div>
            <div className="template-bar">
              <div>
                <Icon name="file" />
                <span>
                  <b>FORMULIR usulan judul buku.xlsx</b>
                  <small>Format Excel (.xlsx / .xls) · Maksimal 5 MB</small>
                </span>
              </div>
              <Button
                variant="secondary"
                icon="upload"
                onClick={downloadTemplate}
              >
                Unduh Templat
              </Button>
            </div>
            <button
              type="button"
              className="dropzone"
              onClick={() => fileRef.current?.click()}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
              />
              <div className="upload-icon">
                <Icon name="upload" />
              </div>
              <b>{selectedFile ? selectedFile.name : "Klik untuk unggah file Excel"}</b>
              <span>
                {selectedFile
                  ? `Ukuran: ${(selectedFile.size / 1024).toFixed(1)} KB — Siap disertakan dalam pengajuan`
                  : "atau tarik dan lepas file di area ini (.xlsx / .xls, maks 5 MB)"}
              </span>
            </button>
            {fileError && (
              <div className="login-error" style={{ marginTop: 12 }}>
                <Icon name="warning" size={16} />
                <span>{fileError}</span>
              </div>
            )}
          </section>
          <div className="form-actions">
            <Button
              variant="secondary"
              onClick={() => navigate("home")}
            >
              Batal
            </Button>
            <Button type="submit" icon="arrow">
              Kirim Usulan
            </Button>
          </div>
        </form>
      </main>
      <Footer />
    </div>
  );
}

function StatusPage({
  navigate,
  proposals,
  user,
  onLogout,
}: {
  navigate: (page: Page) => void;
  proposals: Proposal[];
  user: AuthUser;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<"status" | "history">("status");
  const [selected, setSelected] = useState<Proposal | null>(null);
  const visible =
    tab === "status"
      ? proposals.filter(
        (item) =>
          item.status === "Diajukan" || item.status === "Diproses",
      )
      : proposals;
  return (
    <div className="page status-page">
      <PublicNav
        page="status"
        navigate={navigate}
        user={user}
        onLogout={onLogout}
      />
      <main className="inner">
        <div className="breadcrumbs">
          <button onClick={() => navigate("home")}>Beranda</button>
          <Icon name="chevron" size={14} />
          <span>Status & Riwayat</span>
        </div>
        <div className="page-title">
          <div>
            <span className="eyebrow">USULAN SAYA</span>
            <h1>Pantau proses pengadaan</h1>
            <p>
              Lihat perkembangan dan keputusan terbaru untuk setiap
              buku yang Anda usulkan.
            </p>
          </div>
          <Button icon="plus" onClick={() => navigate("form")}>
            Ajukan Buku
          </Button>
        </div>
        <div className="tabs">
          <button
            className={tab === "status" ? "active" : ""}
            onClick={() => setTab("status")}
          >
            Status Usulan{" "}
            <span>
              {
                proposals.filter(
                  (x) =>
                    x.status === "Diajukan" ||
                    x.status === "Diproses",
                ).length
              }
            </span>
          </button>
          <button
            className={tab === "history" ? "active" : ""}
            onClick={() => setTab("history")}
          >
            Riwayat Usulan
          </button>
        </div>
        <div className="table-card">
          <div className="table-headline">
            <div>
              <h2>
                {tab === "status" ? "Usulan aktif" : "Semua riwayat"}
              </h2>
              <p>{visible.length} usulan ditemukan</p>
            </div>
            <div className="mini-search">
              <Icon name="search" />
              <input placeholder="Cari judul buku..." />
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Judul buku</th>
                  <th>Jenis koleksi</th>
                  <th>Tanggal pengajuan</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.title}</b>
                      <small>
                        {item.author}
                        <br />
                        {item.id}
                      </small>
                    </td>
                    <td>
                      <span className="collection">
                        <Icon
                          name={
                            item.type === "Buku Fisik"
                              ? "book"
                              : "file"
                          }
                          size={17}
                        />
                        {item.type}
                      </span>
                    </td>
                    <td>{item.date}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <button
                        className="detail-button"
                        onClick={() => setSelected(item)}
                      >
                        Lihat Detail{" "}
                        <Icon name="chevron" size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {selected && (
          <div
            className="modal-backdrop"
            onClick={() => setSelected(null)}
          >
            <div
              className="detail-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <small>{selected.id}</small>
                  <h2>{selected.title}</h2>
                </div>
                <button onClick={() => setSelected(null)}>
                  <Icon name="close" />
                </button>
              </div>
              <StatusBadge status={selected.status} />
              <dl>
                <div>
                  <dt>Pengarang</dt>
                  <dd>{selected.author}</dd>
                </div>
                <div>
                  <dt>Jenis koleksi</dt>
                  <dd>{selected.type}</dd>
                </div>
                <div>
                  <dt>Tanggal pengajuan</dt>
                  <dd>{selected.date}</dd>
                </div>
                <div>
                  <dt>Catatan admin</dt>
                  <dd>
                    {selected.adminNote ||
                      "Belum ada catatan dari admin."}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

/* =====================================================
   HALAMAN ADMIN
   Revisi F: Menghapus bagian katalog buku dari admin.
   Mempertahankan fitur administrasi usulan buku.
   ===================================================== */
function AdminShell({
  children,
  page,
  navigate,
  onLogout,
  onSelectTab,
  activeTab = "dashboard",
}: {
  children: ReactNode;
  page: Page;
  navigate: (page: Page) => void;
  onLogout: () => void;
  onSelectTab?: (tab: "dashboard" | "semua" | "verifikasi" | "riwayat") => void;
  activeTab?: "dashboard" | "semua" | "verifikasi" | "riwayat";
}) {
  return (
    <div className="admin-layout">
      <aside>
        <Logo inverse />
        <div className="admin-profile">
          <div className="avatar">A</div>
          <div>
            <b>Admin</b>
            <span>Administrator</span>
          </div>
        </div>
        <nav>
          <small>MENU UTAMA</small>
          <button
            className={page === "admin" && activeTab === "dashboard" ? "active" : ""}
            onClick={() => {
              navigate("admin");
              onSelectTab?.("dashboard");
            }}
          >
            <Icon name="dashboard" />
            Dashboard
          </button>
          <button
            className={page === "admin" && activeTab === "semua" ? "active" : ""}
            onClick={() => {
              navigate("admin");
              onSelectTab?.("semua");
            }}
          >
            <Icon name="list" />
            Daftar Usulan
          </button>
          <button
            className={page === "admin" && activeTab === "verifikasi" ? "active" : ""}
            onClick={() => {
              navigate("admin");
              onSelectTab?.("verifikasi");
            }}
          >
            <Icon name="verify" />
            Verifikasi Usulan
          </button>
          <small>ARSIP</small>
          <button
            className={page === "admin" && activeTab === "riwayat" ? "active" : ""}
            onClick={() => {
              navigate("admin");
              onSelectTab?.("riwayat");
            }}
          >
            <Icon name="history" />
            Riwayat Usulan
          </button>
        </nav>
        <button className="logout" onClick={onLogout}>
          <Icon name="logout" />
          Logout
        </button>
      </aside>
      <div className="admin-main">
        <header>
          <div>
            <span>Admin Panel</span>
            <b>Sistem Usulan Pengadaan Buku</b>
          </div>
          <div className="admin-tools">
            <button>
              <Icon name="bell" />
              <i />
            </button>
            <div className="avatar small">A</div>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

function Dashboard({
  proposals,
  navigate,
  openDetail,
  onLogout,
}: {
  proposals: Proposal[];
  navigate: (page: Page) => void;
  openDetail: (proposal: Proposal) => void;
  onLogout: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Semua Status");
  const [adminTab, setAdminTab] = useState<"dashboard" | "semua" | "verifikasi" | "riwayat">("dashboard");

  // Filter usulan sesuai menu sidebar yang diklik admin
  const filtered = useMemo(() => {
    return proposals.filter((p) => {
      // Pencarian kata kunci
      const matchQuery =
        p.title.toLowerCase().includes(query.toLowerCase()) ||
        p.applicant.toLowerCase().includes(query.toLowerCase()) ||
        p.id.toLowerCase().includes(query.toLowerCase());

      // Filter berdasarkan menu sidebar
      let matchTab = true;
      if (adminTab === "verifikasi") {
        matchTab = p.status === "Diajukan" || p.status === "Diproses";
      } else if (adminTab === "riwayat") {
        matchTab = p.status === "Disetujui" || p.status === "Ditolak";
      }

      // Filter dropdown status
      const matchFilter = filter === "Semua Status" || p.status === filter;

      return matchQuery && matchTab && matchFilter;
    });
  }, [proposals, query, filter, adminTab]);

  const stats: [string, string, string, number][] = [
    ["Total Usulan", "list", "total", proposals.length],
    [
      "Usulan Baru",
      "plus",
      "new",
      proposals.filter((p) => p.status === "Diajukan").length,
    ],
    [
      "Sedang Diproses",
      "clock",
      "process",
      proposals.filter((p) => p.status === "Diproses").length,
    ],
    [
      "Disetujui",
      "check",
      "approved",
      proposals.filter((p) => p.status === "Disetujui").length,
    ],
    [
      "Ditolak",
      "close",
      "rejected",
      proposals.filter((p) => p.status === "Ditolak").length,
    ],
  ];

  return (
    <AdminShell
      page="admin"
      navigate={navigate}
      onLogout={onLogout}
      onSelectTab={(tab) => {
        setAdminTab(tab);
        if (tab === "verifikasi" || tab === "riwayat" || tab === "semua" || tab === "dashboard") {
          setFilter("Semua Status");
        }
      }}
      activeTab={adminTab}
    >
      <main className="admin-content">
        <div className="admin-welcome">
          <div>
            <span className="eyebrow">ADMINISTRATOR PERPUSTAKAAN</span>
            <h1>
              {adminTab === "verifikasi"
                ? "Verifikasi Usulan Buku"
                : adminTab === "riwayat"
                  ? "Arsip Riwayat Usulan"
                  : adminTab === "semua"
                    ? "Daftar Usulan Buku"
                    : "Selamat datang, Admin"}
            </h1>
            <p>
              {adminTab === "verifikasi"
                ? "Daftar usulan baru yang membutuhkan pemeriksaan dan keputusan pengadaan."
                : adminTab === "riwayat"
                  ? "Daftar seluruh usulan buku yang telah diputuskan (Disetujui / Ditolak)."
                  : adminTab === "semua"
                    ? "Kelola dan tinjau seluruh usulan pengadaan buku dari mahasiswa dan dosen."
                    : "Berikut ringkasan aktivitas dan pengelolaan pengusulan buku hari ini."}
            </p>
          </div>
        </div>
        <div className="stats">
          {stats.map(([label, icon, color, value]) => (
            <article key={label}>
              <div className={`stat-icon ${color}`}>
                <Icon name={icon} />
              </div>
              <div>
                <span>{label}</span>
                <b>{value}</b>
              </div>
              {label === "Usulan Baru" && (
                <small>Perlu ditinjau</small>
              )}
            </article>
          ))}
        </div>
        <section className="table-card admin-table">
          <div className="table-headline">
            <div>
              <h2>
                {adminTab === "verifikasi"
                  ? "Usulan Menunggu Verifikasi"
                  : adminTab === "riwayat"
                    ? "Riwayat Keputusan Usulan"
                    : adminTab === "semua"
                      ? "Daftar Semua Usulan Buku"
                      : "Ringkasan Semua Usulan"}
              </h2>
              <p>{filtered.length} usulan ditemukan</p>
            </div>
            {adminTab !== "dashboard" && adminTab !== "semua" && (
              <button
                className="text-button"
                onClick={() => setAdminTab("semua")}
              >
                Lihat Semua Usulan <Icon name="arrow" size={16} />
              </button>
            )}
          </div>
          <div className="filters">
            <div className="mini-search">
              <Icon name="search" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari ID, judul buku, atau pemohon..."
              />
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option>Semua Status</option>
              {adminTab !== "riwayat" && <option>Diajukan</option>}
              {adminTab !== "riwayat" && <option>Diproses</option>}
              {adminTab !== "verifikasi" && <option>Disetujui</option>}
              {adminTab !== "verifikasi" && <option>Ditolak</option>}
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID Usulan</th>
                  <th>Pemohon</th>
                  <th>Judul buku</th>
                  <th>Tanggal</th>
                  <th>Status</th>
                  <th>Aksi Verifikasi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <b>{item.id}</b>
                    </td>
                    <td>
                      <b>{item.applicant}</b>
                      <small>{item.identifier}</small>
                    </td>
                    <td>
                      <b>{item.title}</b>
                      <small style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span>{item.type}</span>
                        {item.file && (
                          <span style={{ color: "#107c41", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 2 }}>
                            · <Icon name="file" size={12} /> Excel
                          </span>
                        )}
                      </small>
                    </td>
                    <td>{item.date}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary"
                        style={{ height: 32, padding: "0 10px", fontSize: 11 }}
                        title="Verifikasi usulan ini"
                        onClick={() => openDetail(item)}
                      >
                        <Icon name="verify" size={15} /> Verifikasi
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </AdminShell>
  );
}

function VerificationDetail({
  proposal,
  navigate,
  updateStatus,
  onLogout,
}: {
  proposal: Proposal;
  navigate: (page: Page) => void;
  updateStatus: (id: string, status: Status, note: string) => void;
  onLogout: () => void;
}) {
  const [note, setNote] = useState(proposal.adminNote || "");
  const [showConfirm, setShowConfirm] = useState<
    "Disetujui" | "Ditolak" | null
  >(null);
  const finish = () => {
    if (!showConfirm) return;
    updateStatus(
      proposal.id,
      showConfirm,
      note ||
      (showConfirm === "Disetujui"
        ? "Usulan disetujui untuk proses pengadaan berikutnya."
        : "Usulan belum dapat disetujui."),
    );
    setShowConfirm(null);
    navigate("admin");
  };
  return (
    <AdminShell page="detail" navigate={navigate} onLogout={onLogout}>
      <main className="admin-content detail-content">
        <div className="breadcrumbs">
          <button onClick={() => navigate("admin")}>
            Daftar Usulan
          </button>
          <Icon name="chevron" size={14} />
          <span>Detail Verifikasi</span>
        </div>
        <div className="verification-title">
          <div>
            <span className="eyebrow">{proposal.id}</span>
            <h1>Detail verifikasi usulan</h1>
            <p>
              Periksa kelengkapan informasi sebelum memberikan
              keputusan.
            </p>
          </div>
          <StatusBadge status={proposal.status} />
        </div>
        <div className="detail-grid">
          <div>
            <section className="detail-card">
              <div className="card-heading">
                <div className="detail-icon">
                  <Icon name="user" />
                </div>
                <div>
                  <h2>Informasi pemohon</h2>
                  <p>Data diri pengusul buku</p>
                </div>
              </div>
              <dl className="info-grid">
                <div>
                  <dt>Nama pemohon</dt>
                  <dd>{proposal.applicant}</dd>
                </div>
                <div>
                  <dt>NIM / NIP</dt>
                  <dd>{proposal.identifier}</dd>
                </div>
                <div>
                  <dt>Fakultas</dt>
                  <dd>{proposal.faculty}</dd>
                </div>
                <div>
                  <dt>Jurusan</dt>
                  <dd>{proposal.major}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{proposal.email}</dd>
                </div>
                <div>
                  <dt>Nomor WhatsApp</dt>
                  <dd>{proposal.phone}</dd>
                </div>
              </dl>
            </section>
            <section className="detail-card">
              <div className="card-heading">
                <div className="detail-icon gold">
                  <Icon name="book" />
                </div>
                <div>
                  <h2>Informasi buku</h2>
                  <p>Detail koleksi yang diusulkan</p>
                </div>
              </div>
              <div className="book-highlight">
                <div className="book-cover">
                  <Icon name="book" size={32} />
                </div>
                <div>
                  <small>JUDUL BUKU</small>
                  <h3>{proposal.title}</h3>
                  <span className="collection">
                    <Icon
                      name={
                        proposal.type === "Buku Fisik"
                          ? "book"
                          : "file"
                      }
                      size={16}
                    />
                    {proposal.type}
                  </span>
                </div>
              </div>
              <dl className="info-grid">
                <div>
                  <dt>Pengarang</dt>
                  <dd>{proposal.author}</dd>
                </div>
                <div>
                  <dt>Penerbit</dt>
                  <dd>{proposal.publisher}</dd>
                </div>
                <div>
                  <dt>Tahun terbit</dt>
                  <dd>{proposal.year}</dd>
                </div>
                <div>
                  <dt>Harga perkiraan</dt>
                  <dd>{proposal.price}</dd>
                </div>
              </dl>
              <div className="reason">
                <span>Alasan pengusulan</span>
                <p>{proposal.reason}</p>
              </div>

              {/* Lampiran File Excel (jika ada) */}
              {proposal.file && (
                <div className="file-attachment-card" style={{ marginTop: 20, padding: 16, border: "1px solid #dcdfe4", borderRadius: 8, background: "#f8fafc" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 8, background: "#107c41", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
                        <Icon name="file" size={20} />
                      </div>
                      <div>
                        <b style={{ display: "block", fontSize: 14, color: "#1e293b" }}>{proposal.file.name}</b>
                        <small style={{ color: "#64748b" }}>
                          {(proposal.file.size / 1024).toFixed(1)} KB · Diunggah {proposal.file.uploadedAt || proposal.date}
                        </small>
                      </div>
                    </div>
                    {proposal.file.dataUrl && (
                      <a
                        href={proposal.file.dataUrl}
                        download={proposal.file.name}
                        className="btn btn-secondary"
                        style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 36, padding: "0 14px", textDecoration: "none", fontSize: 13 }}
                      >
                        <Icon name="upload" size={15} />
                        Unduh File Excel
                      </a>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
          <aside className="decision-card">
            <h2>Keputusan verifikasi</h2>
            <p>
              Tambahkan catatan sebagai informasi bagi pemustaka.
            </p>
            <Field label="Catatan admin">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={7}
                placeholder="Tuliskan catatan hasil verifikasi..."
              />
            </Field>
            <div className="decision-info">
              <Icon name="clock" />
              <span>
                Status yang diperbarui akan langsung terlihat pada
                halaman pemustaka.
              </span>
            </div>
            <Button
              className="full"
              icon="check"
              onClick={() => setShowConfirm("Disetujui")}
            >
              Setujui Usulan
            </Button>
            <Button
              className="full"
              variant="danger"
              icon="close"
              onClick={() => setShowConfirm("Ditolak")}
            >
              Tolak Usulan
            </Button>
            <Button
              className="full"
              variant="secondary"
              onClick={() => navigate("admin")}
            >
              Kembali
            </Button>
          </aside>
        </div>
        {showConfirm && (
          <div className="modal-backdrop">
            <div className="confirm-modal">
              <div
                className={`confirm-icon ${showConfirm === "Ditolak" ? "red" : ""}`}
              >
                <Icon
                  name={
                    showConfirm === "Disetujui" ? "check" : "close"
                  }
                  size={28}
                />
              </div>
              <h2>
                {showConfirm === "Disetujui"
                  ? "Setujui usulan ini?"
                  : "Tolak usulan ini?"}
              </h2>
              <p>
                Status akan diperbarui dan dapat langsung dilihat oleh
                pemustaka.
              </p>
              <div>
                <Button
                  variant="secondary"
                  onClick={() => setShowConfirm(null)}
                >
                  Batal
                </Button>
                <Button
                  variant={
                    showConfirm === "Ditolak" ? "danger" : "primary"
                  }
                  onClick={finish}
                >
                  Ya, {showConfirm === "Disetujui" ? "Setujui" : "Tolak"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </AdminShell>
  );
}

/* =====================================================
   KOMPONEN UTAMA APP
   ===================================================== */
export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [proposals, setProposals] = useState<Proposal[]>(() => getSavedProposals());
  const [activeProposal, setActiveProposal] = useState<Proposal>(
    () => getSavedProposals()[0] || seedProposals[0],
  );
  const [user, setUser] = useState<AuthUser | null>(() => getSavedSession());
  const [pendingPage, setPendingPage] = useState<Page>("form");

  // Setiap kali status atau daftar proposals berubah, simpan secara persisten
  useEffect(() => {
    saveProposals(proposals);
  }, [proposals]);

  const navigate = (target: Page) => {
    // Proteksi halaman yang memerlukan autentikasi
    if ((target === "form" || target === "status") && !user) {
      setPendingPage(target);
      setPage("login");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    // Proteksi halaman admin — hanya untuk role admin
    if (
      (target === "admin" || target === "detail") &&
      (!user || user.role !== "admin")
    ) {
      setPendingPage("form");
      setPage("login");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setPage(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLogin = (account: AuthUser) => {
    setUser(account);
    if (account.role === "admin") {
      setPage("admin");
    } else {
      setPage(pendingPage === "status" ? "status" : "form");
    }
  };

  const logout = async () => {
    await authLogout();
    setUser(null);
    setPage("home");
  };

  const submitProposal = (proposal: Proposal) => {
    setProposals((current) => [proposal, ...current]);
    navigate("status");
  };

  const openDetail = (proposal: Proposal) => {
    setActiveProposal(proposal);
    navigate("detail");
  };

  const updateStatus = (
    id: string,
    status: Status,
    adminNote: string,
  ) => {
    setProposals((current) =>
      current.map((item) =>
        item.id === id ? { ...item, status, adminNote } : item,
      ),
    );
  };

  if (page === "login")
    return <LoginPage navigate={navigate} onLogin={handleLogin} />;
  if (page === "form" && user)
    return (
      <ProposalForm
        navigate={navigate}
        submitProposal={submitProposal}
        user={user}
        onLogout={logout}
      />
    );
  if (page === "status" && user)
    return (
      <StatusPage
        navigate={navigate}
        proposals={proposals}
        user={user}
        onLogout={logout}
      />
    );
  if (page === "admin" && user?.role === "admin")
    return (
      <Dashboard
        proposals={proposals}
        navigate={navigate}
        openDetail={openDetail}
        onLogout={logout}
      />
    );
  if (page === "detail" && user?.role === "admin")
    return (
      <VerificationDetail
        proposal={activeProposal}
        navigate={navigate}
        updateStatus={updateStatus}
        onLogout={logout}
      />
    );
  return <Home navigate={navigate} user={user} onLogout={logout} />;
}
