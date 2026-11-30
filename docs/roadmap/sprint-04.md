# Sprint 04 — Acciones de extensión y compilación Markdown

<!-- MARK: SPRINT-04-START -->

> **Estado:** En validación manual
> **Rama:** `feature/sprint-04-open-markdown`
> **Producto:** MD Studio — Chrome Extension
> **Objetivo:** Facilitar el acceso al Viewer, compilar Markdown de la pestaña activa y abrir archivos locales desde el menú de la extensión.

---

## Alcance implementado

- El botón de la extensión abre un menú con `Índice de la extensión`, `Compilar Markdown de esta pestaña` y `Abrir y compilar archivo .md`.
- Al pulsar el icono, si la pestaña activa muestra un documento servido como `text/plain`, `text/markdown` o `text/x-markdown`, MD Studio lo compila y abre el Viewer automáticamente; en otros casos se muestran las opciones del menú.
- La opción manual de pestaña actual permite reintentar la compilación del texto visible de documentos servidos como `text/plain`, `text/markdown` o `text/x-markdown`.
- La opción de archivo permite seleccionar `.md` o `.markdown`, incluidas extensiones en mayúsculas, desde el diálogo del navegador.
- El menú del Viewer mantiene las opciones de apertura de archivo y acceso al índice.
- El Viewer presenta la URL de origen y el menú dentro de una barra enmarcada que respeta el tema activo.
- Al abrir el popup desde el Viewer de MD Studio se muestran las opciones sin presentar el fallo de lectura automática.
- El usuario concede acceso seleccionando el archivo en el diálogo del navegador; la extensión no solicita permisos generales de archivos ni de sitios.
- La lectura de una pestaña usa `activeTab` y `scripting` tras el clic explícito del usuario; las páginas internas del navegador no son accesibles.
- Se decodifican UTF-8, UTF-16 con BOM y Windows-1252 como alternativa para texto heredado.
- El HTML generado sigue pasando por la sanitización predeterminada de `@md-studio/md-engine`.
- Se informa cuando el archivo contiene caracteres de control y parece dañado, y se conserva el documento que ya estaba abierto.
- El Viewer permite desplazarse verticalmente por documentos largos.

La compilación automática no se ejecuta al navegar a un archivo: comienza cuando el usuario pulsa el icono de MD Studio. Para pestañas `file://`, Chrome puede requerir habilitar el acceso a URLs de archivo; como alternativa, se puede seleccionar **Abrir y compilar archivo .md**.

## Definition of Done

| Criterio | Estado |
|---|:---:|
| Mostrar las tres acciones del popup en pestañas no Markdown | ✅ |
| Compilar automáticamente una pestaña Markdown compatible al pulsar el icono | ✅ |
| Mostrar opciones si la pestaña no es compatible o no se puede leer | ✅ |
| Seleccionar archivos `.md` / `.markdown` desde el popup | ✅ |
| Renderizar Markdown sanitizado y conservar el scroll de documentos largos | ✅ |
| Mostrar la URL de origen y el menú enmarcados en una barra adaptada al tema | ✅ |
| No mostrar el aviso de lectura fallida cuando la pestaña activa ya es el Viewer | ✅ |
| Decodificar UTF-8, UTF-16 con BOM y Windows-1252 | ✅ |
| Build, typecheck y pruebas del workspace | ✅ |
| Validación manual en Chrome del comportamiento automático y las alternativas | ⏳ |

## Evidencia de validación

- La validación manual previa del Viewer confirmó el renderizado de encabezados, citas, listas, enlaces y documentos largos, además del aviso ante un archivo dañado.
- En la prueba manual reciente se confirmó que el popup muestra sus acciones; falta validar en Chrome el último ajuste que compila automáticamente la pestaña al pulsar el icono.
- La barra de origen enmarcada, los tooltips de los iconos y la supresión del aviso al abrir el popup sobre el Viewer requieren validación visual manual en Chrome.
- `pnpm build`, `pnpm --filter chrome-extension typecheck`, `pnpm test` y `git diff --check` finalizaron correctamente.

## Incremento de temas — implementación inicial

- Se añadieron controles de radio con iconos para **Claro**, **Oscuro** y **Sistema** al popup y al menú del Viewer; cada icono muestra su descripción al pasar el cursor.
- La selección se guarda localmente para futuras aperturas.
- El modo Sistema sigue la preferencia de apariencia del sistema operativo.
- Build, typecheck y pruebas pasan; queda pendiente la comprobación visual manual de los tres modos en Chrome.

<!-- MARK: SPRINT-04-END -->