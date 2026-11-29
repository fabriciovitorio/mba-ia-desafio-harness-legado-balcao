import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const apiProxyTarget = loadEnv(mode, '.', 'BALCAO_').BALCAO_API_PROXY_TARGET

  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: apiProxyTarget ? { '/api': apiProxyTarget } : undefined,
    },
  }
})
