import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("");
globalThis.window = dom.window;

const { MarkdownEngine } = await import("../dist/index.js");
const engine = new MarkdownEngine();

test("renderiza encabezados y párrafos como HTML", () => {
  const html = engine.render("# Hola\n\nUn párrafo.");

  assert.match(html, /<h1>Hola<\/h1>/);
  assert.match(html, /<p>Un párrafo\.<\/p>/);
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
