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
import { controls, press } from './input.js'
import { soundscape } from './sound.js'
import { instruments } from './hud.js'
const bindings = controls(),
  audio = soundscape(),
  instrumentsUpdate = instruments(mobile, bindings)
const fx = audio.effect,
  startSound = audio.start
let sound = true,
  quality = software || mobile ? 0 : 1,
  auto = true,
  assist = true,
  invert = false,
  effects = true,
  sensitivity = 1,
  lock = false,
  hintClock = 0
const settingsKey = 'horizonte.options.3'
try {
  const o = JSON.parse(localStorage.getItem(settingsKey))
  if (o) {
    if ([0, 1, 2].includes(o.quality)) quality = o.quality
    auto = o.auto !== false
    assist = o.assist !== false
    invert = !!o.invert
    effects = o.effects !== false
    sound = o.sound !== false
    audio.set(sound)
    $('#audio use').setAttribute('href', sound ? '#sound' : '#mute')
    if (Number.isFinite(o.sensitivity)) sensitivity = T.MathUtils.clamp(o.sensitivity, 0.25, 2.5)
  }
} catch {}
function save() {
  try {
    localStorage.setItem(
      settingsKey,
      JSON.stringify({ quality, auto, assist, invert, effects, sound, sensitivity }),
    )
  } catch {}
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
  save()
  renderer.shadowMap.enabled = quality !== 0
  renderer.shadowMap.type = T.PCFShadowMap
  if (world) {
    world.quality(quality)
    world.light.castShadow = quality !== 0
  }
  if (game) {
    Object.assign(game.input, { auto, sensitivity, assist, invert, effects })
  }
  resize()
}
function toggleSound() {
  sound = !sound
  startSound()
  audio.set(sound)
  save()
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
  bindings.stop()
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
    return d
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
        'Usa la palanca para moverte y desliza para mirar. Mantén Saltar para cargar, Red para sujetarte o Acción para la catapulta. Toca Mira para apuntar.',
      )
    note(
      'Selecciona una acción y pulsa una letra, un número, Mayús, Ctrl, Espacio o un botón del ratón. Si ya tiene una función, se intercambian. Esc cancela el cambio.',
    )
    bindings.list(row, () => {
      const scroll = list.parentElement.scrollTop
      dialog('help')
      list.parentElement.scrollTop = scroll
    })
    row('Cámara libre', 'Ratón o flechas')
    row('Pausa', 'Esc / P')
    note(
      'Suelta la red al subir. Recógela al correr mientras te balanceas. Elige el giro con una dirección. Mantén Acción entre edificios para cargar una catapulta o pulsa junto a un poste para subir.',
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
      () => (sensitivity = sensitivity >= 2.5 ? 0.25 : sensitivity + 0.25),
    )
    option('Anclaje', assist ? 'Asistido' : 'Manual', () => (assist = !assist))
    option('Cámara dinámica', auto ? 'Sí' : 'No', () => (auto = !auto))
    option('Invertir eje vertical', invert ? 'Sí' : 'No', () => (invert = !invert))
    option('Vibración y líneas de velocidad', effects ? 'Sí' : 'No', () => (effects = !effects))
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
    row(
      trial.active ? 'Cancelar contrarreloj' : 'Contrarreloj de la avenida',
      trial.best || bindings.label('KeyT'),
      () => {
        const start = !trial.active
        respawn()
        if (start) trial.start()
        resume()
      },
    )
    row('Bajar a la calle', bindings.label('KeyG'), () => {
      respawn()
      game.street()
      resume()
    })
    row('Volver al mirador', bindings.label('KeyR'), () => {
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
  Object.assign(game.input, {
    keys: {},
    mx: 0,
    my: 0,
    x: 0,
    z: 0,
    sprintTouch: false,
    jump: false,
    aim: false,
    trick: false,
    action: false,
    zip: false,
    hold: false,
  })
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
  audio.update(null)
  game.cancel()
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
  if (bindings.capture(c)) {
    e.preventDefault()
    return
  }
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(c)) e.preventDefault()
  if (busy || (e.repeat && (c === 'KeyP' || c === 'Escape'))) return
  if (panel) {
    if (c === 'Escape' || (c === 'KeyP' && playing)) {
      e.preventDefault()
      close()
    } else if (playing && bindings.translate(c) === 'KeyR') {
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
  if (!e.repeat) {
    if (bindings.translate(c)) e.preventDefault()
    dispatch(c, true)
  }
})
function dispatch(code, down) {
  const action = bindings.translate(code)
  if (!action) {
    if (code.startsWith('Arrow')) game.input.keys[code] = down
    return
  }
  if (down) {
    if (action === 'KeyG') {
      respawn()
      game.street()
      return
    }
    if (action === 'KeyR') {
      respawn()
      return
    }
    if (action === 'KeyT') {
      const start = !trial.active
      respawn()
      if (start) trial.start()
      return
    }
  }
  press(game.input, action, down)
}
addEventListener('keyup', (e) => {
  if (playing && !paused) dispatch(e.code, false)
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
  pointer()
}
// Mouse events fire for both buttons of a chord. Pointer down/up alone
// omit the second transition when aiming and firing at the same time.
let suppressClick = false
addEventListener('mousedown', (e) => {
  if (e.sourceCapabilities?.firesTouchEvents) return
  if (bindings.capture('Mouse' + e.button)) {
    e.preventDefault()
    suppressClick = true
    setTimeout(() => (suppressClick = false), 450)
    return
  }
  if (playing && !paused && (e.target === canvas || lock)) {
    e.preventDefault()
    dispatch('Mouse' + e.button, true)
  }
})
addEventListener(
  'click',
  (e) => {
    if (suppressClick) {
      e.preventDefault()
      e.stopImmediatePropagation()
      suppressClick = false
    }
  },
  true,
)
addEventListener('mouseup', (e) => {
  if (playing && !paused && !e.sourceCapabilities?.firesTouchEvents) dispatch('Mouse' + e.button, false)
})
addEventListener('pointermove', (e) => {
  if (!playing || paused) return
  const u = game.input
  if (e.pointerId === stick) {
    let r = $('#stick').getBoundingClientRect()
    u.x = T.MathUtils.clamp((e.clientX - r.left - r.width / 2) / (r.width * 0.37), -1, 1)
    u.z = T.MathUtils.clamp((r.top + r.height / 2 - e.clientY) / (r.height * 0.37), -1, 1)
    u.sprintTouch = Math.hypot(u.x, u.z) > 0.96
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
for (const [id, key] of Object.entries({
  dive: 'ControlLeft',
  zip: 'KeyQ',
  swing: 'Mouse0',
  jump: 'Space',
  context: 'KeyE',
  trick: 'KeyF',
})) {
  const button = $('#' + id)
  button.onpointerdown = (e) => {
    button.setPointerCapture(e.pointerId)
    press(game.input, key, true)
  }
  button.onpointerup = button.onpointercancel = () => press(game.input, key, false)
}
$('#aim').onpointerdown = () => (game.input.aim = !game.input.aim)
function releaseTouch(e) {
  if (!game) return
  if (e.pointerId === stick) {
    stick = null
    game.input.x = game.input.z = 0
    game.input.sprintTouch = false
    $('#stick b').style.transform = ''
  }
  if (e.pointerId === touchLook) touchLook = null
}
addEventListener('pointerup', releaseTouch)
addEventListener('pointercancel', releaseTouch)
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
  if (mobile) game.input.keys.ShiftLeft = !!game.input.sprintTouch && !game.state.swing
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
  audio.update(game.state)
  trial.update(dt)
  if (!game.state.justStarted) hintClock += dt
  instrumentsUpdate(game, trial.active, hintClock)
  renderer.render(world.scene, game.camera)
}
animate(0)
