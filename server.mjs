import http from 'node:http'
import fs from 'node:fs'

const routes = new Map([
  ['/', 'dist/index.html'],
  ['/index.html', 'dist/index.html'],
  ['/Horizonte.html', 'dist/index.html'],
  ['/Proyecto.zip', 'dist/Proyecto.zip'],
  ['/Juego.zip', 'dist/Juego.zip'],
  ['/galeria.html', 'docs/galeria.html'],
  ['/horizonte6.mp4', 'docs/horizonte6.mp4'],
])

http
  .createServer((req, res) => {
    const path = req.url.split('?')[0]
    const file = routes.get(path)
    if (path === '/Proyecto.zip' && !fs.existsSync(file)) {
      res.writeHead(302, {
        Location: 'https://github.com/edies76/pruebascodex/archive/refs/heads/main.zip',
      })
      res.end()
      return
    }
    const info = file && fs.statSync(file, { throwIfNoEntry: false })
    if (!info?.isFile()) {
      res.writeHead(404)
      res.end()
      return
    }
    const video = file.endsWith('.mp4')
    res.setHeader(
      'Content-Type',
      video ? 'video/mp4' : file.endsWith('.zip') ? 'application/zip' : 'text/html; charset=UTF-8',
    )
    if (path === '/Horizonte.html' || file.endsWith('.zip'))
      res.setHeader('Content-Disposition', 'attachment; filename="' + path.slice(1) + '"')
    res.setHeader('Cache-Control', 'no-cache')
    let start = 0,
      end = info.size - 1
    if (video) {
      res.setHeader('Accept-Ranges', 'bytes')
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
      if (range && (range[1] || range[2])) {
        if (range[1]) {
          start = Number(range[1])
          if (range[2]) end = Math.min(end, Number(range[2]))
        } else start = Math.max(0, info.size - Number(range[2]))
        if (start > end) {
          res.writeHead(416, { 'Content-Range': 'bytes */' + info.size })
          res.end()
          return
        }
        res.statusCode = 206
        res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + info.size)
      }
    }
    res.setHeader('Content-Length', end - start + 1)
    if (req.method === 'HEAD') return res.end()
    const stream = fs.createReadStream(file, { start, end })
    res.on('close', () => stream.destroy())
    stream.on('error', () => res.destroy())
    stream.pipe(res)
  })
  .listen(3000, '0.0.0.0')
