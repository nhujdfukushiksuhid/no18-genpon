import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    proxy: {
      // 「/api」から始まる注文は、すべて厨房（backend）に流すという設定
      '/api': {
        target: 'http://backend:8000',
        changeOrigin: true,
      }
    }
  }
})