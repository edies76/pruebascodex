# Spider-Man · Horizonte 6.0

Salta desde el mirador y sigue la aguja dorada. Al otro lado de la torre encontrarás la esfera de la **Plaza del Atlas**. De noche, las luces del Café Pórtico se reflejan en la avenida. Pulsa **N** en pleno vuelo para ver la misma ruta al atardecer.

![El primer arco nocturno de la avenida, capturado en el juego](docs/balanceo6.jpg)

[Descargar el proyecto](https://github.com/edies76/pruebascodex/archive/refs/heads/main.zip) · [Ver la partida con sonido](https://raw.githubusercontent.com/edies76/pruebascodex/main/docs/horizonte6.mp4) · [Pruebas, decisiones y rendimiento](docs/revision6.md)

**Para jugar sin conexión**, descomprime el ZIP y abre **`dist/index.html`** en un navegador con WebGL 2. Puedes llevarte ese único archivo. El `index.html` de la raíz es una plantilla. Si el navegador restringe los archivos locales, ejecuta `npm start` con Node.js desde el proyecto y entra en [localhost:3000](http://localhost:3000/).

**Para comparar ambas versiones**, abre **`docs/galeria.html`** en el proyecto descargado o [la galería local](http://localhost:3000/galeria.html) con el servidor encendido. Desliza la línea sobre cualquiera de los doce encuadres. El botón Noche cambia únicamente la imagen de la derecha. La grabación está en `docs/horizonte6.mp4`.

## Del mirador a la calle

| 5.0 al atardecer | 6.0 al atardecer |
| --- | --- |
| ![Avenida en 5.0](docs/antes-avenida.jpg) | ![Avenida en 6.0](docs/ahora-avenida.jpg) |
| ![Azotea en 5.0](docs/antes-azotea.jpg) | ![Azotea en 6.0](docs/ahora-azotea.jpg) |
| ![Interior en 5.0](docs/antes-interior.jpg) | ![Interior en 6.0](docs/ahora-interior.jpg) |
| ![Vehículos en 5.0](docs/antes-trafico.jpg) | ![Vehículos en 6.0](docs/ahora-trafico.jpg) |

## Cinco minutos en el aire

1. Desde el mirador, pulsa **Espacio**. Mantén el clic izquierdo cuando empieces a caer. Inclínate con W y corrige la deriva con A y D. La barra azul indica tensión. La cuerda floja deja que sigas en caída libre.
2. Al subir, suelta el clic para salir con la velocidad de la trayectoria. Prueba después **Espacio con la red tensa**. Mantén S si quieres ganar altura. El impulso es mayor al acertar con la ventana de salida.
3. Gana velocidad en picado con Ctrl, suéltalo y mantén **X** para planear. Apunta hacia abajo para acelerar a costa de altura. Una nueva red interrumpe el planeo. Enganchar la cuerda en un picado convierte parte de la caída en velocidad tangencial.
4. Vuelve con R. Mantén el botón derecho y mira hacia la izquierda y abajo. Cuando veas *Azotea*, pulsa Q. Para un rebote, salta justo antes o después de llegar. Sobre una fachada, mantén Mayús y W para correr y sigue hasta la esquina.
5. Pulsa P y elige **Circuito de parkour** junto al parque. Corre con W y Mayús. Mantén C unos metros antes de la barrera amarilla para pasar por debajo. En el mismo menú elige **Café Pórtico** y avanza por la puerta central. Saluda a los clientes con V. Usa P para ir a la **Plaza del Atlas**.

## Lugares y desafíos

Abre **P → Desafíos** para guardar tiempos locales. Pulsa R para terminar el intento. En exploración libre puedes ocultar los avisos de estilo en Ajustes.

| Desafío | Cómo empezar |
| --- | --- |
| Avenida | Pulsa T desde cualquier lugar y pasa los seis cruces a la altura que prefieras. |
| Sobre los cables | Corre por el centro de la pasarela del puente. Hay seis puertas de poco más de siete metros de ancho. |
| Tres figuras en el aire | Salta, mantén F y cambia de dirección durante cada figura. Prueba sin dirección, luego D y luego W + D. |
| Vuelo de precisión | Salta, acelera brevemente con Ctrl y abre las alas con X antes del primer punto. |
| A ras de calle | Baja de 21 m para pasar cada control. Soltar la red tarde da más altura. Usa arcos cortos y recoge cuerda cerca del asfalto. |
| Ascenso de Pórtico | Corre hacia la pared con W y Mayús y llega al techo de la cafetería. |

## Elige cómo balancearte

En **Ajustes → Anclaje** puedes elegir entre cuatro modalidades. Mantener el botón derecho permite apuntar con cualquiera de ellas.

| Modo | Qué controla el jugador |
| --- | --- |
| Guiado | La dirección. El juego acorta la red si prevé un impacto con el suelo. |
| Asistido | La dirección y la recogida. El juego busca un punto en el rumbo indicado. |
| Manual | El punto exacto de la retícula y la recogida. |
| Experto | La trayectoria, la orientación y la longitud en ambos sentidos. Hay menos corrección lateral. |

**Para practicar en Experto**, entra en el arco con velocidad, orienta la cámara en el sentido de avance y mantén Mayús un instante en la parte baja. La recogida trabaja más cuando el hilo carga peso. Para abrir el arco hacia la calle mantén C. Vigila la altura libre bajo tus pies.

## Controles predeterminados

| Entrada | Acción |
| --- | --- |
| WASD | Moverse, dirigir el vuelo o trepar |
| Ratón o flechas | Girar la cámara |
| Espacio | Saltar al pulsar, impulsarse desde la red o rebotar al final de un tirón |
| C | Dar cuerda en Experto. En el suelo, agacharse o deslizarse en carrera. Mantén C y pulsa Espacio para un salto cargado |
| Clic izquierdo | Mantener el mismo hilo incluso al rozar suelo o pasar sobre la cornisa. Si queda bloqueado, busca otro anclaje mientras mantengas el clic. Suelta para liberarte |
| Clic derecho | Apuntar. Puedes disparar con el izquierdo sin soltar el derecho |
| B o rueda | Alternar lados para el siguiente anclaje. Mueve la cámara para cancelar la selección |
| Q | Acercarse al punto elegido |
| Mayús | Correr, hacer parkour o recoger red. Hasta 10 m/s en los modos normales y hasta 13 m/s en Experto |
| Ctrl / X | Picado / alas de telaraña |
| E | Ir al poste marcado o soltar la pared. En suelo firme entre dos fachadas, mantén E y suelta para la catapulta. La inclinación cambia el ángulo de salida |
| F | Mantener para encadenar acrobacias. A y D giran de lado, S da un mortal atrás, W o S con A o D combinan rotaciones. Con red tensa pulsa F para girar suspendido |
| V | Saludar al estar quieto |
| T | Iniciar o cancelar la contrarreloj de seis cruces |
| N | Cambiar entre noche y atardecer |
| G / R | Calle / mirador |
| H | Fotografía. Gira con ratón o flechas, usa la rueda para alejarte y W/S para cambiar el campo de visión. I oculta la guía, Intro guarda un PNG, H o Esc vuelve al juego |
| Espacio en fotografía | Reproducir o pausar la repetición. Coma y punto mueven un fotograma, L cambia entre 0,25×, 0,5× y 1×. Inicio y Fin saltan a los extremos |
| Esc / P | Pausar, ir a otro lugar o ajustar opciones |

En **Controles**, selecciona una acción y pulsa una tecla o botón. La asignación se intercambia si estaba ocupada. P, Esc y las flechas quedan reservadas. Si el navegador bloquea el puntero, usa las flechas o arrastra con el botón derecho. En móvil, lleva la palanca hasta el borde para correr, desliza para mirar y toca Mira para alternar el apuntado. Mantén Carga y pulsa Saltar para el salto alto. En el aire, Carga cambia a Picado. El teclado ofrece todas las técnicas.

**Ajustes** guarda sensibilidad, asistencia, inversión vertical, distancia e intensidad de cámara, efectos, sonido y calidad gráfica. La ralentización opcional al apuntar en el aire se desactiva en contrarreloj. El ambiente y las teclas también se guardan en el dispositivo.

## Ejecución y alcance

| Perfil | Diferencias visibles |
| --- | --- |
| Rendimiento | Malla ligera del protagonista, fachadas de menor coste, menor distancia de detalle y reflejos aproximados. Es el predeterminado en móviles y renderizado por software. |
| Equilibrada | Malla completa, iluminación de entorno filtrada, relieve del pavimento, sombras dinámicas y mayor alcance de mobiliario. |
| Alta | Suavizado y compresión de luces en una pasada adicional. Reflejos planos nocturnos de la escena cerca del asfalto. |
| Ultra | Mayor resolución interna, alcance, reflejos más detallados y mapa de sombras de 4096 píxeles por lado. |

La isla mide unos 960 × 1152 m. La reconstrucción detallada se concentra en **seis manzanas**. El resto comparte la iluminación, los materiales y varios sistemas urbanos. Los muelles y el puente son transitables. El horizonte al otro lado del río es escenografía. El límite exterior redirige al personaje y no hay natación.

Los peatones se apartan. Las colisiones de muebles y carrocerías usan volúmenes simplificados. La red puede rodear hasta dos aristas y se suelta si el recorrido deja de ser válido. La repetición conserva hasta 20 segundos de poses, redes, alas, luz, tráfico y peatones próximos. La marcha de los peatones se reconstruye de forma aproximada. No se archiva el sonido ni cada partícula. Reiniciar o cambiar de lugar borra el historial.

## Desarrollo

Con Node.js 22.12 o posterior, ejecuta los comandos desde la raíz.

```sh
npm ci
npm test
npm run build
npm start
```

La compilación genera el juego autónomo y `dist/Proyecto.zip`. El servidor entrega este archivo o enlaza al ZIP de GitHub cuando no existe la copia local. Las pruebas de navegador tienen instrucciones separadas en [el diario de pruebas](docs/revision6.md).

## Créditos

[Recursos y transformaciones](licenses/art.txt) de MakeHuman, Quaternius y Poly Haven. Three.js se distribuye bajo MIT. Anton, Barlow y Barlow Condensed utilizan SIL Open Font License. Los avisos se incluyen en `licenses/` y en el HTML. Proyecto de aficionados sin afiliación oficial. El diseño del personaje se adaptó a partir de las referencias aportadas. Los derechos de Spider-Man y sus marcas pertenecen a sus titulares.
