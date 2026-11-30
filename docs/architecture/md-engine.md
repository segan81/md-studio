# Markdown Engine

<!-- MARK: MD-ENGINE-ARCHITECTURE -->

## Responsabilidad

`@md-studio/md-engine` convierte Markdown en HTML y expone metadatos estructurados
del documento. Es independiente del Viewer y de las API de Chromium.

## API pública

`MarkdownEngine.render(markdown, options)` conserva su firma y devuelve HTML
sanitizado. Los encabezados ahora incluyen IDs para permitir navegación.
`MarkdownEngine.renderDocument(markdown, options)` es la API para consumidores
que necesitan además los metadatos de navegación:

```ts
interface DocumentHeading {
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
}

interface RenderedDocument {
  html: string;
  headings: DocumentHeading[];
}
```

`render()` delega el procesamiento a `renderDocument()` y devuelve únicamente
`html`, por lo que los consumidores existentes no necesitan cambios en su
integración; el HTML renderizado incluye ahora IDs en encabezados con texto.

## Procesamiento

1. MarkdownIt analiza el documento en tokens.
2. El motor localiza encabezados H1–H6 y obtiene su texto visible, incluyendo texto
   de enlaces, énfasis, código inline y texto alternativo de imágenes.
3. Para cada encabezado no vacío genera un `id` determinista, lo asigna al token
   HTML y añade `{ id, level, text }` a `headings`.
4. Los acentos se normalizan para los IDs, la puntuación se convierte en
   separadores y los duplicados reciben sufijos `-1`, `-2`, etc. Si el título no
   produce caracteres de slug, se utiliza `heading` como base.
5. Se renderizan los tokens y se sanitiza el HTML con DOMPurify, salvo que el
   consumidor indique explícitamente `sanitize: false`.

Los encabezados sin texto se conservan en el HTML, pero no se incluyen en la TOC
ni reciben un ID generado. La lista sigue el orden del documento y refleja el
nivel original de cada encabezado.

## Seguridad y compatibilidad

- HTML embebido en Markdown sigue deshabilitado por MarkdownIt.
- La sanitización predeterminada se aplica después de añadir los IDs.
- `headings[].text` se entrega como texto, no como HTML confiable.
- La extracción opera sobre los mismos tokens que producen el HTML; no se mantiene
  un segundo parser ni una expresión regular separada para Markdown.
- `render()` mantiene su firma y sanitización predeterminada para los consumidores actuales.

## Validación

Las pruebas del paquete verifican la compatibilidad de `render()`, niveles H1–H6,
texto visible de encabezados, normalización, IDs duplicados, ausencia de TOC para
documentos sin encabezados y sanitización del HTML generado.

<!-- MARK: MD-ENGINE-ARCHITECTURE-END -->