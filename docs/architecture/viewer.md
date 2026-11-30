# Viewer — navegación del documento

<!-- MARK: VIEWER-ARCHITECTURE -->

## Responsabilidad

El Viewer carga el Markdown de ejemplo, un archivo local o un documento temporal
proporcionado por la extensión. Renderiza el contenido usando
`MarkdownEngine.renderDocument()` y presenta los encabezados devueltos en una
tabla de contenido (TOC).

## Flujo de datos

```text
Markdown source
      │
      ▼
MarkdownEngine.renderDocument()
      ├── sanitized html ────────────────► article
      └── headings ─────────────────────► TOC
```

La fuente de verdad de la TOC es `RenderedDocument.headings`. El Viewer no vuelve
a analizar el Markdown ni infiere encabezados inspeccionando el HTML.

## Diseño y navegación

- En viewports amplios, el panel de navegación se muestra como un sidebar junto
  al artículo; contiene la barra del Viewer, búsqueda y TOC.
- La barra conserva la ubicación del documento y el menú de acciones, pero vive
  dentro del panel lateral para evitar superponerse al artículo.
- Un botón hamburguesa muestra u oculta la lista de contenidos sin ocultar la
  barra ni la búsqueda.
- En viewports estrechos, el panel se adapta encima del artículo y la lista de
  contenidos se puede plegar.
- Cada enlace de TOC identifica el encabezado por su `id` y desplaza el artículo
  hasta ese elemento. La navegación funciona dentro del shadow root del componente.
- El nivel H1–H6 se conserva en cada elemento y se refleja visualmente mediante
  indentación.
- Si el documento no tiene encabezados con texto, no se muestra una lista TOC
  vacía; la barra y la búsqueda siguen disponibles.
- Los colores usan las variables del tema activo y los enlaces mantienen estados
  visibles de foco para teclado.

La búsqueda se limita al documento abierto, no distingue mayúsculas, trata las
secuencias de espacios como un separador y resalta las coincidencias para
recorrerlas desde el panel. Al cambiar el documento se limpia la consulta y su
estado. La vista de navegación se recalcula junto con el contenido mostrado.

## Accesibilidad

- La navegación usa un elemento `nav` con nombre accesible y enlaces nativos.
- El control hamburguesa expone su estado con `aria-expanded` y puede activarse
  con teclado.
- El campo de búsqueda, los controles de resultado y el estado de coincidencias
  tienen nombres accesibles.
- El texto visible de cada enlace proviene de los metadatos textuales del motor.
- Los estados de foco y el contraste se heredan de los tokens del tema del Viewer.

## Alcance del Sprint 05

Implementar el contrato de metadatos de encabezados del motor y la navegación
TOC/sidebar del Viewer, conservando el renderizado actual y los tres modos de
tema. No se incluyen búsqueda, sincronización del encabezado activo ni cambios
al formato Markdown.

## Alcance del Sprint 06

Añadir búsqueda literal, sin distinción de mayúsculas, en el texto renderizado
del documento abierto; resaltar coincidencias y permitir navegar entre ellas.
Integrar la barra de ubicación y acciones del Viewer dentro del panel lateral,
y permitir plegar o desplegar la TOC con un botón hamburguesa. La barra y la
búsqueda permanecen visibles cuando la lista TOC está oculta. No se incluyen
búsqueda entre documentos, expresiones regulares ni reemplazo de texto.

<!-- MARK: VIEWER-ARCHITECTURE-END -->