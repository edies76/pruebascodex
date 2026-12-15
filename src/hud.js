import { MathUtils } from 'three'
const $ = (id) => document.getElementById(id)
const clamp = MathUtils.clamp
const modes = {
  glide: 'Planeo',
  slide: 'Deslizamiento',
  wave: 'Saludo',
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
    $('feedback').textContent =
      s.feedback && game.input.styleScore !== false
        ? s.feedback + (s.chain > 1 ? '  ×' + s.chain : '')
        : ''
    if (mobile) $('dive').textContent = s.ground || s.wall ? 'Carga' : 'Picado'
    const marker = $('marker'),
      pt = s.preview?.point.clone().project(game.camera)
    marker.hidden = !!(
      !pt ||
      s.swing ||
      s.slings ||
      (!s.locked && (s.aim || s.justStarted || s.ground || !game.input.assist)) ||
      pt.z > 1 ||
      Math.abs(pt.x) > 0.97 ||
      Math.abs(pt.y) > 0.94
    )
    if (!marker.hidden) {
      marker.style.left = (1 + pt.x) * 50 + '%'
      marker.style.top = (1 - pt.y) * 50 + '%'
      marker.classList.toggle('locked', !!s.locked)
    }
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
    sight.hidden = !!s.locked || (!s.aim && game.input.assist)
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

    if (active) tip(!mobile && s.justStarted ? cap('Space') + ' Saltar' : '')
    else if (s.aim) {
      if (mobile) tip('Red para fijar · Tirón para acercarte')
      else if (!s.aimHit) tip('Apunta a una superficie cercana')
      else tip((s.aimHit.swing ? cap('Mouse0') + ' Balanceo　' : '') + cap('KeyQ') + ' Tirón')
    } else if (fill > 0.09)
      tip(
        s.load
          ? mobile
            ? 'Suelta Acción'
            : 'Suelta ' + cap('KeyE') + ' para lanzarte'
          : mobile
            ? 'Toca Saltar'
            : cap('Space') + ' Salto cargado',
      )
    else if (s.locked)
      tip(mobile ? 'Mantén Red' : cap('Mouse0') + ' Lanzar　' + cap('KeyB') + ' Cambiar')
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
    else if (s.launchWindow > 0) tip(mobile ? 'Salta ahora' : cap('Space') + ' Rebote')
    else if (s.perched) tip(mobile ? 'Salta para impulsarte' : cap('Space') + ' Lanzarte')
    else if (s.wall)
      tip(
        mobile
          ? 'Mueve la palanca para trepar'
          : cap('ShiftLeft') + ' Correr　' + cap('Space') + ' Saltar　' + cap('KeyE') + ' Soltar',
      )
    else if (s.glide) tip(mobile ? 'Suelta Alas para caer' : 'Inclina la cámara para ganar velocidad')
    else if (s.anchor && !s.pull && hintTime < 9)
      tip(mobile ? 'Suelta Red al subir' : 'Suelta al subir　' + cap('ShiftLeft') + ' Acortar red')
    else if (!guide.hidden) tip(mobile ? 'Toca Acción para ir al poste' : cap('KeyE') + ' Ir al poste')
    else if (!s.ground && !s.swing && !s.vault && !s.flip && hintTime < 6)
      tip(
        mobile
          ? 'Mantén Red'
          : cap('Mouse0') + ' Red　' + cap('KeyX') + ' Planear　' + cap('KeyF') + ' Acrobacia',
      )
    else tip('')
  }
}
