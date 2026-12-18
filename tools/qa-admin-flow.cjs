"use strict";

const assert = require("node:assert/strict");
const { startServer, launchBrowser, readBuildMeta, installFirebaseStub } = require("./qa-browser.cjs");

const port = Number(process.env.MINI4WD_QA_ADMIN_PORT || 4176);

const firebaseStub = `
(function(){
  const now = Date.now();
  const sampleRows = [
    { "선수명": "박태진", "팀명": "Brilliant", "결과": "최종우승", "차수": "최종 결승", "단계": "FINAL", "조": "FINAL", "레인": "1LANE" },
    { "선수명": "김민수", "팀명": "GEEKS", "결과": "탈락", "차수": "최종 결승", "단계": "FINAL", "조": "FINAL", "레인": "2LANE" }
  ];
  const maliciousRecordId = "qa-record-');__qaXssMarker='record';('";
  const maliciousLiveId = "qa-live-');__qaXssMarker='live';('";
  const store = {
    userProfiles: {
      "qa-admin": { uid: "qa-admin", email: "chaser.escane@gmail.com", role: "admin", venueId: "all", venueName: "전체", approved: true, permissions: { operate: true, dashboard: true } },
      "qa-athens": { uid: "qa-athens", email: "athens@example.com", role: "venue", venueId: "athens-world", venueName: "아테네월드", approved: true, permissions: { operate: true, dashboard: true } },
      "qa-pending": { uid: "qa-pending", email: "pending@example.com", role: "pending", venueId: "pending-track", venueName: "승인대기점", approved: false, permissions: { operate: false, dashboard: false } },
      "qa-suspended": { uid: "qa-suspended", email: "stopped@example.com", role: "suspended", venueId: "stopped-track", venueName: "중지점", approved: false, permissions: { operate: false, dashboard: false } }
    },
    publicVenues: {},
    publicVenueDirectory: {},
    publicLive: {},
    publicHistory: {
      "qa-public-1": { id: "qa-public-1", venueId: "athens-world", venueName: "아테네월드", raceClass: "오픈", tournamentName: "QA 공개 기록", createdAt: new Date(now - 3600000).toISOString(), endedAtISO: new Date(now - 3500000).toISOString(), rows: sampleRows },
      [maliciousRecordId]: { id: maliciousRecordId, venueId: "qa-xss-venue", venueName: "QA XSS Venue", raceClass: "오픈", tournamentName: "QA XSS 기록", createdAt: new Date(now - 1800000).toISOString(), endedAtISO: new Date(now - 1700000).toISOString(), rows: sampleRows }
    },
    privateResultLogs: {
      "athens-world": {
        "qa-private-1": { id: "qa-private-1", venueId: "athens-world", venueName: "아테네월드", raceClass: "스톡", tournamentName: "QA 비공개 기록", createdAt: new Date(now - 7200000).toISOString(), endedAtISO: new Date(now - 7100000).toISOString(), rows: sampleRows },
        "qa-private-2": { id: "qa-private-2", venueId: "athens-world", venueName: "아테네월드", raceClass: "어드&비맥스", tournamentName: "QA 장문 대회 기록 이름 확인용", createdAt: new Date(now - 10800000).toISOString(), endedAtISO: new Date(now - 10700000).toISOString(), rows: sampleRows.concat(sampleRows) }
      }
    },
    activeTournaments: {},
    operationLocks: {},
    tournaments: {},
    actionLogs: {}
  };
  function split(path) { return String(path || "").split("/").filter(Boolean); }
  function clone(value) { return value == null ? value : JSON.parse(JSON.stringify(value)); }
  function getAt(path) {
    return split(path).reduce((node, key) => node && Object.prototype.hasOwnProperty.call(node, key) ? node[key] : undefined, store);
  }
  function setAt(path, value) {
    const parts = split(path);
    let node = store;
    while (parts.length > 1) {
      const key = parts.shift();
      node[key] = node[key] && typeof node[key] === "object" ? node[key] : {};
      node = node[key];
    }
    if (!parts.length) return;
    if (value === null) delete node[parts[0]];
    else node[parts[0]] = clone(value);
  }
  function mergeAt(path, value) {
    for (const [key, child] of Object.entries(value)) setAt([path, key].filter(Boolean).join("/"), child);
  }
  function snapshot(value) {
    return {
      val: () => clone(value),
      exists: () => value !== undefined && value !== null,
      forEach(callback) {
        return Object.entries(value || {}).some(([key, child]) => callback({ key, val: () => clone(child) }) === true);
      }
    };
  }
  function ref(path, query = {}) {
    const api = {
      path: String(path || ""),
      child(childPath) { return ref([this.path, childPath].filter(Boolean).join("/")); },
      get() {
        if (this.path === "publicHistory") window.__qaHistoryReads.push(query);
        return Promise.resolve(snapshot(getAt(this.path)));
      },
      set(value) { setAt(this.path, value); return Promise.resolve(); },
      update(value) { mergeAt(this.path, value); return Promise.resolve(); },
      remove() {
        window.__qaFirebaseRemovePaths.push(this.path);
        if (Array.isArray(window.__qaRejectFirebaseRemovePaths) && window.__qaRejectFirebaseRemovePaths.includes(this.path)) {
          return Promise.reject(new Error("QA rejected Firebase remove: " + this.path));
        }
        setAt(this.path, null);
        return Promise.resolve();
      },
      once(_event, cb) { const snap = snapshot(getAt(this.path)); if (cb) setTimeout(() => cb(snap), 0); return Promise.resolve(snap); },
      on(_event, cb) { setTimeout(() => cb(snapshot(getAt(this.path))), 0); return cb; },
      off() {},
      orderByChild(field) { return ref(this.path, { ...query, field }); },
      startAt() { return this; },
      endAt() { return this; },
      limitToLast(limit) { return ref(this.path, { ...query, limit }); },
      limitToFirst() { return this; },
      equalTo() { return this; },
      push(value) {
        const key = "qa-" + Math.random().toString(36).slice(2, 10);
        const next = this.child(key);
        if (arguments.length) next.set(value);
        return { key, set: next.set.bind(next), update: next.update.bind(next), remove: next.remove.bind(next) };
      },
      transaction(updateFn) {
        const current = getAt(this.path);
        const next = updateFn(clone(current));
        if (next === undefined) return Promise.resolve({ committed: false, snapshot: snapshot(current) });
        setAt(this.path, next);
        return Promise.resolve({ committed: true, snapshot: snapshot(next) });
      }
    };
    return api;
  }
  const fakeUser = { uid: "qa-admin", email: "chaser.escane@gmail.com" };
  window.__qaFirebaseStore = store;
  window.__qaHistoryReads = [];
  window.__qaFirebaseRemovePaths = [];
  window.__qaRejectFirebaseRemovePaths = [];
  window.__qaMaliciousRecordId = maliciousRecordId;
  window.__qaMaliciousLiveId = maliciousLiveId;
  window.firebase = {
    initializeApp: () => ({ name: "qa-app" }),
    apps: [],
    database: () => ({ ref }),
    auth: () => ({
      currentUser: fakeUser,
      onAuthStateChanged(cb) { setTimeout(() => cb(fakeUser), 0); return function(){}; },
      signInWithEmailAndPassword: () => Promise.resolve({ user: fakeUser }),
      createUserWithEmailAndPassword: () => Promise.resolve({ user: fakeUser }),
      signOut: () => Promise.resolve()
    })
  };
  window.firebase.database.ServerValue = { TIMESTAMP: Date.now() };
})();
`;


async function inspectAdminRoute(page, meta, hash, expectedSurface, failures) {
  await page.goto(`http://127.0.0.1:${port}/index.html${hash}`, { waitUntil: "domcontentloaded", timeout: 25000 });
  await page.waitForFunction(surface => document.documentElement.getAttribute("data-ui-surface") === surface, expectedSurface, { timeout: 10000 });
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const app = document.getElementById("app");
    const firstHeader = document.querySelector(".admin-titlebar-v177, .unified-titlebar-v173, .header");
    const headerRect = firstHeader ? firstHeader.getBoundingClientRect() : null;
    const text = String(app?.innerText || "").replace(/\s+/g, " ");
    const inHorizontalScroller = el => {
      for (let node = el.parentElement; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        const scrollable = /(auto|scroll)/.test(style.overflowX || "");
        if (scrollable && node.scrollWidth > node.clientWidth + 2) return true;
      }
      return false;
    };
    const visible = [...document.querySelectorAll("button,input,select,textarea,.card,.admin-overview-item-v186,.admin-table-v186 tr")]
      .filter(el => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
      })
      .map(el => {
        const rect = el.getBoundingClientRect();
        return {
          tag: el.tagName,
          className: String(el.className || ""),
          text: String(el.innerText || el.value || "").replace(/\s+/g, " ").trim().slice(0, 70),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          inHorizontalScroller: inHorizontalScroller(el)
        };
      });
    const table = document.querySelector(".admin-table-v186");
    const tableWrap = document.querySelector(".admin-table-wrap-v177");
    const rowHeights = [...document.querySelectorAll(".admin-table-v186 tbody tr")]
      .slice(0, 6)
      .map(row => Math.round(row.getBoundingClientRect().height));
    const permissionRows = [...document.querySelectorAll(".admin-account-row-v186 .permission-flags-v204")].map(flags => {
      const buttonRects = [...flags.querySelectorAll(".permission-toggle-v204")].map(button => button.getBoundingClientRect());
      const columns = getComputedStyle(flags).gridTemplateColumns.split(" ").filter(Boolean).length;
      const widths = buttonRects.map(rect => Math.round(rect.width));
      const heights = buttonRects.map(rect => Math.round(rect.height));
      return {
        columns,
        buttons: buttonRects.length,
        topCount: new Set(buttonRects.map(rect => Math.round(rect.top))).size,
        widthSpread: widths.length ? Math.max(...widths) - Math.min(...widths) : 0,
        heightSpread: heights.length ? Math.max(...heights) - Math.min(...heights) : 0
      };
    });
    const toolbarRect = document.querySelector(".admin-unified-toolbar-v145")?.getBoundingClientRect();
    const toolbarButtonsRect = document.querySelector(".admin-toolbar-buttons-v204")?.getBoundingClientRect();
    const toolbarRowRects = [...document.querySelectorAll(".admin-toolbar-row-v204")].map(row => row.getBoundingClientRect());
    const accountPillRect = document.querySelector(".admin-account-pill-v204")?.getBoundingClientRect();
    const accountHeaders = [...document.querySelectorAll(".admin-account-table-v204 thead th")].map(cell => (cell.textContent || "").trim());
    return {
      innerWidth: window.innerWidth,
      hash: location.hash,
      surface: doc.getAttribute("data-ui-surface") || "",
      build: doc.getAttribute("data-build-version") || "",
      bodyClass: body.className,
      appChildren: app ? app.children.length : 0,
      headerTop: headerRect ? Math.round(headerRect.top) : null,
      textSample: text.slice(0, 260),
      replacement: text.includes("\uFFFD"),
      questionCount: (text.match(/\?/g) || []).length,
      overflowX: Math.max(doc.scrollWidth, body.scrollWidth) - Math.max(doc.clientWidth, body.clientWidth),
      offscreen: visible.filter(item => !item.inHorizontalScroller && (item.left < -2 || item.right > window.innerWidth + 2)).slice(0, 8),
      overviewItems: document.querySelectorAll(".admin-overview-item-v186").length,
      accountRows: document.querySelectorAll(".admin-account-row-v186").length,
      recordRows: document.querySelectorAll(".admin-record-row-v186").length,
      recordActionsFit: [...document.querySelectorAll(".admin-record-row-v186 button")].every(button => {
        const rect = button.getBoundingClientRect();
        return rect.left >= 0 && rect.right <= window.innerWidth && rect.height >= 40;
      }),
      tableDisplay: table ? getComputedStyle(table).display : "",
      tableWrapScrollable: tableWrap ? tableWrap.scrollWidth > tableWrap.clientWidth + 2 : false,
      maxRowHeight: rowHeights.length ? Math.max(...rowHeights) : 0,
      actionButtons: document.querySelectorAll(".permission-toggle-v204, .admin-action-cell-v177 button").length,
      accountActionCells: document.querySelectorAll(".admin-account-row-v186 .admin-action-cell-v177").length,
      accountVenueLines: document.querySelectorAll(".admin-account-row-v186 .admin-account-main-v205 .admin-account-venue-v205").length,
      permissionBadges: document.querySelectorAll(".admin-account-row-v186 .permission-badge").length,
      permissionDetails: document.querySelectorAll(".admin-account-row-v186 .permission-detail").length,
      recordSubtexts: document.querySelectorAll(".admin-record-row-v186 .admin-record-main-v186 span").length,
      recordSourceBadges: document.querySelectorAll(".admin-record-row-v186 .admin-record-main-v186 em").length,
      permissionRows,
      toolbarWidth: toolbarRect ? Math.round(toolbarRect.width) : 0,
      toolbarButtonsWidth: toolbarButtonsRect ? Math.round(toolbarButtonsRect.width) : 0,
      toolbarRows: toolbarRowRects.length,
      accountPillBelowToolbar: accountPillRect && toolbarRowRects.length ? Math.round(accountPillRect.top) >= Math.round(Math.max(...toolbarRowRects.map(rect => rect.bottom))) : false,
      accountHeaders
    };
  });
  if (String(info.build) !== String(meta.version)) failures.push(`${hash}: build mismatch ${info.build}`);
  if (info.surface !== expectedSurface) failures.push(`${hash}: surface ${info.surface} !== ${expectedSurface}`);
  if (info.appChildren < 1) failures.push(`${hash}: empty app root`);
  if (Number.isFinite(info.headerTop) && info.headerTop > (info.innerWidth <= 760 ? 10 : 16)) failures.push(`${hash}: header top gap too large ${info.headerTop}px`);
  if (info.replacement || info.questionCount > 12) failures.push(`${hash}: text encoding suspect ${info.textSample}`);
  if (info.overflowX > 2) failures.push(`${hash}: horizontal overflow ${info.overflowX}px`);
  if (info.offscreen.length) failures.push(`${hash}: offscreen controls ${JSON.stringify(info.offscreen)}`);
  if (info.overviewItems !== 4) failures.push(`${hash}: overview items ${info.overviewItems} !== 4`);
  if (expectedSurface === "admin-accounts" && info.accountRows < 4) failures.push(`${hash}: account rows too few ${info.accountRows}`);
  if (expectedSurface === "admin-accounts" && info.accountVenueLines !== info.accountRows) failures.push(`${hash}: venue label should sit above every account ${info.accountVenueLines}/${info.accountRows}`);
  if (expectedSurface === "admin-accounts" && (info.permissionBadges || info.permissionDetails)) failures.push(`${hash}: redundant account permission copy remains ${JSON.stringify({ permissionBadges: info.permissionBadges, permissionDetails: info.permissionDetails })}`);
  if (expectedSurface === "admin-accounts" && info.accountActionCells) failures.push(`${hash}: account management column remains ${info.accountActionCells}`);
  if (expectedSurface === "admin-accounts" && info.permissionRows.length !== info.accountRows) failures.push(`${hash}: permission toggle rows mismatch ${info.permissionRows.length}/${info.accountRows}`);
  if (expectedSurface === "admin-accounts" && info.permissionRows.some(row => row.buttons !== 4)) failures.push(`${hash}: permission toggles should replace account action buttons ${JSON.stringify(info.permissionRows)}`);
  if (expectedSurface === "admin-accounts" && info.permissionRows.some(row => row.widthSpread > 2 || row.heightSpread > 1)) failures.push(`${hash}: permission toggle sizes diverged ${JSON.stringify(info.permissionRows)}`);
  if (expectedSurface === "admin-accounts" && info.accountHeaders.join("|") !== "계정|상태|권한") failures.push(`${hash}: account header order changed ${JSON.stringify(info.accountHeaders)}`);
  if (expectedSurface === "admin-accounts" && info.tableWrapScrollable) failures.push(`${hash}: account table should not scroll horizontally`);
  if (expectedSurface === "admin-accounts" && (info.toolbarRows !== 3 || !info.accountPillBelowToolbar)) failures.push(`${hash}: admin toolbar should be 3 button rows with account info at bottom`);
  if (expectedSurface === "admin-accounts" && info.innerWidth <= 760 && info.toolbarWidth && info.toolbarButtonsWidth < info.toolbarWidth - 16) failures.push(`${hash}: admin toolbar buttons do not fill the mobile toolbar ${info.toolbarButtonsWidth}/${info.toolbarWidth}`);
  if (expectedSurface === "admin-matches" && info.recordRows < 3) failures.push(`${hash}: record rows too few ${info.recordRows}`);
  if (expectedSurface === "admin-matches" && (info.recordSubtexts || info.recordSourceBadges)) failures.push(`${hash}: redundant record source copy remains ${JSON.stringify({ recordSubtexts: info.recordSubtexts, recordSourceBadges: info.recordSourceBadges })}`);
  if (expectedSurface === "admin-accounts" && info.innerWidth <= 760 && info.tableDisplay !== "table") failures.push(`${hash}: admin mobile list should stay as compact table, got ${info.tableDisplay}`);
  if (expectedSurface === "admin-matches" && info.innerWidth <= 760 && (info.tableWrapScrollable || !info.recordActionsFit)) failures.push(`${hash}: record cards must fit the viewport with a visible delete action`);
  if (expectedSurface === "admin-accounts" && info.innerWidth <= 760 && info.maxRowHeight > 76) failures.push(`${hash}: admin mobile row too tall ${info.maxRowHeight}px`);
  if (info.actionButtons < 1) failures.push(`${hash}: missing admin action buttons`);
  return info;
}

async function inspectDelegatedXssActions(page, failures) {
  const recordSetup = await page.evaluate(() => {
    window.__qaXssMarker = "";
    const id = window.__qaMaliciousRecordId;
    const button = [...document.querySelectorAll('[data-app-action="delete-admin-tournament-record"]')]
      .find(item => item.dataset.recordId === id);
    return {
      id,
      exists: Boolean(button),
      hasInlineOnclick: Boolean(button?.hasAttribute("onclick")),
      datasetId: button?.dataset.recordId || "",
      datasetVenueId: button?.dataset.venueId || ""
    };
  });
  if (!recordSetup.exists) failures.push(`delegated XSS record button missing ${JSON.stringify(recordSetup)}`);
  if (recordSetup.hasInlineOnclick) failures.push("delegated XSS record button still has inline onclick");
  if (recordSetup.datasetId !== recordSetup.id || recordSetup.datasetVenueId !== "qa-xss-venue") {
    failures.push(`delegated XSS record dataset mismatch ${JSON.stringify(recordSetup)}`);
  }

  if (recordSetup.exists) {
    await page.evaluate(id => {
      const button = [...document.querySelectorAll('[data-app-action="delete-admin-tournament-record"]')]
        .find(item => item.dataset.recordId === id);
      button?.click();
    }, recordSetup.id);
    await page.waitForFunction(id => !Object.prototype.hasOwnProperty.call(window.__qaFirebaseStore?.publicHistory || {}, id), recordSetup.id);
  }
  const recordResult = await page.evaluate(id => ({
    marker: window.__qaXssMarker,
    removedPaths: [...(window.__qaFirebaseRemovePaths || [])],
    stillPresent: Object.prototype.hasOwnProperty.call(window.__qaFirebaseStore?.publicHistory || {}, id)
  }), recordSetup.id);
  const expectedPublicPath = `publicHistory/${recordSetup.id}`;
  if (recordResult.marker) failures.push(`delegated XSS record marker executed: ${recordResult.marker}`);
  if (!recordResult.removedPaths.includes(expectedPublicPath) || recordResult.stillPresent) {
    failures.push(`delegated XSS record id was not deleted exactly ${JSON.stringify({ expectedPublicPath, recordResult })}`);
  }

  const removeFailureResult = await page.evaluate(async () => {
    const id = "qa-remove-failure-v278";
    const venueId = "qa-remove-failure-venue";
    const priorLocal = localStorage.getItem(LOCAL_RESULT_LOGS_KEY);
    window.__qaFirebaseStore.publicHistory[id] = { id, venueId, tournamentName: "QA remove failure" };
    window.__qaFirebaseStore.privateResultLogs[venueId] = {
      [id]: { id, venueId, tournamentName: "QA remove failure" }
    };
    localStorage.setItem(LOCAL_RESULT_LOGS_KEY, JSON.stringify([{ id, venueId, tournamentName: "QA remove failure" }]));
    window.__qaRejectFirebaseRemovePaths = [`publicHistory/${id}`];
    try {
      const result = await deleteAdminTournamentRecord(id, venueId);
      return {
        marker: "remove-failure-not-success-v278",
        result,
        publicStillPresent: Object.prototype.hasOwnProperty.call(window.__qaFirebaseStore.publicHistory || {}, id),
        localStillPresent: (loadLocalResultLogs() || []).some(item => item?.id === id)
      };
    } finally {
      window.__qaRejectFirebaseRemovePaths = [];
      delete window.__qaFirebaseStore.publicHistory[id];
      delete window.__qaFirebaseStore.privateResultLogs[venueId];
      if (priorLocal == null) localStorage.removeItem(LOCAL_RESULT_LOGS_KEY);
      else localStorage.setItem(LOCAL_RESULT_LOGS_KEY, priorLocal);
    }
  });
  if (removeFailureResult.result !== false || !removeFailureResult.publicStillPresent || !removeFailureResult.localStillPresent) {
    failures.push(`admin remove failure was reported as success ${JSON.stringify(removeFailureResult)}`);
  }

  const liveResult = await page.evaluate(() => {
    const id = window.__qaMaliciousLiveId;
    const originalOpen = window.open;
    window.__qaOpenedLiveUrl = "";
    window.open = url => {
      window.__qaOpenedLiveUrl = String(url || "");
      return { opener: null };
    };
    try {
      renderLiveLobbyWithData([{
        id,
        venueId: "qa-xss-venue",
        venueName: "QA XSS Venue",
        tournamentName: "QA XSS LIVE",
        raceClass: "오픈",
        status: "running",
        live: true,
        updatedAt: Date.now(),
        state: { tournament: { status: "running" } }
      }], [], [{ venueId: "qa-xss-venue", venueName: "QA XSS Venue" }]);
      const buttons = [...document.querySelectorAll('[data-app-action="open-live-viewer"]')];
      const tvButton = buttons.find(button => button.dataset.liveView === "tv-live" && button.dataset.liveId === id);
      tvButton?.click();
      return {
        id,
        buttonCount: buttons.length,
        hasInlineOnclick: buttons.some(button => button.hasAttribute("onclick")),
        datasetIds: buttons.map(button => button.dataset.liveId || ""),
        views: buttons.map(button => button.dataset.liveView || ""),
        marker: window.__qaXssMarker,
        openedUrl: window.__qaOpenedLiveUrl,
        expectedUrl: `${location.origin}${location.pathname}#view=tv-live&t=${encodeURIComponent(id)}`
      };
    } finally {
      window.open = originalOpen;
    }
  });
  if (liveResult.buttonCount !== 2) failures.push(`delegated XSS live buttons missing ${JSON.stringify(liveResult)}`);
  if (liveResult.hasInlineOnclick) failures.push("delegated XSS live button still has inline onclick");
  if (liveResult.datasetIds.some(id => id !== liveResult.id) || liveResult.views.join("|") !== "tv-live|mobile-live") {
    failures.push(`delegated XSS live dataset mismatch ${JSON.stringify(liveResult)}`);
  }
  if (liveResult.marker) failures.push(`delegated XSS live marker executed: ${liveResult.marker}`);
  if (liveResult.openedUrl !== liveResult.expectedUrl || !liveResult.openedUrl.includes("%3B")) {
    failures.push(`delegated XSS live id was not URL encoded exactly ${JSON.stringify(liveResult)}`);
  }

  return { record: { ...recordSetup, ...recordResult }, removeFailureResult, live: liveResult };
}

async function runViewport(browser, meta, viewport) {
  const failures = [];
  const logs = [];
  const page = await browser.newPage({ viewport });
  await installFirebaseStub(page, firebaseStub);
  page.on("console", msg => { if (msg.type() === "error") failures.push(`console error: ${msg.text()}`); });
  page.on("pageerror", error => failures.push(`pageerror: ${error.message}`));
  page.on("dialog", dialog => dialog.accept());
  logs.push({ step: "admin-accounts", info: await inspectAdminRoute(page, meta, "#view=admin", "admin-accounts", failures) });
  logs.push({ step: "admin-matches", info: await inspectAdminRoute(page, meta, "#view=admin-matches", "admin-matches", failures) });
  logs.push({ step: "delegated-xss-actions", info: await inspectDelegatedXssActions(page, failures) });
  await page.evaluate(() => renderDbPage());
  const matching = await page.evaluate(() => {
    const roster = [
      { id: "a", realName: "동명", nickname: "달", team: "하늘", venueId: "one", active: true },
      { id: "b", realName: "동명", nickname: "달", team: "구름", venueId: "two", active: true },
      { id: "c", nickname: "해", team: "하늘", venueId: "one", active: false }
    ];
    const result = matchRosterLines("동명\n달\t하늘\n동명\t하늘\n해\n달\t다른팀", roster);
    return { ids: [...result.ids], unresolved: result.unresolved.map(entry => entry.reason) };
  });
  if (matching.ids.join() !== "one::a" || matching.unresolved.join() !== "동명이인,일치 없음,일치 없음") failures.push("paste matched ambiguous, duplicate or inactive players");
  const draft = page.locator("#dbNickname");
  await draft.fill("작성 중");
  const rosterSearch = page.getByRole("textbox", { name: "선수 명단 검색" });
  await rosterSearch.pressSequentially("race");
  if (await rosterSearch.inputValue() !== "race" || await draft.inputValue() !== "작성 중") failures.push("roster filtering lost input focus or registration draft");
  await page.evaluate(() => {
    window.__dashboardRecords = [{ id: "qa-search", tournamentName: "race", venueName: "QA", raceClass: "오픈", rows: [
      { 차수: 1, 조: 1, 단계: "예선", 선수명: "테스트", 닉네임: "테스트", 레인: 2, 결과: "결승진출" }
    ] }];
    renderDashboardWithRecords(window.__dashboardRecords);
  });
  if (viewport.width <= 760) {
    const options = page.locator(".dashboard-filter-options");
    if (await options.getAttribute("open") !== null) failures.push("mobile dashboard filters should initially be compact");
    await options.locator("summary").click();
  }
  const recordSearch = page.getByPlaceholder("대회명/경기장/클래스");
  await recordSearch.pressSequentially("rae");
  await recordSearch.press("ArrowLeft");
  await recordSearch.press("c");
  const stats = page.locator(".dashboard-page-v132 .db-stat-grid strong").first();
  if (await recordSearch.inputValue() !== "race" || await stats.textContent() !== "1") failures.push("dashboard search lost the caret or the matching record");
  await page.locator('[data-report-filter="lanes"]').click();
  await recordSearch.fill("rac");
  if (await page.locator('[data-report]:visible:not([data-report="lanes"])').count() ||
      !await page.locator('[data-report="lanes"]:visible progress[value="100"]').count() ||
      !await page.locator('[data-report-filter="lanes"][aria-pressed="true"]').count()) {
    failures.push("dashboard lost the selected category or the lane win rate after filtering");
  }
  await recordSearch.fill("검색 결과 없음");
  if (await page.locator(".report-empty").count() !== 1 || await page.locator("[data-report]").count()) failures.push("dashboard empty state repeated or stale reports remained");
  if (await stats.textContent() !== "0" || await page.locator(".dashboard-class-summary-v146").count() !== 1) failures.push("dashboard retained stale search results");
  const dashboard = await page.evaluate(async () => {
    window.__qaHistoryReads.length = 0;
    renderAdminPage();
    renderDashboardPage();
    renderLoginPage();
    const login = app.firstElementChild;
    await new Promise(resolve => setTimeout(resolve, 0));
    return {
      navigationPreserved: app.firstElementChild === login && !!login.querySelector("input[type=email]"),
      historyReads: window.__qaHistoryReads
    };
  });
  if (!dashboard.navigationPreserved) failures.push("a late account or dashboard response replaced the login page");
  if (!dashboard.historyReads.length || dashboard.historyReads.some(q => q.field !== "createdAt" || !Number.isInteger(q.limit) || q.limit <= 0)) {
    failures.push("dashboard history must request a bounded number of recent records");
  }
  const retention = await page.evaluate(async () => {
    const entries = { latest: { createdAt: "2026-06-03" }, oldest: { createdAt: "2026-06-01" }, middle: { createdAt: "2026-06-02" } };
    const logs = window.__qaFirebaseStore.actionLogs;
    logs.qaRetention = { race: entries, otherRace: { keep: { createdAt: "2026-05-01" } } };
    await window.pruneActionLogsForTournament("qaRetention", "race", 2);
    return logs.qaRetention;
  });
  if (Object.keys(retention.race).sort().join(",") !== "latest,middle" || !retention.otherRace?.keep) failures.push("action log retention removed the wrong records");
  await page.evaluate(() => {
    renderLoginPage();
    window.__qaLoginSubmits = 0;
    document.querySelector(".auth-card").addEventListener("submit", event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.__qaLoginSubmits += 1;
    }, true);
  });
  await page.getByLabel("이메일", { exact: true }).fill("qa@example.test");
  const password = page.getByLabel("비밀번호", { exact: true });
  await password.fill("qa-test");
  await password.press("Enter");
  if (await page.evaluate(() => window.__qaLoginSubmits) !== 1) failures.push("keyboard login did not submit once");
  await page.close();
  return { viewport, ok: failures.length === 0, failures, logs };
}

async function checkSpreadsheetLoading(browser) {
  const page = await browser.newPage();
  try {
    await installFirebaseStub(page, firebaseStub);
    let requests = 0;
    await page.route("https://cdn.jsdelivr.net/npm/xlsx@*/**", route => {
      if (++requests === 1) return route.abort();
      return route.fulfill({ contentType: "application/javascript", body: `
        window.savedBooks = [];
        window.XLSX = {
          utils: { book_new: () => ({}), aoa_to_sheet: rows => rows,
            book_append_sheet() {}, sheet_to_json: sheet => sheet },
          read: () => ({ SheetNames: ["선수"], Sheets: { 선수: [{ 닉네임: "Excel QA" }] } }),
          writeFile: (_, name) => savedBooks.push(name)
        };
      ` });
    });
    await page.goto(`http://127.0.0.1:${port}/#view=db`);
    const input = page.locator('input[type="file"][accept*=".xlsx"]');
    await input.waitFor({ state: "attached" });
    for (const [filename, delimiter] of [["test.csv", ","], ["test.tsv", "\t"]]) {
      await input.setInputFiles({ name: filename, mimeType: "text/plain",
        buffer: Buffer.from(["닉네임", "팀명", "메모", "활성"].join(delimiter) + "\r\n"
          + [filename, '"QA' + delimiter + '팀"', '"첫 줄\n""둘째 줄"""', "N"].join(delimiter)) });
      await page.waitForFunction(name => loadRoster().some(p => p.nickname === name), filename);
      const racer = await page.evaluate(name => loadRoster().find(p => p.nickname === name), filename);
      assert.equal(racer.team, "QA" + delimiter + "팀");
      assert.equal(racer.memo, '첫 줄\n"둘째 줄"');
      assert.equal(racer.active, false);
    }
    assert.equal(requests, 0, "Opening the roster and importing text should not load Excel");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "양식", exact: true }).click();
    assert.equal((await download).suggestedFilename(), "mini4wd_player_upload_template.csv");
    await page.evaluate(() => Promise.all([downloadRosterTemplate(), downloadRosterTemplate()]));
    assert.deepEqual(await page.evaluate(() => window.savedBooks), Array(2).fill("mini4wd_player_upload_template.xlsx"));
    await input.setInputFiles({ name: "roster.xlsx", mimeType: "application/octet-stream", buffer: Buffer.from("fixture") });
    await page.waitForFunction(() => loadRoster().some(p => p.nickname === "Excel QA"));
    assert.equal(requests, 2, "Concurrent retries and later imports should share the loaded library");
  } finally {
    await page.close();
  }
}

async function main() {
  const meta = readBuildMeta();
  const server = await startServer(port);
  const browser = await launchBrowser();
  await checkSpreadsheetLoading(browser);
  const viewports = [
    { width: 1365, height: 900 },
    { width: 390, height: 844 },
    { width: 320, height: 720 }
  ];
  const results = [];
  for (const viewport of viewports) results.push(await runViewport(browser, meta, viewport));
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  const failed = results.filter(result => !result.ok);
  console.log(JSON.stringify({ version: meta.version, label: meta.label, checked: results.length, failed: failed.length, results }, null, 2));
  if (failed.length) process.exit(1);
}

main().catch(error => {
  console.error(error.stack || error.message || String(error));
  process.exit(1);
});
