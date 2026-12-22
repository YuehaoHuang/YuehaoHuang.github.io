import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import { renderSiteMetadata } from './scripts/site-metadata.js'
import { arxivDevPlugin } from './scripts/arxiv-dev.js'
import { optimizeImagesPlugin } from './scripts/optimize-images.js'

const buildDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date()).replaceAll('-', '/')

// Match GitHub Pages directory indexes before Vite falls back to the React app.
function serveLegacyPages(server) {
  server.middlewares.use((req, _res, next) => {
    req.url = req.url.replace(/^\/(cv|news|publications|projects)\/?(?=\?|$)/, '/$1/index.html')
    next()
  })
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), arxivDevPlugin(), optimizeImagesPlugin(), {
    name: 'legacy-page-links',
    configureServer: serveLegacyPages,
    configurePreviewServer: serveLegacyPages,
  }, {
    name: 'site-metadata',
    transformIndexHtml(html) {
      const site = JSON.parse(fs.readFileSync(new URL('./config/site.json', import.meta.url), 'utf8'))
      return renderSiteMetadata(html, site)
    },
  }],
  define: {
    'import.meta.env.VITE_BUILD_DATE': JSON.stringify(buildDate),
  },
  server:{
    host: '0.0.0.0',
  },
  base: '/'
})
