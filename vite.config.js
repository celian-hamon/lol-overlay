import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true
      },
      '/liveclientdata': {
        target: 'https://127.0.0.1:2999',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
