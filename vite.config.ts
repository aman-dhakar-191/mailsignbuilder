import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Project pages are served from https://<user>.github.io/mailsignbuilder/,
// so every asset URL needs that prefix. Override with BASE_PATH=/ for local
// or custom-domain builds.
const base = process.env.BASE_PATH ?? '/mailsignbuilder/';

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
