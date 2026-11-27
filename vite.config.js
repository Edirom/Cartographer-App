import { fileURLToPath, URL } from 'node:url'
import { loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig as defineVitestConfig } from 'vitest/config'

export default defineVitestConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const base = process.env.TAURI_ENV_PLATFORM ? '/' : '/myAppPlaceholder/'
  const clientId = env.GH_APP_CLIENT_ID
  const clientSecret = env.GH_APP_CLIENT_SECRET
  const callbackUrl = env.GH_APP_CALL_BACK

  return {
    base,
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    define: {
      'import.meta.env.GH_APP_CLIENT_ID': JSON.stringify(clientId),
      'import.meta.env.GH_APP_CALL_BACK': JSON.stringify(callbackUrl),
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(
        env.VITE_APP_VERSION || process.env.npm_package_version || ''
      )
    },
    server: {
      host: 'localhost',
      port: 8080,
      strictPort: true,
      proxy: {
        [`${base}auth`]: {
          target: 'https://github.com',
          changeOrigin: true,
          rewrite (path) {
            const query = path.split('?')[1] || ''
            const params = new URLSearchParams(query)
            params.set('client_id', clientId)
            params.set('client_secret', clientSecret)
            return `/login/oauth/access_token?${params.toString()}`
          },
          headers: {
            accept: 'application/json'
          }
        }
      }
    },
    test: {
      environment: 'jsdom'
    }
  }
})
