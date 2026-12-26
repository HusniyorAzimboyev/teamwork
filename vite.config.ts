import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// The board talks to its API on its own origin: in development Vite forwards /api,
// in production the web server does the same. So the browser never needs CORS.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: { proxy: { '/api': { target: env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000', changeOrigin: true } } },
  }
})
