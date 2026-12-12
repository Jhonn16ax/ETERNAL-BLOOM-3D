# ETERNAL BLOOM 3D — JHONN.DEV

Experiencia web interactiva de una flor 3D creada con HTML, CSS, JavaScript y Three.js.

## Características
- Flor 3D generada mediante geometría procedural (no es un video ni una imagen fija).
- Animación de apertura de pétalos.
- Cuatro paletas de color.
- Partículas ambientales y luces dinámicas.
- Interacción con mouse y pantalla táctil.
- Diseño adaptable a escritorio y móvil.

## Cómo ejecutar en Windows 11

### Opción recomendada: Visual Studio Code + Live Server
1. Instala Visual Studio Code.
2. Descomprime la carpeta del proyecto.
3. Abre Visual Studio Code y selecciona **File > Open Folder**.
4. Selecciona la carpeta del proyecto.
5. Instala la extensión **Live Server**.
6. Haz clic derecho sobre `index.html` y selecciona **Open with Live Server**.
7. Se abrirá el proyecto en el navegador.

También puedes usar cualquier servidor local estático. No abras el archivo con doble clic: los módulos de JavaScript necesitan un servidor local.

## Tecnología
- HTML5
- CSS3
- JavaScript ES Modules
- Three.js 0.160.0 desde jsDelivr CDN

Se necesita conexión a internet para cargar Three.js y las fuentes web.

## Personalización rápida
- Colores: busca el objeto `palettes` en `main.js`.
- Texto y marca: edita `index.html`.
- Tipografía, tamaños y colores de interfaz: edita `styles.css`.
- Velocidad de apertura: cambia `bloomDuration` en `main.js`.

## Antes de vender
1. Prueba la experiencia en Chrome y en un celular real.
2. Incluye una licencia clara que explique cuántos proyectos finales puede crear el comprador y si puede modificar el código.
3. No vendas este mismo paquete como si fuera exclusivo para cada comprador si también lo vendes a otras personas.
4. Explica que Three.js y las fuentes se cargan desde servicios externos y requieren internet en esta versión.
5. Añade tu canal de soporte y una versión del producto antes de publicarlo.

## Licencia de este paquete
Consulta `LICENCIA-DE-USO.md`, que contiene una plantilla inicial de condiciones para compradores. Revísala y adáptala antes de vender. Las bibliotecas y recursos externos mantienen sus licencias originales.