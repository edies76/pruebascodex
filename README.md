# Spider-Man · Horizonte

Juego local de exploración y balanceo en una isla urbana inspirada en Manhattan. El escenario, el modelo y las animaciones se generan en tiempo real. La ilustración del menú representa el horizonte al atardecer. Es un proyecto de aficionado, sin afiliación oficial.

## Jugar

Abre `dist/index.html` en un navegador actual con WebGL 2 y aceleración gráfica. El archivo incluye el motor, los tipos de letra y el fondo. No necesita conexión. Si el navegador bloquea archivos locales, ejecuta `npm start` desde el proyecto y visita http://localhost:3000/. Este comando solo requiere Node.js.

Mantén Espacio desde el mirador para tomar impulso. Suelta cuando la trayectoria apunte hacia arriba y vuelve a engancharte durante la caída. Mantener la tecla pulsada también permite encadenar redes. Apunta a lo largo de las calles, cerca de edificios más altos que tú. Sin una fachada visible y elevada entrarás en caída libre.

| Control | Acción |
| --- | --- |
| Ratón o flechas | Orientar la cámara y buscar anclajes |
| W A S D | Desplazarse o corregir la trayectoria |
| Mayús | Correr |
| Espacio o clic izquierdo | Mantener la red y soltar para salir del arco |
| F o clic derecho | Saltar, impulsarse desde una red o girar en el aire |
| C | Picado |
| W / S y A / D sobre una pared | Subir, bajar o moverse de lado |
| T | Iniciar o cancelar la contrarreloj desde el mirador |
| R | Volver al mirador |
| P o Esc | Pausar |

El navegador puede pedir permiso para capturar el ratón. También se puede mirar con las flechas o arrastrar con el botón izquierdo. En pantallas táctiles usa la palanca de la izquierda y desliza a la derecha para mirar. Se recomienda jugar en horizontal.

La contrarreloj comienza con el primer movimiento. Pasa por los seis cruces señalados a cualquier altura. La mejor marca se guarda en el navegador si permite almacenamiento local. Los tres vestíbulos abiertos están en las manzanas próximas al mirador. El primero queda a la derecha, pasado el primer cruce de la avenida.

## Ajustes y límites

Alta aumenta la resolución. Equilibrada conserva las sombras dinámicas. Rendimiento reduce resolución y decoración y desactiva dichas sombras. En móviles y en algunos equipos con renderizado por software se activa Rendimiento de entrada. En equipos sin aceleración gráfica puede haber pocos fotogramas por segundo.

La isla mide unos 960 por 1152 metros. El límite costero redirige al personaje hacia tierra. La ciudad al otro lado del agua forma parte del paisaje. El tráfico y los peatones son ambientales. Los elementos decorativos pequeños no tienen colisión. Las superficies principales, cubiertas, torres, depósitos y varios elementos de los vestíbulos sí intervienen en las colisiones.

## Desarrollo

Con Node.js 22 o superior, ejecuta `npm ci`, `npm test`, `npm run build` y `npm start`. El servidor sirve la versión compilada. Repite la compilación después de editar.

- `src/game.js` coordina el menú, los controles, el sonido y el renderizado.
- `src/motion.js` integra gravedad y restricciones de longitud en pasos de hasta 1/120 s, comprueba la visibilidad del anclaje y controla cámara y poses.
- `src/hero.js` genera las mallas articuladas y los materiales del traje.
- `src/world.js` crea edificios, cielo, vegetación, interiores y tráfico. Agrupa los objetos por instancia y reduce el detalle a distancia.
- `src/sprint.js` gestiona el recorrido cronometrado.
- `tests/physics.mjs` comprueba el movimiento y las carreras con varias frecuencias de actualización.

Three.js se distribuye bajo la licencia MIT. Las fuentes Anton, Barlow y Barlow Condensed utilizan la licencia SIL Open Font License. Las licencias están incluidas en `licenses/` y en el HTML compilado. El personaje se ha adaptado a partir de las referencias facilitadas para el proyecto. Los derechos del personaje y sus marcas pertenecen a sus titulares.
