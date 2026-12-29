import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
  // MapLibre is large by nature; it gets its own chunk through a lazy import.
  build: { chunkSizeWarningLimit: 1200 },
})
