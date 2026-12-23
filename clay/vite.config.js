import { defineConfig, loadEnv } from 'vite'
import { assistant } from './server.js'
import { dianjingAssistant } from './server-dianjing.js'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'DEEPSEEK_')
  const setup = (server) => {
    server.middlewares.use('/api/whale', assistant(env))
    server.middlewares.use('/api/dianjing', dianjingAssistant(env))
  }
  return {
    base: './',
    assetsInclude: ['**/*.glb'],
    plugins: [
      { name: 'whale', configureServer: setup, configurePreviewServer: setup },
    ],
  }
})
