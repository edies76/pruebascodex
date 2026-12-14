// Checkpoints span the full height of the avenue so a dive is as valid as a high arc.
import { V } from './hero.js'
export function sprint(game, fx) {
  const hud = document.querySelector('#timer'),
    indicator = document.querySelector('#beacon')
  const gates = [0, -96, -192, -288, -384, -480]
  const time = (value) => value.toFixed(2).replace('.', ',') + ' s'
  let elapsed = 0,
    gate = -1,
    result = 0,
    best = Infinity
  try {
    best = Number(localStorage.getItem('horizonte.record.4')) || Infinity
  } catch {}
  function stop() {
    gate = -1
    result = 0
    hud.hidden = indicator.hidden = true
  }
  function start() {
    stop()
    gate = 0
    elapsed = 0
  }
  function update(dt) {
    if (gate < 0) {
      if (result > 0) {
        result -= dt
        if (result <= 0) stop()
      }
      return
    }
    if (!game.state.justStarted) elapsed += dt
    const p = game.p
    if (Math.hypot(p.x, p.z - gates[gate]) < 20) {
      gate++
      fx('menu')
      if (gate === gates.length) {
        const record = elapsed < best
        if (record) {
          best = elapsed
          try {
            localStorage.setItem('horizonte.record.4', String(best))
          } catch {}
        }
        hud.textContent = (record ? 'Nuevo récord' : 'Meta') + '　' + time(elapsed)
        gate = -1
        result = 6
        indicator.hidden = true
        return
      }
    }
    hud.hidden = indicator.hidden = false
    hud.textContent = 'AVENIDA　' + gate + ' / ' + gates.length + '　·　' + time(elapsed)
    const goal = V(0, p.y + 4, gates[gate]),
      meters = Math.round(Math.hypot(p.x, p.z - goal.z))
    goal.project(game.camera)
    const behind = goal.z > 1 || goal.z < 0
    const x = behind ? (goal.x > 0 ? -1 : 1) : goal.x
    const y = behind ? 0 : goal.y
    indicator.style.left = Math.min(93, Math.max(7, 50 + 50 * x)) + '%'
    indicator.style.top = Math.min(80, Math.max(18, 50 - 50 * y)) + '%'
    indicator.textContent = (x < -0.87 ? '‹  ' : '') + meters + ' m' + (x > 0.87 ? '  ›' : '')
  }
  return {
    start,
    stop,
    update,
    get active() {
      return gate >= 0
    },
    get best() {
      return isFinite(best) ? time(best) : ''
    },
  }
}
