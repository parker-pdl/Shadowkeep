import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// ShadowKeep client build configuration.
// No service-worker / PWA plugin is used on purpose — installability is
// handled manually (see src/components/InstallPrompt.jsx) per spec.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Forward JSON-feed API calls to the Node/Express backend during dev.
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        // Keep the heavy Three.js engine in its own chunk so the home
        // screen (App shell) loads instantly without paying for it.
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
