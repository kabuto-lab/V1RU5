import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000, // Use port 3000 instead of 5173
  },
  build: {
    outDir: 'dist',
  },
});