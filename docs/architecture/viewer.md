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

- En viewports amplios, la TOC se muestra en un sidebar junto al artículo.
- En viewports estrechos, se presenta como un bloque `details` plegable encima
  del artículo.
- Cada enlace de TOC identifica el encabezado por su `id` y desplaza el artículo
  hasta ese elemento. La navegación funciona dentro del shadow root del componente.
- El nivel H1–H6 se conserva en cada elemento y se refleja visualmente mediante
  indentación.
- Si el documento no tiene encabezados con texto, la TOC no se renderiza.
- Los colores usan las variables del tema activo y los enlaces mantienen estados
  visibles de foco para teclado.

La vista de navegación se recalcula junto con el documento cuando se selecciona
un archivo o se cambia el contenido mostrado. El scrollspy, la búsqueda y la
edición de la estructura de encabezados quedan fuera de este alcance.

## Accesibilidad

- La navegación usa un elemento `nav` con nombre accesible y enlaces nativos.
- El resumen de la TOC plegable puede activarse con teclado.
- El texto visible de cada enlace proviene de los metadatos textuales del motor.
- Los estados de foco y el contraste se heredan de los tokens del tema del Viewer.

## Alcance del Sprint 05

Implementar el contrato de metadatos de encabezados del motor y la navegación
TOC/sidebar del Viewer, conservando el renderizado actual y los tres modos de
tema. No se incluyen búsqueda, sincronización del encabezado activo ni cambios
al formato Markdown.

<!-- MARK: VIEWER-ARCHITECTURE-END -->