import { MathUtils } from 'three'
const $ = (id) => document.getElementById(id)
const clamp = MathUtils.clamp
const modes = {
  sling: 'Catapulta',
  charge: 'Salto cargado',
  zip: 'Tirón',
  swing: 'En tensión',
  cast: 'Red floja',
  wallRun: 'Carrera en pared',
  climb: 'En pared',
  dive: 'Picado',
  roll: 'Rodada',
  vault: 'Parkour',
  jump: 'Salto',
  trick: 'Acrobacia',
  rise: 'Ascenso',
  fall: 'Caída libre',
  run: 'Carrera',
  impact: 'Impacto',
  perch: 'En posición',
}
export function instruments(mobile, bindings) {
  const key = bindings.label
  const speed = $('speed'),
    bar = speed.querySelector('span'),
    meter = speed.querySelector('strong')
  const sight = $('sight'),
    label = $('range'),
    guide = $('guide'),
    hint = $('tip')
  const charge = $('charge'),
    launch = $('launch'),
    tape = $('tape')
  const lines = $('stream'),
    ctx = lines.getContext('2d')
  const streaks = Array.from({ length: 46 }, (_, i) => [
    i * 2.39996,
    Math.random(),
    0.48 + Math.random() * 0.85,
  ])
  function stream(s, velocity) {
    const a = s.effects && !s.aim ? clamp((velocity - 30) / 33 + (s.diving ? 0.22 : 0), 0, 1) : 0
    lines.hidden = !a
    if (!a) return
    ctx.clearRect(0, 0, 960, 540)
    ctx.strokeStyle = 'rgba(232,244,255,' + a * 0.45 + ')'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (const [angle, t, speed] of streaks) {
      const r = 0.68 + 0.65 * ((s.time * speed + t) % 1)
      const x = 500 * Math.cos(angle),
        y = 280 * Math.sin(angle)
      const d = r + 0.058 * speed * a
      ctx.moveTo(480 + x * r, 270 + y * r)
      ctx.lineTo(480 + x * d, 270 + y * d)
    }
    ctx.stroke()
  }
  const cap = (k) => '<kbd>' + key(k) + '</kbd>'
  function tip(html) {
    if (hint.dataset.text !== html) {
      hint.dataset.text = html
      hint.innerHTML = html
    }
  }
  return (game, active, hintTime) => {
    const s = game.state,
      velocity = s.v.length()
    meter.textContent = Math.round(velocity * 3.6)
    bar.style.transform = 'scaleX(' + clamp(velocity / 62, 0.04, 1) + ')'
    $('feedback').textContent = s.feedback
    $('status').textContent = s.canRelease
      ? 'Suelta ahora'
      : s.takeoff
        ? 'Despegue'
        : s.perched
          ? 'En poste'
          : modes[s.mode] || ''
    speed.classList.toggle('timed', s.canRelease)
    $('zip').style.opacity = s.refresh > 0 ? 0.42 : 1
    tape.hidden = !s.anchor || s.pull > 0 || s.takeoff > 0
    if (!tape.hidden) {
      $('length').textContent = Math.round(s.rope) + ' m'
      $('tension').style.transform = 'scaleX(' + clamp(s.tension / 85, 0.025, 1) + ')'
    }
    sight.hidden = !s.aim && game.input.assist
    sight.classList.toggle('manual', !s.aim)
    $('aim').classList.toggle('on', s.aim)
    if (!sight.hidden) {
      const hit = s.aimHit
      sight.dataset.hit = hit ? (hit.swing ? 'high' : 'low') : 'none'
      label.textContent = hit && s.aim ? hit.kind + '  ·  ' + Math.round(hit.range) + ' m' : ''
    }
    const fill = s.load || clamp((s.charge - 0.1) / 0.8, 0, 1)
    charge.hidden = fill < 0.09
    if (!charge.hidden) {
      $('fill').style.transform = 'scaleX(' + fill + ')'
      launch.textContent = (s.load ? 'Catapulta' : 'Salto') + '   ' + Math.round(fill * 100) + '%'
    }
    guide.hidden = true
    if (s.post && !s.aim && !s.swing && !s.perched && !s.load && s.ground && s.p.y < 10) {
      const xy = s.post.point.clone().project(game.camera)
      if (Math.abs(xy.x) < 0.91 && Math.abs(xy.y) < 0.76 && xy.z < 1) {
        guide.hidden = false
        guide.style.left = 50 + 50 * xy.x + '%'
        guide.style.top = 50 - 50 * xy.y + '%'
        guide.textContent = mobile ? 'Poste' : key('KeyE')
      }
    }
    stream(s, velocity)
    if (active) tip(!mobile && s.justStarted ? 'Cruza los seis puntos dorados de la avenida' : '')
    else if (s.aim) {
      if (mobile) tip('Red para fijar · Tirón para acercarte')
      else if (!s.aimHit) tip('Apunta a una superficie cercana')
      else tip((s.aimHit.swing ? cap('Mouse0') + ' Balanceo　' : '') + cap('KeyQ') + ' Tirón')
    } else if (fill > 0.09)
      tip(mobile ? 'Suelta para salir' : 'Suelta ' + cap(s.load ? 'KeyE' : 'Space') + ' para lanzarte')
    else if (s.justStarted)
      tip(
        mobile
          ? 'Salta y mantén Red para balancearte'
          : cap('Space') +
              ' Saltar　' +
              cap('Mouse0') +
              ' Red　' +
              cap('KeyE') +
              ' Mantén para catapulta',
      )
    else if (s.perched) tip(mobile ? 'Salta para impulsarte' : cap('Space') + ' Lanzarte')
    else if (s.wall)
      tip(
        mobile
          ? 'Mueve la palanca para trepar'
          : cap('ShiftLeft') + ' Correr　' + cap('Space') + ' Saltar　' + cap('KeyE') + ' Soltar',
      )
    else if (s.anchor && !s.pull && hintTime < 9)
      tip(mobile ? 'Suelta Red al subir' : 'Suelta al subir　' + cap('ShiftLeft') + ' Acortar red')
    else if (!guide.hidden) tip(mobile ? 'Toca Acción para ir al poste' : cap('KeyE') + ' Ir al poste')
    else if (!s.ground && !s.swing && !s.vault && !s.flip && hintTime < 6)
      tip(
        mobile
          ? 'Mantén Red'
          : cap('Mouse0') + ' Red　' + cap('Mouse2') + ' Apuntar　' + cap('KeyF') + ' Acrobacia',
      )
    else tip('')
  }
}
