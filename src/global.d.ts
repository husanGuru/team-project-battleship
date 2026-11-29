/// <reference types="vite/client" />

declare module '*.css';
declare module '*.png';

interface ImportMetaEnv {
  readonly VITE_WS_URL: string;
}
