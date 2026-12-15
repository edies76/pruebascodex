const fs = require('node:fs'),
  { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const name = process.argv[2] || 'current',
    out = 'work/' + name
  fs.mkdirSync(out, { recursive: true })
  const b = await chromium.launch({
    executablePath: process.env.CHROME || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  })
  const p = await b.newPage({ viewport: { width: 1200, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(-700))
      errors.push(m.text().slice(-300))
    }
  })
  const k = p.keyboard,
    m = p.mouse,
    wait = (t) => p.waitForTimeout(t)
  if (process.env.BENCH_HTML)
    await p.route('http://localhost:3000/', (r) =>
      r.fulfill({ body: fs.readFileSync(process.env.BENCH_HTML), contentType: 'text/html' }),
    )
  await p.goto('http://localhost:3000')
  await p.click('#start')
  await p.waitForSelector('#hud', { state: 'visible' })
  await wait(500)
  const result = await p.evaluate(() => {
    let gl = document.querySelector('#view').getContext('webgl2')
    return {
      agent: navigator.userAgent,
      renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
    }
  })
  async function raf(n) {
    return p.evaluate(
      (n) =>
        new Promise((resolve) => {
          let d = [],
            t
          function frame() {
            let u = performance.now()
            if (t) d.push(Math.round(u - t))
            t = u
            if (d.length === n) resolve(d)
            else requestAnimationFrame(frame)
          }
          requestAnimationFrame(frame)
        }),
      n,
    )
  }
  await raf(6)
  async function measure(scene) {
    let d = await raf(36)
    let fps = 36000 / d.reduce((a, b) => a + b, 0)
    result[scene] = { d, fps, p95: d.slice().sort((a, b) => a - b)[34] }
    console.log(scene, result[scene])
  }
  await k.down('w')
  await m.down()
  await measure('arc')
  await m.up()
  await k.up('w')
  await k.press('g')
  await wait(400)
  await k.down('w')
  await measure('street')
  await k.up('w')
  console.log(result.renderer)
  fs.writeFileSync(out + '/frames.json', JSON.stringify(result, null, 2))
  assert.deepEqual(errors, [])
  if (process.argv.includes('bench')) return b.close()
  const c = await p.context().newCDPSession(p)
  let n = 0,
    times = []
  c.on('Page.screencastFrame', (e) => {
    c.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {})
    fs.writeFileSync(out + '/' + String(n++).padStart(4, '0') + '.jpg', Buffer.from(e.data, 'base64'))
    times.push(e.metadata.timestamp)
  })
  await c.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 960, maxHeight: 576 })
  async function step(label, ms) {
    await wait(ms)
    console.log(
      n,
      label,
      await p.evaluate(() =>
        ['status', 'feedback', 'range', 'speed'].map((id) =>
          document.getElementById(id)?.innerText?.trim().replaceAll('\n', ' '),
        ),
      ),
    )
  }
  await k.press('r')
  await step('start', 550)
  await k.down('Space')
  await step('jump held', 520)
  await k.up('Space')
  await step('released', 530)
  await k.down('w')
  await m.down()
  await step('swing', 1350)
  await m.up()
  await k.press('f')
  await step('trick', 650)
  await k.up('w')
  await k.press('g')
  await k.down('w')
  await step('walk', 650)
  await k.down('Shift')
  await step('run', 1060)
  await k.up('Shift')
  await k.up('w')
  await step('brake', 430)
  await k.press('r')
  await step('reset', 300)
  await m.down({ button: 'right' })
  await m.move(923, 28)
  await step('aim', 780)
  await m.down()
  await step('both', 430)
  await m.up()
  await m.up({ button: 'right' })
  await k.press('r')
  await k.press('q')
  await step('zip', 1300)
  await k.down('w')
  await k.down('Shift')
  await step('wall', 900)
  await k.up('Shift')
  await k.up('w')
  await k.press('Space')
  await step('out', 600)
  await k.down('Control')
  await step('dive', 2200)
  await k.up('Control')
  await step('land', 600)
  if (!process.argv.includes('classic')) {
    await k.press('r')
    await k.down('c')
    await step('carga', 990)
    await k.down('Space')
    await k.up('c')
    await step('salto alto', 420)
    await k.up('Space')
    await k.down('Control')
    await step('picado', 1050)
    await k.up('Control')
    await k.down('x')
    await step('alas', 1140)
    await k.press('h')
    await p.waitForSelector('#photo', { state: 'visible' })
    await k.press('Comma')
    await k.press('Comma')
    const offset = await p.locator('#position').innerText()
    assert(offset.startsWith('-'))
    await k.press('Period')
    await k.press('l')
    await k.press('Space')
    await wait(450)
    if ((await p.locator('#repeat').innerText()) === 'Repetir') await k.press('Space')
    await wait(1700)
    await k.press('End')
    assert.equal(await p.locator('#position').innerText(), '0,00 s')
    await m.move(1530, 98)
    await m.wheel(0, -150)
    await k.press('w')
    await k.press('i')
    await step('orbita', 450)
    const [png] = await Promise.all([p.waitForEvent('download', { timeout: 9000 }), k.press('Enter')])
    await png.saveAs(out + '/foto.png')
    await k.press('h')
    await k.up('x')
    await k.press('b')
    await step('cambiar', 400)
    await m.down()
    await step('captura', 710)
    await m.up()
    await k.press('r')
    await k.press('Space')
    await k.down('d')
    await k.down('f')
    await step('giro libre', 410)
    await k.down('w')
    await step('tirabuzón', 600)
    await k.up('d')
    await k.up('w')
    await k.up('f')
    await m.down()
    await step('salida a red', 1040)
    await m.up()
    for (const label of [
      'Café Pórtico',
      'Parque del Este',
      'Circuito de parkour',
      'Distrito de las Artes',
      'La Bolsa · pasarela',
      'Barrio de los Olmos',
      'Muelle sur',
      'Puente de los Vientos',
    ]) {
      await k.press('p')
      await p.getByText(label, { exact: true }).click()
      await step(label, 370)
      await k.down('w')
      if (label.startsWith('Circuito')) {
        await k.down('Shift')
        await wait(690)
        await k.down('c')
        await wait(550)
        await k.up('c')
        await k.up('Shift')
      }
      if (label === 'Muelle sur' || label.startsWith('Puente')) {
        await k.down('Shift')
        await wait(label === 'Muelle sur' ? 2350 : 1200)
        await k.up('Shift')
      }
      await wait(label.startsWith('Café') ? 1350 : 480)
      await k.up('w')
      await k.press('v')
      await step('saludo', 930)
    }
  }
  if (!process.argv.includes('classic')) {
    await k.press('p')
    await p.getByText('Desafíos', { exact: true }).click()
    await p.getByText('Tres figuras en el aire', { exact: true }).click()
    await k.press('Space')
    await k.down('f')
    await p.waitForFunction(() => document.querySelector('#timer').innerText.includes('FIGURAS'))
    await wait(295)
    await k.down('d')
    await p.waitForFunction(() => document.querySelector('#timer').innerText.includes('1 / 3'), null, {
      timeout: 4500,
    })
    await wait(295)
    await k.down('w')
    await p.waitForFunction(
      () => /récord|Meta/i.test(document.querySelector('#timer').innerText),
      null,
      { timeout: 4500 },
    )
    await step('desafío', 610)
    await k.up('w')
    await k.up('d')
    await k.up('f')
    console.log('Estilo', await p.locator('#timer').innerText())
  }
  await c.send('Page.stopScreencast')
  fs.writeFileSync(out + '/times.json', JSON.stringify(times))
  console.log(n, errors.length)
  assert(!errors.length)
  await b.close()
})().catch((e) => {
  console.log(e)
  process.exit(1)
})
