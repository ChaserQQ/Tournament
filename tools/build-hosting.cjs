"use strict";

const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const publicDir = "dist/hosting";
const output = path.join(root, publicDir);
const scripts = [
  ["src/core/config.js", "config"],
  ["src/core/build.js", "build"],
  ["src/core/race-rules.js", "core"],
  ["src/core/local-recovery.js", "core"],
  ["src/core/live-metrics.js", "metrics"],
  ["src/workspace.js", "app"],
  ["src/reports.js", "app"],
  ["src/operator-views.js", "app"],
  ["src/app.js", "app"]
];
const assets = [
  "index.html", "og-image.png", "src/fonts/race-console-kr.woff2", "src/fonts/OFL.txt",
  "src/fonts/barlow-condensed-bold-italic.ttf", "src/fonts/barlow-OFL.txt",
  ...scripts.map(([file]) => file),
  ...require("./style-sources.cjs").map(([file]) => file)
];

function checkDirectory(directory, prefix = "") {
  if (!fs.existsSync(directory)) return;
  if (!fs.lstatSync(directory).isDirectory()) throw new Error("Invalid hosting output directory");
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory() && assets.some(file => file.startsWith(name + "/"))) {
      checkDirectory(path.join(directory, entry.name), name + "/");
    } else if (!entry.isFile() || !assets.includes(name)) {
      throw new Error(`Unexpected file in hosting output: ${name}. Move it out of ${publicDir} and rebuild.`);
    }
  }
}

if (require.main === module) {
  checkDirectory(output);
  for (const file of assets) {
    const destination = path.join(output, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(root, file), destination);
  }
  console.log(`Prepared ${assets.length} public files for Hosting.`);
}

module.exports = { assets, scripts, publicDir };
