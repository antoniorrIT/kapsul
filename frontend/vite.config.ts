import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Backend Django en local
const API = process.env.KAPSUL_API ?? 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Kapsul — Tu armario, inteligente',
        short_name: 'Kapsul',
        description: 'Digitaliza tu armario y genera outfits según el clima.',
        lang: 'es',
        theme_color: '#09090B',
        background_color: '#09090B',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // El modelo de recorte de fondo es grande: no se precachea
        globIgnores: ['**/*.wasm', '**/*.onnx'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/api/, /^\/media/, /^\/admin/],
      },
    }),
  ],
  server: {
    host: true, // accesible desde el móvil en la misma red
    proxy: {
      '/api': API,
      '/media': API,
    },
  },
})
