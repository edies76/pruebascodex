import { zipSync } from 'fflate'
import { build } from 'esbuild'
import fs from 'node:fs'
const bundleAssets = {}
for (const file of fs.readdirSync('assets').filter((n) => n.endsWith('.webp') && n !== 'horizon.webp'))
  bundleAssets[file.slice(0, -5)] =
    'data:image/webp;base64,' + fs.readFileSync('assets/' + file, 'base64')
for (const file of fs.readdirSync('art').filter((n) => n.endsWith('.glb')))
  bundleAssets[file.slice(0, -4)] = fs.readFileSync('art/' + file, 'base64')
const code = (
  await build({
    banner: { js: 'const CITY_ASSETS=' + JSON.stringify(bundleAssets) + ';' },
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

// Keep the downloadable sources in sync with the playable copy.
const entries = {}
const paths = [
  '.gitignore',
  'README.md',
  'package.json',
  'package-lock.json',
  'build.mjs',
  'server.mjs',
  'index.html',
  'dist/index.html',
]
for (const folder of ['art', 'assets', 'src', 'licenses', 'tests', 'docs', 'pipeline']) {
  for (const file of fs.readdirSync(folder)) paths.push(folder + '/' + file)
}
for (const path of paths) entries[path] = fs.readFileSync(path)
fs.writeFileSync('dist/Proyecto.zip', zipSync(entries, { level: 5 }))
