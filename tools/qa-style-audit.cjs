"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { auditStyles } = require("./audit-code-css.cjs");

const check = (...css) => auditStyles(css.map((sheet, i) => [i + ".css", sheet]), "panel card playing", []);

test("rejects unmounted classes inside selector lists and pseudo-classes", () => {
  const { failures } = check(".panel:is(.playing, .play) { display: flex }");
  assert.equal(failures.length, 1);
  assert.match(failures[0], /unused selector \.play$/);
});

test("finds a changed value across files with the same cascade conditions", () => {
  const { failures } = check(".card, .panel { gap: 4px }", ".panel, .card { gap: 8px }");
  assert.equal(failures.length, 1);
  assert.match(failures[0], /redefine gap/);
});

test("rejects a higher-priority redefinition in another block", () => {
  const { failures } = check(".panel { display: grid } .panel { display: flex !important }");
  assert.equal(failures.length, 1);
  assert.match(failures[0], /redefine display/);
});

test("retains local fallbacks and distinct viewport rules", () => {
  const { failures } = check(".panel { height: 100vh; height: 100dvh } @media print { .panel { height: auto } }");
  assert.deepEqual(failures, []);
});

test("traces design tokens through aliases and respects a var fallback", () => {
  const { failures } = check(":root { --ink: red; --text: var(--ink); --unused: blue } .panel { color: var(--text); background: var(--optional, white); border-color: var(--missing) }");
  assert.equal(failures.length, 2);
  assert.ok(failures.some(f => f.endsWith("unused design token --unused")));
  assert.ok(failures.some(f => f.endsWith("undefined design token --missing")));
});
