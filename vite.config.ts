import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { localDevSandboxPlugin } from './server/localDevBackend';

export default defineConfig({
  plugins: [react(), localDevSandboxPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
});
