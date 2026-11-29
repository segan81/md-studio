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

La implementación del flujo Markdown quedó registrada en `feature/sprint-02-markdown-engine`, cuyo commit de cierre publicado es `41228a4`. El commit `42fb3a0` fue la base de trabajo revisada; los commits `e4b1b93` y `41228a4` contienen la implementación y el cierre documentado. Sprint 03 parte de `41228a4`.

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

La evidencia de archivos sin seguimiento (`packages/md-engine/src/types/` y `docs/adr/0005-markdown-parser.md`) corresponde a la inspección histórica del commit base `42fb3a0`, no al estado actual de la rama. El resultado final está publicado en `41228a4`; la rama Sprint 03 desciende de ese commit.

<!-- MARK: SPRINT-02-IMPLEMENTATION-STATUS-END -->
