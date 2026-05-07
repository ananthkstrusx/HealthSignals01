import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({

  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],

          charts: [
            'recharts'
          ],

          supabase: [
            '@supabase/supabase-js'
          ],

          radix: [
            '@radix-ui/react-dialog',
            '@radix-ui/react-tabs',
            '@radix-ui/react-toast'
          ],

          dateutils: [
            'date-fns'
          ],

          ocr: [
            'tesseract.js'
          ]
        }
      }
    }
  },

  plugins: [
    react(),

    visualizer({
      open: true,
      gzipSize: true,
      brotliSize: true,
      filename: 'dist/stats.html'
    })
  ],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },

  server: {
    host: '0.0.0.0',
    port: 8080
  }
})
