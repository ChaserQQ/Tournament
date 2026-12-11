"use strict";

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { marked } = require("marked");

function verifyProjectFiles(files, assets, read) {
  const published = new Set(assets);
  const failures = [];
  const docs = new Set();
  const editions = new Map();
  const directories = new Set(["."]);
  for (const file of files) {
    if (/^src\/.*\.(?:[cm]?js|css)$/i.test(file) && !published.has(file)) {
      failures.push(file + " is outside the public asset manifest");
    }
    if (/^(?:docs\/.*|[^/]+)\.md$/i.test(file)) {
      docs.add(file);
      const match = /^(.+)[-_]v\d+(?:\.\d+)*\.md$/i.exec(file);
      if (match) {
        const topic = match[1];
        if (!editions.has(topic)) editions.set(topic, []);
        editions.get(topic).push(file);
      }
    }
    for (let dir = path.posix.dirname(file); !directories.has(dir); dir = path.posix.dirname(dir)) {
      directories.add(dir);
    }
  }
  const reachable = new Set(["README.md"]);
  for (const from of reachable) {
    if (!files.has(from)) throw Error("Missing project document: " + from);
    marked.walkTokens(marked.lexer(read(from)), token => {
      if (token.type !== "link" && token.type !== "image") return;
      const href = token.href.split(/[?#]/, 1)[0];
      if (!href || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return;
      const target = decodeURIComponent(href);
      const relative = target.startsWith("/") ? target.slice(1) : path.posix.join(path.posix.dirname(from), target);
      const file = path.posix.normalize(relative).replace(/\/$/, "");
      if (!files.has(file) && !directories.has(file)) failures.push(from + " links to missing " + target);
      if (token.type === "link" && docs.has(file)) reachable.add(file);
    });
  }
  for (const file of docs) {
    if (!reachable.has(file)) failures.push(file + " cannot be reached from README.md");
  }
  if (failures.length) throw Error(failures.join("\n"));
  // Concurrently supported protocol versions can legitimately have separate guides.
  return [...editions.values()].filter(group => group.length > 1);
}

function verifyRepository(root, assets) {
  const list = args => execFileSync("git", ["ls-files", "-z", ...args], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const paths = [...list(["--cached"]), ...list(["--others", "--exclude-standard", "--", "src", "docs"])];
  const files = new Set(paths.filter(file => fs.existsSync(path.join(root, file))));
  const review = verifyProjectFiles(files, assets, file => fs.readFileSync(path.join(root, file), "utf8"));
  for (const group of review) console.warn("Review whether these guides cover distinct supported versions: " + group.join(", "));
}

module.exports = { verifyRepository, verifyProjectFiles };
