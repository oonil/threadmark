import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'workspace-share-network-origin',
      apply: 'serve',
      transformIndexHtml(_html, { server }) {
        const networkUrl = server?.resolvedUrls?.network[0]
        if (!networkUrl) return []

        return [{
          tag: 'meta',
          attrs: { name: 'threadmark-network-origin', content: new URL(networkUrl).origin },
        }]
      },
    },
  ],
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
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://localhost:8787' },
  },
})
