# MD Studio

> Professional Markdown Viewer for Chromium Browsers.

[![Version](https://img.shields.io/badge/version-0.0.1--bootstrap-blue.svg)](#)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](#)
[![Chromium](https://img.shields.io/badge/Chromium-Compatible-success.svg)](#)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-orange.svg)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](#)
[![Lit](https://img.shields.io/badge/Lit-3.x-red.svg)](#)

---

## 📖 Descripción

**MD Studio** es una extensión para navegadores basados en **Chromium** diseñada para visualizar documentación escrita en **Markdown** de forma rápida, moderna y profesional.

El proyecto está construido sobre una arquitectura modular basada en un motor Markdown independiente (`@md-studio/md-engine`), permitiendo que la lógica del procesamiento pueda reutilizarse en futuras aplicaciones sin depender de Chromium.

---

## 🎯 Objetivos

- Visualización profesional de archivos Markdown.
- Arquitectura limpia y desacoplada.
- Alto rendimiento.
- Seguridad mediante Manifest V3.
- Código abierto y documentado.
- Plataforma preparada para crecer.

---

## ✨ Características

### Funcionalidades disponibles

- ✅ Abrir y compilar archivos `.md` y `.markdown` desde el menú de la extensión.
- ✅ Compilar automáticamente la pestaña activa al pulsar el icono cuando muestra texto Markdown compatible (`text/plain`, `text/markdown` o `text/x-markdown`).
- ✅ En otras pestañas, mostrar opciones para abrir el índice, compilar la pestaña o seleccionar un archivo local.
- ✅ Renderizado Markdown sanitizado y resaltado de código con Highlight.js.
- ✅ Tabla de contenido generada desde los encabezados del documento y navegación desde el sidebar del Viewer.
- ✅ Extensión Chromium con Manifest V3.
- ✅ Controles de tema **Claro**, **Oscuro** y **Sistema** con iconos; la descripción de cada opción aparece al pasar el cursor.
- ✅ Búsqueda literal en el documento abierto, con resaltado, navegación circular y limpieza de resultados.
- ✅ Barra del Viewer con pestañas Archivo, Revisar y Acerca de, propiedades del documento y cinta contraíble.
- ✅ Tabla de contenido plegable y diseño responsive, con colores coordinados con el tema activo.

La extensión no intercepta automáticamente la navegación a archivos Markdown. La compilación automática se inicia al pulsar el icono de MD Studio. En archivos `file://`, Chrome puede requerir que se habilite el acceso a URLs de archivo; también se pueden abrir con el selector de archivos de la extensión.

### Estado de los sprints

- Sprint 06: alcance de implementación cerrado. Las pruebas, la navegación por teclado y la validación pendiente se registran en [Sprint 07](docs/roadmap/sprint-07.md); consulta también el [registro de Sprint 06](docs/roadmap/sprint-06.md).
- Sprint 07: en desarrollo; pruebas automatizadas y navegación por teclado completadas. En Edge se verificaron los flujos principales del popup y el Viewer en emulación responsiva a 400 × 595. Siguen pendientes la validación en Chrome, un dispositivo móvil físico y el lector de pantalla. Consulta el [registro de Sprint 07](docs/roadmap/sprint-07.md).

### Próximas mejoras

- Copiar bloques de código
- Mermaid
- KaTeX
- PlantUML
- Graphviz
- Exportación PDF
- Exportación HTML
- Sistema de Plugins
- IA

---

# 🏗 Arquitectura

El motor expone HTML sanitizado y metadatos de encabezados; el Viewer consume ambos para
presentar navegación contextual sin acoplar la lógica Markdown a Chromium.
Consulta [arquitectura del motor](docs/architecture/md-engine.md) y
[arquitectura del Viewer](docs/architecture/viewer.md).

```
                    MD Studio

                         │
        ┌────────────────┴────────────────┐
        │                                 │
 Chrome Extension                 Documentation
        │
        ▼
 @md-studio/md-engine
        │
        ├──────── Parser
        ├──────── Renderer
        ├──────── Types
        └──────── Utils
```

La prioridad actual del proyecto es la **Extensión Chromium**.

El motor Markdown evolucionará únicamente cuando la extensión requiera nuevas capacidades.

---

# 📁 Estructura

```
md-studio/

├── apps/
│   └── chrome-extension/
│
├── packages/
│   └── md-engine/
│
├── docs/
│
├── tooling/
│
├── .github/
│
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

---

# 🚀 Tecnologías

- TypeScript
- Lit
- pnpm Workspaces
- Vite
- Manifest V3
- ESLint
- Prettier
- GitHub Actions

---

# 🛠 Desarrollo

## Requisitos

- Node.js LTS
- pnpm
- Git
- Chromium (Chrome, Edge, Brave)

---

## Workflow
```
Issue
   │
   ▼
feature/sprint-XX
   │
   ▼
Commit
   │
   ▼
Push
   │
   ▼
Pull Request
   │
   ▼
Review
   │
   ▼
Merge → develop
   │
   ▼
Delete Feature Branch
```

## Instalación

```bash
git clone git@github.com:<usuario>/md-studio.git

cd md-studio

pnpm install
```

---

## Desarrollo

```bash
pnpm dev
```

---

## Compilación

```bash
pnpm build
```

---

## Lint

```bash
pnpm lint
```

---

## Type Check

```bash
pnpm typecheck
```

---

# 📚 Documentación

## Arquitectura

- docs/architecture/overview.md
- [Markdown Engine](docs/architecture/md-engine.md)
- [Viewer](docs/architecture/viewer.md)
- docs/architecture/monorepo.md
- docs/architecture/manifest-v3.md

---

## ADR

- [ADR-0001 — Monorepo](docs/adr/0001-monorepo-architecture.md)
- [ADR-0002 — Lit](docs/adr/0002-lit.md)
- [ADR-0003 — Manifest V3](docs/adr/0003-manifest-v3.md)
- [ADR-0004 — Markdown Engine](docs/adr/0004-md-engine.md)
- [ADR-0005 — Parser Markdown](docs/adr/0005-markdown-parser.md)
- [ADR-0006 — Highlight.js](docs/adr/0006-highlight-js.md)

## Manuales

- Development Guide
- Coding Standards
- Git Workflow
- Release Management
- Contributing Guide

---

## Roadmap

- [Product Vision](docs/roadmap/vision.md)
- [Sprint 00](docs/roadmap/sprint-00.md)
- [Sprint 01](docs/roadmap/sprint-01.md)
- [Sprint 02](docs/roadmap/sprint-02.md)
- [Sprint 03](docs/roadmap/sprint-03.md)
- [Sprint 04](docs/roadmap/sprint-04.md)
- [Sprint 05](docs/roadmap/sprint-05.md)
- [Sprint 06](docs/roadmap/sprint-06.md)
- [Sprint 07](docs/roadmap/sprint-07.md)
- [Product Backlog](docs/roadmap/backlog.md)
- [Changelog](docs/roadmap/changelog.md)

# 🧭 Roadmap

| Versión | Estado |
|----------|--------|
| 0.0.1-bootstrap | ✅ Bootstrap |
| 0.1.0 | 🚧 MVP |
| 0.2.0 | Planeado |
| 0.5.0 | Planeado |
| 1.0.0 | Objetivo |

La preferencia de tema se guarda localmente. El modo **Sistema** adapta el Viewer y el popup a la preferencia de apariencia del sistema operativo.

---

# 🤝 Contribuir

Las contribuciones son bienvenidas.

Antes de comenzar, consulta:

- Contributing Guide
- Coding Standards
- Development Guide

Todo el desarrollo sigue:

- Conventional Commits
- Semantic Versioning
- GitHub Flow
- Pull Requests

---

# 📄 Licencia

Este proyecto será distribuido bajo la licencia **MIT**.

---

# 🙌 Agradecimientos

Gracias a todos los desarrolladores y proyectos de código abierto que hacen posible este ecosistema.

Especial reconocimiento a las comunidades de:

- TypeScript
- Lit
- Vite
- Chromium
- Markdown
- Highlight.js

---

# ⭐ Estado del Proyecto

Actualmente MD Studio se encuentra en fase de desarrollo activo.

La prioridad es construir un **visor Markdown profesional para Chromium** con una arquitectura moderna, extensible y preparada para evolucionar hacia una plataforma completa de documentación técnica.

---

**MD Studio**
```
"Write once. Read everywhere."
```
