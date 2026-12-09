"use strict";

const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist", "hosting");
const assets = [
  "index.html", "og-image.png", "page-logo.png",
  "src/core/config.js", "src/core/build.js", "src/core/race-rules.js",
  "src/core/local-recovery.js", "src/app.js",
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
      throw new Error(`Unexpected file in hosting output: ${name}`);
    }
  }
}

checkDirectory(output);
for (const file of assets) {
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(root, file), destination);
}
console.log(`Prepared ${assets.length} public files for Hosting.`);
