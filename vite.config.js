import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/bidfox/',
  server: {
    proxy: {
      '/bidfox-api': {
        target: 'http://127.0.0.1:3003',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/bidfox-api/, ''),
      },
    },
  },
});
