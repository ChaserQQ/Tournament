"use strict";

const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const vm = require("node:vm");
const { assets } = require("./build-hosting.cjs");

const root = path.join(__dirname, "..");
const publicPaths = new Map(assets.map(file => ["/" + file, file]));
publicPaths.set("/", "index.html");

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp"
};

function startServer(port = 0) {
  const server = http.createServer((req, res) => {
    const pathname = (req.url || "/").split("?")[0];
    res.setHeader("Cache-Control", "no-store");
    if (pathname === "/favicon.ico") {
      res.writeHead(204).end();
      return;
    }
    const file = publicPaths.get(pathname);
    if (!file) {
      res.writeHead(404).end("not found");
      return;
    }
    fs.readFile(path.join(root, file), (error, bytes) => {
      if (error) res.writeHead(500).end("Unable to read public file");
      else res.writeHead(200, { "Content-Type": mime[path.extname(file)] }).end(bytes);
    });
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve(server);
    });
  });
}

function readBuildMeta() {
  const filename = path.join(root, "src/core/build.js");
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(filename, "utf8"), context, { filename });
  return context.window.MINI4WD_BUILD_META;
}

function browserPath() {
  return process.env.MINI4WD_BROWSER_PATH || [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  ].find(file => fs.existsSync(file));
}

function launchBrowser() {
  const { chromium } = require("playwright");
  return chromium.launch({ headless: true, executablePath: browserPath() });
}

function installFirebaseStub(page, firebaseStub) {
  return page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/")) {
      return route.fulfill({ contentType: "application/javascript; charset=utf-8", body: firebaseStub });
    }
    if (url.hostname === "127.0.0.1") return route.continue();
    return route.abort("blockedbyclient");
  });
}

module.exports = { startServer, launchBrowser, readBuildMeta, installFirebaseStub };
