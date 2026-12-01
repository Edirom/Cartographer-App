import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'

const pkg = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8')
)

export default defineConfig(({ mode }) => {
  const env = {
    ...loadEnv(mode, process.cwd(), ''),
    ...process.env
  }
  const base = env.TAURI_ENV_PLATFORM ? '/' : '/myAppPlaceholder/'

  return {
    base,
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    define: {
      'import.meta.env.GH_APP_CLIENT_ID': JSON.stringify(env.GH_APP_CLIENT_ID ?? ''),
      'import.meta.env.GH_APP_CALL_BACK': JSON.stringify(env.GH_APP_CALL_BACK ?? ''),
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(
        env.VITE_APP_VERSION || pkg.version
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
          rewrite: (path) => {
            const query = path.split('?')[1] || ''
            const params = new URLSearchParams(query)
            params.set('client_id', env.GH_APP_CLIENT_ID)
            params.set('client_secret', env.GH_APP_CLIENT_SECRET)
            return `/login/oauth/access_token?${params}`
          },
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('accept', 'application/json')
            })
          }
        }
      }
    },
    build: {
      outDir: 'dist'
    },
    test: {
      environment: 'jsdom'
    }
  }
})
