# ADR-0005 — Selección del parser Markdown

- **Estado:** Aprobado
- **Fecha:** 2026-08-17
- **Decisión:** Adoptar `markdown-it` como parser interno de `@md-studio/md-engine`.
- **Sprint de decisión:** Sprint 02

---

## Contexto

El Sprint 02 necesitaba convertir Markdown a HTML desde un paquete independiente, con una API pequeña y sin acoplar el Viewer a una biblioteca concreta.

## Decisión

Se adopta `markdown-it`, encapsulado en `packages/md-engine/src/index.ts`. El consumidor usa `MarkdownEngine.render()`; el Viewer no importa `markdown-it` directamente. La selección prioriza una conversión directa, configuración explícita y extensibilidad suficiente para el alcance inicial; no se documentaron benchmarks comparativos entre alternativas.

## Alternativas consideradas

- **marked:** podía cubrir la conversión directa. También habría requerido una decisión explícita de sanitización; esa necesidad no distingue por sí sola a `markdown-it`.
- **remark / unified:** ofrece un pipeline de transformaciones y AST más amplio que el necesario para el primer flujo del producto.

La elección puede revisarse si los requisitos de compatibilidad, transformación o rendimiento cambian.

## Seguridad y comportamiento implementado

El motor mantiene `html: false` en `markdown-it`, por lo que no interpreta HTML embebido como marcado activo. Por defecto, pasa el HTML generado a DOMPurify antes de devolverlo. La opción `sanitize: false` omite esa capa y solo debe usarse cuando quien llama controla el contenido y acepta esa responsabilidad.

La suite confirma el escape de HTML potencialmente peligroso y que no se produce un enlace `javascript:`. El Viewer usa el resultado sanitizado antes de insertarlo mediante Lit.

DOMPurify depende de un entorno DOM. La extensión proporciona ese entorno en Chromium y las pruebas de Node inicializan JSDOM. El uso del motor en un runtime server-side sin DOM no está cubierto por esta decisión.

## Evolución posterior

La decisión original seleccionó únicamente el parser; Highlight.js no formaba parte de su alcance. En Sprint 03 se añadió `highlight.js/lib/common` detrás de la misma API para bloques cercados con lenguajes reconocidos; esa decisión se registra en [ADR-0006](0006-highlight-js.md). Los lenguajes desconocidos permanecen escapados como texto; no se añadió autodetección.

## Consecuencias

- La implementación del parser sigue siendo un detalle interno del paquete.
- DOMPurify permanece como capa separada del parser; el parser por sí solo no sanitiza.
- Las futuras capacidades deben conservar la API pequeña y sumar pruebas de seguridad y comportamiento.

## Validación registrada

En el cierre de Sprint 02 se documentaron cinco pruebas del motor, el typecheck de la extensión, el build de workspace y la validación manual en Chrome. La suite actual contiene además los casos agregados en Sprint 03 para resaltado y fallback de lenguaje desconocido.

<!-- MARK: ADR-0005-END -->