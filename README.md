# Spider-Man · Horizonte 5.0

Desde el mirador, deja atrás los carteles de **Sol** y **Marea** y busca el reloj de las Artes. En la costa sur, el Puente de los Vientos te deja enlazar la carrera con un salto sobre los muelles. Seis desafíos opcionales y un modo de repetición para estudiar cada giro. Proyecto de aficionados sin afiliación oficial.

![Primer balanceo entre los carteles de la avenida](docs/arco5.jpg)

[Descargar el proyecto](https://github.com/edies76/pruebascodex/archive/refs/heads/main.zip) · [Ver partida en vídeo](https://raw.githubusercontent.com/edies76/pruebascodex/main/docs/horizonte5.mp4) · [Pruebas y rendimiento](docs/revision5.md)

Descomprime el ZIP y abre **`dist/index.html`** en un navegador con WebGL 2. Puedes copiar ese único HTML para jugar sin conexión. El `index.html` de la raíz es la plantilla. Si tu navegador restringe los archivos locales, ejecuta `npm start` con Node.js desde el proyecto y abre http://localhost:3000/.

## Cinco minutos en el aire

1. Desde el mirador, pulsa **Espacio**. Mantén el clic izquierdo cuando empieces a caer. Inclínate con W y corrige la deriva con A y D. La barra azul indica tensión. La cuerda floja deja que sigas en caída libre.
2. Al subir, suelta el clic para salir con la velocidad de la trayectoria. Prueba después **Espacio con la red tensa**. Mantén S si quieres ganar altura. El impulso es mayor al acertar con la ventana de salida.
3. Gana velocidad en picado con Ctrl, suéltalo y mantén **X** para planear. Apunta hacia abajo para acelerar a costa de altura. Una nueva red interrumpe el planeo. Enganchar la cuerda en un picado convierte parte de la caída en velocidad tangencial.
4. Vuelve con R. Mantén el botón derecho y mira hacia la izquierda y abajo. Cuando veas *Azotea*, pulsa Q. Para un rebote, salta justo antes o después de llegar. Sobre una fachada, mantén Mayús y W para correr y sigue hasta la esquina.
5. Pulsa P y elige **Circuito de parkour** junto al parque. Corre con W y Mayús. Mantén C unos metros antes de la barrera amarilla para pasar por debajo. Desde el menú de pausa también puedes visitar el Distrito de las Artes y entrar al **Café Pórtico**.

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

En **Ajustes → Anclaje** el modo guiado acorta la cuerda al prever una caída cerca del suelo. Asistido elige el punto según la dirección y conserva el control manual de la longitud. Manual utiliza el centro de la retícula. Mantener el botón derecho permite apuntar con cualquier nivel de asistencia.

| Reloj de las Artes | Parque del Este |
| --- | --- |
| ![Reloj](docs/reloj5.jpg) | ![Parque](docs/parque5.jpg) |
| Café Pórtico | Puente de los Vientos |
| ![Ebanistería y barra del café](docs/portico5.jpg) | ![Costa](docs/puente5.jpg) |

## Controles predeterminados

| Entrada | Acción |
| --- | --- |
| WASD | Moverse, dirigir el vuelo o trepar |
| Ratón o flechas | Girar la cámara |
| Espacio | Saltar al pulsar, impulsarse desde la red o rebotar al final de un tirón |
| C | Agacharse o deslizarse en carrera. Mantén C y pulsa Espacio para un salto cargado |
| Clic izquierdo | Sujetar la telaraña. Suelta y vuelve a pulsar para cambiar de hilo |
| Clic derecho | Apuntar. Puedes disparar con el izquierdo sin soltar el derecho |
| B o rueda | Alternar lados para el siguiente anclaje. Mueve la cámara para cancelar la selección |
| Q | Acercarse al punto elegido |
| Mayús | Correr, hacer parkour o recoger hasta 10 m de red por segundo |
| Ctrl / X | Picado / alas de telaraña |
| E | Ir al poste marcado o soltar la pared. En suelo firme entre dos fachadas, mantén E y suelta para la catapulta. La inclinación cambia el ángulo de salida |
| F | Mantener para encadenar acrobacias. A y D giran de lado, S da un mortal atrás, W o S con A o D combinan rotaciones. Con red tensa pulsa F para girar suspendido |
| V | Saludar al estar quieto |
| T | Iniciar o cancelar la contrarreloj de seis cruces |
| G / R | Calle / mirador |
| H | Fotografía. Gira con ratón o flechas, usa la rueda para alejarte y W/S para cambiar el campo de visión. I oculta la guía, Intro guarda un PNG, H o Esc vuelve al juego |
| Espacio en fotografía | Reproducir o pausar la repetición. Coma y punto mueven un fotograma, L cambia entre 0,25×, 0,5× y 1×. Inicio y Fin saltan a los extremos |
| Esc / P | Pausar, ir a otro lugar o ajustar opciones |

En **Controles**, selecciona una acción y pulsa una tecla o botón. La asignación se intercambia si estaba ocupada. P, Esc y las flechas quedan reservadas. Si el navegador bloquea el puntero, usa las flechas o arrastra con el botón derecho. En móvil, lleva la palanca hasta el borde para correr, desliza para mirar y toca Mira para alternar el apuntado. Mantén Carga y pulsa Saltar para el salto alto. En el aire, Carga cambia a Picado. El teclado ofrece todas las técnicas.

**Ajustes** guarda sensibilidad, asistencia, inversión vertical, distancia e intensidad de cámara, efectos, sonido y calidad gráfica. La ralentización opcional al apuntar en el aire se desactiva en contrarreloj. Se conservan los controles personalizados compatibles y el récord de la avenida de 4.0.

## Ejecución y alcance

Rendimiento simplifica la iluminación, el asfalto, el follaje y los reflejos. Equilibrada añade materiales detallados y sombras dinámicas. Alta procesa la escena en un búfer intermedio con suavizado y compresión de altas luces. Ultra aumenta la resolución, el muestreo y las sombras. El perfil inicial en móviles y renderizado por software es Rendimiento.

La zona jugable mide unos 960 × 1152 m. Los muelles y el puente son transitables. En el agua no hay natación. El límite exterior redirige al personaje. El horizonte al otro lado del río es escenografía. Los peatones se apartan y no bloquean al jugador. Los obstáculos principales tienen volúmenes físicos. Los adornos pequeños, algunos muebles y las carrocerías no siguen cada triángulo. La red puede rodear una esquina vertical y cortarse si aparece otra obstrucción. El audio se sintetiza en el navegador. El ambiente de esta versión es un atardecer fijo. La repetición conserva hasta 20 segundos del personaje, los puntos de red y las alas. La cámara se mueve alrededor del héroe. El tráfico y los peatones quedan congelados al entrar en fotografía. Cambiar de ubicación o reiniciar vacía el historial.

## Desarrollo

Con Node.js 22.12 o posterior, ejecuta los comandos desde la raíz.

```sh
npm ci
npm test
npm run build
npm start
```

La compilación genera el juego autónomo y `dist/Proyecto.zip`. El servidor entrega este archivo o enlaza al ZIP de GitHub cuando no existe la copia local. Las pruebas de navegador tienen instrucciones separadas en [el diario de pruebas](docs/revision5.md).

## Créditos

[Recursos y transformaciones](licenses/art.txt) de MakeHuman, Quaternius y Poly Haven. Three.js se distribuye bajo MIT. Anton, Barlow y Barlow Condensed utilizan SIL Open Font License. Los avisos se incluyen en `licenses/` y en el HTML. El diseño del personaje se adaptó a partir de las referencias aportadas. Los derechos de Spider-Man y sus marcas pertenecen a sus titulares.
