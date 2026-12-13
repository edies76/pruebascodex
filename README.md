# Spider-Man · Horizonte 2.0

Explora una isla inspirada en Manhattan. Salta desde el mirador, encadena balanceos entre los rascacielos y atraviesa seis cruces en una carrera contra el reloj. Proyecto de aficionados sin afiliación oficial.

![Balanceo sobre la avenida al atardecer](docs/avenida.jpg)

## Jugar sin conexión

[Descarga el proyecto completo](https://github.com/edies76/pruebascodex/archive/refs/heads/main.zip), extrae el ZIP y abre **`dist/index.html`** en un navegador moderno con WebGL 2 y aceleración gráfica. Puedes copiar ese HTML por separado. Lleva integrados modelos, animaciones, texturas, fuentes y motor. El archivo `index.html` de la raíz es la plantilla de desarrollo.

Si el navegador bloquea los archivos locales, ejecuta `npm start` en la raíz y abre http://localhost:3000/. El servidor solo requiere Node.js. En la versión servida puedes guardar el HTML desde **Ajustes → Descargar juego**. Ejecuta la compilación para generar también la descarga del proyecto en tu servidor local.

## Primer vuelo

Mantén **Espacio** desde el mirador. Cuando empieces a subir, suelta la red mientras avanzas a buena velocidad. Si aciertas, verás **Salida perfecta** y ganarás impulso. Apunta a otra fachada y vuelve a engancharte durante la caída. También puedes mantener la tecla para encadenar anclajes automáticamente. Para doblar una esquina, orienta la cámara y usa A o D antes de lanzar la siguiente red.

| Control | Acción |
| --- | --- |
| Ratón o flechas | Orientar la cámara y buscar anclajes |
| W A S D | Caminar o corregir la trayectoria |
| Mayús | Correr |
| Espacio o clic izquierdo | Mantener la red y soltar para salir del arco |
| Q | Tirón hacia una fachada o cubierta visible, con 1,2 s de recarga |
| F o clic derecho | Saltar, soltarse con impulso o girar en vuelo libre |
| A, D o S junto con F | Giro lateral o mortal hacia atrás en vuelo libre |
| C | Picado |
| W / S y A / D sobre una pared | Subir, bajar o moverse de lado |
| T | Iniciar o cancelar la contrarreloj |
| G / R | Ir a la calle o volver al mirador |
| P o Esc | Pausar |

Si el navegador no captura el ratón, arrastra con el botón izquierdo o usa las flechas. En una pantalla táctil, juega en horizontal, mueve la palanca izquierda y desliza a la derecha para mirar. Usa **Red**, **Tirón** y **Saltar** para moverte por el aire. Desde el menú de pausa puedes ir a la calle o iniciar la carrera.

El cronómetro arranca con el primer movimiento. Cruza los seis puntos dorados a cualquier altura. La mejor marca se guarda en el navegador si permite almacenamiento local.

![Peatones junto a los escaparates](docs/calle.jpg)

## Qué cambió en la segunda iteración

La revisión del primer recorrido mostró una pose inicial rígida, uniones visibles en las extremidades, ventanas repetitivas y poco contraste entre materiales bajo el cielo naranja. Al bajar a la calle, la falta de referencias humanas hacía difícil apreciar la escala. Mantener la red resolvía buena parte del recorrido sin tener que elegir cuándo soltarla.

| Mirador original | Mirador actual |
| --- | --- |
| ![Antes](docs/original.jpg) | ![Después en Rendimiento](docs/rendimiento.jpg) |

- El cuerpo ahora usa una malla continua de 9.394 vértices y 16 huesos. Las poses de locomoción se combinan con los movimientos de balanceo, trepa y acrobacia. La posición de la mano sigue la dirección del anclaje.
- La avenida tiene terrazas, remates escalonados, vegetación y materiales de ladrillo, hormigón y asfalto. El cielo utiliza un panorama de rango dinámico reducido. El vidrio combina ese panorama con una aproximación de las fachadas reflejadas.
- Los peatones cercanos usan cinco modelos con animaciones. Pueden pararse, mirar al héroe, celebrar y apartarse. A distancia se sustituyen por siluetas simples.
- La dirección influye en la selección del anclaje. La cámara acompaña el giro y abre el campo de visión según la velocidad. El tirón permite recuperar distancia cuando falta altura para otro arco.

![Vista del mirador en calidad Equilibrada](docs/mirador.jpg)

## Calidad y límites

**Equilibrada** activa los materiales completos y las sombras dinámicas. **Alta** aumenta la resolución. **Rendimiento** simplifica fachadas, reduce la resolución y desactiva las sombras dinámicas. Es la opción inicial en móviles y al detectar renderizado por software.

En una muestra corta del primer balanceo en Chromium con SwiftShader, ventana de 1200 × 720 y 11 intervalos tras el primer fotograma, la versión inicial promedió unos 8 FPS. La nueva versión en Rendimiento rondó los 10 FPS. El presupuesto interno pasó de unos 288.000 a 249.000 píxeles. Se redujo el detalle lejano y se agruparon las instancias visibles antes de enviarlas al renderizador. Estas mediciones por software siguen por debajo de una experiencia fluida. Falta medir el rendimiento con una GPU física.

La isla mide unos 960 × 1152 metros. El límite costero devuelve al personaje hacia tierra. La ciudad del otro lado del agua forma parte del paisaje. Hay tres vestíbulos abiertos cerca del mirador. El primero está a la derecha pasado el primer cruce. Los vehículos, los peatones y los adornos pequeños carecen de colisión física. Las superficies principales, cubiertas, torres, depósitos y varios muebles sí intervienen en las colisiones. Algunas posturas extremas todavía pueden comprimir codos o rodillas.

## Desarrollo

Usa Node.js 22.12 o posterior. La instalación inicial de las dependencias requiere conexión.

```sh
npm ci
npm test
npm run build
npm start
```

La compilación regenera `dist/index.html` y `dist/Proyecto.zip`. Repite el proceso tras editar. Las pruebas verifican el movimiento, los anclajes, el tirón, la recarga, las acrobacias, la trepa, los interiores, la carrera a tres frecuencias, la integridad de los modelos y los pesos del esqueleto.

- `src/game.js` coordina el menú, los controles, el sonido y el renderizado.
- `src/motion.js` integra la física en pasos de hasta 1/120 s y controla la cámara y las poses.
- `src/athlete.js`, `src/hero.js` y `src/locomotion.js` animan el cuerpo y dibujan el traje.
- `src/world.js`, `src/architecture.js`, `src/materials.js` y `src/foliage.js` construyen el entorno.
- `src/people.js` asigna los modelos a los peatones más próximos y mezcla sus acciones.
- `src/sprint.js` gestiona la contrarreloj.

## Créditos

[Fuentes artísticas, licencias y transformaciones](licenses/art.txt) de MakeHuman, Quaternius y Poly Haven. Three.js se distribuye bajo MIT. Anton, Barlow y Barlow Condensed utilizan SIL Open Font License. Los avisos se incluyen en `licenses/` y en el juego compilado. El diseño del personaje se adaptó a partir de las referencias aportadas. Los derechos de Spider-Man y sus marcas pertenecen a sus respectivos titulares.
