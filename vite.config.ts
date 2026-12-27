import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate', includeAssets: ['icono-180.png', 'icono.svg'],
    workbox: { globPatterns: ['**/*.{js,css,html,png,svg,webp}', '**/*latin-wght-normal*.woff2'] },
    manifest: { name: 'Spotter', short_name: 'Spotter', lang: 'es', start_url: './', scope: './', description: 'Un reto de entreno entre dos', display: 'standalone', orientation: 'portrait', background_color: '#5137C4', theme_color: '#F6F6F8',
      icons: [{ src: 'icono-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icono-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icono-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
  })],
})
