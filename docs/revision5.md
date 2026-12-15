# Horizonte 5.0 · Revisión de juego

## Diez prioridades de la partida inicial

Antes de editar jugué la compilación f9692b3 en Chromium con las entradas del guion de navegador. Revisé las secuencias desde el mirador, la acera, la pared, el picado, el vuelo, el café y el parque.

1. En la acera se perciben pausas al entrar personajes y escaparates en cuadro. La fluidez limita la lectura del punto de suelta.
2. El primer arco atraviesa dos hileras de ventanas casi idénticas. Falta un destino reconocible en el horizonte.
3. Después de dos cruces cuesta distinguir los barrios. La cuadrícula, los perfiles y las distancias se repiten.
4. El parque parece una baldosa verde. Las copas compactas y los troncos rectos no transmiten escala.
5. Fachadas, coche y acera no comparten una luz de atardecer convincente. Los coches parecen deslizarse sin peso.
6. El mobiliario del café se ve anguloso, las paredes están desnudas y los clientes se quedan de pie.
7. El salto y la salida de red vuelven a una silueta de brazos abiertos. El segundo giro no se puede preparar durante el primero.
8. La cuerda se ve como una raya en los cambios de dirección. Cuesta anticipar la diferencia entre el tirón y el siguiente balanceo.
9. Las alas frenan el descenso de forma muy parecida a velocidades diferentes. La cámara pierde al personaje al pasar bajo la barrera.
10. Una vez dominada la avenida hay pocos motivos para practicar otros recorridos. Faltan referencias para repetir un movimiento a voluntad.

## Qué cambió al jugar

Desde el mirador se ven los carteles de Sol y Marea. La zona comercial conserva la anchura del primer arco y las coordenadas de las azoteas de la 4.0. Al oeste predominan el ladrillo y los huecos en arco. El reloj marca la terraza del distrito histórico. En la Bolsa, las paredes altas ofrecen recorridos largos y la pasarela cruza la avenida. Los Olmos tiene bloques bajos, balcones y espacios entre fachadas para recuperar altura desde la pared. El parque abre la trayectoria alrededor del quiosco. En el sur, una hilera completa de manzanas deja sitio a los muelles, las escaleras y el puente.

- **Luz y materiales.** Se eligió un solo atardecer. El sol direccional, el brillo del traje y el cielo comparten dirección. Los niveles con sombras usan el panorama filtrado por Three.js en materiales estándar. Las fachadas de mayor calidad consultan un mapa cenital de alturas de 640 × 640 generado con los edificios de la partida. Se aproxima la silueta reflejada a dos distancias. Una ventana no reproduce cada detalle de la calle opuesta. El reflejo del agua responde a la normal de las ondas y a la cámara.
- **Movimiento.** La simulación mantiene el paso de 120 Hz. La cuerda visual tiene 28 tramos, integración con historial de posiciones y cuatro pasadas de restricciones. El extremo en la muñeca sigue la pose y la esquina usa el pivote de la física. Se limita la desviación lateral y se corrigen puntos dentro de sólidos cercanos. Sigue habiendo un solo pivote y puede haber intersecciones entre muestras.
- **Vuelo.** La fuerza de sustentación es perpendicular a la velocidad y disminuye al inclinarse o perder velocidad horizontal. La resistencia crece con la velocidad y la incidencia. El picado permite recuperar velocidad. En el modo guiado, una predicción corta acciona la recogida al acercarse al suelo.
- **Animación.** La malla continua conserva sus pesos. El relieve del emblema, las costuras, los pliegues y las lentes responden a la postura o la luz. La compresión al recibir la tensión, la flexión cerca del suelo y la duración de la recogida cambian el alcance. Se guarda la siguiente figura dirigida. En la primera partida de la 5.0, seleccionar una segunda figura con D desviaba la carrera contra una pared. Ahora, mientras se mantiene F, queda un 16 % de la dirección horizontal habitual. Al soltarlo se recupera el control completo.
- **Vida urbana.** Los coches detenidos, los autobuses y los peatones usan los mismos tiempos de semáforo. Los cruces se realizan por fases. El cliente entra por la puerta del café y los acompañantes esperan, gesticulan o miran un teléfono. Los sonidos de roce cambian con la proximidad y el lado del muro. El motor se desplaza en estéreo. Las alas, el carrete, la madera, las azoteas y los pasos en pared tienen ataques distintos.
- **Repetición.** El búfer circular guarda hasta 630 muestras con las transformaciones del cuerpo después de la cinemática inversa. Se descartan las de más de 20 segundos. El visor admite desplazamiento por la línea de tiempo, velocidades de ¼, ½ y 1, órbita, focal y PNG sin interfaz. No rebobina a los peatones, el tráfico, el audio ni las partículas. El visor no avanza la partida ni el cronómetro.

## Auditoría de rendimiento

En la primera pasada de la 5.0, alargar la costa y reducir la malla de peatones aún dejaba el balanceo en 11,67 fps. Probé aislar capas al dibujar una misma pose en el arco. Con el material completo de las molduras, retirar su lote reducía esa prueba de unos 89 a 45 ms. En la ruta económica trasladé al vértice el cálculo de luz del revestimiento. Los detalles lejanos se descartan según tamaño y distancia. Las ventanas usan un atlas con niveles mip en ese perfil. Los perfiles superiores mantienen los mapas de normales y rugosidad.

Las instancias estáticas se agrupan en celdas de 64 m. Se ordenan los sectores al salir de un radio de 24 m, se priorizan los edificios próximos y se sube el intervalo que cambió en cada atributo. Se mantienen los intervalos pendientes entre dos dibujos. Esto corrigió la ausencia de mobiliario en el primer cuadro tras un traslado. Los sólidos se consultan en celdas de 32 m. Los coches cercanos siguen entrando en colisión aunque la cámara mire en otra dirección. El filtro de cámara ocurre antes de asignar actores, animar esqueletos y emitir ruedas y carrocerías.

La geometría de los peatones de primer plano pasó de 18 696 a 3 480 triángulos de cuerpo y de 8 508 a 820 de rostro, con las normales de la malla completa. Se conserva el detalle del jugador. La actualización de los esqueletos de media distancia se limita a 24 Hz. El nivel económico evita el posprocesamiento y las sombras dinámicas. No se han sumado pases de SSAO ni de reflejos de pantalla completa.

### Perfil de la escena

Una variante instrumentada del cliente avanzó nueve cuadros de calentamiento, después 75 pasos de 1/60 s por escena, con cinco dibujos. Las cifras son medias de las llamadas y los triángulos enviados a WebGL en esos dibujos. El tiempo de actualización corresponde a JavaScript dentro de `world.update`. No incluye el trabajo asíncrono de la GPU. Las cantidades por cuadro varían con los coches y el encuadre.

| Escena | Triángulos 4.0 | Triángulos 5.0 | Llamadas 4.0 → 5.0 | Actualizar la ciudad 4.0 → 5.0 |
| --- | ---: | ---: | ---: | ---: |
| Balanceo | 40 791 | 34 512 | 26,2 → 28,6 | 0,65 → 0,58 ms |
| Calle | 164 242 | 64 514 | 53,4 → 56,8 | 0,74 → 0,59 ms |

La calle envía un 61 % menos de triángulos. Hay más llamadas por los detalles adicionales y los vehículos. El muestreo de CPU es breve y ruidoso. Para jugar importa más el tiempo de cuadro completo.

### Comparación de partidas

La medición inicial de [la base intacta](base4.json) dio 13,47 fps con p95 de 97 ms en el arco y 10,80 fps con p95 de 138 ms a pie. Es una sola ejecución. Para reducir la dependencia de una sola partida, la tabla siguiente agrupa tres rondas alternadas por versión. Se midieron 36 intervalos por escena y ronda con la misma entrada de teclado y ratón, sin grabar. Las dos escenas comienzan en el mirador y a nivel de calle, respectivamente. Cada ronda reinicia Chromium. Se mantuvieron la misma ventana de 1200 × 720, la resolución interna de 644 × 386 y el perfil Rendimiento.

Las seis rondas están en [medicion-5.json](medicion-5.json).

| Tramo | 4.0 | 5.0 | Cambio | p95 de 4.0 | p95 de 5.0 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanceo | 12,23 fps | 16,08 fps | +31,5 % | 109 ms | 86 ms |
| Calle | 10,65 fps | 15,66 fps | +47,0 % | 132 ms | 94 ms |

La tasa se calcula con los 108 intervalos de cada tramo divididos por el tiempo total. El p95 es el intervalo en la posición 103 después de ordenar los 108 tiempos. Menos milisegundos indican menos pausas largas. La comparación utiliza Chromium 156 sobre Vulkan con SwiftShader en CPU. El guion emplea las mismas entradas, pero la duración de 36 cuadros depende de la velocidad del equipo y puede cambiar la parte del arco que se alcanza. Estas pruebas no miden una tarjeta gráfica física ni predicen su tasa de cuadros.

## Verificación jugable

- `npm test` conserva los recorridos anteriores. Pasaron 9 000 pasos con controles mixtos y la cadena de 20 arcos. El centro del héroe mantuvo una altura mínima de 4,02 m en ese recorrido. Se verificaron los límites de trabajo aerodinámico en 160 combinaciones, la interrupción de acrobacias, el retorno de las articulaciones al cerrar una repetición y la duración del búfer.
- Las seis pruebas de recorrido cruzaron la meta con entradas simuladas. La ruta de ascenso se desplazó a la pared exterior porque arrancaba frente al mobiliario del café. Se verificó también la subida de los cuarenta escalones a la pasarela.
- El recorrido de navegador produjo 837 cuadros sin errores de consola ni excepciones de página. Se apuntó con dos botones, se corrió por pared, se probó el cambio entre picado y planeo y se recorrieron los ocho destinos. Tras adelantar y retroceder la repetición se exportó un PNG de 2560 × 1536 sin interfaz. El desafío de tres figuras distintas se completó en 1,90 s.
- Se revisaron el mirador y Pórtico en Alta y Ultra. Se probaron salto, puntería y pausa en emulación táctil en horizontal y vertical. La emulación no mide el rendimiento de un teléfono real.
- El [vídeo de juego](horizonte5.mp4) tiene 35,2 s a 1200 × 720. La pista estéreo procede de la salida de Web Audio. Se codificó a AAC, con 2 dB de ganancia, junto a la captura H.264 de tasa variable. El vídeo es una partida aparte de los ensayos de rendimiento.

## Cómo repetir las mediciones

Con Node 22.12 o más reciente, ejecuta `npm ci`, `npm test`, `npm run build` y `npm start`. Los ensayos con teclado y ratón requieren Playwright para Node y Chromium. Se puede especificar otro ejecutable mediante la variable `CHROME`. En esta máquina se usó Playwright 1.62.1. Los ensayos escriben sus capturas y datos en `work/`.

Desde otra terminal, con el servidor activo en el puerto 3000, ejecuta cada guion por separado.

```sh
node tests/browser.cjs partida
node tests/browser.cjs medida bench
node tests/perfil.cjs
node tests/comparar.cjs
```

El último guion necesita un clon de Git que incluya `f9692b3`. Lee su HTML sin cambiar la rama ni modificar la copia de trabajo. El ZIP de descarga contiene el juego, los datos de la comparación y las fuentes de 5.0. El historial Git se obtiene al clonar el repositorio.
