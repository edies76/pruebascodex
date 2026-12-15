import { V } from './hero.js'
// Each gate is a horizontal disc with an optional height window. Challenges
// only inspect the simulation, so entering one never changes the controls.
export const routes = [
  {
    title: 'Contrarreloj de la avenida',
    label: 'Avenida',
    id: '4',
    points: [0, -96, -192, -288, -384, -480].map((z) => [0, z, 20]),
  },
  {
    title: 'Sobre los cables',
    label: 'Puente',
    id: 'bridge',
    start: [-100, 9.16, 518, Math.PI / 2],
    points: [-68, -40, 0, 40, 68, 99].map((x) => [x, 518, 3.6, 8, 14]),
    rule: 'Cruza el puente sin bajar del tablero',
  },
  {
    title: 'Tres figuras en el aire',
    label: 'Estilo',
    id: 'style',
    figures: 3,
    rule: 'Completa tres figuras distintas sin tocar el suelo',
  },
  {
    title: 'Vuelo de precisión',
    label: 'Planeo',
    id: 'wings',
    points: [
      [0, 17, 12],
      [0, -22, 12],
      [0, -66, 12],
    ],
    wings: true,
    rule: 'Pasa los tres puntos con las alas abiertas',
  },
  {
    title: 'A ras de calle',
    label: 'Rasante',
    id: 'low',
    points: [
      [0, -119, 12, 2, 21],
      [0, -182, 13, 2, 21],
      [0, -262, 13, 2, 21],
    ],
    low: true,
    rule: 'Pasa por debajo de 21 m sin aterrizar',
  },
  {
    title: 'Ascenso de Pórtico',
    label: 'Ascenso',
    id: 'climb',
    start: [11, 1.215, 41, Math.PI / 2],
    points: [
      [19, 35, 21, 36, 145],
      [19, 35, 21, 76, 145],
      [23, 32, 21, 113, 160],
    ],
    rule: 'Sube hasta el techo del café',
  },
]
const time = (value) => value.toFixed(2).replace('.', ',') + ' s'
const key = (r) => 'horizonte.record.' + r.id
export function sprint(game, fx) {
  const hud = document.querySelector('#timer'),
    indicator = document.querySelector('#beacon')
  let elapsed = 0,
    gate = -1,
    result = 0,
    route = routes[0],
    started = false,
    airborne = false
  function record(r) {
    try {
      return Number(localStorage.getItem(key(r))) || Infinity
    } catch {
      return Infinity
    }
  }
  function stop() {
    gate = -1
    result = 0
    hud.hidden = indicator.hidden = true
  }
  function start(r = routes[0]) {
    stop()
    route = r
    elapsed = gate = 0
    started = airborne = false
    if (r.start) game.visit(...r.start)
  }
  function finish(failed = false) {
    const improved = !failed && elapsed < record(route)
    if (improved)
      try {
        localStorage.setItem(key(route), String(elapsed))
      } catch {}
    hud.hidden = false
    hud.textContent = failed
      ? 'Recorrido interrumpido'
      : (improved ? 'Nuevo récord' : 'Meta') + '　' + time(elapsed)
    gate = -1
    result = 5
    indicator.hidden = true
    fx(failed ? 'off' : 'perfect')
  }
  function update(dt) {
    if (gate < 0) {
      if (result > 0 && (result -= dt) <= 0) stop()
      return
    }
    const s = game.state,
      p = game.p
    if (!s.ground) airborne = true
    if (!s.justStarted && (!route.start || s.v.length() > 0.5)) started = true
    if (started) elapsed += dt
    hud.hidden = false
    if (!started && route.rule) {
      hud.textContent = route.rule
      return
    }
    if (
      ((route.figures || route.low || route.wings) && airborne && s.ground) ||
      (route.id === 'bridge' && p.y < 8)
    ) {
      finish(true)
      return
    }
    if (route.figures) {
      const n = (s.variety >>> 0).toString(2).split('1').length - 1
      if (n >= route.figures) {
        finish()
        return
      }
      hud.textContent = 'FIGURAS　' + n + ' / ' + route.figures + '　·　' + time(elapsed)
      return
    }
    const gates = route.points
    const [x, z, r, lo = -Infinity, hi = Infinity] = gates[gate]
    if (Math.hypot(p.x - x, p.z - z) < r && p.y >= lo && p.y <= hi && (!route.wings || s.glide)) {
      if (++gate === gates.length) {
        finish()
        return
      }
      fx('menu')
    }
    indicator.hidden = false
    hud.textContent =
      route.label.toUpperCase() + '　' + gate + ' / ' + gates.length + '　·　' + time(elapsed)
    const [gx, gz, , minY, maxY] = gates[gate]
    const goal = V(gx, route.id === 'climb' ? minY : route.low ? maxY - 6 : p.y + 3, gz)
    const meters = Math.round(goal.distanceTo(p))
    goal.project(game.camera)
    const behind = goal.z > 1 || goal.z < 0
    const a = behind ? (goal.x > 0 ? -1 : 1) : goal.x,
      b = behind ? 0 : goal.y
    indicator.style.left = Math.min(93, Math.max(7, 50 + 50 * a)) + '%'
    indicator.style.top = Math.min(80, Math.max(18, 50 - 50 * b)) + '%'
    indicator.textContent = (a < -0.87 ? '‹  ' : '') + meters + ' m' + (a > 0.87 ? '  ›' : '')
  }
  return {
    start,
    stop,
    update,
    get active() {
      return gate >= 0
    },
    bestFor(r) {
      const t = record(r)
      return Number.isFinite(t) ? time(t) : ''
    },
    get best() {
      return this.bestFor(routes[0])
    },
  }
}
