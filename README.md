# Spider-Man · Horizonte 4.0

Salta desde el mirador y cruza la ciudad a tu ritmo. Hay una contrarreloj opcional, tres vestíbulos y una cafetería abierta junto a la avenida. Proyecto de aficionados sin afiliación oficial.

![Planeo desde el mirador](docs/planeo.jpg)

[Descargar el proyecto](https://github.com/edies76/pruebascodex/archive/refs/heads/main.zip) · [Ver partida en vídeo](https://raw.githubusercontent.com/edies76/pruebascodex/main/docs/recorrido.mp4) · [Pruebas y rendimiento](docs/pruebas.md)

Descomprime el ZIP y abre **`dist/index.html`** en un navegador con WebGL 2. Puedes copiar ese único HTML para jugar sin conexión. El `index.html` de la raíz es la plantilla. Si tu navegador restringe los archivos locales, ejecuta `npm start` con Node.js desde el proyecto y abre http://localhost:3000/.

## Cinco minutos en el aire

1. Desde el mirador, pulsa **Espacio**. Mantén el clic izquierdo cuando empieces a caer. Inclínate con W y corrige la deriva con A y D. La barra azul indica tensión. La cuerda floja deja que sigas en caída libre.
2. Al subir, suelta el clic para salir con la velocidad de la trayectoria. Prueba después **Espacio con la red tensa**. Mantén S si quieres ganar altura. El impulso es mayor al acertar con la ventana de salida.
3. Gana velocidad en picado con Ctrl, suéltalo y mantén **X** para planear. Apunta hacia abajo para acelerar a costa de altura. Una nueva red interrumpe el planeo. Enganchar la cuerda en un picado convierte parte de la caída en velocidad tangencial.
4. Vuelve con R. Mantén el botón derecho y mira hacia la izquierda y abajo. Cuando veas *Azotea*, pulsa Q. Para un rebote, salta justo antes o después de llegar. Sobre una fachada, mantén Mayús y W para correr y sigue hasta la esquina.
5. Pulsa P para ir al **Parque del Este**. Corre con W y Mayús. Mantén C unos metros antes de la barrera amarilla para pasar por debajo. Desde el menú de pausa también puedes visitar el Distrito de las Artes y entrar al **Café Pórtico**.

| En tensión | Carrera de pared |
| --- | --- |
| ![Balanceo](docs/avenida.jpg) | ![Fachada](docs/pared.jpg) |
| Avenida | Café Pórtico |
| ![Calle](docs/calle.jpg) | ![Interior del café](docs/cafe.jpg) |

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
| F | Mortal. A, D y S modifican el giro |
| V | Saludar al estar quieto |
| T | Iniciar o cancelar la contrarreloj de seis cruces |
| G / R | Calle / mirador |
| H | Fotografía. Gira con ratón o flechas, usa la rueda para alejarte y W/S para cambiar el campo de visión. I oculta la guía, Intro guarda un PNG, H o Esc vuelve al juego |
| Esc / P | Pausar, ir a otro lugar o ajustar opciones |

En **Controles**, selecciona una acción y pulsa una tecla o botón. La asignación se intercambia si estaba ocupada. P, Esc y las flechas quedan reservadas. Si el navegador bloquea el puntero, usa las flechas o arrastra con el botón derecho. En móvil, lleva la palanca hasta el borde para correr, desliza para mirar y toca Mira para alternar el apuntado. Mantén Carga y pulsa Saltar para el salto alto. En el aire, Carga cambia a Picado. El teclado ofrece todas las técnicas.

**Ajustes** guarda sensibilidad, asistencia, inversión vertical, distancia e intensidad de cámara, efectos, sonido y calidad gráfica. La ralentización opcional al apuntar en el aire se desactiva en contrarreloj. Se conservan los controles personalizados compatibles y los récords de 4.0 tienen su propia clasificación local.

## Ejecución y alcance

Rendimiento simplifica la iluminación, el asfalto, el follaje y los reflejos. Equilibrada añade materiales detallados y sombras dinámicas. Alta procesa la escena en un búfer intermedio con suavizado y compresión de altas luces. Ultra aumenta la resolución, el muestreo y las sombras. El perfil inicial en móviles y renderizado por software es Rendimiento.

La zona jugable mide unos 960 × 1152 m. El borde costero redirige al personaje. El horizonte al otro lado del río es escenografía. Los peatones se apartan y no bloquean al jugador. Los obstáculos principales tienen volúmenes físicos. Los adornos pequeños, algunos muebles y las carrocerías no siguen cada triángulo. La red puede rodear una esquina vertical y cortarse si aparece otra obstrucción. El audio se sintetiza en el navegador. No hay repetición automática.

## Desarrollo

Con Node.js 22.12 o posterior, ejecuta los comandos desde la raíz.

```sh
npm ci
npm test
npm run build
npm start
```

La compilación genera el juego autónomo y `dist/Proyecto.zip`. El servidor entrega este archivo o enlaza al ZIP de GitHub cuando no existe la copia local. Las pruebas de navegador tienen instrucciones separadas en [el diario de pruebas](docs/pruebas.md).

## Créditos

[Recursos y transformaciones](licenses/art.txt) de MakeHuman, Quaternius y Poly Haven. Three.js se distribuye bajo MIT. Anton, Barlow y Barlow Condensed utilizan SIL Open Font License. Los avisos se incluyen en `licenses/` y en el HTML. El diseño del personaje se adaptó a partir de las referencias aportadas. Los derechos de Spider-Man y sus marcas pertenecen a sus titulares.
