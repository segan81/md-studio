# Sprint 06 — Búsqueda y navegación integrada

<!-- MARK: SPRINT-06-START -->

> **Estado:** En desarrollo
> **Rama:** `feature/sprint-06-document-search`
> **Producto:** MD Studio — Chrome Extension
> **Objetivo:** Facilitar la localización de contenido y consolidar las acciones
> del Viewer en el panel de navegación del documento.

## Alcance

- Buscar texto literal dentro del documento Markdown que está abierto.
- Ignorar diferencias entre mayúsculas y minúsculas y normalizar secuencias de
  espacios al comparar.
- Mostrar el total de coincidencias, resaltarlas en el artículo y distinguir la
  coincidencia activa.
- Navegar a la coincidencia anterior o siguiente; el recorrido continúa desde
  el inicio al llegar al final y viceversa.
- Permitir limpiar la búsqueda y usar Escape para quitar consulta y resaltados.
- Limpiar la búsqueda al abrir otro documento o volver al índice de la extensión.
- Integrar la barra actual del Viewer —ubicación del documento y menú de
  acciones— dentro del panel lateral de navegación, encima de la TOC.
- Añadir un botón hamburguesa accesible para mostrar u ocultar la lista TOC sin
  ocultar la barra del Viewer ni la búsqueda.
- Adaptar el panel a escritorio y móvil y conservar los temas Claro, Oscuro y
  Sistema.
- Mantener disponibles la barra y la búsqueda aunque el documento no tenga
  encabezados; no renderizar una lista TOC vacía.

## Fuera de alcance

- Buscar en varios documentos, pestañas o carpetas.
- Expresiones regulares, búsqueda avanzada o reemplazo.
- Scrollspy o sincronización automática del encabezado activo.
- Cambios a la sintaxis Markdown o al contenido original del documento.

## Definition of Done

| Criterio | Estado |
|---|:---:|
| Búsqueda literal sin distinción de mayúsculas en el documento abierto | ✅ |
| Conteo, resaltado de coincidencias y énfasis visual de la coincidencia activa | ✅ |
| Navegación anterior/siguiente con recorrido circular | ✅ |
| Escape y control visible limpian la consulta y los resaltados | ✅ |
| Cambiar documento reinicia el estado de búsqueda | ✅ |
| Barra del Viewer integrada en el panel de navegación | ✅ |
| Botón hamburguesa oculta/muestra la TOC sin ocultar barra ni búsqueda | ✅ |
| Diseño responsive, tres temas y controles accesibles por teclado | ⏳ |
| Barra y búsqueda disponibles si el documento no tiene encabezados | ✅ |
| Pruebas del motor, build y typecheck pasan | ✅ |
| Pruebas automatizadas específicas del buscador | ⏳ |
| Validación manual en Chrome en escritorio y móvil | ⏳ |

## Avance

- Implementados el buscador, resaltado, contador, navegación circular y limpieza
  al cambiar de documento.
- Integrada la barra de ubicación y menú dentro del panel lateral; la lista TOC
  se controla con el botón hamburguesa.
- Verificado en vista previa: coincidencias normales y con formato Markdown,
  cero resultados, Escape, navegación circular, cambio de documento, TOC
  plegable, menú sin superposición y documentos sin encabezados.
- Build y typecheck de la extensión finalizaron correctamente; las 10 pruebas
  existentes del motor Markdown pasan.
- La validación manual final en la extensión Chrome y la verificación visual
  específica en móvil siguen pendientes.

## Validación

La estimación inicial es de 6–8 días de desarrollo y pruebas. Se validarán
coincidencias repetidas, consultas sin resultados, cambios de documento,
contenido Markdown con formato y navegación responsive.

## Documentación de arquitectura

- [Viewer](../architecture/viewer.md): panel, búsqueda y estados de navegación.
- [Product Backlog](./backlog.md): prioridad y trazabilidad del trabajo.

<!-- MARK: SPRINT-06-END -->
