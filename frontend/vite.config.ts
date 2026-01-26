import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  define: {
    global: 'window',
  },

  server: {
    proxy: {
      '/api': {
        // 로컬 개발용 백엔드 주소
        // 백엔드 IP/포트 바뀌면 여기만 수정하면 됩니다.
        target: 'http://localhost:8080',

        // 예시 (팀원 PC / 원격 서버 테스트)
        // target: 'http://192.168.0.15:8080'
        // target: 'http://dev-backend.myteam.local:8080'

        changeOrigin: true,
        secure: false,
      },
      '/ws': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  },
})
