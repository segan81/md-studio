# ADR-0005 — Selección del parser Markdown

- **Estado:** Accepted
- **Fecha:** 2026-08-17
- **Decisión:** Adoptar `markdown-it` como parser Markdown para `@md-studio/md-engine`
- **Sprint:** Sprint 02 — Primer flujo Markdown
- **Versión objetivo:** 0.2.0

---

## 1. Contexto

MD Studio necesita implementar durante el Sprint 02 su primer flujo funcional de procesamiento Markdown:

```text
Markdown
   ↓
@md-studio/md-engine
   ↓
HTML
   ↓
MD Studio Viewer
   ↓
Chromium
```
El paquete @md-studio/md-engine debe proporcionar una API pequeña y estable para transformar contenido Markdown en HTML.

La API inicial definida para el motor es:
```typescript
export interface RenderOptions {
  sanitize?: boolean;
}

export class MarkdownEngine {
  render(
    markdown: string,
    options?: RenderOptions
  ): string {
    // Markdown → HTML
  }
}
```
El parser utilizado internamente debe permanecer oculto detrás de esta API.

El Viewer no deberá depender directamente de ninguna implementación concreta del parser.

## 2. Problema

Debemos seleccionar una tecnología para realizar la conversión:

>Markdown → HTML

Las principales alternativas consideradas son:

markdown-it
marked
remark / unified

La solución debe ser compatible con la arquitectura actual de MD Studio:

TypeScript.
ESM.
Vite.
pnpm workspaces.
Chromium.
Arquitectura desacoplada entre md-engine y la extensión.

También debe permitir evolucionar posteriormente el soporte Markdown sin obligar a modificar la API pública del motor.

## 3. Decisión

Se adopta:
```
markdown-it
```
como parser Markdown interno de:
```
@md-studio/md-engine
```
La dependencia será encapsulada dentro de MarkdownEngine.

La arquitectura resultante será:
```
@md-studio/md-engine
│
└── MarkdownEngine
      │
      ├── RenderOptions
      │
      └── markdown-it
             │
             ▼
            HTML
```
El consumidor utilizará únicamente:

```Typescript
const engine = new MarkdownEngine();
const html = engine.render(markdown);
```
El consumidor no deberá importar directamente markdown-it.

Por lo tanto, este patrón:
```Typescript
import MarkdownIt from "markdown-it";
```
queda reservado exclusivamente para la implementación interna de md-engine.

## 4. Justificación
### 4.1 Markdown → HTML directo

MD Studio necesita inicialmente convertir Markdown directamente a HTML.

markdown-it proporciona este flujo de forma natural:
```
Markdown
   ↓
markdown-it
   ↓
HTML
```
No necesitamos introducir una arquitectura de transformación basada en AST durante el Sprint 02.

### 4.2 CommonMark

El motor debe proporcionar un comportamiento Markdown razonablemente estándar.

markdown-it está diseñado alrededor de CommonMark y proporciona una base adecuada para la compatibilidad Markdown requerida por MD Studio.

### 4.3 Extensibilidad

Aunque el Sprint 02 será deliberadamente pequeño, MD Studio deberá evolucionar posteriormente.

markdown-it permite ampliar el comportamiento mediante plugins sin obligarnos a modificar la API pública:
```
MarkdownEngine
      │
      └── markdown-it
             │
             ├── parser
             └── plugins futuros
```
Esto deja abierta la posibilidad de incorporar funcionalidades adicionales cuando exista una necesidad real.

### 4.4 Compatibilidad con la arquitectura

markdown-it puede mantenerse completamente encapsulado dentro de:
```Typescript
packages/md-engine
```
El paquete no necesita depender de:

- Lit.
- DOM.
- window.
- document.
- Chrome APIs.
- APIs específicas de Chromium.

La dependencia arquitectónica continuará siendo:
```
Chrome Extension
       │
       ▼
md-engine
```
y nunca:
```
md-engine
       │
       ▼
Chrome Extension
```
Esto mantiene la separación establecida durante los primeros sprints.

## 5. Alternativas consideradas
### 5.1 marked

marked es una alternativa válida para convertir Markdown directamente en HTML.

Ventajas:

- Implementación sencilla.
- Buen rendimiento.
- API pequeña.
- Integración directa.

Sin embargo, no ofrece por sí mismo la estrategia de sanitización que necesitamos para el flujo:
```
Markdown
   ↓
HTML
   ↓
DOM
```
Esto obligaría a introducir inmediatamente una solución adicional para controlar contenido HTML potencialmente peligroso.

Por este motivo no se selecciona como implementación inicial.

### 5.2 remark / unified

remark / unified proporciona un ecosistema extremadamente potente para procesamiento y transformación de Markdown.

Sus capacidades incluyen:
```
Markdown
   ↓
AST
   ↓
Transformaciones
   ↓
AST
   ↓
HTML
```
Esta arquitectura es apropiada cuando el producto necesita realizar transformaciones complejas sobre el documento.

Sin embargo, para el Sprint 02 introduce una cantidad de infraestructura superior a la necesaria para nuestro objetivo actual.

No necesitamos todavía:

- AST propio.
- Pipelines.
- Transformers.
- Plugins de transformación.
- Modelos intermedios de documento.

Por tanto, se considera una alternativa válida para una futura evolución, pero no se adopta en este sprint.

## 6. Seguridad

La conversión Markdown → HTML introduce una superficie de seguridad que debe ser tratada explícitamente.

El resultado del parser eventualmente será utilizado por el Viewer.

Por lo tanto, el flujo final deberá considerar:
```
Markdown
   ↓
markdown-it
   ↓
HTML
   ↓
sanitización
   ↓
Viewer
   ↓
DOM
```
La opción:
```Typescript
sanitize?: boolean;
```
de RenderOptions forma parte de la API inicial y deberá tener un comportamiento definido antes de considerar terminado el Sprint 02.

No se permitirá asumir que HTML generado por el parser es automáticamente seguro para insertarlo en el DOM.

## 7. HTML embebido

El tratamiento de HTML embebido en Markdown deberá ser una decisión explícita de la implementación.

No se habilitará contenido HTML arbitrario simplemente por conveniencia.

Los casos potencialmente peligrosos deberán formar parte de las pruebas de seguridad, incluyendo ejemplos como:

```html
<script>alert("XSS")</script>
```
y:

```html
<img src=x onerror=alert(1)>
```
La política definitiva deberá quedar reflejada en las pruebas de md-engine.

## 8. Alcance de esta decisión

Esta decisión cubre únicamente la selección del parser Markdown.

No define todavía:

- Sistema completo de sanitización.
- Highlight.js.
- Mermaid.
- KaTeX.
- TOC.
- Plugins propios.
- Themes.
- AST propio.
- Pipeline de procesamiento.
- Editor Markdown.
- File System Access API.

Estas funcionalidades se evaluarán cuando exista una necesidad concreta.

## 9. Consecuencias positivas

La decisión proporciona:

- API pequeña y estable.
- Implementación sencilla.
- Conversión directa Markdown → HTML.
- Compatibilidad con la arquitectura actual.
- Bajo acoplamiento.
- Posibilidad de extensión futura.
- Menor complejidad inicial.
- Facilidad para realizar pruebas unitarias.
- Libertad para cambiar de parser posteriormente.

La extensión no dependerá directamente de la tecnología utilizada para interpretar Markdown.

## 10. Consecuencias negativas

La solución introduce una dependencia externa adicional:
```
@md-studio/md-engine
        ↓
markdown-it
```
Además:

El comportamiento exacto del Markdown dependerá del parser.
La sanitización deberá resolverse explícitamente.
Algunas funcionalidades avanzadas podrían requerir plugins o trabajo adicional.
Un eventual cambio de parser requerirá adaptar la implementación interna de MarkdownEngine.

Estas consecuencias son aceptables para el alcance actual.

## 11. Regla arquitectónica

La siguiente regla queda establecida:

>markdown-it es un detalle de implementación de @md-studio/md-engine, no una dependencia del Viewer.

Por lo tanto:
```
Viewer
   │
   ▼
MarkdownEngine
   │
   ▼
markdown-it
```
y no:
```
Viewer
   │
   ▼
markdown-it
```
## 12. Validación

La implementación deberá demostrar como mínimo:

```Typescript
const engine = new MarkdownEngine();
engine.render("# Hola");
```
produciendo HTML equivalente a:
```html
<h1>Hola</h1>
```
También deberán validarse:

- Headings.
- Párrafos.
- Negrita.
- Cursiva.
- Listas.
- Enlaces.
- Código inline.
- Bloques de código.
- Citas.
- Entrada vacía.
- HTML potencialmente peligroso.
- Sanitización.

La implementación deberá pasar:

```PowerShell
pnpm --filter md-engine typecheck
```
y posteriormente:

```PowerShell
pnpm --filter chrome-extension typecheck
```

## 13. Relación con el Sprint 02

Esta decisión permite continuar con el siguiente flujo de implementación:

```
ADR-0005
   ↓
Instalar markdown-it
   ↓
Implementar MarkdownEngine
   ↓
Tests
   ↓
Sanitización
   ↓
Integración con Viewer
   ↓
Build
   ↓
Validación en Chromium
```

El objetivo final del Sprint 02 continúa siendo:

```
Markdown
   ↓
md-engine
   ↓
HTML
   ↓
Viewer
   ↓
Chrome
```

## 14. Estado

**Accepted**

Esta decisión deberá considerarse vigente hasta que una necesidad técnica concreta justifique evaluar nuevamente el parser utilizado.

<!-- MARK: ADR-0005-END -->


### Un ajuste importante respecto a lo que habíamos dicho antes

He hecho una pequeña corrección de rigor: **no pondría en el ADR que `markdown-it` “soluciona” la sanitización**. No la soluciona. Parser y sanitizador son responsabilidades diferentes.

La arquitectura correcta es:

```text
             ┌─────────────────┐
Markdown ───►│   markdown-it   │
             └────────┬────────┘
                      │
                      ▼
                  HTML crudo
                      │
                      ▼
             ┌─────────────────┐
             │  Sanitización   │
             └────────┬────────┘
                      │
                      ▼
                   Viewer
```
