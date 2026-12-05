/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_WS_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** The build's day in Japan, `YYYY.MM.DD` (injected by vite.config.ts). */
declare const __BUILD_DATE__: string;
