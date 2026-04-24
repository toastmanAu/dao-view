/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_JOYID_RELAY_URL?: string;
  readonly VITE_APP_ICON_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
