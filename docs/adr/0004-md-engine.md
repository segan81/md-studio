# ADR-0004 — Motor Markdown independiente

- **Estado:** Aprobado
- **Fecha:** 2026-08-07
- **Decisión:** Mantener `@md-studio/md-engine` como paquete separado de la extensión.

---

## Contexto y decisión

MD Studio comenzó como una extensión Chromium, con la expectativa de reutilizar el procesamiento Markdown en otros clientes. Por ello, la API del motor vive en `packages/md-engine` y la extensión la consume mediante `@md-studio/md-engine`; el motor no importa Lit ni APIs de Chrome.

## Estado de implementación revisado (2026-11-29)

El paquete expone `MarkdownEngine` desde `packages/md-engine/src/index.ts`. La implementación actual mantiene `markdown-it`, Highlight.js y DOMPurify detrás de esa API. El Viewer consume el motor y no importa el parser directamente.

La separación de paquete está implementada. No se han implementado todavía una arquitectura AST, capas independientes `parser/` y `renderer/`, ni un sistema de plugins; esas ideas siguen siendo posibilidades futuras, no componentes existentes.

## Consecuencias

- La extensión puede evolucionar la interfaz sin acoplar el motor a Lit o a Chrome.
- El motor se compila y prueba como paquete de workspace.
- El runtime actual de sanitización usa DOMPurify y requiere un entorno DOM. Las pruebas de Node proporcionan JSDOM; un futuro uso server-side o sin DOM requerirá una decisión de runtime específica.
- La API pública debe crecer solo cuando un caso real del producto lo requiera.

## ADR relacionados

- ADR-0001 — Arquitectura monorepo.
- ADR-0002 — Selección de Lit.
- ADR-0003 — Manifest Version 3.
- ADR-0005 — Selección del parser Markdown.