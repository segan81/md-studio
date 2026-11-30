# Sprint 07 — Estabilización del Viewer

<!-- MARK: SPRINT-07-START -->

> **Estado:** En desarrollo
> **Rama:** `feature/sprint-07-viewer-stability`
> **Producto:** MD Studio — Chrome Extension
> **Objetivo:** Reducir el riesgo de regresiones en el Viewer mediante pruebas
> automatizadas, navegación accesible por teclado y validación manual del
> Viewer y los flujos del popup.

## Alcance

- Añadir pruebas automatizadas del buscador para consultas literales, mayúsculas,
  espacios normalizados, resaltado, cero resultados y navegación circular.
- Verificar que Escape, limpieza explícita y cambio de documento quitan la
  consulta y los resaltados.
- Completar la navegación de la cinta con teclado, incluyendo flechas, Inicio y
  Fin, y mantener un único tab stop en la lista de pestañas.
- Comprobar nombres y estados accesibles de los controles y anuncios de
  resultados.
- Validar manualmente la extensión instalada en Chrome y Edge: Viewer en
  escritorio y móvil, flujos del popup, teclado y lector de pantalla.

## Fuera de alcance

- Añadir nuevas capacidades Markdown como Mermaid, KaTeX o PlantUML.
- Cambiar la experiencia visual o añadir comandos a la cinta.
- Añadir búsqueda entre documentos o reemplazo de texto.

## Definition of Done

| Criterio | Estado |
|---|:---:|
| Pruebas automatizadas de coincidencias literales y espacios normalizados | ✅ |
| Pruebas de resaltado en contenido con formato y cero resultados | ✅ |
| Pruebas de navegación circular, Escape y limpieza | ✅ |
| Cambio de documento limpia consulta, contador y resaltados | ✅ |
| Pestañas de la cinta navegables con flechas, Inicio y Fin | ✅ |
| Controles y anuncios de resultados tienen nombres y estados accesibles | ✅ |
| Build, typecheck y pruebas del workspace pasan | ✅ |
| Validación manual en Chrome de escritorio y móvil | ⚠️ Parcial; Viewer en blanco |
| Edge: popup, Viewer, búsqueda, propiedades, tabla de contenido y teclado | ✅ |
| Viewer móvil en emulación responsiva de Edge (400 × 595) | ⚠️ Parcial; sin dispositivo físico |
| Verificación manual con teclado | ⚠️ Parcial |
| Verificación manual con lector de pantalla | ⏳ |
| Popup: índice, rechazo de página HTML y apertura de archivo .md | ✅ |
| Popup: compilación exitosa del Markdown de la pestaña actual | ✅ |

## Avance

- Añadidos Vitest y jsdom para ejecutar pruebas DOM del Viewer desde el
  workspace.
- Implementadas siete pruebas para búsqueda literal y con formato, espacios
  normalizados, navegación circular, cero resultados, Escape, limpieza explícita
  y cambio de documento.
- La cinta ya permite recorrer pestañas con flechas, Home y End, manteniendo un
  solo tab stop y enfocando la pestaña seleccionada.
- `pnpm test`, `pnpm build` y el typecheck de la extensión finalizaron
  correctamente.
- Chrome detecta MD Studio 0.1.0 como extensión desempaquetada. Al abrir
  el popup desde una página web, se muestran las tres acciones y las opciones
  de tema. Al elegir «Índice de la extensión», Chrome abre
  `viewer.html?mode=index`, pero el Viewer queda en blanco y no expone
  contenido en el árbol accesible.
- En Microsoft Edge, perfil «Personal», MD Studio aparece instalado y
  habilitado. El popup muestra las tres acciones y las opciones de tema.
  En la sesión activa del 30 de noviembre, el Viewer renderiza
  `GUIA_ACTIVIDAD_POKEAPI.md`, su tabla de contenido y la cinta. Propiedades
  muestra nombre, tamaño (8 KB), caracteres (7.673) y palabras (1.184).
- La búsqueda de «Pokédex» devuelve dos coincidencias; Enter y Mayús+Enter
  navegan entre ellas y limpiar la búsqueda restablece el estado. También se
  verificó ocultar/mostrar la tabla de contenido y navegar por las pestañas de
  la cinta con Inicio y Fin.
- Un intento anterior terminó en una página en blanco después de recargar una
  pestaña suspendida; ese fallo no se reprodujo en la sesión activa actual.
- En Edge, el Viewer se revisó con emulación responsiva a 400 × 595: la cinta,
  la tabla de contenido y el documento se apilan verticalmente; el índice sigue
  siendo desplazable y no se observó recorte en la vista revisada. No equivale
  a una prueba en un dispositivo móvil físico.
- En el popup, «Índice de la extensión» abrió el Viewer y el índice se renderizó.
  «Compilar Markdown de esta pestaña» mostró el rechazo esperado en
  `example.com`, que sirve HTML. «Abrir y compilar archivo .md» mostró
  `GUIA_ACTIVIDAD_POKEAPI.md` en el Viewer. Al abrir el popup desde un README
  servido como texto Markdown, el Viewer compiló y mostró correctamente
  `README.md`.
- El árbol de accesibilidad expone nombres para los controles de tema, las
  pestañas de la cinta, la tabla de contenido y «Abrir archivo Markdown».
  La navegación por teclado alcanzó el control para contraer la cinta y la
  acción de abrir archivo; queda revisar todo el recorrido. No se usó lector
  de pantalla.
- La validación visual y funcional completa en Chrome y la revisión manual con
  lector de pantalla siguen pendientes.

## Validación

Las pruebas DOM de la extensión se ejecutan con Vitest y jsdom; `pnpm test`
también ejecuta las pruebas existentes del motor Markdown. En Chrome, perfil
«Sergio (segansoft)», el Viewer quedó en blanco al abrir el índice. En Edge,
perfil «Personal», se verificaron el popup, la carga del documento, sus
propiedades, búsqueda y navegación de la cinta. Quedan pendientes la
validación en Chrome, una prueba en dispositivo móvil físico y la revisión
completa de teclado y lector de pantalla.

## Documentación de arquitectura

- [Viewer](../architecture/viewer.md): búsqueda, controles de navegación y
  accesibilidad.
- [Product Backlog](./backlog.md): prioridad y trazabilidad del trabajo.

<!-- MARK: SPRINT-07-END -->
