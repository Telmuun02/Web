/**
 * Realtime симулятор — тусдаа dev апп, http://localhost:5174 (npm run dev)
 * /api/* хүсэлтийг SIM_TARGET руу (локал wrangler dev эсвэл cloud) дамжуулж, X-Sim-Key толгойг энд нэмнэ —
 * түлхүүр хөтөчид (bundle-д) хэзээ ч орохгүй. Тохиргоо: simulator/.env (.env.example-ийг хуулна)
 * clips/ (gitignore) — камерын mp4-ууд, /parking.mp4 гэх мэтээр үйлчилнэ (R2-ийн clips/-тэй ижил файлууд)
 */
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
