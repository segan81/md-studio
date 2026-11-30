# Sprint 06 — Búsqueda y navegación integrada

<!-- MARK: SPRINT-06-START -->

> **Estado:** En desarrollo
> **Rama:** `feature/sprint-06-document-search`
> **Producto:** MD Studio — Chrome Extension
> **Objetivo:** Facilitar la localización de contenido y consolidar las acciones
> y metadatos del documento en una barra superior del Viewer.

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
- Mostrar una cinta de herramientas inspirada en Office web: nombre del
  documento en la cabecera, una pestaña Revisar y controles para búsqueda y
  propiedades.
- Permitir contraer y expandir el área de comandos de la cinta.
- Presentar en Propiedades el nombre, tamaño, cantidad de caracteres y palabras.
- Distinguir el tamaño exacto de archivos locales del tamaño estimado del texto
  Markdown extraído desde una pestaña.
- Mantener la TOC en el panel izquierdo y añadir un botón hamburguesa accesible
  para mostrar u ocultar su lista sin ocultar la barra superior.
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
| Cinta con cabecera del documento y pestaña Revisar | ✅ |
| Herramientas Buscar y Propiedades en la pestaña Revisar | ✅ |
| Contraer y expandir la cinta con indicadores accesibles | ✅ |
| Propiedades con nombre, tamaño, caracteres y palabras | ✅ |
| Botón hamburguesa oculta/muestra la TOC del panel izquierdo | ✅ |
| Diseño responsive, tres temas y controles accesibles por teclado | ⏳ |
| Barra y búsqueda disponibles si el documento no tiene encabezados | ✅ |
| Pruebas del motor, build y typecheck pasan | ✅ |
| Pruebas automatizadas específicas del buscador | ⏳ |
| Validación manual en Chrome en escritorio y móvil | ⏳ |

## Avance

- Implementados el buscador, resaltado, contador, navegación circular y limpieza
  al cambiar de documento.
- Creada una cinta superior con el nombre del documento en su cabecera y la
  pestaña Revisar, con comandos de búsqueda y propiedades.
- El comando Buscar abre la búsqueda existente; Propiedades muestra el nombre,
  tamaño, caracteres y palabras del texto renderizado.
- La cinta se puede contraer o expandir; la TOC permanece en el panel izquierdo
  con su botón hamburguesa.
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
