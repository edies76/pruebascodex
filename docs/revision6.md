# Horizonte 6.0 · De la azotea al pavimento

La intervención se concentra en seis manzanas de la avenida del mirador. El entorno nocturno, los materiales de fachada, el tráfico, la cámara y el movimiento también cambian fuera de ellas. La [base 5.0](https://github.com/edies76/pruebascodex/tree/5e227b5) conserva su HTML autónomo, el código y los recursos. Antes de modificar el motor se guardó además un ZIP local de esa revisión.

## Cómo inspeccionar el resultado

1. Abre `dist/index.html`. Desde la cornisa mira al frente, pulsa Espacio y mantén el clic izquierdo. Observa cómo se cruzan la aguja de la izquierda, el borde de la torre de cristal y los bloques del fondo.
2. Pulsa **G** y avanza por la acera. Con **N** alterna la noche y la tarde. En **Alta**, mira hacia el pavimento desde cerca. Al ganar altura el reflejo de la cámara secundaria se desvanece.
3. Elige **P → Café Pórtico**, cruza la puerta y saluda con **V**. Vuelve a la calle y usa **H**, **Inicio**, **Espacio** y la rueda para ver la entrada desde fuera.
4. En **P → Plaza del Atlas**, rodea la esfera. Salta al edificio vecino y apunta a las terrazas. Usa **R** para repetir el primer balanceo con Anclaje Experto.
5. Abre `docs/galeria.html` tras extraer el proyecto. La comparación directa es **Atardecer con Atardecer**. El selector Noche muestra la nueva condición de 6.0. En [el vídeo](horizonte6.mp4) se ven el HUD, las pausas y la cámara de juego.

## Qué se revisó y qué cambió

Se estudiaron las dos referencias aportadas y capturas publicadas por PlayStation de [Remastered](https://www.playstation.com/en-us/games/marvels-spider-man-remastered/), [Miles Morales](https://www.playstation.com/en-us/games/marvels-spider-man-miles-morales/) y [Spider-Man 2](https://www.playstation.com/en-us/games/marvels-spider-man-2/). Se compararon la composición en caída, la escala al acercarse a una cornisa y la separación entre el cuerpo y el fondo. Ningún recurso de esos títulos se distribuye con el proyecto.

| Encuadre | Qué dificultaba la lectura en 5.0 | Decisión en 6.0 |
| --- | --- | --- |
| Avenida | Dos grandes anuncios marcaban casi todo el recorrido | Se despejó la calle. La aguja dorada y los jardines a distintas cotas señalan el primer giro. |
| Panorámica | La misma silueta se repetía a ambos lados | Se abrió una plaza y se añadieron remates escalonados, un observatorio redondeado y un segundo plano con bruma. |
| Calle comercial | Los cristales parecían franjas horizontales | Las vitrinas tienen productos, dinteles y columnas acanaladas. Hay luz a la altura del peatón. |
| Mirador | El borde de salida nacía en una cubierta vacía | Las dos pérgolas de costillas curvas y la tarima dejan libre el pasillo de despegue. |
| Retrato | Las luces borraban parte del relieve rojo | Se ajustaron la respuesta del tejido, los pliegues, las lentes y el volumen de los hombros. |
| Balanceo | Se repetía la misma alineación de piernas y tronco | Dos secuencias nuevas mezclan extensión y recogida lateral en función de la trayectoria. |
| Acrobacia | El torso se leía peor al girar ante las vallas | Se trabajó la inclinación del cuerpo y se dejó espacio en el encuadre para la rotación. |
| Café | El fondo vacío y las mesas pesadas dominaban la estancia | Dos bandas de estanterías con luz, paneles ilustrados, asientos metálicos, molduras y luz de los colgantes. |
| Peatones | A corta distancia costaba distinguir perfiles | Rostros con variación de pigmento, pelo, gafas, accesorios y prendas. La marcha cede sitio en la acera. |
| Tráfico | Faros salientes y tapacubos ocultos | Frente curvado, rejilla, luces en bandas, molduras y ruedas con radios que giran con el desplazamiento. |
| Plaza | El solar estaba ocupado por una fachada | Una escultura orbital de 9,2 m de diámetro organiza los bancos y el recorrido peatonal. |
| Corona | La torre terminaba en bloques apilados | Una corona de 50,42 m modelada en Blender da continuidad vertical a la fachada. |

Las revisiones incluyeron una segunda pasada en el café y la azotea, una corrección del brillo en el traje y una prueba de vehículos más cercana. Esa última toma reveló que el eje de escala de los tapacubos era incorrecto. Se sustituyeron los dos cilindros superpuestos por una sola malla con neumático, borde y siete radios. Las aletas y los faros próximos comparten un lote de dibujo. Los coches reducen velocidad ante obstáculos y semáforos y cabecean al frenar. Circulan por carriles rectos, sin planificar giros entre avenidas.

### Evidencia visual

La galería contiene 36 capturas JPEG del lienzo WebGL a 1280 × 720 en Equilibrada. [El guion](../tests/galeria.mjs) fija posición, dirección y campo de visión. En balanceo y acrobacia guarda también el cuaternión de la cámara de 5.0 y lo reutiliza. La escena de balanceo avanza 89 pasos de 1/60 s desde la misma salida. La acrobacia usa salto, giro a la derecha en el paso 18 y captura tras 38 pasos. Los actores móviles pueden diferir de itinerario y postura entre versiones. [El comparador](../tests/comparar.mjs) exige que los parámetros de cámara coincidan en las tres series.

Para estas tomas se controla el reloj de la aplicación y se mueve su propia cámara. Se extraen directamente los píxeles de juego sin la interfaz HTML, sin retoque ni escenas prefabricadas para el ensayo. El vídeo, en cambio, utiliza el HTML compilado con el reloj del navegador, entradas de teclado y ratón automatizadas, los tiempos de presentación registrados por Chromium y audio de Web Audio. Se conserva la cadencia variable. La pista de vídeo es H.264 de 1200 × 720 y el sonido es AAC. La prueba usa renderizado por software en Rendimiento.

## Producción, luz y sonido

- Se revisaron los catálogos de [Poly Haven](https://polyhaven.com/models), [ambientCG](https://ambientcg.com/) y la [biblioteca de animaciones de Quaternius](https://quaternius.com/packs/universalanimationlibrary.html). Para el mobiliario se eligieron seis modelos CC0 con dimensiones que se pueden ajustar en Blender. Los modelos de la columna, esfera y corona se construyen en el mismo proceso. [Origen, licencias y transformaciones](../licenses/art.txt).
- El GLB local contiene dos niveles por modelo. El catálogo registra las dimensiones en metros y las caras de cada nivel. La corona pasa de 8400 a 1512 triángulos y el conjunto de mesa y sillas de 2900 a 522. Los volúmenes se derivan de esas dimensiones o de secciones simplificadas. Elementos como barandillas finas y brazos de sillas no tienen colisión por triángulo.
- Las láminas de fachadas y escaparates y los paneles del café se crearon con generación de imágenes y se comprimieron a WebP. Funcionan como materiales dentro del juego. Parte del contenido de vitrinas y estanterías tiene profundidad aparente pintada. Las ventanas utilizan un mapa de alturas, reflexión angular del panorama y muestras del atlas para aproximar los bloques vecinos.
- Se mantuvo Three.js r178 y WebGL 2. Chromium expuso `navigator.gpu` pero no devolvió un adaptador WebGPU. El código utiliza GLSL, ShaderMaterial y modificaciones de shaders de materiales estándar. Migrar esos materiales a nodos de Three.js sin un adaptador para medir la diferencia dejaba el cambio sin validar.
- En la carga se calcula un mapa de 1024 × 1024 con luz indirecta aproximada en RGB y oclusión de contacto en alfa. El cielo, las luces hemisférica y direccional, la niebla, los escaparates, el alumbrado de edificios y los haces de los vehículos responden a la hora. Se usa PMREM para materiales estándar desde Equilibrada. Los reflejos planos del asfalto nocturno se calculan a 464 × 256 en Alta y 784 × 448 en Ultra hasta 23 m de altura. La cámara reflejada reutiliza los objetos visibles en la vista principal, lo que puede omitir reflejos en los bordes.
- El ambiente nocturno cambia el espectro del tráfico y añade insectos cerca del suelo. En interiores se atenúan el viento y la ciudad y se mezcla el murmullo de las voces. Los sonidos de lanzamiento, tensión, recogida, salida y contacto siguen los eventos del juego. El audio sigue siendo sintetizado.

## Movimiento y repetición

Se conservó la base atlética de MakeHuman con deformación por cuaterniones duales. Se ajustaron hombros, pecho, muslos y rodillas, así como la lectura de las costuras al girar. La malla en Rendimiento usa 9379 triángulos en lugar de 18 696. La locomoción mezcla las muestras de Quaternius ya adaptadas al esqueleto con curvas propias, corrección de apoyos e IK. Las secuencias aéreas son de autoría propia. La cámara baja y se acerca en el arco, anticipa el desplazamiento y reduce el desplazamiento lateral al apuntar.

En Experto, recoger con la red cargada transforma parte del trabajo de acortamiento en velocidad tangencial según la orientación de avance. Mayús recoge de 10,25 a 13 m/s en ese modo. C permite dar hasta 7 m/s de cuerda. La prueba [seis.mjs](../tests/seis.mjs) parte del mirador, mantiene el clic, activa el control al completar 79 pasos y mide al completar 106 a 60 Hz. Esta única salida ilustra el intercambio de velocidad y altura.

| Entrada | Cuerda (m) | Velocidad (m/s) | Cota (m) |
| --- | ---: | ---: | ---: |
| Asistido, Mayús | 42,841 | 31,581 | 66,675 |
| Experto, Mayús | 42,493 | 33,434 | 66,994 |
| Experto, C | 50,491 | 26,670 | 59,356 |

La hebra empieza en la articulación de la muñeca y se propaga hasta el contacto. Cada tramo conserva 28 segmentos con inercia, holgura y restricciones. Se comprueban también los intervalos entre muestras. Si una ondulación cruza un volumen, se endereza ese tramo. El péndulo resta la longitud fija que existe entre las aristas y el anclaje. El límite son dos pivotes. Una obstrucción adicional puede cortar el hilo.

La repetición guarda poses tras la IK y estados compactos de actores cercanos en un búfer circular de hasta 20 s. Permite revisar el recorrido desde la cámara orbital sin avanzar el tráfico real. Guarda el ambiente, la velocidad y posición de vehículos y las posiciones y estados de marcha de peatones. No registra cada articulación de los peatones, el audio, las partículas ni una película de la pantalla.

## Rendimiento

La prueba se ejecutó con Chromium 156.0.8078.79, ANGLE sobre Vulkan y **SwiftShader** en Linux. No se midió una GPU física. Las cifras permiten comparar las dos revisiones en este entorno. No predicen la velocidad en un PC o teléfono concreto.

Se conservaron los sectores, matrices estáticas, consultas espaciales y presupuestos de actores. En Rendimiento se descartan instancias completamente ocultas por una cara opaca cercana. Si la caja del objeto asoma por un borde se mantiene visible. La versión ligera del shader de fachada y el índice reducido del traje recortan el coste del recorrido aéreo. El nuevo mobiliario, las ruedas y las luces concentran más trabajo en la calle.

### Método reproducible

- [El banco de pruebas](../tests/studio.mjs) recupera con Git la revisión `5e227b5`, compila los dos puntos de entrada y toma los recursos de los HTML autónomos. Para el ensayo se desactiva el bucle automático y se avanza el motor con el mismo reloj. El juego distribuido conserva su bucle normal.
- Ventana de 1200 × 720, búfer de dibujo comprobado de **644 × 386** en todas las ejecuciones. Perfil Rendimiento. Cada trayecto empieza con 12 pasos de calentamiento, reinicio y 3 segundos de simulación. Se muestrea a intervalos de 50 ms. Esto da 60 imágenes por trayecto, independientemente del tiempo de pared. No se limita la tasa de renderizado a 20 FPS.
- En el aire, W y clic izquierdo durante 2,1 s, luego W sin la red. En la calle, salida de G y W durante los 3 s. Se verificó que las seis posiciones de control de cada ruta coincidían entre las nueve ejecuciones al redondear a milímetros.
- Se rotó el orden de 5.0, 6.0 tarde y 6.0 noche en tres rondas. Se miden la simulación, el registro de repetición, los indicadores y el dibujo hasta completar la lectura de un píxel. Se excluyen carga, audio y presentación del compositor. Los FPS de la tabla se calculan como 1000 dividido por la media de tiempos. Los percentiles usan rango entero superior sobre las 180 muestras de cada combinación. Triángulos y llamadas de dibujo son medias por imagen.
- [Las 1080 mediciones originales](medicion-6.json) incluyen tiempos, posiciones de control, triángulos y llamadas. Los identificadores 5 y 6 corresponden al atardecer. La letra n identifica 6.0 de noche. Los ensayos anteriores basados en el reloj de presentación tienen otro método y no se mezclan con estos resultados.

| Tramo | Versión | FPS por ronda | FPS globales | Media ms | p50 ms | p95 ms | p99 ms | Triángulos | Dibujos |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Balanceo | 5.0 tarde | 18,16 · 19,09 · 18,10 | 18,44 | 54,23 | 55,50 | 69,60 | 105,40 | 38318 | 28 |
| Balanceo | 6.0 tarde | 24,51 · 22,26 · 23,29 | 23,32 | 42,89 | 39,20 | 63,80 | 107,00 | 26905 | 25 |
| Balanceo | 6.0 noche | 25,50 · 25,22 · 24,07 | 24,91 | 40,14 | 37,50 | 56,60 | 76,90 | 26905 | 25 |
| Calle | 5.0 tarde | 17,13 · 16,56 · 16,57 | 16,75 | 59,70 | 57,90 | 86,60 | 115,30 | 58502 | 50 |
| Calle | 6.0 tarde | 18,66 · 15,82 · 16,72 | 16,99 | 58,86 | 54,40 | 88,80 | 239,60 | 49805 | 56 |
| Calle | 6.0 noche | 17,86 · 17,22 · 17,08 | 17,38 | 57,54 | 53,70 | 86,40 | 251,20 | 49818 | 57 |

### Lectura de los resultados

Frente al atardecer de 5.0, la media en balanceo mejora **26,5 % al atardecer** y **35,1 % de noche**. En la calle las diferencias son menores, **1,4 % y 3,8 %**. Hay solapamiento entre rondas de calle. Una de las tres rondas al atardecer fue más lenta en la nueva versión.

El p95 de balanceo baja en las dos condiciones. El de calle varía entre 86,4 y 88,8 ms frente a 86,6 ms en 5.0. **Sigue habiendo una regresión en el p99 de la calle.** En la versión final se registraron dos imágenes por encima de 200 ms al atardecer y tres de noche, todas en los primeros 550 ms simulados tras reiniciar el tramo. La peor duró 269,5 ms. En 5.0 el máximo en la calle fue de 119,5 ms. Los picos se conservaron en los cálculos. La inspección de trazas mostró esperas de WebGL en la lectura sincronizada, sin aislar una única causa. Harían falta recorridos más largos y una GPU física para caracterizar los tirones en hardware.

## Verificación

- Las pruebas de física cubren 9000 pasos mixtos, 20 arcos consecutivos, 160 combinaciones de planeo, salto en la primera actualización, impactos en esquina, penetración de cápsula, contacto de pies y manos, movimiento entre 12 y 144 Hz y acceso a la cafetería.
- Las pruebas nuevas comprueban dos aristas con presupuesto de longitud, rechazo si la red es demasiado corta, visibilidad parcial, diferencias de anclaje, intercambio entre los dos ambientes en repetición y conservación del tráfico vivo. Las validaciones de recursos inspeccionan el GLB, las dos mallas por modelo, los límites de búfer y los clips esqueléticos.
- En Chromium se recorrieron las ubicaciones del menú y se completó Tres figuras en el aire. Se inspeccionaron Alta y Ultra en el mirador y la entrada al café. La emulación táctil a 844 × 390 y 390 × 844 cubrió inicio, salto, mira y pausa. Es una prueba de interacción con navegador, sin medición de batería ni de hardware móvil.
- La prueba de entrega contrasta cada descarga con el archivo local y ejecuta los documentos HTML en pestañas sin red mediante `setContent`. La política de Chromium del entorno bloquea abrir URL `file://` directamente. Si tu navegador también las restringe, usa el servidor incluido.

### Repetir las pruebas

Con Node.js 22.12 o posterior, desde la raíz del proyecto. Los modelos y las texturas finales ya están incluidos.

```sh
npm ci
npm test
npm run build
npm start
```

En otra terminal, con un clon de Git que contenga el historial de 5.0, Chromium y Playwright. Las herramientas de galería y medición sustituyen los archivos locales de evidencia. Para conservar los publicados, ejecútalas en una copia aparte.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
export CHROME=/usr/bin/chromium
node tests/browser.cjs prueba6
node tests/rondas.mjs 3
node tests/resumen.mjs
node tests/galeria.mjs
node tests/comparar.mjs
bash pipeline/video.sh
npm run build
node tests/entrega.cjs
```

La grabación requiere Python 3, FFmpeg, ffprobe y Chromium en `/usr/bin/chromium`. El análisis de las mediciones guardadas puede repetirse sin WebGL con `mkdir -p work/v6 && cp docs/medicion-6.json work/v6/rondas.json && node tests/resumen.mjs`.

### Regenerar las mallas opcionalmente

Se utilizaron Blender 4.3.2, Python 3, curl y Meshoptimizer 1.3.0. El proceso descarga las fuentes GLTF 1K de Poly Haven, valida MD5, ajusta escala y pivotes, simplifica cada nivel, registra cotas para colisión y sustituye los mapas difusos por JPEG de hasta 384 píxeles. Se recomienda conservar una copia de los binarios si se usan versiones distintas de Blender.

```sh
python3 pipeline/fetch.py
blender -b -t 3 -noaudio --python pipeline/bake.py
python3 pipeline/pack.py
npm install --no-save --package-lock=false meshoptimizer@1.3.0
node pipeline/lod.mjs
npm test
npm run build
```

Las hojas de materiales finales están en `assets/fronts.webp`, `assets/windows.webp` y `assets/portico.webp`. Para reemplazarlas por otras de igual distribución, pasa a `sh pipeline/compress.sh` los tres originales en ese orden. El proyecto distribuido incluye los WebP que usa el juego.
