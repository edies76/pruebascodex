# Diario de juego

## Antes de editar · 3.0 · 0a26328

Reproduje el primer arco con W y botón izquierdo y recorrí la acera con G y W. En Chromium con SwiftShader, ventana de 1200 × 720 y perfil Rendimiento, obtuve 12,22 y 9,95 fps respectivamente. Seis cuadros de calentamiento y 36 intervalos por tramo, sin grabación. Los datos originales están en medicion-3.json.

Después grabé 207 fotogramas con entradas de navegador. Al mantener Espacio durante 520 ms el personaje seguía inmóvil. Salió a 85 km/h al soltarlo. La recepción del hilo se lee poco y la caída repite la misma postura extendida. En la acera patina el pie, el salto automático junto al banco lleva la cámara hacia las hojas y al frenar el cuerpo corta el movimiento de golpe. Los coches, comercios y peatones quedan especialmente geométricos de cerca.

Ambos botones funcionan juntos, aunque el encuadre tarda en volver. Q termina en una parada seca. En la secuencia de pared, carrera y picado se pierde la pared en una transición y se termina pegado a otra sin intención clara. Prioridad para el salto, el control del arco y de los contactos, el lenguaje corporal y la escala de calle.

## Cambios que salieron de las partidas

- La primera pasada de 4.0 mostró el salto en vuelo antes de soltar la tecla. Al meter los detalles de los edificios en el apuntado, el tirón desde el mirador podía acabar en el canto de una moldura. Corregí la selección y repetí el recorrido.
- Los nuevos escaparates, el tráfico y la iluminación del café llevaron una prueba intermedia a 8,73 fps en el arco y 6,52 en la acera. Simplifiqué la iluminación y el asfalto en Rendimiento, reduje la distancia del follaje y limité los personajes detallados.
- En la transición al soltar el hilo, la mezcla de poses llegó a acortar un brazo a 8 cm. Ahora se resuelven las articulaciones también después de la mezcla. Una columna tapaba la cámara durante la carrera lateral. Abrí el encuadre hacia el exterior y ajusté la posición visual al relieve de la pared.
- Encontré 6,6 mm de penetración al doblar una esquina bajo techo. Apliqué el barrido también durante el giro y repetí las 9.000 actualizaciones. La prueba incluye 97 contactos con tensión y exige una penetración máxima de 1 mm para la cápsula.
- La prueba de la avenida enlaza 20 redes distintas sin tocar pared ni suelo. Cada una debe llegar a superar 2 unidades de tensión después de 0,2 s. El controlador ajusta dirección y recoge cuerda, y usa el impulso de salto para recuperar altura. Sale del mirador y llega a Z −496,68 m, con un mínimo de 4,02 m para el centro de la cápsula. Comprueba las longitudes de los cuatro segmentos de cada lado en todos los fotogramas. Es una prueba de simulación con entradas programadas, independiente del vídeo.

## Medición del navegador

Chromium 156 en Linux, ANGLE con SwiftShader por software. Ventana de 1200 × 720, búfer de 644 × 386, perfil Rendimiento. No hubo acceso a una GPU física. Cada cifra es una muestra corta de 36 intervalos de requestAnimationFrame sin grabar, con seis intervalos iniciales de calentamiento. El percentil 95 es el intervalo número 35 al ordenarlos de menor a mayor.

| Tramo | 3.0 fps | 4.0 fps | 3.0 p95 | 4.0 p95 |
| --- | ---: | ---: | ---: | ---: |
| Mirador, W y clic izquierdo | 12,22 | 10,87 | 101 ms | 130 ms |
| Acera, G y W | 9,95 | 9,10 | 124 ms | 157 ms |

El coste de la escena final sigue siendo mayor en este equipo. Las cifras no permiten predecir la velocidad en una tarjeta gráfica. [Intervalos 3.0](medicion-3.json) · [Intervalos 4.0](medicion-4.json)

La [grabación](recorrido.mp4) conserva la secuencia temporal del navegador con 400 fotogramas a 960 × 576 durante 33,7 s. La captura de pantalla de Chromium no incluye audio. Muestra salto, red y giro, calle, puntería con dos botones, tirón, pared, picado, alas, fotografía y tres puntos de visita. El PNG exportado en la prueba mide 1800 × 1080. La captura y la exportación de imagen añaden tiempo de procesamiento.

Probé salto, apuntado y pausa en emulación táctil con vistas horizontal y vertical. También comprobé que Alta y Ultra renderizaran el mirador y la cafetería durante el desarrollo. Las imágenes del README son vistas del motor con la simulación detenida en fotogramas seleccionados.

## Repetir las pruebas

Ejecuta `npm test` para las pruebas de simulación y modelos. La contrarreloj usa entradas de control a 12, 30 y 60 Hz. Otra prueba compara la posición tras dos segundos con frecuencias de hasta 144 Hz. Estas tasas no miden el rendimiento gráfico.

Con `npm start` activo, Playwright disponible para Node y Chromium instalado, ejecuta en otra terminal lo siguiente.

```sh
node tests/browser.cjs muestra
```

Usa la variable `CHROME` para indicar la ruta al ejecutable si difiere de `/usr/bin/chromium`. Los intervalos, capturas y tiempos se guardan en `work/muestra`. Añade el argumento `bench` para medir sin grabar o `classic` para terminar la secuencia después de los controles de 3.0. El guion usa teclado, ratón y elementos visibles del juego.
