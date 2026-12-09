"use strict";

const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const { startServer, browserPath, installNetworkStubs } = require("./qa-match-simulation.cjs");

const screens = ["operator", "bracket", "viewer", "tv", "db", "dashboard", "admin", "lobby", "login"];
const displays = [
  [320, 720], [390, 844], [760, 900], [761, 900], [1365, 900], [1920, 1080],
  [390, 844, "forced"], [1365, 900, "print"]
];

function readBaseline(ref) {
  const git = args => execFileSync("git", args, { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
  const commit = git(["rev-parse", "--verify", "--end-of-options", ref + "^{commit}"]).trim();
  const html = git(["show", commit + ":index.html"]);
  const sheets = new Map();
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/\brel=["']stylesheet["']/i.test(tag)) continue;
    const file = tag.match(/\bhref=["']([^"'?#]+)/i)?.[1];
    if (!file || !file.startsWith("src/styles/")) throw Error("Unexpected baseline stylesheet: " + tag);
    sheets.set(file, git(["show", commit + ":" + file]));
  }
  if (!sheets.size) throw Error("No published stylesheets in " + ref);
  return sheets;
}

async function prepareTournament() {
  state = makeInitialState(5);
  state.tournament.name = "스타일 검증 대회";
  state.tournament.venue = "테스트 경기장";
  state.settings.matchMode = "ggp";
  state.settings.laneCount = 5;
  state.inputText = Array.from({ length: 36 }, (_, i) => "테스트 레이서 " + (i + 1) + "/테스트팀").join("\n");
  state.qualifierRounds = makeQualifierRounds(5, "ggp");
  activeRoundIndex = 0;
  renderOperator();
  await startTournamentAsync();
  const stage = state.qualifierRounds[0].stages[0];
  for (const group of stage.groups.slice(0, 3)) {
    group.advanceIds = [group.slots[0].id];
    group.ggpResultConfirmed = true;
  }
  renderOperator();
  return makePublicStatePayload(exportState());
}

function renderScreen({ screen, payload }) {
  switch (screen) {
    case "operator": renderOperator(); break;
    case "bracket": renderOperator(); break;
    case "viewer": renderMobileSnapshot(payload); break;
    case "tv": renderTvSnapshot(payload); break;
    case "db": renderDbPage(); break;
    case "dashboard": renderDashboardPage(); break;
    case "admin": renderAdminPage(); break;
    case "lobby": renderLiveLobbyWithData([], [], [{ venueId: "qa", venueName: "테스트 경기장" }]); break;
    case "login": renderLoginPage(); break;
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  if (screen === "bracket") document.querySelector(".current-stage")?.scrollIntoView({ block: "start", behavior: "instant" });
}

function compareStyles() {
  const current = [...document.querySelectorAll('link[rel="stylesheet"]:not([data-qa-baseline])')];
  const baseline = [...document.querySelectorAll("link[data-qa-baseline]")];
  const elements = [document.documentElement, document.body, ...document.querySelectorAll("#app, #app *")];
  const keys = [...getComputedStyle(document.body)].filter(key => !key.startsWith("--"));
  const pseudos = [null, "::before", "::after"];
  function snapshot(element, pseudo) {
    const style = getComputedStyle(element, pseudo);
    if (pseudo && ["none", "normal"].includes(style.content)) return "";
    return keys.map(key => style.getPropertyValue(key)).join("\x01");
  }
  const after = elements.map(el => pseudos.map(pseudo => snapshot(el, pseudo)));
  const examples = [];
  let changes = 0;
  try {
    current.forEach(link => { link.disabled = true; });
    baseline.forEach(link => { link.media = "all"; });
    elements.forEach((el, i) => pseudos.forEach((pseudo, j) => {
      const before = snapshot(el, pseudo);
      if (before === after[i][j]) return;
      changes++;
      if (examples.length >= 3) return;
      const oldValues = before.split("\x01");
      const newValues = after[i][j].split("\x01");
      const k = oldValues.findIndex((value, index) => value !== newValues[index]);
      examples.push({ element: el.tagName + "." + el.className, pseudo, property: keys[k], before: oldValues[k], after: newValues[k] });
    }));
  } finally {
    baseline.forEach(link => { link.media = "not all"; });
    current.forEach(link => { link.disabled = false; });
  }
  return { changes, examples, properties: keys.length };
}

async function run() {
  const ref = process.argv[2];
  if (!ref) throw Error("Usage: npm run qa:style-parity -- <baseline Git revision>");
  const sheets = readBaseline(ref);
  const server = await startServer(0);
  const origin = "http://127.0.0.1:" + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: browserPath() || undefined });
    let comparisons = 0;
    let failures = 0;
    for (const [width, height, mode = "screen"] of displays) {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.emulateMedia({ media: mode === "print" ? "print" : "screen", forcedColors: mode === "forced" ? "active" : "none" });
      await installNetworkStubs(page);
      await page.route("**/*?qa-style-baseline", route => {
        const file = new URL(route.request().url()).pathname.slice(1);
        return route.fulfill({ contentType: "text/css", body: sheets.get(file) });
      });
      page.on("dialog", dialog => dialog.accept());
      await page.goto(origin + "/");
      await page.waitForFunction(() => document.documentElement.dataset.uiSurface === "operator");
      const payload = await page.evaluate(prepareTournament);
      await page.evaluate(files => Promise.all(files.map(file => new Promise((resolve, reject) => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.media = "not all";
        link.dataset.qaBaseline = "";
        link.href = file + "?qa-style-baseline";
        link.onload = resolve;
        link.onerror = () => reject(Error("Failed to load " + file));
        document.head.append(link);
      }))), [...sheets.keys()]);
      for (const screen of screens) {
        await page.evaluate(renderScreen, { screen, payload });
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        const result = await page.evaluate(compareStyles);
        comparisons++;
        if (result.changes) {
          failures++;
          console.error(JSON.stringify({ screen, width, height, mode, ...result }));
        }
      }
      await page.close();
    }
    console.log(comparisons + " screen comparisons against " + ref + ", " + failures + " differed.");
    if (failures) process.exitCode = 1;
  } finally {
    try { await browser?.close(); } finally { server.close(); }
  }
}

run().catch(error => { console.error(error.message); process.exitCode = 1; });
