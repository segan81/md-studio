# Sprint 05 — Navegación de documentos con TOC y Sidebar

<!-- MARK: SPRINT-05-START -->

> **Estado:** Implementado; validación visual manual pendiente
> **Rama:** `feature/sprint-05-toc-sidebar`
> **Producto:** MD Studio — Chrome Extension
> **Objetivo:** Facilitar la lectura de documentos largos con una tabla de contenido
> accesible que navegue a los encabezados del documento.

---

## Alcance

- Extender `@md-studio/md-engine` para devolver HTML y metadatos de encabezados
  en una sola pasada, preservando la firma y sanitización de `render()`.
- Soportar encabezados H1–H6 y generar IDs deterministas y únicos para anclajes.
- Extraer texto legible de encabezados con enlaces, énfasis, código inline e
  imágenes con texto alternativo.
- Mostrar la TOC en un sidebar en pantallas amplias y como sección plegable en
  pantallas estrechas.
- Permitir navegar con enlaces a los encabezados dentro del shadow root del Viewer.
- Mantener los temas Claro, Oscuro y Sistema, así como la sanitización existente.

## Fuera de alcance

- Búsqueda en el documento.
- Indicador del encabezado activo o scrollspy.
- Modificar el contenido o la sintaxis Markdown.
- TOC persistente para documentos sin encabezados.

## Definition of Done

| Criterio | Estado |
|---|:---:|
| `render()` conserva firma y sanitización; añade IDs de navegación a encabezados | ✅ |
| `renderDocument()` devuelve HTML y metadatos H1–H6 | ✅ |
| IDs deterministas y únicos para encabezados con texto | ✅ |
| Nombres visibles legibles para encabezados con formato Markdown | ✅ |
| No se muestra una TOC vacía | ✅ |
| Sidebar amplio y TOC plegable en pantalla estrecha | ✅ |
| Los enlaces desplazan al encabezado correspondiente en el Viewer | ✅ |
| Temas y sanitización existentes se conservan | ✅ |
| Pruebas del motor, build y typecheck pasan | ✅ |
| Validación visual manual en Chromium | ⏳ |

## Implementación y validación

- El motor Markdown incorpora `renderDocument()` para entregar HTML y
  metadatos de encabezados; `render()` conserva su API y sanitización.
- El Viewer presenta la TOC como sidebar o sección plegable y navega a los
  encabezados dentro de su shadow root.
- Las 10 pruebas del motor, el build de la extensión, el typecheck y
  `git diff --check` finalizaron correctamente.
- La validación manual en Chrome sigue pendiente: no se confirmó la carga de
  `apps/chrome-extension/dist` como extensión desempaquetada y el Viewer se
  observó en blanco durante la prueba.

## Documentación de arquitectura

- [Markdown Engine](../architecture/md-engine.md): API, generación de IDs,
  extracción de títulos y compatibilidad.
- [Viewer](../architecture/viewer.md): flujo de datos, navegación, layout y
  accesibilidad.

<!-- MARK: SPRINT-05-END -->
