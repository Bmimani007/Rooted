import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Split the app into cacheable pieces: React libraries and the product catalogue change rarely,
// so returning visitors only re-download the small app chunk after an update.
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler') || id.includes('react-router')) return 'vendor';
          if (id.includes('products.seed.json') || id.includes('photos.json')) return 'catalogue';
        },
      },
    },
  },
});
