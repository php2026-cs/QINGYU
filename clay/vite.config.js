import { defineConfig, loadEnv } from 'vite'
import { assistant } from './server.js'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'DEEPSEEK_')
  const setup = (server) => {
    server.middlewares.use('/api/whale', assistant(env))
  }
  return {
    base: './',
    plugins: [
      { name: 'whale', configureServer: setup, configurePreviewServer: setup },
    ],
  }
})
