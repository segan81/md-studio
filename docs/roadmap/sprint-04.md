# Sprint 04 — Apertura de archivos Markdown locales

<!-- MARK: SPRINT-04-START -->

> **Estado:** Completado
> **Rama de integración:** `develop`
> **Producto:** MD Studio — Chrome Extension
> **Objetivo:** Permitir que el usuario seleccione un archivo Markdown local y lo lea en el Viewer.

---

## Alcance implementado

- El Viewer ofrece un selector explícito para `.md` y `.markdown`, incluidas extensiones en mayúsculas.
- El usuario concede acceso seleccionando el archivo en el diálogo del navegador; la extensión no solicita permisos generales de archivos ni de sitios.
- Se decodifican UTF-8, UTF-16 con BOM y Windows-1252 como alternativa para texto heredado.
- El HTML generado sigue pasando por la sanitización predeterminada de `@md-studio/md-engine`.
- Se informa cuando el archivo contiene caracteres de control y parece dañado, y se conserva el documento que ya estaba abierto.
- El Viewer permite desplazarse verticalmente por documentos largos.

Abrir un archivo directamente desde el Explorador o asociar `.md` con la extensión queda fuera de este alcance: primero se abre el Viewer y luego se selecciona **Abrir archivo Markdown**.

## Definition of Done

| Criterio | Estado |
|---|:---:|
| Seleccionar un archivo local desde el Viewer | ✅ |
| Renderizar un Markdown válido con formato | ✅ |
| Mantener desplazamiento en documentos largos | ✅ |
| Detectar contenido con caracteres de control y mostrar un aviso | ✅ |
| Build de workspace y typecheck de extensión | ✅ |
| Validación manual en Chrome | ✅ |

## Evidencia de validación

- En Chrome se abrió `README.md` del repositorio; se visualizaron encabezados, citas, listas, enlaces y contenido largo con scroll.
- Se intentó abrir `C:\Users\sergi\Downloads\2025\scriba\README.MD`. El Viewer informó que el archivo contiene caracteres de control y parece dañado. La inspección de solo lectura encontró 3 bytes NUL, 31 bytes de control y UTF-8 inválido cerca del byte 4134. El archivo original no se modificó.
- `pnpm -r build`, `pnpm --filter chrome-extension typecheck` y `git diff --check` finalizaron correctamente.

<!-- MARK: SPRINT-04-END -->