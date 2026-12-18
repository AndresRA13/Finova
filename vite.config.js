import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) {
            return 'vendor';
          }
          if (/node_modules[\\/]@?firebase[\\/]/.test(id)) {
            return 'firebase';
          }
          if (/node_modules[\\/]chart\.js[\\/]/.test(id)) {
            return 'chart';
          }
        }
      }
    }
  },
  base: '/'
});
