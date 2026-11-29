# Sprint 03 — Resaltado de sintaxis

<!-- MARK: SPRINT-03-START -->

> **Estado:** Completado
> **Versión objetivo:** 0.3.0
> **Rama:** `feature/sprint-03-highlight-js`
> **Producto:** MD Studio — Chrome Extension
> **Objetivo:** Resaltar bloques de código Markdown con Highlight.js

---

## Decisión técnica

La integración de Highlight.js queda registrada en [ADR-0006 — Resaltado de bloques de código](../adr/0006-highlight-js.md).

## Objetivo

Ampliar la experiencia de lectura del Viewer resaltando sintaxis en bloques de código cercados cuando el lenguaje indicado sea compatible con Highlight.js.

## Alcance

- Integrar el paquete `highlight.js` dentro de `@md-studio/md-engine`, usando el conjunto común de lenguajes.
- Resaltar código cercado con una etiqueta de lenguaje conocida.
- Mantener escapado el contenido de bloques cuando el lenguaje no se reconoce.
- Aplicar estilos legibles al resaltado en el tema oscuro actual del Viewer.
- Mantener deshabilitado el HTML Markdown embebido y conservar la sanitización existente.

Quedan fuera de este sprint el autodetectado de lenguaje, nuevos temas seleccionables, copiar código, y resaltado en línea.

## Definition of Done

| Criterio | Estado |
|---|:---:|
| Highlight.js integrado en `md-engine` | ✅ |
| Bloques TypeScript/JavaScript resaltados | ✅ |
| Lenguaje desconocido mostrado como texto seguro | ✅ |
| Viewer aplica colores legibles al resaltado | ✅ |
| Pruebas del resaltado y fallback implementadas | ✅ |
| Typecheck y build correctos | ✅ |
| Validación manual en Chrome | ✅ |

## Base de trabajo

El Sprint 03 parte del commit publicado de Sprint 02 en `feature/sprint-02-markdown-engine`, porque `develop` todavía no incorpora esa rama. No se modifica `develop` durante esta implementación.


## Estado de implementación

- `@md-studio/md-engine` usa `highlight.js/lib/common`; reconoce y resalta bloques cercados con un lenguaje compatible.
- Si el lenguaje no está disponible, `markdown-it` conserva el bloque escapado sin aplicar resaltado ni fallar.
- El Viewer incorpora colores para tokens frecuentes en su tema oscuro.
- Las siete pruebas del motor pasan, incluido el camino de lenguaje desconocido.
- El typecheck de la extensión y `pnpm -r build` pasan.
- El bundle JavaScript del Viewer se generó en 303,5 kB (112,5 kB gzip).
- Validación manual en Chrome completada: se recargó la extensión y se observó coloreado de palabras clave y cadenas en el bloque TypeScript del Viewer.

<!-- MARK: SPRINT-03-IMPLEMENTATION-STATUS-END -->

<!-- MARK: SPRINT-03-END -->
