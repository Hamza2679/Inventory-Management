import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: true
  },
  build: {
    // Production build optimizations
    // Note: Console statements are already conditionally disabled via logger utility
    minify: 'esbuild',
    sourcemap: false, // Disable source maps in production for security
  }
})

