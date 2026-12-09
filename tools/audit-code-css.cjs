"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const postcss = require("postcss");
const selectorParser = require("postcss-selector-parser");
const styleSources = require("./style-sources.cjs");

function auditStyles(sheets, runtime, surfaces) {
  const names = new Set(runtime.match(/[A-Za-z][\w-]*/g));
  const runtimeProperties = new Set(runtime.match(/--[\w-]+/g));
  for (const surface of surfaces) names.add("surface-" + surface);
  // These two renderers interpolate a status or tone into a class name.
  if (runtime.includes('status-${status}')) {
    for (const status of ["draft", "running", "finished", "archived"]) names.add("status-" + status);
  }
  if (runtime.includes('tone-${')) {
    for (const match of runtime.matchAll(/\btone:\s*"([\w-]+)"/g)) names.add("tone-" + match[1]);
  }

  const failures = [];
  const counts = { rules: 0, declarations: 0, important: 0 };
  const selectors = new Map();
  const declarations = new Map();
  const definitions = new Map();
  const references = new Map();
  const used = new Set(runtimeProperties);
  const dependencies = new Map();
  let tokenBlock;

  for (const [file, css] of sheets) {
    postcss.parse(css, { from: file }).walkRules(rule => {
      const conditions = [];
      for (let parent = rule.parent; parent.type !== "root"; parent = parent.parent) {
        if (parent.type !== "atrule" || /keyframes$/i.test(parent.name)) return;
        conditions.unshift([parent.name, parent.params]);
      }
      const location = file + ":" + rule.source.start.line;
      if (!conditions.length && rule.selector === ":root" && rule.nodes.some(d => d.prop?.startsWith("--"))) {
        if (tokenBlock) failures.push(location + " splits global design tokens already defined at " + tokenBlock);
        tokenBlock = location;
      }
      if (!selectors.has(rule.selector)) {
        const ast = selectorParser().astSync(rule.selector);
        ast.walk(node => {
          if ((node.type === "class" || node.type === "id") && !names.has(node.value)) {
            failures.push(location + " references an unused selector " + node.toString().trim());
          }
        });
        selectors.set(rule.selector, ast.nodes.map(s => s.toString().trim()).sort());
      }
      const scope = JSON.stringify([conditions, selectors.get(rule.selector)]);
      counts.rules++;
      for (const decl of rule.nodes) {
        if (decl.type !== "decl") continue;
        counts.declarations++;
        if (decl.important) counts.important++;
        const at = file + ":" + decl.source.start.line;
        const key = JSON.stringify([scope, decl.prop]);
        const previous = declarations.get(key);
        if (previous && (previous.rule !== rule || previous.value === decl.value)) {
          failures.push(previous.at + " and " + at + " redefine " + decl.prop + " under the same selector and conditions");
        }
        declarations.set(key, { rule, value: decl.value, at });
        const custom = decl.prop.startsWith("--");
        if (custom) {
          definitions.set(decl.prop, at);
          if (!dependencies.has(decl.prop)) dependencies.set(decl.prop, new Set());
          if (/^--(?:v\d+-|ui\d+-)|-v\d+(?:-|$)/.test(decl.prop)) {
            failures.push(at + " uses a release number in design token " + decl.prop);
          }
        }
        for (const [, name, delimiter] of decl.value.matchAll(/\bvar\(\s*(--[\w-]+)\s*([,)])/g)) {
          if (delimiter === ")") references.set(name, at);
          if (custom) dependencies.get(decl.prop).add(name);
          else used.add(name);
        }
      }
    });
  }
  for (const name of used) {
    for (const dependency of dependencies.get(name) || []) used.add(dependency);
  }
  for (const [name, at] of definitions) {
    if (!used.has(name)) failures.push(at + " defines unused design token " + name);
  }
  for (const [name, at] of references) {
    if (!definitions.has(name) && !runtimeProperties.has(name)) failures.push(at + " references undefined design token " + name);
  }
  return { counts, failures };
}

function main() {
  const root = path.resolve(__dirname, "..");
  const read = file => fs.readFileSync(path.join(root, file), "utf8");
  const index = read("index.html");
  const core = fs.readdirSync(path.join(root, "src/core")).filter(file => file.endsWith(".js"));
  const runtime = [index, read("src/app.js"), ...core.map(file => read("src/core/" + file))].join("\n");
  const context = { window: {} };
  vm.runInNewContext(read("src/core/build.js"), context);
  const build = context.window.MINI4WD_BUILD_META;
  const stylesheets = styleSources.map(([file]) => file);
  const { counts, failures } = auditStyles(stylesheets.map(file => [file, read(file)]), runtime, build.surfaces);
  const actual = fs.readdirSync(path.join(root, "src/styles")).filter(file => file.endsWith(".css"));
  for (const file of actual) {
    if (!stylesheets.includes("src/styles/" + file)) failures.push("Unregistered production stylesheet " + file);
  }
  console.log(JSON.stringify({ version: build.version, stylesheets, counts, hardProblems: failures }, null, 2));
  if (failures.length) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = { auditStyles };
