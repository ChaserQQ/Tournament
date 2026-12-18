"use strict";

const { execFileSync } = require("node:child_process");
const path = require("node:path");
const vm = require("node:vm");
const { assets, scripts } = require("./build-hosting.cjs");
const styles = require("./style-sources.cjs");

// Compare with committed assets, even if the local checkout uses Windows line endings.
const root = path.join(__dirname, "..");
const git = args => execFileSync("git", args, { cwd: root, maxBuffer: 16 * 1024 * 1024 });
function normalized(file, bytes) {
  return /\.(html|js|css|txt)$/.test(file) ? Buffer.from(bytes.toString("utf8").replace(/\r\n/g, "\n")) : bytes;
}

async function main() {
  const sha = git(["rev-parse", "HEAD"]).toString().trim();
  const committed = file => git(["show", sha + ":" + file]);
  const files = new Map(assets.map(file => [file, normalized(file, committed(file))]));
  const context = { window: {} };
  vm.runInNewContext(files.get("src/core/build.js").toString(), context);
  const build = context.window.MINI4WD_BUILD_META;
  const versions = new Map([...scripts, ...styles].map(([file, key]) => [file, build.assets[key]]));
  versions.set("og-image.png", build.assets.og);
  const site = JSON.parse(committed("firebase.json")).hosting.site;
  const origins = ["https://" + site + ".web.app/", "https://chaserqq.github.io/Tournament/"];
  const nonce = sha + "-" + Date.now();
  for (const base of origins) {
    const results = await Promise.allSettled([...files].map(async ([file, expected]) => {
      const url = new URL(file, base);
      if (versions.has(file)) url.searchParams.set("v", versions.get(file));
      url.searchParams.set("verify", nonce);
      const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw Error("HTTP " + response.status);
      if (!normalized(file, Buffer.from(await response.arrayBuffer())).equals(expected)) throw Error("content differs");
    }));
    let passed = 0;
    const names = [...files.keys()];
    for (const [i, result] of results.entries()) {
      if (result.status === "fulfilled") passed++;
      else console.error(base + names[i] + " — " + result.reason.message);
    }
    console.log(base + " " + passed + "/" + files.size + " public files match " + sha.slice(0, 12));
    if (passed !== files.size) process.exitCode = 1;
    const repositoryFiles = ["AGENTS.md", "package.json", "tools/build-hosting.cjs"];
    for (const file of repositoryFiles) {
      const url = new URL(file, base);
      url.searchParams.set("verify", nonce);
      const response = await fetch(url, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(30000) });
      if (response.status !== 404) throw Error(base + file + " — expected HTTP 404, got " + response.status);
    }
    console.log(base + " repository-only paths returned HTTP 404 (" + repositoryFiles.length + "/" + repositoryFiles.length + ")");
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
