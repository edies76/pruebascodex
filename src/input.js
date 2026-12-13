const labels = {
  KeyW: 'Avanzar · Trepar',
  KeyA: 'Izquierda',
  KeyS: 'Retroceder · Bajar',
  KeyD: 'Derecha',
  Space: 'Saltar · Mantener para cargar',
  Mouse0: 'Sujetar telaraña',
  Mouse2: 'Apuntar con precisión',
  KeyQ: 'Tirón al objetivo',
  ShiftLeft: 'Correr · Parkour · Recoger red',
  ControlLeft: 'Picado',
  KeyE: 'Poste · Soltar pared · Catapulta',
  KeyF: 'Acrobacia en vuelo',
  KeyT: 'Contrarreloj',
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
    if (
      saved &&
      Object.keys(mapping).every(
        (k) =>
          typeof saved[k] === 'string' &&
          /^(Key[A-Z]|Digit[0-9]|Mouse[012]|Space|ShiftLeft|ControlLeft)$/.test(saved[k]),
      ) &&
      new Set(Object.values(saved)).size === Object.keys(mapping).length
    )
      mapping = saved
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
  if (code === 'Space' && previous && !down) input.jump = true
  if (!down || previous) return
  if (code === 'KeyQ') input.zip = true
  if (code === 'KeyF') input.trick = true
  if (code === 'KeyE') input.action = true
}
