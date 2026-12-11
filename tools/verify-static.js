"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const acorn = require("acorn");
const walk = require("acorn-walk");
const { parse } = require("parse5");
const { assets, scripts, publicDir } = require("./build-hosting.cjs");
const styles = require("./style-sources.cjs");
const { verifyRepository } = require("./verify-repository.cjs");

function verifyEntry(html, build) {
  const localScripts = [];
  const stylesheets = [];
  const titles = [];
  const handlers = [];
  let appRoots = 0;

  function visit(node) {
    const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]));
    for (const [name, value] of Object.entries(attrs)) {
      if (/^on[a-z]+$/i.test(name)) handlers.push(value);
    }
    switch (node.tagName) {
      case "script":
        assert.ok(attrs.src, "index.html contains an inline or empty script");
        if (!/^(?:https?:)?\/\//i.test(attrs.src)) {
          assert.ok(!("async" in attrs), "The local scripts have ordered dependencies: " + attrs.src);
          assert.ok(!attrs.type || /^(?:text|application)\/javascript$/i.test(attrs.type), "Expected a classic script: " + attrs.src);
          localScripts.push({ src: attrs.src.replace(/^\.\//, ""), deferred: "defer" in attrs });
        }
        break;
      case "link":
        if (attrs.rel?.toLowerCase().split(/\s+/).includes("stylesheet")) {
          stylesheets.push((attrs.href || "").replace(/^\.\//, ""));
        }
        break;
      case "style":
        throw Error("index.html contains an inline stylesheet");
      case "title":
        titles.push(node.childNodes.map(child => child.value || "").join("").trim());
        break;
    }
    if (attrs.id === "app") appRoots++;
    for (const child of node.childNodes || []) visit(child);
  }
  visit(parse(html));
  const url = ([file, key]) => {
    assert.ok(Number.isInteger(build.assets[key]) && build.assets[key] > 0, "Missing asset version: " + key);
    return file + "?v=" + build.assets[key];
  };
  assert.equal(appRoots, 1, "Expected one app mount point");
  assert.deepEqual(titles, [build.title], "Page title disagrees with the release metadata");
  assert.deepEqual(stylesheets, styles.map(url), "Stylesheet URL, order or count disagrees with the release manifest");
  assert.deepEqual(localScripts.map(script => script.src), scripts.map(url), "Local script URL, order or count disagrees with the release manifest");
  // A deferred dependency runs after every non-deferred classic script.
  const deferred = localScripts.findIndex(script => script.deferred);
  assert.ok(deferred < 0 || localScripts.slice(deferred).every(script => script.deferred), "A dependent script will run before a deferred dependency");
  return handlers;
}

function verifyFunctionReferences(programs, globals, handlers) {
  const roots = new Set();
  const references = new Map();
  // String-based dispatch and generated HTML can call a classic global by name.
  function addNames(text, targets) {
    for (const word of text.match(/[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*/gu) || []) {
      if (globals.has(word)) targets.add(word);
    }
  }
  for (const handler of handlers) addNames(handler, roots);
  for (const program of programs) {
    for (const statement of program.body) {
      let targets = roots;
      if (statement.type === "FunctionDeclaration") {
        targets = new Set();
        references.set(statement.id.name, targets);
      }
      walk.simple(statement, {
        Identifier(node) { if (globals.has(node.name)) targets.add(node.name); },
        MemberExpression(node) {
          if (!node.computed && globals.has(node.property.name)) targets.add(node.property.name);
        },
        Literal(node) { if (typeof node.value === "string") addNames(node.value, targets); },
        TemplateElement(node) { addNames(node.value.cooked ?? node.value.raw, targets); }
      });
    }
  }
  const reachable = new Set(roots);
  for (const name of reachable) {
    for (const dependency of references.get(name)) reachable.add(dependency);
  }
  const unused = [...globals].filter(([name]) => !reachable.has(name));
  if (unused.length) throw Error("Global functions without a runtime reference:\n" +
    unused.map(([name, at]) => at + " " + name).join("\n"));
}

function verifyScripts(sources, handlers = []) {
  const globals = new Map();
  const programs = [];
  for (const [file, source] of sources) {
    let ast;
    try {
      ast = acorn.parse(source, { ecmaVersion: "latest", sourceType: "script", locations: true });
    } catch (error) {
      throw Error(file + ": " + error.message);
    }
    function checkScope(statements, declared) {
      for (const node of statements) {
        if (node.type !== "FunctionDeclaration") continue;
        const name = node.id.name;
        const at = file + ":" + node.loc.start.line;
        assert.ok(!declared.has(name), "Duplicate function " + name + " at " + at + " and " + declared.get(name));
        declared.set(name, at);
      }
    }
    checkScope(ast.body, globals);
    programs.push(ast);
    walk.simple(ast, {
      BlockStatement(block) { checkScope(block.body, new Map()); },
      SwitchStatement(node) { checkScope(node.cases.flatMap(arm => arm.consequent), new Map()); }
    });
  }
  // Classic scripts also share top-level lexical bindings across files.
  // Each file's directive prologue was checked above. Keep the first file's
  // strict mode from incorrectly applying to a separate classic script.
  new vm.Script(";\n" + sources.map(([, source]) => source.replace(/^#![^\n]*/, "")).join("\n;\n"), { filename: "published-scripts.js" });
  verifyFunctionReferences(programs, globals, handlers);
}

function verifyIndexes(rules) {
  const queries = [
    [["publicLive"], ["updatedAt", "status", "venueId"]],
    [["publicHistory"], ["createdAt", "endedAtISO", "venueId"]],
    [["tournaments"], ["venueId", "updatedAt"]],
    [["privateResultLogs", "*"], ["createdAt", "endedAtISO"]],
    [["actionLogs", "*", "*"], ["createdAt"]]
  ];
  for (const [segments, fields] of queries) {
    let node = rules;
    for (const segment of segments) {
      const key = segment === "*" ? Object.keys(node || {}).find(k => k.startsWith("$")) : segment;
      node = node?.[key];
    }
    const indexes = [node?.[".indexOn"]].flat();
    for (const field of fields) assert.ok(indexes.includes(field), "Missing RTDB index " + segments.join("/") + " on " + field);
  }
}

function main() {
  const root = path.resolve(__dirname, "..");
  const read = file => fs.readFileSync(path.join(root, file), "utf8");
  const config = JSON.parse(read("firebase.json"));
  assert.equal(config.hosting.public, publicDir, "Hosting must publish the checked asset directory");
  assert.ok(config.hosting.site && JSON.parse(read(".firebaserc")).projects.default, "Missing Hosting site or Firebase project");
  assert.ok(config.hosting.predeploy?.includes("node tools/build-hosting.cjs"), "Hosting must prepare the allowlisted public files");
  verifyIndexes(JSON.parse(read(config.database.rules)).rules);

  for (const file of assets) {
    const stat = fs.statSync(path.join(root, file));
    assert.ok(stat.isFile() && stat.size > 0, "Missing or empty public asset: " + file);
  }
  const sources = scripts.map(([file]) => [file, read(file)]);
  const context = { window: {} };
  vm.runInNewContext(read("src/core/build.js"), context, { filename: "src/core/build.js" });
  const build = context.window.MINI4WD_BUILD_META;
  assert.ok(Number.isInteger(build?.version) && build.version > 0, "Invalid release version");
  assert.equal(build.assets.build, build.version, "Build script and release version differ");
  assert.ok(build.label && build.title, "Missing release label or title");
  verifyScripts(sources, verifyEntry(read("index.html"), build));
  verifyRepository(root, assets);
  console.log("Verified release v" + build.version + ", " + assets.length + " public assets and RTDB query indexes.");
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { verifyEntry, verifyScripts, verifyIndexes };
