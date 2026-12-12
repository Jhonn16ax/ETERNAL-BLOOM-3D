# ETERNAL BLOOM — JHONN.DEV

Una experiencia web inmersiva para regalar: carta de bienvenida, jardín 3D, mariposas, mensajes secretos, galería personalizable y una sorpresa final.

## Características

- Jardín 3D creado con geometría procedural y Three.js.
- Flor central animada con apertura de pétalos y cuatro paletas de color.
- Flores secundarias, partículas luminosas, estrellas y anillos decorativos.
- Sobre de bienvenida con campo opcional para el nombre de la destinataria.
- Mariposas interactivas y estrellas que revelan mensajes.
- Tres tarjetas de recuerdos donde se pueden cargar fotografías propias.
- Música ambiental sintetizada y opcional, activada por el usuario.
- Pantalla final con una dedicatoria.
- Diseño adaptable a escritorio y celular.

## Cómo ejecutar en Windows 11

1. Descomprime la carpeta del proyecto.
2. Abre la carpeta en Visual Studio Code.
3. Instala la extensión **Live Server**.
4. Haz clic derecho sobre `index.html` y elige **Open with Live Server**.
5. Mantén conexión a internet para cargar Three.js y las fuentes web.

No abras `index.html` directamente con doble clic: los módulos JavaScript necesitan un servidor local.

## Personalización

- Mensaje principal y contenido de bienvenida: edita `index.html`.
- Colores de la flor: modifica el objeto `palettes` en `main.js`.
- Mensajes secretos: edita los atributos `data-message` de `index.html`.
- Colores, tipografía y distribución: edita `styles.css`.
- Fotos: se cargan desde los controles de la galería en la página.

Las fotos que se seleccionan en la galería se muestran localmente en la pestaña actual; no se suben a un servidor ni se guardan para otras visitas. Para entregar una versión personalizada con fotografías permanentes, agrega los archivos de imagen al proyecto y configura sus rutas.

## Tecnología

- HTML5 y CSS3
- JavaScript ES Modules
- Three.js 0.160.0 desde jsDelivr CDN
- Web Audio API para crear un ambiente sonoro opcional, sin usar una grabación musical externa

## Antes de vender

1. Prueba la experiencia en varios navegadores y en un celular real.
2. Personaliza la dedicatoria y los mensajes para cada comprador.
3. Explica que Three.js y las fuentes web se cargan desde servicios externos y requieren internet.
4. Define con claridad la licencia de uso y el soporte que ofrecerás.
5. No prometas exclusividad si el mismo paquete se vende a más compradores.

## Licencia

Consulta `LICENCIA-DE-USO.md`. Es una plantilla inicial que debe revisarse y adaptarse antes de ofrecer el producto comercialmente. Las bibliotecas y recursos externos mantienen sus licencias originales.
