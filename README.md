# ETERNAL BLOOM — JHONN.DEV

Experiencia web 3D interactiva para mostrar una escena cinematográfica de un girasol dorado en un jardín mágico.

## Características

- Girasol protagonista con 90 pétalos curvos en tres capas.
- Disco central oscuro con 520 semillas distribuidas en espiral.
- Tallo orgánico y hojas esculpidas con nervaduras.
- Jardín con césped procedural, mini girasoles, partículas doradas y anillos de luz.
- Tres mariposas 3D con alas animadas que vuelan alrededor del girasol y responden al clic.
- Movimiento de cámara sutil, rotación de la flor y efecto de brillo cinematográfico.
- Cuatro paletas de color: dorado, rosa, violeta y azul hielo.
- Sobre de bienvenida con personalización opcional del nombre.
- Diseño adaptable a computadora y celular.

## Cómo ejecutar en Windows 11

1. Descomprime la carpeta del proyecto.
2. Abre la carpeta en Visual Studio Code.
3. Instala la extensión **Live Server**.
4. Haz clic derecho sobre `index.html` y elige **Open with Live Server**.
5. Mantén conexión a internet para cargar Three.js, sus módulos de postprocesamiento y las fuentes web.

No abras `index.html` directamente con doble clic: los módulos JavaScript necesitan un servidor local.

## Tecnología

- HTML5 y CSS3
- JavaScript ES Modules
- Three.js 0.160.0
- EffectComposer, RenderPass y UnrealBloomPass
- Geometría procedural, instancias 3D y WebGL

## Personalización

- Colores de las flores: objeto `palettes` en `main.js`.
- Número y forma de pétalos: función `buildFlower`.
- Mensajes de estrellas: atributos `data-message` en `index.html`.
- Tipografía, colores y composición: `styles.css`.

## Antes de vender

1. Prueba en varios navegadores y en un celular real.
2. Explica que Three.js, sus módulos y las fuentes web se cargan desde servicios externos y requieren internet.
3. Revisa la licencia de uso antes de ofrecer el paquete comercialmente.

## Licencia

Consulta `LICENCIA-DE-USO.md`. Es una plantilla inicial que debe revisarse y adaptarse antes de ofrecer el producto comercialmente. Las bibliotecas y recursos externos mantienen sus licencias originales.
