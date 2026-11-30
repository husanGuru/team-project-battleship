import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  // относительные пути, чтобы сайт работал на GitHub Pages (/team-project-battleship/)
  base: './',
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
    },
  },
});
