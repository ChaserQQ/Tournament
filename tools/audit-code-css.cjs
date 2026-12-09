"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const postcss = require("postcss");

const root = path.resolve(__dirname, "..");
const stylesheets = ["src/styles/app.css", "src/styles/operator-mobile.css"];
const runtimeFiles = ["index.html", "src/app.js", ...fs.readdirSync(path.join(root, "src/core")).map(file => "src/core/" + file)];
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const runtime = runtimeFiles.map(read).join("\n");
const versionedClasses = new Map();
const declarations = new Map();
const failures = [];
const counts = { rules: 0, declarations: 0, important: 0 };
const context = { window: {} };
vm.runInNewContext(read("src/core/build.js"), context);
const build = context.window.MINI4WD_BUILD_META;
const index = read("index.html");
if (!Number.isInteger(build?.version)) failures.push("Missing release version");
for (const [file, key] of [
  [stylesheets[0], "css"], [stylesheets[1], "operatorMobileCss"],
  ["src/app.js", "app"], ["src/core/build.js", "build"]
]) {
  const version = build?.assets?.[key];
  if (!Number.isInteger(version) || !index.includes(file + "?v=" + version + '"')) {
    failures.push(file + " does not match its published asset version");
  }
}

// Compare only identical selectors under identical at-rules. A different media
// condition, priority, property value or selector list can serve a distinct state.
for (const file of stylesheets) {
  const sheet = postcss.parse(read(file), { from: file });
  sheet.walkRules(rule => {
    const atRules = [];
    for (let parent = rule.parent; parent.type !== "root"; parent = parent.parent) {
      if (parent.type !== "atrule" || /keyframes$/i.test(parent.name)) return;
      atRules.unshift([parent.name, parent.params]);
    }
    counts.rules++;
    const selectors = rule.selectors.slice().sort();
    for (const match of rule.selector.matchAll(/\.([-\w]+-v\d+)\b/g)) {
      versionedClasses.set(match[1], file + ":" + rule.source.start.line);
    }
    const scope = JSON.stringify([atRules, selectors]);
    for (const decl of rule.nodes) {
      if (decl.type !== "decl") continue;
      counts.declarations++;
      if (decl.important) counts.important++;
      const key = JSON.stringify([scope, decl.prop, Boolean(decl.important), decl.value]);
      const location = file + ":" + decl.source.start.line;
      if (declarations.has(key)) {
        failures.push(`${declarations.get(key)} and ${location} repeat ${decl.prop} under the same selector and conditions`);
      }
      declarations.set(key, location);
    }
  });
}

for (const [name, location] of versionedClasses) {
  if (!runtime.includes(name)) failures.push(`${location} references an unused class .${name}`);
}
console.log(JSON.stringify({ build, stylesheets, counts, hardProblems: failures }, null, 2));
if (failures.length) process.exitCode = 1;
