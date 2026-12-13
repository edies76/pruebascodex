import http from 'node:http'
import fs from 'node:fs'
http
  .createServer((req, res) => {
    const path = req.url.split('?')[0],
      file = {
        '/': 'index.html',
        '/index.html': 'index.html',
        '/Horizonte.html': 'index.html',
        '/Proyecto.zip': 'Proyecto.zip',
        '/Juego.zip': 'Juego.zip',
      }[path]
    if (file === 'Proyecto.zip' && !fs.existsSync('dist/Proyecto.zip')) {
      res.writeHead(302, {
        Location: 'https://github.com/edies76/pruebascodex/archive/refs/heads/main.zip',
      })
      res.end()
      return
    }
    if (!file || !fs.existsSync('dist/' + file)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.setHeader('Content-Type', file.endsWith('zip') ? 'application/zip' : 'text/html; charset=UTF-8')
    if (path !== '/' && path !== '/index.html')
      res.setHeader('Content-Disposition', 'attachment; filename="' + path.slice(1) + '"')
    res.setHeader('Cache-Control', 'no-cache')
    fs.createReadStream('dist/' + file).pipe(res)
  })
  .listen(3000, '0.0.0.0')
