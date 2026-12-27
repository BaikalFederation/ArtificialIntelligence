import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiKey = env.GEMINI_API_KEY || env.GOOGLE_API_KEY || env.OPENAI_API_KEY

  return {
    base: '/myArtificialIntelligence/',
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] })
    ],
    server: {
      proxy: {
        '/openai': {
          target: 'https://generativelanguage.googleapis.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/openai\/v1/, '/v1beta/openai'),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (apiKey) {
                proxyReq.setHeader('Authorization', `Bearer ${apiKey}`)
              }
            })
            proxy.on('proxyRes', (proxyRes) => {
              if (proxyRes.statusCode === 401 || proxyRes.statusCode === 403) {
                console.error('Google AI API отклонила ключ: проверьте GEMINI_API_KEY или GOOGLE_API_KEY в .env')
              }
            })
          },
        },
      },
    },
  }
})
