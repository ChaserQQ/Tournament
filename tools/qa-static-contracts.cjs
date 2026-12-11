"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { assets, scripts } = require("./build-hosting.cjs");
const { startServer } = require("./qa-browser.cjs");
const styles = require("./style-sources.cjs");
const { verifyEntry, verifyScripts, verifyIndexes } = require("./verify-static.js");
const { verifyProjectFiles } = require("./verify-repository.cjs");

const build = { title: "Fixture", assets: Object.fromEntries([...scripts, ...styles].map(([, key]) => [key, 1])) };
const scriptTags = scripts.map(([file]) => '<script src="' + file + '?v=1"></script>');
const links = styles.map(([file]) => '<link href="' + file + '?v=1" rel="stylesheet">');
const html = (tags = scriptTags, sheets = links) =>
  '<title>Fixture</title>' + sheets.join("\n") + '<div id="app"></div>' + tags.join("\n");

test("the QA browser receives only the public application files", async t => {
  const fs = require("node:fs/promises");
  const path = require("node:path");
  const server = await startServer();
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port + "/";
  for (const file of ["", ...assets]) {
    const response = await fetch(base + file + "?v=test");
    assert.equal(response.status, 200, file);
    const expected = await fs.readFile(path.join(__dirname, "..", file || "index.html"));
    assert.ok(expected.equals(Buffer.from(await response.arrayBuffer())), file);
  }
  assert.equal((await fetch(base + "favicon.ico")).status, 204);
  for (const file of ["AGENTS.md", "package.json", "tools/build-hosting.cjs"]) {
    assert.equal((await fetch(base + file)).status, 404, file);
  }
});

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
    ["second.js", "function second() { function format() {} } first(); second();"]
  ]);
  verifyScripts([["strict.js", '"use strict";'], ["classic.js", "with ({}) {}"]]);
  assert.throws(() => verifyScripts([["a.js", "function run() {}"], ["b.js", "function run() {}"]]), /Duplicate function run/);
  assert.throws(() => verifyScripts([["a.js", "function outer() { function run() {} function run() {} }"]]), /Duplicate function run/);
  assert.throws(() => verifyScripts([["a.js", "const item = 1"], ["b.js", "const item = 2"]]), SyntaxError);
});

test("runtime references include inline handlers, callbacks, dispatch names and explicit exports", () => {
  const handlers = verifyEntry(html() + '<button onclick="openRace()">Open</button><!-- onclick="retired()" -->', build);
  const sources = [
    ["core.js", "function openRace() { schedule(drawRace); } function drawRace() {} function shareRace() {}"],
    ["app.js", "function renderHeat() {} function updateHeat() {} window.share = shareRace; window['renderHeat'](); document.body.innerHTML = `<button onclick=\"updateHeat()\">`;"]
  ];
  verifyScripts(sources, handlers);
  assert.throws(() => verifyScripts([...sources, ["old.js", "function retired() { helper(); } function helper() { retired(); } // helper()"]], handlers),
    error => error.message.includes("old.js:1 retired") && error.message.includes("old.js:1 helper"));
});

test("current guides are reachable from the README and production sources belong to the manifest", () => {
  const contents = new Map([
    ["README.md", "See [guide][guide].\n\n[guide]: docs/guide.md#start\n\n`[example](unused.md)`"],
    ["docs/guide.md", "[rules](rules.md) · [source](../src/app.js)"],
    ["docs/rules.md", "[guide](guide.md)"],
    ["src/app.js", ""]
  ]);
  const verify = () => verifyProjectFiles(new Set(contents.keys()), ["src/app.js"], file => contents.get(file));
  assert.deepEqual(verify(), []);
  for (const file of ["setup-v1.md", "setup-v2.md"]) {
    contents.set("docs/" + file, "Guide");
    contents.set("docs/guide.md", contents.get("docs/guide.md") + " [guide](" + file + ")");
  }
  assert.deepEqual(verify(), [["docs/setup-v1.md", "docs/setup-v2.md"]]);
  contents.set("docs/past.md", "[see also](past.md)");
  contents.set("src/old/helper.js", "");
  contents.set("src/old/theme.css", "");
  contents.set("docs/rules.md", "[moved](missing.md)");
  assert.throws(verify, error => [
    "docs/past.md cannot be reached", "src/old/helper.js is outside", "src/old/theme.css is outside",
    "docs/rules.md links to missing missing.md"
  ].every(message => error.message.includes(message)));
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
