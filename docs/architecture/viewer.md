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

- La cinta de herramientas aparece encima del documento. La cabecera muestra
  únicamente el nombre del archivo y su extensión.
- Las pestañas son Archivo, Revisar y Acerca de. Archivo contiene la acción para
  abrir un Markdown; Revisar expone búsqueda y propiedades; Acerca de contiene
  la acción para mostrar el índice. Los futuros comandos se
  incorporarán en nuevas pestañas.
- El selector de tema Claro/Oscuro/Sistema está junto al nombre de MD Studio. El
  fondo de la cinta usa colores coordinados con el tema seleccionado.
- La cinta se puede contraer y expandir sin perder el documento ni el estado de
  las herramientas. El doble clic sobre una pestaña la selecciona y alterna la
  visibilidad de sus comandos.
- Las pestañas de la cinta siguen el patrón de teclado de tabs horizontal:
  flechas izquierda/derecha para recorrerlas y Home/End para ir a los extremos;
  solo la pestaña seleccionada participa en el orden de tabulación.
- El panel Propiedades informa nombre, tamaño, caracteres y palabras. Los
  conteos se calculan sobre el texto renderizado, no sobre la sintaxis Markdown;
  la ubicación no se repite porque ya está representada por el nombre del archivo.
- El tamaño corresponde a los bytes originales cuando se abre un archivo local.
  Para el texto extraído de una pestaña se calcula el tamaño UTF-8 disponible y
  se presenta como estimado, no como tamaño del recurso original.
- En viewports amplios, la TOC permanece en un panel lateral izquierdo junto al
  artículo. Un botón hamburguesa muestra u oculta la lista de contenidos sin
  ocultar la barra superior.
- En viewports de hasta 900 px, la barra se adapta a varias filas y el panel con
  la TOC se dispone encima del artículo. La revisión manual en Edge a 400 × 595
  confirmó el apilado vertical y el desplazamiento de la TOC sin recorte visible;
  no sustituye una prueba en un dispositivo móvil físico.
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
recorrerlas desde la herramienta Buscar de la pestaña Revisar. Al cambiar el
documento se limpia la consulta y su estado. La vista de navegación se
recalcula junto con el contenido mostrado.

## Accesibilidad

- La navegación usa un elemento `nav` con nombre accesible y enlaces nativos.
- El control hamburguesa expone su estado con `aria-expanded` y puede activarse
  con teclado.
- La lista de pestañas expone selección y panel asociado; se navega con flechas,
  Home y End manteniendo un único tab stop.
- El campo de búsqueda, los controles de resultado y el estado de coincidencias
  tienen nombres accesibles; los cambios de resultados se anuncian con una
  región `aria-live`.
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
Mostrar una cinta superior inspirada en Office web, con el nombre del documento
en la cabecera, y pestañas Archivo, Revisar y Acerca de. Archivo permite abrir
Markdown; Revisar reúne búsqueda y propiedades; Acerca de abre el índice de la
extensión. Permitir contraer y expandir los comandos con el control de flecha o
con doble clic sobre una pestaña. Mostrar nombre, tamaño, caracteres y palabras
en Propiedades, sin repetir la ubicación; identificar tamaños estimados de
pestañas. Mantener la TOC a la izquierda con su control hamburguesa. No se
incluyen búsqueda entre documentos, expresiones regulares ni reemplazo de texto.

<!-- MARK: VIEWER-ARCHITECTURE-END -->