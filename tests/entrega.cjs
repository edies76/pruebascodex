const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  })
  try {
    let p = await b.newPage({ viewport: { width: 1100, height: 650 } })
    let errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text())
    })
    const video = fs.readFileSync('docs/horizonte6.mp4')
    for (const [range, expected] of [
      ['0-63', video.subarray(0, 64)],
      ['-512', video.subarray(-512)],
      ['10240-10303', video.subarray(10240, 10304)],
    ]) {
      const response = await fetch('http://localhost:3000/horizonte6.mp4', {
        headers: { Range: 'bytes=' + range },
      })
      assert.equal(response.status, 206)
      assert(expected.equals(Buffer.from(await response.arrayBuffer())))
    }
    const gallery = await fetch('http://localhost:3000/galeria.html')
    assert(fs.readFileSync('docs/galeria.html').equals(Buffer.from(await gallery.arrayBuffer())))
    console.log('OK · Vídeo por rangos y galería completa')
    await p.goto('http://localhost:3000')
    console.log(
      'WebGPU',
      await p.evaluate(async () => {
        const a = await navigator.gpu?.requestAdapter()
        return [!!navigator.gpu, !!a, a?.info?.description, a?.info?.isFallbackAdapter]
      }),
    )
    await p.click('#options')
    for (const text of ['Descargar juego', 'Descargar proyecto']) {
      const [d] = await Promise.all([p.waitForEvent('download'), p.getByText(text).click()])
      assert(
        fs
          .readFileSync(await d.path())
          .equals(
            fs.readFileSync(
              'dist/' + (d.suggestedFilename().endsWith('zip') ? 'Proyecto.zip' : 'index.html'),
            ),
          ),
      )
    }
    console.log('Ambas descargas coinciden con los archivos locales')
    async function offline(file) {
      await p.close()
      p = await b.newPage({ viewport: { width: 1100, height: 650 } })
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text())
      })
      await p.context().setOffline(true)
      await p.setContent(fs.readFileSync(file, 'utf8'))
    }
    await offline('docs/galeria.html')
    for (const id of ['dusk', 'evening']) {
      await p.click('#' + id)
      for (let i = 0; i < 12; i++) {
        const sizes = await p.evaluate(async () =>
          Promise.all(
            [...document.images].map(async (img) => {
              await img.decode()
              return [img.naturalWidth, img.naturalHeight]
            }),
          ),
        )
        assert.deepEqual(sizes, [
          [1280, 720],
          [1280, 720],
        ])
        await p.click('#next')
      }
    }
    await p.locator('#split').press('ArrowLeft')
    assert.equal(await p.locator('figure').evaluate((f) => f.style.getPropertyValue('--pos')), '49%')
    console.log('OK · 36 imágenes locales, ambas luces y deslizador')
    await offline('dist/index.html')
    await p.click('#start')
    await p.waitForSelector('#hud', { state: 'visible' })
    for (const value of [true, false, true]) {
      await p.waitForFunction((v) => document.body.classList.contains('night') === v, value)
      await p.keyboard.press('n')
    }
    await p.keyboard.press('Space')
    await p.waitForTimeout(720)
    assert(+(await p.locator('#speed strong').innerText()) > 0)
    await p.mouse.down({ button: 'left' })
    await p.waitForTimeout(480)
    console.log('Agarre', await p.locator('#status').innerText())
    await p.mouse.up({ button: 'left' })
    await p.keyboard.press('p')
    await p.getByText('Plaza del Atlas', { exact: true }).click()
    await p.waitForTimeout(560)
    assert.deepEqual(errors, [])
    console.log('OK · HTML sin red, ambientes, salto, red y plaza')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
