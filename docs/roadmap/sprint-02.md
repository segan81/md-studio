# Sprint 02 — Primer flujo Markdown

<!-- MARK: SPRINT-02-START -->

> **Estado:** Completado
> **Versión objetivo:** 0.2.0  
> **Rama:** `feature/sprint-02-markdown-engine`  
> **Producto:** MD Studio — Chrome Extension  
> **Objetivo:** Primer flujo funcional de procesamiento y visualización Markdown

---

# 1. Objetivo

El objetivo del Sprint 02 es transformar el Viewer construido durante el Sprint 01 en el primer componente funcional de MD Studio.

Durante este sprint se implementará el primer flujo completo:

```text
Markdown
   ↓
@md-studio/md-engine
   ↓
HTML
   ↓
MD Studio Viewer
   ↓
Documento renderizado
```

---

# 2. Estado de implementación (corte 2026-11-29)

La implementación inicial del flujo Markdown está conectada en la rama `feature/sprint-02-markdown-engine`. El commit base revisado fue `42fb3a0`; los cambios descritos aquí están en el árbol de trabajo local.

## Implementado

- `@md-studio/md-engine` usa `markdown-it` para convertir Markdown a HTML.
- El parser mantiene deshabilitado el HTML embebido. El motor sanitiza el resultado con DOMPurify por defecto; `sanitize: false` permite omitir esa sanitización explícita.
- La extensión importa `MarkdownEngine` desde el paquete de workspace.
- El Viewer procesa una muestra Markdown con encabezados, párrafos, énfasis, listas, enlace, cita y bloque de código, e inserta el HTML sanitizado en Lit.
- `pnpm -r build` terminó correctamente: TypeScript compiló `md-engine` y Vite generó la extensión. El warning de importación JSON del manifest se corrigió usando `with { type: "json" }`.
- Las cinco pruebas básicas de `md-engine` pasan: encabezados y párrafos, listas, entrada vacía, HTML embebido peligroso y enlaces `javascript:`.
- `pnpm --filter chrome-extension typecheck` terminó correctamente.
- Validación manual en Chrome completada: la extensión se cargó y `viewer.html` mostró la muestra con encabezados, lista, enlace, cita y bloque de código.

## Próximos pasos (fuera del Sprint 02)


- Ampliar la cobertura de Markdown y pruebas de seguridad según avance el motor.
- Validar la extensión con documentos de entrada adicionales, además de la muestra incluida en el Viewer.


## Evidencia de repositorio

El trabajo parte de la rama `feature/sprint-02-markdown-engine`, commit base `42fb3a0`. En la inspección inicial, `git status` mostraba sin seguimiento `packages/md-engine/src/types/` y `docs/adr/0005-markdown-parser.md`; estos archivos no formaban parte del commit base.

<!-- MARK: SPRINT-02-IMPLEMENTATION-STATUS-END -->
