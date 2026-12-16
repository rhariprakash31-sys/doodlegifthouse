import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 750,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'framer-motion', test: /node_modules[\\/]framer-motion/ },
            { name: 'supabase-sdk', test: /node_modules[\\/]@supabase/ },
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|react-router)/ },
            { name: 'catalog-division-b', test: /src[\\/]data[\\/]divisionB\.json/ },
            { name: 'catalog-division-a-base', test: /src[\\/]data[\\/]divisionASupplierBase\.json/ },
          ],
        },
      },
    },
  },
})
