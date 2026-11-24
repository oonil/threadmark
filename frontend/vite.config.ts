import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'ui-primitives', test: /node_modules\/(?:@base-ui\/|@radix-ui\/|cmdk\/)/ },
            { name: 'markdown', test: /node_modules\/(?:react-markdown|remark-.*|micromark.*|mdast-.*|hast-.*|unified|vfile.*|unist-.*|decode-named-character-reference|character-entities)\// },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://localhost:8787' },
  },
})
