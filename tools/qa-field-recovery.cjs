"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { startServer, launchBrowser } = require("./qa-browser.cjs");
const port = Number(process.env.MINI4WD_QA_MATCH_PORT || 4179);

const project = "demo-mtm-field";
const namespace = project + "-default-rtdb";
const appUrl = "http://127.0.0.1:" + port;
const email = "race-official@example.test";
const password = "emulated-race-official";
const sdkHashes = {
  "firebase-app-compat.js": "8912da846b0424822a8ca681e0021bc9281a089313966c5f97bad82d02cb9f65",
  "firebase-database-compat.js": "f95f56f0317409ef36dc04e3d0cde031ff3d2b9303f3d2f654fb7199342a042c",
  "firebase-auth-compat.js": "d08600699f3d17864b1e133b8d4e0a5a94ac62756b6ffdd9e4516b457800de61"
};
const sdkFiles = new Map();

async function releaseSdk(url) {
  const name = path.basename(url.pathname);
  if (!sdkFiles.has(url.href)) {
    const response = await fetch(url.href);
    assert.equal(response.status, 200);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(createHash("sha256").update(bytes).digest("hex"), sdkHashes[name], "Firebase browser SDK changed");
    sdkFiles.set(url.href, bytes);
  }
  return sdkFiles.get(url.href);
}

async function setupOfficial() {
  const account = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=local", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  assert.equal(account.status, 200, "local official signup");
  const { localId } = await account.json();
  const profile = await fetch(`http://127.0.0.1:9000/userProfiles/${localId}.json?ns=${namespace}`, {
    method: "PUT", headers: { Authorization: "Bearer owner" },
    body: JSON.stringify({ uid: localId, email, role: "venue", approved: true, venueId: "field", venueName: "field", permissions: { operate: true, dashboard: true } })
  });
  assert.equal(profile.status, 200, "local official permissions");
}

async function useEmulators(context) {
  await context.route("**/*", async route => {
    const url = new URL(route.request().url());
    const name = path.basename(url.pathname);
    if (url.hostname === "www.gstatic.com" && /^firebase-(app|database|auth)-compat\.js$/.test(name)) {
      return route.fulfill({ body: await releaseSdk(url), contentType: "application/javascript", headers: { "Access-Control-Allow-Origin": "*" } });
    }
    if (url.hostname === "cdn.jsdelivr.net") return route.fulfill({ body: "", contentType: "application/javascript", headers: { "Access-Control-Allow-Origin": "*" } });
    if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") return route.abort();
    if (url.origin === appUrl && url.pathname === "/src/core/config.js") {
      const config = fs.readFileSync(path.join(__dirname, "../src/core/config.js"), "utf8");
      return route.fulfill({ contentType: "application/javascript", body: config + `
        firebase.initializeApp({ projectId: "${project}", apiKey: "local", authDomain: "localhost", databaseURL: "https://${namespace}.firebaseio.com" });
        firebase.database().useEmulator("127.0.0.1", 9000);
        firebase.auth().useEmulator("http://127.0.0.1:9099", { disableWarnings: true });
      ` });
    }
    return route.continue();
  });
}

async function checkVenueRequest(browser) {
  const context = await browser.newContext();
  try {
    await useEmulators(context);
    const page = await context.newPage();
    await page.goto(appUrl + "/#view=login");
    await page.getByRole("button", { name: "경기장 계정 신청" }).click();
    await page.getByLabel("이메일").fill("pending-field@example.test");
    await page.getByLabel("비밀번호").fill(password);
    await page.getByLabel("경기장명").fill("신청 경기장");
    await page.getByRole("button", { name: "승인 신청" }).click();
    await page.getByRole("heading", { name: "승인 대기" }).waitFor();
    const profile = await page.evaluate(async () => {
      const uid = firebase.auth().currentUser.uid;
      return (await firebase.database().ref("userProfiles/" + uid).get()).val();
    });
    assert.equal(profile.venueName, "신청 경기장");
    assert.equal(profile.approved, false);
    assert.equal(profile.role, "pending");
  } finally {
    await context.close();
  }
}

async function run() {
  assert.equal(process.env.GCLOUD_PROJECT, project);
  assert.match(process.env.FIREBASE_DATABASE_EMULATOR_HOST || "", /^(localhost|127\.0\.0\.1):9000$/);
  assert.match(process.env.FIREBASE_AUTH_EMULATOR_HOST || "", /^(localhost|127\.0\.0\.1):9099$/);
  await setupOfficial();
  const server = await startServer(port);
  let browser;
  try {
    browser = await launchBrowser();
    await checkVenueRequest(browser);
    const official = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const audience = await browser.newContext();
    await Promise.all([useEmulators(official), useEmulators(audience)]);
    const page = await official.newPage();
    const dialogs = [];
    page.on("dialog", async dialog => {
      dialogs.push(dialog.message());
      await dialog.accept();
    });
    page.setDefaultTimeout(20000);
    await page.goto(appUrl + "/#view=login");
    await page.getByLabel("이메일", { exact: true }).fill(email);
    await page.getByLabel("비밀번호", { exact: true }).fill(password);
    await page.getByRole("button", { name: "로그인", exact: true }).click();
    await page.waitForSelector(".operator-overview-v226");
    assert.equal(await page.evaluate(() => parseParticipants().length), 0);
    await page.getByLabel("대회명").fill("빈 명단 확인");
    await page.getByRole("button", { name: "대회 시작", exact: true }).filter({ visible: true }).first().click();
    assert.match(await page.locator("#error").innerText(), /참가자/);
    assert.equal(await page.evaluate(() => state.tournament.status), "draft");
    await page.locator('button[onclick="openDbPage()"]:visible').first().click();
    for (const racer of ["Alpha", "Bravo", "Charlie"]) {
      await page.getByLabel("닉네임", { exact: true }).fill(racer);
      await page.getByRole("button", { name: "선수 추가", exact: true }).click();
      await page.locator('td[data-label="닉네임"] input[value="' + racer + '"]').waitFor({ state: "attached" });
    }
    const batch = await page.evaluate(() => {
      const original = Storage.prototype.getItem;
      const rosterKey = getRosterStorageKey();
      let reads = 0;
      Storage.prototype.getItem = function(key) {
        if (key === rosterKey) reads++;
        return original.call(this, key);
      };
      try {
        const names = Array.from({ length: 150 }, (_, i) => i % 2 ? "Alpha" : "Bravo");
        const players = parseParticipants(names.join("\n"));
        return { reads, matched: players.length === names.length && players.every((p, i) => p.name === names[i] && !p.id.startsWith("p-")) };
      } finally {
        Storage.prototype.getItem = original;
      }
    });
    assert.equal(batch.reads, 1, "read the private roster once for a complete batch");
    assert.ok(batch.matched, "keep matching registered identities in input order");
    const checkboxes = page.locator("input[data-roster-select]");
    assert.equal(await checkboxes.count(), 3);
    await page.getByRole("button", { name: "선수 검색", exact: true }).click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "dbRosterSearch");
    await page.getByRole("checkbox", { name: "Alpha 참가 선택" }).check();
    await page.getByText("명단 붙여넣기", { exact: true }).click();
    const paste = page.getByLabel("닉네임 또는 실명");
    await paste.fill("Alpha\nBravo\nBravo\n없는선수");
    await page.getByRole("button", { name: "1명 선택에 추가" }).click();
    assert.equal(await paste.inputValue(), "없는선수");
    assert.match(await page.locator(".roster-paste [role=status]").innerText(), /일치 없음/);
    assert.equal(await page.locator("#selectedCount").textContent(), "2");
    assert.equal(await page.locator("#dbHeaderSelected").textContent(), "2명");
    assert.equal(await page.locator("#dbFilteredSelected").textContent(), "표시 3명 · 이 중 선택 2명");
    assert.ok(await page.locator("[data-select-visible]").first().evaluate(input => input.indeterminate));
    const search = page.getByRole("textbox", { name: "선수 명단 검색" });
    await search.fill("Bravo");
    assert.equal(await page.locator("#dbHeaderSelected").textContent(), "2명");
    assert.equal(await page.locator("#dbFilteredSelected").textContent(), "표시 1명 · 이 중 선택 1명");
    assert.ok(await page.locator("[data-select-visible]").first().isChecked());
    await search.fill("");
    await page.getByRole("checkbox", { name: "Charlie 참가 선택" }).check();
    await page.getByRole("button", { name: "선택 선수로 대진 생성 준비" }).click();
    const raceName = page.getByLabel("대회명", { exact: false });
    const start = page.getByRole("button", { name: "대회 시작", exact: true }).filter({ visible: true }).first();
    await raceName.fill("시작 전 초안");
    // Pause a successful real claim once so an operator can edit the draft in flight.
    await page.evaluate(() => {
      const claim = window.claimOperationLeaseV178;
      window.claimOperationLeaseV178 = async function (...args) {
        const result = await claim.apply(this, args);
        if (args[0] === "tournament-start" && result) {
          window.claimOperationLeaseV178 = claim;
          await new Promise(resolve => { window.finishFieldClaim = resolve; });
        }
        return result;
      };
    });
    await start.click();
    await page.waitForFunction(() => typeof window.finishFieldClaim === "function");
    await raceName.fill("결승 복구 QA");
    await page.evaluate(() => window.finishFieldClaim());
    await page.waitForFunction(() => !startTournamentInFlightV278 && state.tournament.status === "draft");
    assert.ok(dialogs.some(message => message.includes("시작을 취소했습니다")), "a concurrent draft edit must cancel the start");
    await start.click();
    await page.waitForFunction(() => !startTournamentInFlightV278 && state.tournament.status === "running" && !!state.qualifierRounds[0].stages.length);
    const lockedRoster = () => page.evaluate(() => [state.tournament.liveId, state.tournament.lockedParticipants, state.qualifierRounds[0].stages[0].groups]);
    const beforeAdjust = await lockedRoster();
    await page.locator('button[onclick="openDbPage()"]:visible').first().click();
    await page.getByRole("button", { name: "선택 해제", exact: true }).first().click();
    await page.getByRole("checkbox", { name: "Bravo 참가 선택" }).check();
    await page.evaluate(() => localStorage.setItem(PENDING_PARTICIPANTS_KEY, "이전 명단"));
    await page.getByRole("button", { name: "진행 중 참가자 조정" }).click();
    await page.waitForFunction(() => document.activeElement.id === "emergencyAddName");
    assert.deepEqual(await lockedRoster(), beforeAdjust);
    assert.equal(await page.evaluate(() => localStorage.getItem(PENDING_PARTICIPANTS_KEY)), null);
    const raceId = await page.evaluate(async () => {
      const slots = parseParticipants().map((p, i) => ({ ...p, lane: i + 1 }));
      state.finalRace = { name: "최종 결승", groupSize: 3, group: { id: "qa-final", name: "FINAL", slots, advanceIds: [] } };
      state.broadcast = { mode: "final" };
      saveLiveState();
      renderOperator();
      await forceLiveBroadcastSync("field-qa-final-ready");
      return state.tournament.liveId;
    });
    const viewers = await Promise.all(["tv-live", "mobile-live"].map(async view => {
      const viewer = await audience.newPage();
      await viewer.goto(appUrl + "/#view=" + view + "&t=" + encodeURIComponent(raceId));
      await viewer.getByText("Alpha", { exact: true }).first().waitFor();
      return viewer;
    }));
    const lastRaceChange = await page.evaluate(async id => {
      const ref = firebase.database().ref("tournaments/" + id);
      const before = (await ref.get()).val().state.updatedAt;
      renderOperator();
      flushStateBeforeUnloadV95("field-background-backup");
      await forceLiveBroadcastSync("operator-render-field");
      const after = (await ref.get()).val().state.updatedAt;
      return { before, after, local: state.updatedAt };
    }, raceId);
    assert.equal(lastRaceChange.after, lastRaceChange.before, "a passive publish must preserve the last game change");
    assert.equal(lastRaceChange.local, lastRaceChange.before, "a local backup must preserve the offline replay base");
    await page.evaluate(() => firebase.database().goOffline());
    await page.locator(".final-box .slot").filter({ hasText: "Alpha" }).locator('button[onclick^="toggleFinalWinner"]').click();
    await page.waitForFunction(() => {
      const pending = JSON.parse(sessionStorage.getItem("mini4wdPendingLiveMutationV278") || "null");
      return pending?.state?.finalRace?.group?.advanceIds?.length === 1;
    });
    for (const viewer of viewers) assert.equal(await viewer.getByText("우승", { exact: true }).count(), 0);
    await page.reload();
    await page.waitForFunction(() => state.finalRace?.group?.advanceIds?.length === 1);
    for (const viewer of viewers) {
      await viewer.getByText("우승", { exact: true }).first().waitFor({ timeout: 45000 });
      const winner = viewer.locator(".tv-final-lane,.live-heat .slot").filter({ has: viewer.getByText("우승", { exact: true }) });
      assert.match(await winner.first().innerText(), /Alpha/);
    }
    const saved = await page.evaluate(async id => {
      const remote = (await firebase.database().ref("tournaments/" + id).get()).val();
      const group = (remote.state || remote).finalRace.group;
      const winner = group.slots.find(slot => slot.id === group.advanceIds[0]);
      createAutoSnapshot("현재 저장");
      renderRecoveryError(new Error("local recovery drill"));
      return { name: winner.name, updatedAt: (remote.state || remote).updatedAt, recovery: document.querySelector(".recovery-page").innerText,
        hasRestore: Boolean(document.querySelector("[data-restore]")) };
    }, raceId);
    assert.equal(saved.name, "Alpha");
    assert.ok(saved.updatedAt > lastRaceChange.before, "the offline winner must advance the game timestamp");
    assert.ok(saved.hasRestore && !saved.recovery.includes("확인 기록 없음"));
    assert.match(saved.recovery, /MTM-\d+-OPEN-/);
    console.log("Registered three racers, rejected a concurrent draft edit, started the race, and recovered the offline final winner on two unauthenticated viewers.");
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}

run().catch(error => { console.error(error.stack); process.exitCode = 1; });
