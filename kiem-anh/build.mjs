import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write } from 'node:fs'
const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  outdir: 'out',
  loader: { '.woff2': 'dataurl', '.png': 'dataurl' },
  legalComments: 'inline',
})
const file = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text
const licenses = [
  'three/LICENSE',
  ...['anton', 'be-vietnam-pro'].map((n) => '@fontsource/' + n + '/LICENSE'),
]
  .map((f) => read('node_modules/' + f, 'utf8'))
  .join('\n')
const page = read('src/index.html', 'utf8')
  .replace('/*style*/', () => file('.css'))
  .replace('/*game*/', () => file('.js'))
  .replace(
    '<!--licenses-->',
    () => '<template>' + licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</template>',
  )
write('index.html', page)
