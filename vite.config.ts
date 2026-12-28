import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
// Baut alles in EINE index.html, damit das Spiel überall per Link oder Datei läuft.
const inline = (): Plugin => ({
  name: 'inline', enforce: 'post',
  generateBundle(_o, b) {
    const html = b['index.html'] as any
    for (const [k, v] of Object.entries(b) as any) {
      if (k.endsWith('.js')) {
        html.source = html.source.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, '')
          .replace('</body>', () => '<script type="module">' + v.code.replace(/<\/script/g, '<\\/script') + '</script></body>')
        delete b[k]
      } else if (k.endsWith('.css')) {
        html.source = html.source.replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + v.source + '</style>')
        delete b[k]
      }
    }
  },
})
const ver = JSON.parse(readFileSync(new URL('./app/version.json', import.meta.url), 'utf8'))
export default defineConfig({ base: './', define: { __V__: ver.v, __N__: JSON.stringify(ver.name ?? ver.v + '.0.0') }, plugins: [inline()], build: { assetsInlineLimit: 1e7, cssCodeSplit: false, chunkSizeWarningLimit: 2000 } })
