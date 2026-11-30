import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("");
globalThis.window = dom.window;

const { MarkdownEngine } = await import("../dist/index.js");
const engine = new MarkdownEngine();

test("renderiza encabezados y párrafos como HTML", () => {
  const html = engine.render("# Hola\n\nUn párrafo.");

  assert.match(html, /<h1 id="hola">Hola<\/h1>/);
  assert.match(html, /<p>Un párrafo\.<\/p>/);
});

test("renderDocument devuelve encabezados H1-H6 con IDs únicos y legibles", () => {
  const document = engine.renderDocument(
    "# Árbol\n## Repetido\n## Repetido\n### Repetido-1\n#### Cuarto\n##### Quinto\n###### Sexto",
  );

  assert.deepEqual(
    document.headings.map(({ id, level, text }) => ({ id, level, text })),
    [
      { id: "arbol", level: 1, text: "Árbol" },
      { id: "repetido", level: 2, text: "Repetido" },
      { id: "repetido-1", level: 2, text: "Repetido" },
      { id: "repetido-1-1", level: 3, text: "Repetido-1" },
      { id: "cuarto", level: 4, text: "Cuarto" },
      { id: "quinto", level: 5, text: "Quinto" },
      { id: "sexto", level: 6, text: "Sexto" },
    ],
  );
  assert.match(document.html, /<h1 id="arbol">Árbol<\/h1>/);
  assert.match(document.html, /<h6 id="sexto">Sexto<\/h6>/);
});

test("renderDocument extrae texto visible de encabezados con formato", () => {
  const document = engine.renderDocument("# [Enlace](https://example.com) y **énfasis** `código` ![imagen](image.png)");

  assert.equal(document.headings[0].text, "Enlace y énfasis código imagen");
  assert.match(document.html, /<h1 id="enlace-y-enfasis-codigo-imagen">/);
});

test("renderDocument omite TOC para documentos sin encabezados o con títulos vacíos", () => {
  assert.deepEqual(engine.renderDocument("Texto sin encabezados").headings, []);
  assert.deepEqual(engine.renderDocument("##").headings, []);
  assert.deepEqual(engine.renderDocument("## !!!").headings, [
    { id: "heading", level: 2, text: "!!!" },
  ]);
});

test("renderiza listas Markdown", () => {
  const html = engine.render("- uno\n- dos");

  assert.match(html, /<ul>/);
  assert.match(html, /<li>uno<\/li>/);
  assert.match(html, /<li>dos<\/li>/);
});

test("maneja la entrada vacía", () => {
  assert.equal(engine.render(""), "");
});

test("no habilita HTML embebido potencialmente peligroso", () => {
  const html = engine.render('<script>alert("xss")</script><img src=x onerror=alert(1)>');

  const document = new JSDOM(html).window.document;

  assert.equal(document.querySelector("script"), null);
  assert.equal(document.querySelector("img"), null);
  assert.equal(document.querySelector("[onerror]"), null);
});

test("rechaza enlaces con protocolo javascript", () => {
  const html = engine.render("[ataque](javascript:alert(1))");

  assert.doesNotMatch(html, /<a\b[^>]*href=["']?javascript:/i);
});

test("resalta bloques de código cuando el lenguaje está soportado", () => {
  const html = engine.render('```ts\nconst greeting: string = "Hola";\n```');

  assert.match(html, /class="language-ts"/);
  assert.match(html, /class="hljs-keyword">const<\/span>/);
  assert.match(html, /class="hljs-string"/);
});

test("conserva como texto escapado los bloques con lenguaje desconocido", () => {
  const html = engine.render("```lenguaje-inexistente\n<texto>\n```");

  assert.match(html, /class="language-lenguaje-inexistente"/);
  assert.match(html, /&lt;texto&gt;/);
  assert.doesNotMatch(html, /class="hljs-/);
});
