# Sprint 06 — Búsqueda y navegación integrada

<!-- MARK: SPRINT-06-START -->

> **Estado:** Cerrado; validación final pendiente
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
  archivo (incluida la extensión) en la cabecera y pestañas Archivo, Revisar y
  Acerca de.
- Permitir contraer y expandir el área de comandos de la cinta.
- Contraer o expandir los comandos al hacer doble clic en el nombre de la pestaña.
- Ofrecer el selector de tema junto al nombre de MD Studio en la cabecera.
- Presentar en Propiedades el nombre, tamaño, cantidad de caracteres y palabras.
- Abrir archivos desde el comando con icono en Archivo y mostrar el índice
  desde el comando de Acerca de.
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
| Pestañas Archivo y Acerca de para abrir documento y mostrar índice | ✅ |
| Herramientas Buscar y Propiedades en la pestaña Revisar | ✅ |
| Contraer y expandir la cinta con indicadores accesibles | ✅ |
| Alternar la cinta con doble clic sobre el nombre de una pestaña | ✅ |
| Propiedades con nombre, tamaño, caracteres y palabras | ✅ |
| Selector de tema junto a MD Studio y colores de cinta por tema | ✅ |
| Botón hamburguesa oculta/muestra la TOC del panel izquierdo | ✅ |
| Diseño responsive y selector de los tres temas | ✅ |
| Verificación de accesibilidad por teclado | ⏳ |
| Barra y búsqueda disponibles si el documento no tiene encabezados | ✅ |
| Pruebas del motor, build y typecheck pasan | ✅ |
| Pruebas automatizadas específicas del buscador | ⏳ |
| Validación manual en Chrome en escritorio y móvil | ⏳ |

## Avance

- Implementados el buscador, resaltado, contador, navegación circular y limpieza
  al cambiar de documento.
- Creada una cinta superior con el nombre del documento en su cabecera y la
  pestaña Revisar, con comandos de búsqueda y propiedades. Añadidas las
  pestañas Archivo y Acerca de para abrir archivos y mostrar el índice.
- El comando Buscar abre la búsqueda existente; Propiedades muestra el nombre,
  tamaño, caracteres y palabras, sin repetir la ubicación del documento.
- La cinta se puede contraer o expandir; la TOC permanece en el panel izquierdo
  con su botón hamburguesa. El selector de tema se encuentra junto al nombre de
  la aplicación y los colores de la cinta se adaptan al tema activo.
- Verificado en vista previa: coincidencias normales y con formato Markdown,
  cero resultados, Escape, navegación circular, cambio de documento, TOC
  plegable, cinta contraíble, navegación de pestañas, acciones Archivo y Acerca
  de, título con nombre de archivo, doble clic para alternar la cinta, diseño
  responsive y colores según el tema; también se revisaron documentos sin
  encabezados.
- Build y typecheck de la extensión finalizaron correctamente; las 10 pruebas
  existentes del motor Markdown pasan.
- El desarrollo y la validación en vista previa están completos. La validación
  manual final en la extensión instalada de Chrome y las pruebas automatizadas
  específicas del buscador siguen pendientes.

## Cierre y pendientes trasladados

Se cierra el alcance de implementación del Sprint 06. No se declaran completos
los criterios de validación aún pendientes; se trasladan como trabajo de
estabilización del Viewer:

- Añadir pruebas automatizadas específicas para búsqueda, navegación y limpieza
  de resultados.
- Verificar accesibilidad mediante teclado y lector de pantalla.
- Completar la prueba manual con la extensión instalada en Chrome, en escritorio
  y móvil.

La estabilización continúa en el [Sprint 07](./sprint-07.md).

En el Sprint 07 ya se añadieron pruebas automatizadas del buscador y
navegación por teclado en la cinta. La validación manual en Chrome, escritorio
y móvil, y con lector de pantalla continúa pendiente.

## Validación

La estimación inicial fue de 6–8 días de desarrollo y pruebas. Quedan por
completar los pendientes indicados en el cierre.

## Documentación de arquitectura

- [Viewer](../architecture/viewer.md): panel, búsqueda y estados de navegación.
- [Product Backlog](./backlog.md): prioridad y trazabilidad del trabajo.

<!-- MARK: SPRINT-06-END -->
