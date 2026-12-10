/**
 * Vite тохиргоо
 * server.proxy — /api-аар эхэлсэн хүсэлтийг backend (:3000) руу дамжуулна, ws: true — /api/realtime WebSocket-ийг ч мөн
 * build codeSplitting — React, MUI-г тусдаа файл болгоно: код шинэчлэгдэхэд тэд өөрчлөгдөхгүй тул browser-ийн кэшээс уншина
 */

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:3000', ws: true },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
            { name: 'mui', test: /node_modules[\\/](@mui|@emotion)[\\/]/ },
          ],
        },
      },
    },
  },
})
