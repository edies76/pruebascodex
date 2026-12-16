import fs from 'node:fs'
import assert from 'node:assert/strict'

const labels = {
  avenida: 'Avenida',
  panorama: 'Panorámica',
  comercio: 'Calle comercial',
  azotea: 'Mirador',
  retrato: 'Máscara y traje',
  balanceo: 'Balanceo',
  acrobacia: 'Acrobacia',
  interior: 'Café Pórtico',
  peatones: 'Peatones',
  trafico: 'Tráfico',
  plaza: 'Plaza del Atlas',
  corona: 'Corona art déco',
}
const shots = []
for (const [id, title] of Object.entries(labels)) {
  const camera = JSON.parse(fs.readFileSync('work/v6/foto5/' + id + '.json'))
  const images = ['5', '6', 'n'].map((slot) => {
    const path = 'work/v6/foto' + slot + '/' + id
    assert.deepEqual(JSON.parse(fs.readFileSync(path + '.json')), camera)
    return 'data:image/jpeg;base64,' + fs.readFileSync(path + '.jpg', 'base64')
  })
  shots.push({ id, title, images, camera })
}
fs.writeFileSync(
  'docs/galeria.html',
  `<!doctype html>
<html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Horizonte • Doce encuadres</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#09121e;color:#f5f5f5;font-family:system-ui,sans-serif}
main{max-width:1380px;padding:clamp(13px,3vw,40px);margin:auto}
header,nav,footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
h1{font-size:clamp(22px,4vw,48px);font-weight:850;letter-spacing:-.04em;margin:4px 0 8px}small{color:#fe6064;letter-spacing:.14em;font-weight:800;font-size:12px}
button,select{color:white;background:#1b2a3b;border:1px solid #425163;border-radius:7px;padding:.7em 1em;font:inherit;font-size:14px;cursor:pointer}
button:hover,button[aria-pressed=true]{background:#efe9de;color:#131d2c}
figure{margin:18px 0;position:relative;aspect-ratio:16/9;overflow:hidden;background:#142235;--pos:50%}
img,input,figure i{position:absolute;inset:0;width:100%;height:100%}
img{object-fit:contain}#antes{clip-path:inset(0 calc(100% - var(--pos)) 0 0)}
input{margin:0;opacity:0;cursor:ew-resize}figure:focus-within{outline:2px solid #ff414e}
figure i{left:var(--pos);width:2px;background:#fff;box-shadow:0 0 10px #000}
figure i:after{content:'↔';color:#0f1927;background:white;border-radius:50%;position:absolute;top:50%;left:1px;transform:translate(-50%,-50%);font-style:normal;font-size:24px;height:40px;line-height:39px;width:40px;text-align:center}
figcaption{position:absolute;inset:0;padding:12px;pointer-events:none;display:flex;align-items:start;justify-content:space-between}
b{background:#091522dd;font-size:clamp(10px,1.4vw,14px);padding:.44em .86em;border-radius:4px}
p,footer{color:#abc1d6;font-size:14px;line-height:1.6}nav{margin-top:16px}#num{font-variant-numeric:tabular-nums}
</style>
<main><header><div><small>HORIZONTE　 /　 5.0 — 6.0</small><h1 id="title"></h1></div>
<div><button id="dusk">Atardecer</button> <button id="evening">Noche</button></div></header>
<figure><img id="nuevo" alt="Vista 6.0"><img id="antes" alt="Vista 5.0"><i></i>
<input id="split" aria-label="Proporción de 5.0 visible" type="range" min="0" max="100" value="50">
<figcaption><b>5.0　Atardecer</b><b id="label"></b></figcaption></figure>
<nav><div><button id="prev" aria-label="Anterior">←</button> <select aria-label="Escena" id="scene"></select> <button id="next" aria-label="Siguiente">→</button></div><span id="num"></span></nav>
<p>Desliza la línea para comparar. Cambia la luz de la derecha con Atardecer o Noche. La versión 5.0 solo tiene atardecer.</p>
<footer>Capturas del juego en Chromium · WebGL 2 · Equilibrada · 1280 × 720 · Cámara compartida</footer></main>
<script>
const shots=${JSON.stringify(shots)}
const $=s=>document.querySelector(s)
let light=1
const select=$('#scene')
for(const s of shots)select.add(new Option(s.title,s.id))
function update(){
 const i=select.selectedIndex,s=shots[i]
 $('#antes').src=s.images[0];$('#nuevo').src=s.images[light];$('#title').textContent=s.title
 $('#num').textContent=String(i+1).padStart(2,'0')+'　/　12'
 $('#label').textContent='6.0　'+(light===1?'Atardecer':'Noche')
 $('#dusk').setAttribute('aria-pressed',light===1);$('#evening').setAttribute('aria-pressed',light===2)
}
$('#split').oninput=e=>$('figure').style.setProperty('--pos',e.target.value+'%')
select.onchange=update
$('#dusk').onclick=()=>{light=1;update()};$('#evening').onclick=()=>{light=2;update()}
function move(d){select.selectedIndex=(select.selectedIndex+d+shots.length)%shots.length;update()}
$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1)
update()
</script></html>`,
)
