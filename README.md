# Spider-Man · Horizonte 3.0

Juego de exploración urbana en tercera persona. Toma impulso desde un mirador, elige dónde enganchar la telaraña y recorre una isla inspirada en Manhattan. Proyecto de aficionados sin afiliación oficial.

![Balanceo con una mano por la avenida](docs/avenida.jpg)

## Jugar

[Descarga el proyecto](https://github.com/edies76/pruebascodex/archive/refs/heads/main.zip), extrae el ZIP y abre **`dist/index.html`** en un navegador con WebGL 2 y aceleración gráfica. Ese HTML incluye el juego, las texturas, los modelos, el audio sintetizado y las fuentes. Puedes copiarlo por separado y jugar sin conexión. El archivo `index.html` de la raíz es la plantilla de desarrollo.

Si tu navegador bloquea los archivos locales, ejecuta `npm start` desde la carpeta del proyecto con Node.js y abre http://localhost:3000/. En la versión servida puedes guardar una copia desde **Ajustes → Descargar juego**.

## Tres recorridos para empezar

1. **La avenida.** Mantén el clic izquierdo desde el mirador. Inclínate hacia delante con W. Observa cómo se tensa la red y suéltala cuando empieces a subir. Apunta al otro lado de la avenida y vuelve a pulsar en la caída. Cada pulsación lanza una sola red. Usa A y D para compensar la deriva.
2. **De una azotea a otra.** Mantén el clic derecho y mira hacia abajo a la izquierda desde el mirador. Busca la indicación *Azotea* y pulsa Q. Para volver a ganar altura, apunta a una fachada, tira hacia ella y trepa con W. Salta desde la pared con Espacio.
3. **A ras de calle.** Pulsa G y corre hacia el banco con Mayús y W para superarlo. Vuelve con G, mira hacia la farola marcada y pulsa E. Salta desde el poste o lánzate con una red. R te devuelve al mirador.

| Anclaje alto para balancearse | Punto de llegada en una cubierta |
| --- | --- |
| ![Mira sobre una fachada](docs/mira.jpg) | ![Mira sobre la azotea](docs/azotea.jpg) |

## Controles predeterminados

| Entrada | Acción |
| --- | --- |
| WASD | Caminar, correr, dirigir el vuelo y desplazar el peso |
| Ratón o flechas | Orientar la cámara |
| Espacio | Soltar para saltar. Mantener para cargar en el suelo o en una pared |
| Clic izquierdo | Mantener para sujetar la red y soltar para conservar la velocidad de salida |
| Clic derecho | Mantener para apuntar al punto exacto de la retícula |
| Q | Tirón al objetivo. Permite alcanzar una cubierta, engancharse a una pared o posarse en un poste |
| Mayús | Correr, superar obstáculos o recoger cuerda con ambas manos |
| Ctrl | Picado en vuelo libre |
| E | Usar un poste próximo, soltar una pared o cargar la catapulta desde suelo firme |
| F | Mortal hacia delante en el aire. Usa A, D o S para cambiar el giro |
| T | Iniciar o cancelar la contrarreloj de seis cruces |
| G / R | Ir a la calle o volver al mirador |
| Esc / P | Pausar |

En **Controles**, selecciona una acción y pulsa la nueva tecla o botón del ratón. Si la entrada ya se usaba, las acciones intercambian sus asignaciones. P, Esc y las flechas quedan reservadas. En **Ajustes** puedes cambiar sensibilidad, eje vertical, asistencia de anclaje, cámara dinámica, vibración, líneas de velocidad y sonido. Los ajustes, controles y récords se guardan en el navegador si permite almacenamiento local. Los tiempos de 3.0 se registran por separado porque cambió la física.

Con ratón, acepta la captura del puntero para girar libremente. Si está bloqueada, usa las flechas o arrastra con el botón derecho. En pantalla táctil, usa la palanca izquierda hasta el borde para correr, desliza a la derecha para mirar y toca **Mira** para alternar el apuntado. Mantén **Saltar** para cargar, **Acción** para la catapulta o **Red** para balancearte. La recogida manual de cuerda requiere teclado o un botón reasignado.

## Movimiento

**Red y tensión.** El arco depende de la altura del punto, la distancia, la gravedad y la velocidad que llevas. La barra azul indica tensión. La red floja no empuja. Mayús recoge hasta 10 metros de cuerda por segundo mientras la mantienes pulsada. La indicación *Suelta ahora* marca una oportunidad de salida sin añadir velocidad extra. Al salir desde la calle, el personaje se impulsa hacia arriba y la longitud se fija cuando llega la red.

**Apuntado.** En modo asistido se buscan superficies visibles delante de la cámara, teniendo en cuenta el movimiento lateral, la inclinación y la velocidad. El clic derecho y el modo manual usan un rayo desde la cámara. El azul indica un punto apto para el balanceo y el ámbar un destino para Q. Sin superficie válida se mantiene la caída libre.

**Catapulta.** Desde el mirador, mantén E y suelta al completar la carga. Necesitas dos superficies distintas a ambos lados de la dirección de salida. En la calle, un poste marcado tiene prioridad. Un salto desde una cornisa o un poste aporta más impulso hacia delante.

![Doble telaraña en el mirador](docs/catapulta.jpg)

**Paredes y aterrizajes.** Trepa con WASD. Mantén Mayús para correr hacia arriba o en horizontal, según la dirección. Al rebasar el borde, el personaje pasa a la cubierta. Una caída fuerte con velocidad horizontal termina en rodada. Puedes interrumpirla con un salto y cortar un giro aéreo con otra red.

| Recogida de cuerda | Carrera en pared |
| --- | --- |
| ![Agarre doble](docs/doble.jpg) | ![Recorrido lateral](docs/pared.jpg) |

## Calidad y alcance

La isla mide unos 960 × 1152 metros. El límite costero redirige al personaje. Hay tres vestíbulos abiertos y una ciudad de fondo al otro lado del agua. Los edificios, los postes, los troncos, los bancos, los coches cercanos y varios elementos de cubierta usan volúmenes simplificados de colisión. Los peatones reaccionan y se apartan, pero no bloquean físicamente al jugador. Los detalles finos de las fachadas no siempre coinciden con las superficies de apuntado. La red puede rodear una esquina vertical de su soporte. Una obstrucción posterior puede cortarla.

**Equilibrada** conserva materiales y sombras dinámicas. **Alta** aumenta la resolución. **Rendimiento** reduce la resolución y simplifica fachadas y sombras para equipos modestos. En móviles y con renderizado por software se activa inicialmente Rendimiento. Se recomienda una GPU con aceleración WebGL 2.

## Desarrollo y pruebas

Usa Node.js 22.12 o posterior. La instalación inicial requiere conexión.

```sh
npm ci
npm test
npm run build
npm start
```

La compilación genera `dist/index.html` y `dist/Proyecto.zip`. El servidor usa el ZIP local si existe y, en un clon sin compilar, enlaza al archivo de la rama principal en GitHub.

- `src/input.js` y `src/game.js` procesan teclado, botones simultáneos del ratón, tacto, menús y preferencias.
- `src/traversal.js` calcula visibilidad, intersecciones con superficies, postes y esquinas.
- `src/pendulum.js` y `src/motion.js` integran el movimiento en pasos de hasta 1/120 s. Al tensarse la cuerda se elimina la componente radial saliente. En un arco tenso se corrige la pérdida numérica usando el trabajo de las fuerzas aplicadas.
- `src/choreography.js` mezcla estados de locomoción, animaciones muestreadas y ajustes de pose con cinemática inversa. `src/athlete.js` y `src/hero.js` usan cuaterniones duales para deformar el traje.
- `src/strands.js`, `src/hud.js` y `src/sound.js` representan la holgura y tensión de la red, el apuntado, el viento, los pasos y los impactos.
- `src/world.js`, `src/architecture.js`, `src/materials.js`, `src/foliage.js` y `src/people.js` construyen la ciudad. `src/sprint.js` gestiona la carrera.

Las pruebas comprueban energía durante 100 segundos simulados, anclajes precisos, cambios de estado, aterrizajes, carrera con entradas dinámicas a 12, 30 y 60 Hz, 9.000 pasos con controles variados y la integridad de los modelos animados. Las frecuencias de simulación de las pruebas son independientes de los fotogramas que renderiza el navegador.

## Créditos

[Recursos y transformaciones](licenses/art.txt) de MakeHuman, Quaternius y Poly Haven. Three.js se distribuye bajo MIT. Anton, Barlow y Barlow Condensed utilizan SIL Open Font License. Los avisos se incluyen en `licenses/` y en el juego compilado. El diseño del personaje se adaptó a partir de las referencias aportadas. Los derechos de Spider-Man y sus marcas pertenecen a sus titulares.
