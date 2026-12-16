import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages publishes this project below /QINGYU/, not the domain root.
  base: '/QINGYU/',
  build: {
    outDir: 'docs',
    // docs/bay and docs/islands are separately maintained static experiences.
    // Preserve them when rebuilding the Dream homepage.
    emptyOutDir: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three.core.js')) return 'three-core'
          if (id.includes('/three/build/')) return 'three-renderer'
        },
      },
    },
  },
})
