/// <reference types="vite/client" />
/// <reference types="vitest/globals" />

declare module '*.css';
declare module '*.png';

interface ImportMetaEnv {
  readonly VITE_WS_URL: string;
}
