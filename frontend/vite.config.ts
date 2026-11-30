import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    // 프론트(5173)에서 /api 로 보낸 요청을 Flask 백엔드(5000)로 넘겨준다 (CORS 설정 불필요)
    proxy: {
      '/api': 'http://127.0.0.1:5000',
    },
  },
})
