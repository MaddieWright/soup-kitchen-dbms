import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        // you may have to change this depending on what port remote.sh returned!!  
        target: 'http://localhost:50000',
        changeOrigin: true,
      },
    },
  },
});