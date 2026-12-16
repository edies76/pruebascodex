const labels = {
  KeyW: 'Avanzar · Trepar',
  KeyA: 'Izquierda',
  KeyS: 'Retroceder · Bajar',
  KeyD: 'Derecha',
  Space: 'Saltar · Impulso de red',
  Mouse0: 'Sujetar telaraña',
  Mouse2: 'Apuntar con precisión',
  KeyQ: 'Tirón al objetivo',
  ShiftLeft: 'Correr · Parkour · Recoger red',
  ControlLeft: 'Picado',
  KeyE: 'Poste · Soltar pared · Catapulta',
  KeyF: 'Acrobacia en vuelo',
  KeyC: 'Agacharse · Cargar salto · Deslizar',
  KeyX: 'Desplegar alas en vuelo',
  KeyB: 'Cambiar anclaje',
  KeyV: 'Saludar',
  KeyH: 'Fotografía',
  KeyT: 'Contrarreloj',
  KeyN: 'Noche · Atardecer',
  KeyG: 'Bajar a la calle',
  KeyR: 'Volver al mirador',
}
const defaults = () => Object.fromEntries(Object.keys(labels).map((key) => [key, key]))
const names = {
  Space: 'Espacio',
  ShiftLeft: 'Mayús',
  ControlLeft: 'Ctrl',
  Mouse0: 'Clic izq.',
  Mouse1: 'Clic central',
  Mouse2: 'Clic der.',
  Tab: 'Tab',
  Enter: 'Intro',
}
export function controls() {
  const key = 'horizonte.controls.3'
  let mapping = defaults(),
    pending = null
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved) {
      const free = Object.keys(mapping).filter((k) => saved[k] && !Object.values(saved).includes(k))
      for (const k of Object.keys(mapping)) {
        const code = saved[k]
        if (
          typeof code === 'string' &&
          /^(Key[A-OQ-Z]|Digit[0-9]|Mouse[012]|Space|ShiftLeft|ControlLeft)$/.test(code)
        )
          mapping[k] = code
        else if (Object.values(saved).includes(k)) mapping[k] = free.shift()
      }
      if (
        new Set(Object.values(mapping)).size !== Object.keys(mapping).length ||
        Object.values(mapping).includes(undefined)
      )
        mapping = defaults()
    }
  } catch {}
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(mapping))
    } catch {}
  }
  function bind(action, physical) {
    const old = Object.keys(mapping).find((k) => mapping[k] === physical)
    if (old) mapping[old] = mapping[action]
    mapping[action] = physical
    save()
  }
  function physical(code) {
    return code === 'ShiftRight' ? 'ShiftLeft' : code === 'ControlRight' ? 'ControlLeft' : code
  }
  const translate = (code) => Object.keys(mapping).find((k) => mapping[k] === physical(code))
  const label = (k) => names[mapping[k]] || mapping[k].replace(/^(Key|Digit)/, '')
  function capture(code) {
    if (!pending) return false
    const edit = pending
    if (code !== 'Escape') {
      const value = physical(code)
      if (!/^(Key[A-OQ-Z]|Digit[0-9]|Mouse[012]|Space|ShiftLeft|ControlLeft)$/.test(value)) {
        edit.element.textContent = 'Usa letra, número o ratón'
        return true
      }
      bind(edit.action, value)
    }
    pending = null
    edit.redraw()
    return true
  }
  function list(row, redraw) {
    pending = null
    for (const [action, description] of Object.entries(labels)) {
      const button = row(description, label(action), () => {
        if (pending) pending.element.textContent = label(pending.action)
        const element = button.querySelector('b')
        element.textContent = 'Pulsa una tecla…'
        pending = { element, action, redraw }
      })
    }
    row('Restaurar controles', '↺', () => {
      mapping = defaults()
      save()
      redraw()
    })
  }
  return {
    translate,
    label,
    capture,
    list,
    stop() {
      pending = null
    },
  }
}
export function press(input, code, down) {
  if (!code) return
  const previous = !!input.keys[code]
  input.keys[code] = down
  if (code === 'Mouse0') input.hold = down
  if (code === 'Mouse2') input.aim = down
  if (!down || previous) return
  if (code === 'Space') input.jump = true
  if (code === 'KeyB') input.cycle = true
  if (code === 'KeyV') input.wave = true
  if (code === 'Mouse0') input.fire = true
  if (code === 'KeyQ') input.zip = true
  if (code === 'KeyF') input.trick = true
  if (code === 'KeyE') input.action = true
}
