import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    publicDir: 'clips',
    server: {
      port: 5174,
      strictPort: true,
      proxy: {
        '/api': { target: env.SIM_TARGET, changeOrigin: true, headers: { 'x-sim-key': env.SIM_KEY || '' } },
      },
    },
    define: { __SIM_TARGET__: JSON.stringify(env.SIM_TARGET) },
  }
})
