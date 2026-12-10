"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { scripts } = require("./build-hosting.cjs");
const styles = require("./style-sources.cjs");
const { verifyEntry, verifyScripts, verifyIndexes } = require("./verify-static.js");

const build = { title: "Fixture", assets: Object.fromEntries([...scripts, ...styles].map(([, key]) => [key, 1])) };
const scriptTags = scripts.map(([file]) => '<script src="' + file + '?v=1"></script>');
const links = styles.map(([file]) => '<link href="' + file + '?v=1" rel="stylesheet">');
const html = (tags = scriptTags, sheets = links) =>
  '<title>Fixture</title>' + sheets.join("\n") + '<div id="app"></div>' + tags.join("\n");

test("checks the HTML that browsers load, independent of attribute order and comments", () => {
  verifyEntry(html() + "<!-- 도움말 " + scriptTags.at(-1) + " -->", build);
  assert.throws(() => verifyEntry(html([...scriptTags, scriptTags.at(-1)]), build), /script URL, order or count/);
  assert.throws(() => verifyEntry(html(scriptTags.slice().reverse()), build), /script URL, order or count/);
  assert.throws(() => verifyEntry(html(scriptTags, links.slice(1)), build), /Stylesheet URL, order or count/);
  const stale = [...links];
  stale[0] = stale[0].replace("?v=1", "?v=2");
  assert.throws(() => verifyEntry(html(scriptTags, stale), build), /Stylesheet URL, order or count/);
});

test("checks classic script execution order as well as tag order", () => {
  const deferred = scriptTags.map(tag => tag.replace("<script ", "<script defer "));
  verifyEntry(html(deferred), build);
  assert.throws(() => verifyEntry(html([deferred[0], ...scriptTags.slice(1)]), build), /deferred dependency/);
  assert.throws(() => verifyEntry(html([scriptTags[0].replace("<script ", "<script async "), ...scriptTags.slice(1)]), build), /ordered dependencies/);
});

test("helper names and old UI copy can be reused in independent scopes", () => {
  verifyScripts([
    ["first.js", "function first() { function format() {} } // 도움말 function first() {}"],
    ["second.js", "function second() { function format() {} }"]
  ]);
  verifyScripts([["strict.js", '"use strict";'], ["classic.js", "with ({}) {}"]]);
  assert.throws(() => verifyScripts([["a.js", "function run() {}"], ["b.js", "function run() {}"]]), /Duplicate function run/);
  assert.throws(() => verifyScripts([["a.js", "function outer() { function run() {} function run() {} }"]]), /Duplicate function run/);
  assert.throws(() => verifyScripts([["a.js", "const item = 1"], ["b.js", "const item = 2"]]), SyntaxError);
});

test("checks indexes on the paths queried by the app", () => {
  const rules = structuredClone(require("../database.rules.json").rules);
  rules.publicLive[".indexOn"].reverse();
  rules.publicLive[".indexOn"].push("anotherField");
  verifyIndexes(rules);
  rules.actionLogs.$venueId.$tournamentId = {};
  rules.unrelated = { ".indexOn": "createdAt" };
  assert.throws(() => verifyIndexes(rules), /Missing RTDB index actionLogs/);
});
