/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL API OPAC Perpustakaan UIN Siber Syekh Nurjati Cirebon */
  readonly VITE_OPAC_API_URL: string;
  /** URL API Portal UIN Siber Syekh Nurjati Cirebon */
  readonly VITE_PORTAL_UIN_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
