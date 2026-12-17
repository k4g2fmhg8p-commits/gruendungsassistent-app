import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the app under /<repo-name>/
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
  base: process.env.GITHUB_PAGES ? '/gruendungsassistent-app/' : '/',
});
