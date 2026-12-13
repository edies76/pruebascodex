import { build } from 'esbuild'
import fs from 'node:fs'
const code = (
  await build({
    entryPoints: ['src/game.js'],
    bundle: true,
    minify: true,
    format: 'iife',
    write: false,
    legalComments: 'inline',
  })
).outputFiles[0].text
let html = fs
  .readFileSync('index.html', 'utf8')
  .replace('/*style*/', fs.readFileSync('src/style.css', 'utf8'))
for (const f of fs.readdirSync('assets'))
  html = html.replaceAll(
    'assets/' + f,
    'data:' +
      (f.endsWith('webp') ? 'image/webp' : 'font/woff2') +
      ';base64,' +
      fs.readFileSync('assets/' + f, 'base64'),
  )
const notices = fs
  .readdirSync('licenses')
  .map((name) => name + '\n' + fs.readFileSync('licenses/' + name, 'utf8'))
  .join('\n\n')
html = html.replace(
  '</body>',
  () =>
    '<template id=licenses>' +
    notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
    '</template></body>',
)
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync(
  'dist/index.html',
  html.replace('/*code*/', () => code),
)
