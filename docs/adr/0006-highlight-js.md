# ADR-0006 — Resaltado de bloques de código con Highlight.js

- **Estado:** Aprobado
- **Fecha:** 2026-11-29
- **Decisión:** Integrar Highlight.js internamente en `@md-studio/md-engine` para resaltar bloques cercados con lenguajes reconocidos.
- **Sprint:** Sprint 03 — Resaltado de sintaxis

---

## Contexto

Sprint 03 añadió coloración de sintaxis al Viewer. La decisión debía conservar el desacoplamiento entre la extensión y el parser, usar el lenguaje declarado en el bloque Markdown y mantener seguro el fallback para lenguajes que el motor no reconoce.

## Decisión

`@md-studio/md-engine` importa `highlight.js/lib/common` y lo invoca desde el callback `highlight` de `markdown-it`. El resaltado se aplica a bloques cercados con un identificador de lenguaje disponible. La extensión no importa Highlight.js directamente.

Si el bloque no especifica un lenguaje o este no está disponible, el callback devuelve el valor de fallback de `markdown-it`; el contenido queda escapado como texto y no se aplica detección automática. La sanitización predeterminada con DOMPurify continúa envolviendo la salida completa del parser.

El Viewer define colores para las clases de token usadas por Highlight.js en el tema oscuro.

## Límites

- Solo se resaltan bloques de código cercados; no hay resaltado inline.
- No se detecta automáticamente el lenguaje.
- Los lenguajes fuera del conjunto `common` se muestran sin resaltado.
- No se registró una comparación de rendimiento o de tamaño de bundle contra otros resaltadores; no se afirma una ventaja comparativa.

## Consecuencias

- Highlight.js permanece como detalle interno del motor y no amplía la API pública `MarkdownEngine.render()`.
- Un cambio de resaltador puede mantenerse detrás de la misma API.
- La hoja de estilos del Viewer depende de las clases de token que produce Highlight.js.
- Las pruebas cubren TypeScript resaltado y fallback escapado para un lenguaje desconocido.

## Validación registrada

Al cierre del Sprint 03 pasaron siete pruebas del motor, el typecheck de la extensión y el build de workspace. La validación manual en Chrome mostró coloración de palabras clave y cadenas.

## ADR relacionados

- ADR-0004 — Motor Markdown independiente.
- ADR-0005 — Selección del parser Markdown.

<!-- MARK: ADR-0006-END -->