const mobile = matchMedia('(pointer:coarse)').matches
import * as T from 'three'
import { createHero, V } from './hero.js'
const $ = (s) => document.querySelector(s),
  canvas = $('#view')
function detectSoftware() {
  const preview = document
    .createElement('canvas')
    .getContext('webgl2', { powerPreference: 'high-performance' })
  if (!preview) {
    $('#loading').hidden = false
    $('#loading span').textContent = 'Activa WebGL 2 y la aceleración gráfica para jugar.'
    throw new Error('WebGL 2 no disponible')
  }
  const ext = preview.getExtension('WEBGL_debug_renderer_info')
  const result = !!ext && /swiftshader|llvmpipe/i.test(preview.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  preview.getExtension('WEBGL_lose_context')?.loseContext()
  return result
}
const software = detectSoftware()
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: !software,
  alpha: true,
  powerPreference: 'high-performance',
})
const hero = createHero(),
  menu = new T.Scene(),
  lens = new T.OrthographicCamera()
menu.add(hero.root)
const ledge = new T.Mesh(
  new T.BoxGeometry(2.12, 0.7, 1.47),
  new T.ShaderMaterial({
    vertexShader: `varying vec3 p,n;void main(){p=position;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p,n;
void main(){
vec2 uv=vec2(p.x+abs(n.x)*p.z,p.y+p.z*abs(n.y));float noise=fract(sin(dot(uv,vec2(31.32,45.66)))*12345.);
vec3 c=mix(vec3(.08,.10,.14),vec3(.52,.39,.31),max(0.,n.y-n.x*.38));
c*=.76+.38*noise;
c*=1.-.93*exp(-2.5*length(p.xz+vec2(.54,-.38)));
if(fract(uv.x*1.6)<.006||abs(p.y-.29)<.007)c*=.46;
if(p.y>.344)c+=vec3(.35,.18,.06)*abs(n.x-n.z);
gl_FragColor=vec4(c,1.);
}`,
  }),
)
ledge.rotation.y = -0.29
ledge.position.set(0.36, -0.663, -0.221)
menu.add(ledge)
import { createWorld } from './world.js'
import { gameplay } from './motion.js'
import { sprint } from './sprint.js'
let trial
let playing = false,
  paused = false,
  game,
  world,
  prev = 0,
  chosen = 0,
  panel = '',
  busy = false
let sound = true,
  ctx,
  wind,
  vol,
  quality = software || mobile ? 0 : 1,
  auto = true,
  sensitivity = 1,
  lock = false,
  hintClock = 0,
  firstWeb = false
function startSound() {
  if (ctx) {
    ctx.resume()
    return
  }
  if (!window.AudioContext) return
  ctx = new AudioContext()
  vol = ctx.createGain()
  vol.connect(ctx.destination)
  vol.gain.value = sound ? 0.53 : 0
  let b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  let a = b.getChannelData(0)
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
  let n = ctx.createBufferSource()
  n.buffer = b
  n.loop = true
  let f = ctx.createBiquadFilter()
  f.frequency.value = 480
  wind = ctx.createGain()
  wind.gain.value = 0.008
  n.connect(f)
  f.connect(wind)
  wind.connect(vol)
  n.start()
}
function fx(id) {
  if (!sound || !ctx) return
  const now = ctx.currentTime
  const [freq, end, dur, gain, type] = {
    zip: [250, 1530, 0.18, 0.16, 'triangle'],
    perfect: [450, 930, 0.25, 0.08, 'sine'],
    web: [1380, 157, 0.195, 0.15, 'triangle'],
    off: [410, 86, 0.21, 0.089, 'sine'],
    wall: [168, 60, 0.14, 0.11, 'triangle'],
    land: [105, 30, 0.29, 0.24, 'triangle'],
    menu: [520, 840, 0.085, 0.064, 'sine'],
    start: [264, 52, 0.63, 0.15, 'sine'],
  }[id]
  let o = ctx.createOscillator(),
    g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, now)
  o.frequency.exponentialRampToValueAtTime(end, now + dur)
  g.gain.setValueAtTime(0.001, now)
  g.gain.exponentialRampToValueAtTime(gain, now + 0.014)
  g.gain.exponentialRampToValueAtTime(0.001, now + dur)
  o.connect(g)
  g.connect(vol)
  o.start()
  o.stop(now + dur)
}
function resize() {
  const a = innerWidth / innerHeight,
    h = 1.59
  const scale = playing
    ? [software ? Math.min(0.73, Math.sqrt(249000 / (innerWidth * innerHeight))) : 0.74, 1, 1.48][
        quality
      ]
    : 1.65
  renderer.setPixelRatio(
    playing ? Math.min(devicePixelRatio * 1.5, scale) : Math.min(devicePixelRatio, scale),
  )
  renderer.setSize(innerWidth, innerHeight)
  lens.left = -a * h * 0.5
  lens.right = -lens.left
  lens.top = h * 0.5
  lens.bottom = -lens.top
  lens.position.set(-a * h * 0.3 - 0.07, 0.49, 4)
  lens.rotation.x = -0.076
  lens.updateProjectionMatrix()
  if (a < 1.05) {
    const vh = Math.max(1.67, 0.96 / a)
    lens.left = -vh * a
    lens.right = vh * a
    lens.top = vh
    lens.bottom = -vh
    lens.position.set(-0.42 * a - 0.05, 0.54 - vh * 0.5, 4)
    lens.updateProjectionMatrix()
  }
  if (game) {
    game.camera.aspect = a
    game.camera.updateProjectionMatrix()
  }
  if (paused && game) renderer.render(world.scene, game.camera)
  if (!playing && panel) renderer.render(menu, lens)
}
resize()
addEventListener('resize', resize)
function preferences() {
  renderer.shadowMap.enabled = quality !== 0
  renderer.shadowMap.type = T.PCFShadowMap
  if (world) {
    world.quality(quality)
    world.light.castShadow = quality !== 0
  }
  if (game) {
    game.input.auto = auto
    game.input.sensitivity = sensitivity
  }
  resize()
}
function toggleSound() {
  sound = !sound
  startSound()
  if (vol) vol.gain.value = sound ? 0.53 : 0
  $('#audio use').setAttribute('href', sound ? '#sound' : '#mute')
  fx('menu')
}
$('#audio').onclick = toggleSound
$('#fullscreen').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.().catch(() => {})
const buttons = [...document.querySelectorAll('nav button')]
function select(i) {
  if (i !== chosen) fx('menu')
  chosen = (i + buttons.length) % buttons.length
  buttons.forEach((b, k) => b.classList.toggle('selected', k === chosen))
}
buttons.forEach((b, i) => {
  b.onpointerenter = () => select(i)
  b.onfocus = () => select(i)
})
function dialog(id) {
  panel = id
  $('#screen').hidden = !id
  if (!id) return
  $('h3').textContent = { help: 'Controles', options: 'Ajustes', pause: 'Pausa' }[id]
  $('#close').lastChild.textContent = id === 'pause' ? 'Continuar' : 'Volver'
  const list = $('#list')
  list.innerHTML = ''
  function row(key, val, func) {
    const d = document.createElement(func ? 'button' : 'div')
    d.innerHTML = '<span>' + key + '</span><b>' + val + '</b>'
    if (func)
      d.onclick = () => {
        fx('menu')
        func()
      }
    list.appendChild(d)
  }
  function note(txt) {
    list.insertAdjacentHTML('beforeend', '<p>' + txt + '</p>')
  }
  function option(key, val, fn) {
    row(key, '‹　' + val + '　›', () => {
      fn()
      preferences()
      dialog(id)
    })
  }
  if (id === 'help') {
    if (mobile)
      note(
        'Desplázate con la palanca izquierda y arrastra el lado derecho para mirar. Mantén Red para balancearte. Toca Tirón para acercarte a una fachada o Saltar en el aire para girar.',
      )
    row('Desplazarse', 'W A S D')
    row('Correr', 'Mayús')
    row('Cámara', 'Ratón / Flechas')
    row('Balancearse', 'Mantén clic izq. o Espacio')
    row('Impulso hacia una fachada', 'Q')
    row('Saltar / Giro aéreo', 'F / Clic derecho')
    row('Giro lateral / Mortal atrás', 'A, D o S + F')
    row('Trepar al tocar un muro', 'W / S · A / D')
    row('Caer en picado', 'C')
    row('Contrarreloj de la avenida', 'T')
    row('Bajar a la calle', 'G')
    row('Volver al mirador', 'R')
    row('Pausa', 'Esc / P')
    note(
      'Apunta hacia una avenida. Suelta la red mientras subes para ganar altura. Si mantienes pulsado, cambiarás de anclaje automáticamente.',
    )
  } else if (id === 'options') {
    option(
      'Calidad gráfica',
      ['Rendimiento', 'Equilibrada', 'Alta'][quality],
      () => (quality = (quality + 1) % 3),
    )
    option(
      'Sensibilidad',
      sensitivity.toFixed(2).replace('.', ','),
      () => (sensitivity = sensitivity >= 1.75 ? 0.5 : sensitivity + 0.25),
    )
    option('Cámara dinámica', auto ? 'Sí' : 'No', () => (auto = !auto))
    option('Sonido', sound ? 'Activado' : 'Desactivado', toggleSound)
    if (location.protocol.startsWith('http')) {
      row('Descargar juego', 'HTML ↓', () => download('Horizonte.html'))
      row('Descargar proyecto', 'ZIP ↓', () => download('Proyecto.zip'))
    }
    note(
      'Rendimiento reduce la resolución y desactiva las sombras dinámicas. Alta aumenta la resolución de renderizado.',
    )
  } else {
    row('Controles', '›', () => dialog('help'))
    row('Ajustes', '›', () => dialog('options'))
    row(trial.active ? 'Cancelar contrarreloj' : 'Contrarreloj de la avenida', trial.best, () => {
      const start = !trial.active
      respawn()
      if (start) trial.start()
      resume()
    })
    row('Bajar a la calle', 'G', () => {
      respawn()
      game.street()
      resume()
    })
    row('Volver al mirador', 'R', () => {
      respawn()
      resume()
    })
    row('Menú principal', '›', home)
  }
}
$('#help').onclick = () => dialog('help')
$('#options').onclick = () => dialog('options')
function download(name) {
  const a = document.createElement('a')
  a.download = name
  a.href = './' + name
  a.click()
}
function close() {
  if (panel === 'pause') resume()
  else dialog(paused ? 'pause' : '')
}
$('#close').onclick = close
$('#screen').onclick = (e) => {
  if (e.target === $('#screen')) close()
}
function clear() {
  if (!game) return
  Object.assign(game.input, { keys: {}, mx: 0, my: 0, x: 0, z: 0, jump: false, zip: false, hold: false })
  $('#stick b').style.transform = ''
}
function pointer() {
  if (mobile || document.pointerLockElement || !canvas.requestPointerLock) return
  try {
    canvas.requestPointerLock()?.catch(() => {})
  } catch {}
}
function pause() {
  if (!playing || busy || paused) return
  paused = true
  clear()
  dialog('pause')
  document.exitPointerLock?.()
  if (wind) wind.gain.value = 0.009
}
function resume() {
  dialog('')
  paused = false
  prev = performance.now()
  pointer()
  startSound()
}
function respawn() {
  trial.stop()
  game.reset()
  hintClock = 0
  firstWeb = false
  clear()
}
function home() {
  playing = false
  paused = false
  dialog('')
  clear()
  document.body.classList.remove('playing')
  menu.add(hero.root)
  hero.root.position.set(0, 0, 0)
  hero.root.rotation.set(0, 0, 0)
  $('#hud').hidden = true
  hero.studio()
  renderer.shadowMap.enabled = false
  resize()
  select(0)
}
$('#pause').onclick = pause
$('#start').onclick = () => {
  if (busy || playing) return
  busy = true
  startSound()
  fx('start')
  pointer()
  $('#loading').hidden = false
  requestAnimationFrame(() =>
    requestAnimationFrame(async () => {
      try {
        if (!world) {
          world = createWorld(software)
          await world.ready
          game = gameplay(world, hero, fx)
          trial = sprint(game, fx)
        } else {
          world.scene.add(hero.root)
          hero.play()
        }
        playing = true
        paused = false
        respawn()
        preferences()
        game.tick(0.016)
        renderer.render(world.scene, game.camera)
        document.body.classList.add('playing')
        $('#hud').hidden = false
        $('#loading').hidden = true
        prev = performance.now()
      } catch (error) {
        console.error(error)
        $('#loading span').textContent = 'Error al iniciar WebGL · ' + error.message
      }
      busy = false
    }),
  )
}
addEventListener('keydown', (e) => {
  const c = e.code
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(c)) e.preventDefault()
  if (busy || (e.repeat && (c === 'KeyP' || c === 'Escape'))) return
  if (panel) {
    if (c === 'Escape' || (c === 'KeyP' && playing)) close()
    else if (playing && c === 'KeyR') {
      respawn()
      resume()
    } else if (c === 'ArrowUp' || c === 'ArrowDown') {
      const choices = [...document.querySelectorAll('#screen button')],
        i = choices.indexOf(document.activeElement)
      choices[(i + (c === 'ArrowUp' ? -1 : 1) + choices.length) % choices.length].focus()
    }
    return
  }
  if (!playing) {
    if (c === 'Space') {
      buttons[chosen].click()
      return
    }
    if (c === 'ArrowUp' || c === 'ArrowDown') {
      e.preventDefault()
      select(chosen + (c === 'ArrowUp' ? -1 : 1))
      buttons[chosen].focus()
    }
    if ((c === 'Enter' || c === 'Space') && document.activeElement?.tagName !== 'BUTTON') {
      e.preventDefault()
      buttons[chosen].click()
    }
    return
  }
  if (c === 'Escape' || c === 'KeyP') {
    pause()
    return
  }
  if (c === 'KeyG') {
    respawn()
    game.street()
    return
  }
  if (c === 'KeyR') {
    respawn()
    return
  }
  if (c === 'KeyT' && !e.repeat) {
    const start = !trial.active
    respawn()
    if (start) trial.start()
    return
  }
  if (c === 'KeyQ' && !e.repeat) game.input.zip = true
  if (c === 'KeyF' && !e.repeat) game.input.jump = true
  game.input.keys[c] = true
})
addEventListener('keyup', (e) => {
  if (game) game.input.keys[e.code] = false
})
document.addEventListener('pointerlockchange', () => {
  let old = lock
  lock = !!document.pointerLockElement
  if (old && !lock && playing && !paused) pause()
})
addEventListener('contextmenu', (e) => e.preventDefault())
addEventListener('blur', () => {
  clear()
  if (playing && !paused) pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
let touchLook = null,
  stick = null,
  tx = 0,
  ty = 0
canvas.onpointerdown = (e) => {
  if (!playing || paused) return
  if (e.pointerType === 'touch') {
    touchLook = e.pointerId
    tx = e.clientX
    ty = e.clientY
    return
  }
  if (e.button === 0) game.input.hold = true
  if (e.button === 2) game.input.jump = true
  pointer()
}
addEventListener('pointermove', (e) => {
  if (!playing || paused) return
  const u = game.input
  if (e.pointerId === stick) {
    let r = $('#stick').getBoundingClientRect()
    u.x = T.MathUtils.clamp((e.clientX - r.left - 53) / 39, -1, 1)
    u.z = T.MathUtils.clamp((r.top + 53 - e.clientY) / 39, -1, 1)
    $('#stick b').style.transform = 'translate(' + u.x * 32 + 'px,' + -u.z * 32 + 'px)'
  } else if (e.pointerId === touchLook) {
    u.mx += (e.clientX - tx) * 2
    u.my += (e.clientY - ty) * 2
    tx = e.clientX
    ty = e.clientY
  } else if (e.pointerType === 'mouse' && (lock || e.buttons)) {
    u.mx += e.movementX * (mobile ? 2 : 1)
    u.my += e.movementY * (mobile ? 2 : 1)
  }
})
$('#stick').onpointerdown = (e) => {
  stick = e.pointerId
  $('#stick').setPointerCapture(stick)
}
$('#zip').onpointerdown = () => (game.input.zip = true)
$('#jump').onpointerdown = () => (game.input.jump = true)
$('#swing').onpointerdown = () => (game.input.hold = true)
$('#swing').onpointerup = $('#swing').onpointercancel = () => (game.input.hold = false)
addEventListener('pointerup', (e) => {
  if (!game) return
  if (e.pointerType === 'mouse' && e.button === 0) game.input.hold = false
  if (e.pointerId === stick) {
    stick = null
    game.input.x = game.input.z = 0
    $('#stick b').style.transform = ''
  }
  if (e.pointerId === touchLook) touchLook = null
})
function animate(ms) {
  requestAnimationFrame(animate)
  const dt = Math.min(0.108, Math.max(0.001, (ms - prev) * 0.001))
  prev = ms
  if (!playing) {
    if (!panel) {
      hero.portrait(ms * 0.001)
      renderer.render(menu, lens)
    }
    return
  }
  if (paused) return
  game.tick(dt)
  const disk = V(-0.052, 0.212, -1).multiplyScalar(1300).add(game.camera.position).project(game.camera)
  const glow = $('#glow')
  glow.style.opacity =
    disk.z > 1 || disk.z < 0
      ? 0
      : Math.max(0, 1.05 - Math.abs(disk.x) * 0.47 - Math.max(0, 0.67 - disk.y) * 0.26)
  glow.style.background =
    'radial-gradient(ellipse 36vw 46vw at ' +
    (disk.x + 1) * 50 +
    '% ' +
    (1 - disk.y) * 50 +
    '%,#ffbb5d5c,#fc912e15 36%,transparent 72%)'
  const speed = game.v.length(),
    s = game.state
  if (wind) wind.gain.setTargetAtTime(0.028 + 0.46 * Math.min(speed / 58, 1) ** 2, ctx.currentTime, 0.17)
  $('#speed strong').textContent = Math.round(speed * 3.6)
  $('#speed span').style.width = clampSpeed(speed) + 'px'
  let tip = ''
  trial.update(dt)
  $('#feedback').textContent = s.feedback
  $('#zip').style.opacity = s.refresh > 0 ? 0.42 : 1
  if (trial.active) tip = s.justStarted ? 'Cruza los seis puntos dorados a cualquier altura' : ''
  else if (s.justStarted)
    tip = mobile ? 'Mantén Red para lanzarte' : 'Mantén ESPACIO o clic izquierdo para balancearte'
  else {
    hintClock += dt
    if (s.swing && !s.pull) firstWeb = true
    if (s.pull > 0) tip = ''
    else if (s.wall) tip = mobile ? 'Mueve la palanca para trepar' : 'W / S  Trepar　·　F  Saltar'
    else if (hintClock < 4.7 && firstWeb) tip = 'Suelta la red al subir para ganar altura'
    else if (!firstWeb && hintClock < 7)
      tip = mobile ? 'Mantén Red' : 'Mantén ESPACIO para lanzar la red'
  }
  if ($('#tip').textContent !== tip) $('#tip').textContent = tip
  renderer.render(world.scene, game.camera)
}
function clampSpeed(x) {
  return Math.min(147, 12 + x * 2.5)
}
animate(0)
