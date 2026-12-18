"use strict";

const { startServer, launchBrowser, readBuildMeta, installFirebaseStub } = require("./qa-browser.cjs");
const { checkOperatorLeases } = require("./operator/lease.cjs");
const { checkPublicRecords } = require("./operator/public-records.cjs");
const { checkAutoClose } = require("./operator/auto-close.cjs");
const { checkFinishRecovery } = require("./operator/finish.cjs");
const { checkStartRecoveryAndHistory } = require("./operator/start-and-history.cjs");
const { checkOperatorFinals } = require("./operator/finals.cjs");

const port = Number(process.env.MINI4WD_QA_OPERATOR_PORT || 4175);

const firebaseStub = `
(function(){
  const store = {
    userProfiles: {
      "qa-uid": {
        uid: "qa-uid",
        email: "qa-venue@example.com",
        role: "admin",
        venueId: "all",
        venueName: "전체",
        approved: true,
        permissions: { operate: true, dashboard: true }
      }
    },
    publicVenues: {
      "qa-venue": { venueId: "qa-venue", venueName: "QA Venue", approved: true, updatedAt: Date.now() }
    },
    publicVenueDirectory: {
      "qa-venue": { venueId: "qa-venue", venueName: "QA Venue", approved: true, updatedAt: Date.now() }
    },
    publicLive: {},
    publicHistory: {},
    activeTournaments: {},
    operationLocks: {},
    tournaments: {},
    privateResultLogs: {},
    actionLogs: {}
  };
  const specialInfoReadsV286 = { get: 0, once: 0 };
  try {
    const reloadStore = JSON.parse(sessionStorage.getItem("__qaFirebaseStoreReloadV278") || "null");
    if (reloadStore && typeof reloadStore === "object") {
      Object.keys(store).forEach(key => delete store[key]);
      Object.assign(store, reloadStore);
    }
  } catch (error) {}
  const listeners = [];
  function split(path) { return String(path || "").split("/").filter(Boolean); }
  function clone(value) { return value == null ? value : JSON.parse(JSON.stringify(value)); }
  function joinPath(base, child) { return [base, child].filter(Boolean).join("/"); }
  function pathsIntersect(a, b) {
    const left = split(a).join("/");
    const right = split(b).join("/");
    if (!left || !right) return true;
    return left === right || left.startsWith(right + "/") || right.startsWith(left + "/");
  }
  function notifyFirebaseListeners(path) {
    const changedPath = split(path).join("/");
    listeners.slice().forEach(item => {
      if (!pathsIntersect(item.path, changedPath)) return;
      setTimeout(() => item.cb(snapshot(getAt(item.path))), 0);
    });
  }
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
    const current = getAt(path);
    if (current && typeof current === "object" && value && typeof value === "object") setAt(path, { ...current, ...clone(value) });
    else setAt(path, value);
  }
  function snapshot(value) {
    return { val: () => clone(value), exists: () => value !== undefined && value !== null };
  }
  function ref(path) {
    const api = {
      path: String(path || ""),
      child(childPath) { return ref([this.path, childPath].filter(Boolean).join("/")); },
      get() {
        if (this.path === ".info/serverTimeOffset") {
          specialInfoReadsV286.get += 1;
          return Promise.reject(new Error("Invalid token in path"));
        }
        return Promise.resolve(snapshot(getAt(this.path)));
      },
      set(value) { setAt(this.path, value); notifyFirebaseListeners(this.path); return Promise.resolve(); },
      update(value) {
        if (value && typeof value === "object" && !Array.isArray(value)) {
          Object.entries(value).forEach(([key, nextValue]) => {
            const targetPath = joinPath(this.path, key);
            setAt(targetPath, nextValue);
            notifyFirebaseListeners(targetPath);
          });
        } else {
          mergeAt(this.path, value);
          notifyFirebaseListeners(this.path);
        }
        return Promise.resolve();
      },
      remove() { setAt(this.path, null); notifyFirebaseListeners(this.path); return Promise.resolve(); },
      once(_event, cb) {
        if (this.path === ".info/serverTimeOffset") specialInfoReadsV286.once += 1;
        const snap = snapshot(getAt(this.path));
        if (cb) setTimeout(() => cb(snap), 0);
        return Promise.resolve(snap);
      },
      on(_event, cb) {
        listeners.push({ path: this.path, cb });
        setTimeout(() => cb(snapshot(getAt(this.path))), 0);
        return cb;
      },
      off(_event, cb) {
        for (let index = listeners.length - 1; index >= 0; index -= 1) {
          if (listeners[index].path === this.path && (!cb || listeners[index].cb === cb)) listeners.splice(index, 1);
        }
      },
      orderByChild() { return this; },
      startAt() { return this; },
      endAt() { return this; },
      limitToLast() { return this; },
      limitToFirst() { return this; },
      equalTo() { return this; },
      push(value) {
        const key = "qa-" + Math.random().toString(36).slice(2, 10);
        const next = this.child(key);
        if (arguments.length) next.set(value);
        return { key, set: next.set.bind(next), update: next.update.bind(next), remove: next.remove.bind(next) };
      },
      transaction(updateFn) {
        window.__qaFirebaseTransactionCounts[this.path] = Number(window.__qaFirebaseTransactionCounts[this.path] || 0) + 1;
        window.__qaFirebaseTransactionLog.push(this.path);
        if (typeof window.__qaBeforeFirebaseTransaction === "function") {
          window.__qaBeforeFirebaseTransaction(this.path, store);
        }
        if (Array.isArray(window.__qaRejectFirebaseTransactionPaths) && window.__qaRejectFirebaseTransactionPaths.includes(this.path)) {
          return Promise.reject(new Error("QA rejected Firebase transaction: " + this.path));
        }
        const current = getAt(this.path);
        const nullFirst = Array.isArray(window.__qaFirebaseNullFirstTransactionPathsV287)
          && window.__qaFirebaseNullFirstTransactionPathsV287.includes(this.path);
        let next;
        if (nullFirst) {
          window.__qaFirebaseNullFirstTransactionCountsV287[this.path] = Number(
            window.__qaFirebaseNullFirstTransactionCountsV287[this.path] || 0
          ) + 1;
          const provisional = updateFn(null);
          if (provisional === undefined) {
            return Promise.resolve({ committed: false, snapshot: snapshot(current) });
          }
          next = current == null ? provisional : updateFn(clone(current));
        } else {
          next = updateFn(clone(current));
        }
        if (next === undefined) {
          return Promise.resolve({ committed: false, snapshot: snapshot(current) });
        }
        setAt(this.path, next);
        notifyFirebaseListeners(this.path);
        return Promise.resolve({ committed: true, snapshot: snapshot(next) });
      }
    };
    return api;
  }
  const fakeUser = { uid: "qa-uid", email: "qa-venue@example.com" };
  window.__qaFirebaseStore = store;
  window.__qaFirebaseSpecialInfoReadsV286 = specialInfoReadsV286;
  window.__qaFirebaseTransactionCounts = {};
  window.__qaFirebaseTransactionLog = [];
  window.__qaFirebaseNullFirstTransactionPathsV287 = [];
  window.__qaFirebaseNullFirstTransactionCountsV287 = {};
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


async function assertNoUiBreakage(page, label, failures) {
  const info = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const app = document.getElementById("app");
    const firstHeader = document.querySelector(".race-masthead, .unified-titlebar-v173, .live-lobby-header-v89, .header");
    const headerRect = firstHeader ? firstHeader.getBoundingClientRect() : null;
    const pageShell = firstHeader ? firstHeader.closest(".race-workbench, .wrap, .db-page, .mobile-view, .live-lobby-shell-v212") : null;
    const shellRect = pageShell ? pageShell.getBoundingClientRect() : null;
    const shellStyle = pageShell ? getComputedStyle(pageShell) : null;
    const headerStyle = firstHeader ? getComputedStyle(firstHeader) : null;
    const text = String(app?.innerText || "").replace(/\s+/g, " ");
    const inHorizontalScroller = el => {
      for (let node = el.parentElement; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        const scrollable = /(auto|scroll)/.test(style.overflowX || "");
        if (scrollable && node.scrollWidth > node.clientWidth + 2) return true;
      }
      return false;
    };
    const controls = [...document.querySelectorAll("button,input,select,textarea,.card,.unified-titlebar-v173,.round-card,.stage-card,.mobile-operator-dock-v147")]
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
          text: String(el.innerText || el.value || "").replace(/\s+/g, " ").trim().slice(0, 50),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          inHorizontalScroller: inHorizontalScroller(el)
        };
      });
    const rosterTable = document.querySelector(".roster-table-v121");
    const rosterWrap = document.querySelector(".db-roster-scroll-v99, .db-roster-scroll-v99");
    const rosterStar = document.querySelector(".roster-star-btn-v121");
    const rosterStarCell = rosterStar ? rosterStar.closest("td") : null;
    const rosterStarRect = rosterStar ? rosterStar.getBoundingClientRect() : null;
    const rosterStarCellRect = rosterStarCell ? rosterStarCell.getBoundingClientRect() : null;
    const dbAddButton = document.querySelector(".db-register-card-v121 .db-primary-action-v121");
    const dbAddButtonRect = dbAddButton ? dbAddButton.getBoundingClientRect() : null;
    const dbCommandBar = document.querySelector(".db-command-bar-v202");
    const dbCommandBarRect = dbCommandBar ? dbCommandBar.getBoundingClientRect() : null;
    const dbEmailPill = document.querySelector(".db-command-bar-v202 .db-email-pill-v131");
    const dashboardAccountStrip = document.querySelector(".dashboard-account-strip-v207");
    const dashboardAccountButtons = document.querySelector(".dashboard-account-buttons-v207");
    const dashboardAccountStripRect = dashboardAccountStrip ? dashboardAccountStrip.getBoundingClientRect() : null;
    const dashboardAccountButtonsRect = dashboardAccountButtons ? dashboardAccountButtons.getBoundingClientRect() : null;
    const dbToolbarGroups = [...document.querySelectorAll(".db-command-bar-v202 .db-toolbar-group-v202")]
      .map(group => {
        const rect = group.getBoundingClientRect();
        const buttonRects = [...group.querySelectorAll("button,.upload-button,.pill")].map(item => item.getBoundingClientRect());
        return {
          className: String(group.className || ""),
          top: Math.round(rect.top),
          height: Math.round(rect.height),
          itemTopCount: new Set(buttonRects.map(item => Math.round(item.top))).size
        };
      });
    const dbMobileListRhythmV261 = (() => {
      const workspace = document.querySelector(".db-player-layout-v121");
      const listCard = document.querySelector(".db-roster-list-card-v99");
      const bulkToolbar = listCard?.querySelector(".db-bulk-toolbar");
      const table = listCard?.querySelector("table.roster-table-v121");
      const tableHead = table?.querySelector("thead");
      const tableBody = table?.querySelector("tbody");
      const headerCell = listCard?.querySelector("table.roster-table-v121 thead th");
      const firstRow = listCard?.querySelector("table.roster-table-v121 tbody tr");
      const cardRect = listCard ? listCard.getBoundingClientRect() : null;
      const workspaceRect = workspace ? workspace.getBoundingClientRect() : null;
      const bulkRect = bulkToolbar ? bulkToolbar.getBoundingClientRect() : null;
      const wrapRect = rosterWrap ? rosterWrap.getBoundingClientRect() : null;
      const headerRect = headerCell ? headerCell.getBoundingClientRect() : null;
      const firstRowRect = firstRow ? firstRow.getBoundingClientRect() : null;
      const cardStyle = listCard ? getComputedStyle(listCard) : null;
      const workspaceStyle = workspace ? getComputedStyle(workspace) : null;
      const wrapStyle = rosterWrap ? getComputedStyle(rosterWrap) : null;
      const tableStyle = table ? getComputedStyle(table) : null;
      const tableHeadStyle = tableHead ? getComputedStyle(tableHead) : null;
      const tableBodyStyle = tableBody ? getComputedStyle(tableBody) : null;
      const firstRowStyle = firstRow ? getComputedStyle(firstRow) : null;
      const headerStyle = headerCell ? getComputedStyle(headerCell) : null;
      const firstRowCells = firstRow ? [...firstRow.children] : [];
      const firstRowCellRects = firstRowCells.map(cell => ({ cell, rect: cell.getBoundingClientRect() }));
      const firstRowControls = firstRow ? [...firstRow.querySelectorAll("input,select,button,.mini-input")] : [];
      const firstRowBadCells = firstRowRect ? firstRowCellRects.filter(item =>
        item.rect.left < firstRowRect.left - 1
        || item.rect.right > firstRowRect.right + 1
        || item.rect.width <= 0
      ) : [];
      const firstRowBadControls = firstRowRect ? firstRowControls.filter(control => {
        const rect = control.getBoundingClientRect();
        const parentRect = control.closest("td")?.getBoundingClientRect();
        return rect.width <= 0
          || !parentRect
          || rect.left < parentRect.left - 1
          || rect.right > parentRect.right + 1
          || rect.top < parentRect.top - 1
          || rect.bottom > parentRect.bottom + 1
          || rect.left < firstRowRect.left - 1
          || rect.right > firstRowRect.right + 1;
      }) : [];
      const commandButtons = [...document.querySelectorAll(".db-commandbar-v212 button, .db-commandbar-v212 .upload-button")]
        .map(button => ({ label: String(button.innerText || button.textContent || "").trim(), rect: button.getBoundingClientRect() }));
      const bulkButtons = [...document.querySelectorAll(".db-roster-list-card-v99 .db-bulk-buttons button")]
        .map(button => ({ label: String(button.innerText || button.textContent || "").trim(), rect: button.getBoundingClientRect() }));
      const listTargets = [
        { label: "roster-wrap", rect: wrapRect },
        { label: "roster-head", rect: headerRect },
        { label: "roster-first-row", rect: firstRowRect }
      ].filter(item => item.rect && item.rect.width > 0 && item.rect.height > 0);
      const intersects = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
      const overlaps = [...commandButtons, ...bulkButtons].flatMap(button =>
        listTargets.filter(target => intersects(button.rect, target.rect)).map(target => `${button.label || "button"}:${target.label}`)
      );
      return {
        hasWorkspace: !!workspace,
        hasListCard: !!listCard,
        workspaceDisplay: workspaceStyle ? workspaceStyle.display : "",
        workspaceGap: workspaceStyle ? Math.round(parseFloat(workspaceStyle.gap || "0")) : 0,
        rosterCardDisplay: cardStyle ? cardStyle.display : "",
        rosterCardGap: cardStyle ? Math.round(parseFloat(cardStyle.gap || "0")) : 0,
        commandToWorkspaceGap: dbCommandBarRect && workspaceRect ? Math.round(workspaceRect.top - dbCommandBarRect.bottom) : 0,
        bulkToTableGap: bulkRect && wrapRect ? Math.round(wrapRect.top - bulkRect.bottom) : 0,
        tableHeaderPosition: headerStyle ? headerStyle.position : "",
        tableHeaderTop: headerStyle ? headerStyle.top : "",
        rosterWrapOverflowX: wrapStyle ? wrapStyle.overflowX : "",
        tableDisplay: tableStyle ? tableStyle.display : "",
        tableHeadDisplay: tableHeadStyle ? tableHeadStyle.display : "",
        tableBodyDisplay: tableBodyStyle ? tableBodyStyle.display : "",
        firstRowDisplay: firstRowStyle ? firstRowStyle.display : "",
        firstRowGridColumns: firstRowStyle && firstRowStyle.gridTemplateColumns !== "none" ? firstRowStyle.gridTemplateColumns.split(" ").filter(Boolean).length : 0,
        firstRowWidth: firstRowRect ? Math.round(firstRowRect.width) : 0,
        firstRowCellCount: firstRowCells.length,
        firstRowBadCellCount: firstRowBadCells.length,
        firstRowBadControlCount: firstRowBadControls.length,
        firstRowBadCellLabels: firstRowBadCells.slice(0, 5).map(item => item.cell.getAttribute("data-label") || item.cell.cellIndex),
        firstRowBadControlLabels: firstRowBadControls.slice(0, 5).map(item => item.closest("td")?.getAttribute("data-label") || item.tagName),
        buttonListOverlapCount: overlaps.length,
        buttonListOverlaps: overlaps.slice(0, 8),
        rosterWrapOverflowY: rosterWrap ? getComputedStyle(rosterWrap).overflowY : ""
      };
    })();
    const visible = el => {
      if (el.closest("details:not([open])")) return false;
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
    };
    const operatorTextClutter = [...document.querySelectorAll(".race-workbench .hint, .race-workbench .privacy-note, .race-workbench .desc, .race-workbench .point-tree-guide-v150")]
      .filter(visible)
      .map(el => String(el.innerText || el.textContent || "").replace(/\s+/g, " ").trim())
      .filter(Boolean);
    const operatorSystemCopyPatterns = [
      /^(SETUP|INFO|RULE|MODE|TOOLS|ACTION|QUEUE)$/,
      /LIVE ID|자동 고유값|EMPTY SLOT|LIVE WAITING|RECENT RESULT|운영 안정화|도구 · 안정화|운영 도구|사용설명서|선수 DB|heartbeat|lease|세션/,
      /^(도구|작업|도움말)$/,
      /기록 내려받기/
    ];
    const operatorSystemCopy = [...document.querySelectorAll(".race-workbench *")]
      .filter(visible)
      .map(el => String(el.innerText || el.textContent || "").replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .filter(text => operatorSystemCopyPatterns.some(pattern => pattern.test(text)))
      .slice(0, 8);
    const operatorFoldPanels = document.querySelectorAll("details.operator-page").length;
    const operatorStaticPanels = document.querySelectorAll(".operator-static-panel-v236").length;
    const operatorMobileSlots = [...document.querySelectorAll(".stage-card .slot:not(.empty-lane):has(.race-entry)")]
      .filter(visible)
      .slice(0, 10)
      .map(slot => {
        const slotRect = slot.getBoundingClientRect();
        const info = slot.querySelector(".race-lineup");
        const identity = slot.querySelector(".race-driver");
        const h2h = slot.querySelector(".race-record");
        const lane = slot.querySelector(".race-lane");
        const infoStyle = info ? getComputedStyle(info) : null;
        const identityRect = identity ? identity.getBoundingClientRect() : null;
        const h2hRect = h2h ? h2h.getBoundingClientRect() : null;
        const laneRect = lane ? lane.getBoundingClientRect() : null;
        const columns = infoStyle && infoStyle.gridTemplateColumns && infoStyle.gridTemplateColumns !== "none"
          ? infoStyle.gridTemplateColumns.split(" ").filter(Boolean).length
          : 0;
        return {
          height: Math.round(slotRect.height),
          columns,
          h2hWidth: h2hRect ? Math.round(h2hRect.width) : 0,
          h2hBelowIdentity: !!(identityRect && h2hRect && h2hRect.top >= identityRect.bottom - 1),
          h2hRightOverflow: !!(h2hRect && h2hRect.right > slotRect.right + 1),
          laneClipped: !!(laneRect && (laneRect.top < slotRect.top - 1 || laneRect.bottom > slotRect.bottom + 1))
        };
      });
    const operatorCurrentStageV285 = document.querySelector(".operator-stage-v227.current-stage");
    const operatorCurrentStageRectV285 = operatorCurrentStageV285?.getBoundingClientRect();
    const displayedHeats = [...(operatorCurrentStageV285?.querySelectorAll(":scope > .heat-desk .operator-group-v285") || [])]
      .map(group => {
        const rect = group.getBoundingClientRect();
        return {
          state: group.getAttribute("data-operator-group-state") || "",
          originalIndex: Number(group.getAttribute("data-operator-group-index") || -1),
          tagName: group.tagName,
          open: group.tagName === "DETAILS" ? group.open : true,
          height: Math.round(rect.height),
          top: Math.round(rect.top),
          totalSlots: group.querySelectorAll(".slot").length,
          visibleSlots: [...group.querySelectorAll(".slot")].filter(visible).length
        };
      });
    const inputRect = operatorCurrentStageV285?.querySelector(".heat-input")?.getBoundingClientRect();
    const scheduleRect = operatorCurrentStageV285?.querySelector(".heat-schedule")?.getBoundingClientRect();
    const heatDesk = {
      fits: !inputRect || !scheduleRect || (innerWidth > 760
        ? inputRect.right <= scheduleRect.left && Math.abs(inputRect.top - scheduleRect.top) <= 1
        : inputRect.bottom <= scheduleRect.top),
      stageHeight: operatorCurrentStageRectV285 ? Math.round(operatorCurrentStageRectV285.height) : 0,
      groups: displayedHeats,
      currentCount: displayedHeats.filter(group => group.state === "current").length,
      unfinishedCount: displayedHeats.filter(group => ["current", "pending"].includes(group.state)).length,
      firstState: displayedHeats[0]?.state || ""
    };
    const operatorDock = document.querySelector(".mobile-operator-dock-v147");
    const operatorDockRect = operatorDock ? operatorDock.getBoundingClientRect() : null;
    const operatorDockStyle = operatorDock ? getComputedStyle(operatorDock) : null;
    const statusPanel = document.querySelector(".race-status");
    const operatorController = document.querySelector(".race-actions");
    const operatorControllerPrimary = operatorController?.querySelector("[data-race-primary]");
    const operatorDockPrimary = operatorDock?.querySelector(":scope > button");
    const operatorReadyConsoleV240 = document.querySelector(".race-actions[hidden]");
    const operatorSettingsTextV241 = String(document.querySelector("#operatorSetupAreaV214")?.innerText || document.querySelector("#operatorSetupAreaV214")?.textContent || "");
    const operatorToolsTextV242 = String(document.querySelector("#operatorOpsAreaV183")?.innerText || document.querySelector("#operatorOpsAreaV183")?.textContent || "");
    const operatorMobileTopRouteLabels = [...document.querySelectorAll(".race-routes button")]
      .filter(visible)
      .map(button => String(button.innerText || button.textContent || "").trim())
      .filter(Boolean);
    const operatorMobileDockLabels = [...document.querySelectorAll(".operator-mobile-dock-v233 > button")]
      .filter(visible)
      .map(button => String(button.innerText || button.textContent || "").trim())
      .filter(Boolean);
    const operatorMobileDockButtonRects = [...document.querySelectorAll(".operator-mobile-dock-v233 > button")]
      .filter(visible)
      .map(button => {
        const rect = button.getBoundingClientRect();
        const style = getComputedStyle(button);
        let textTop = 0;
        let textHeight = 0;
        let textWidth = 0;
        let textCenterOffset = 0;
        let textLineCount = 0;
        let textHorizontalOverflow = false;
        try {
          const range = document.createRange();
          range.selectNodeContents(button);
          const textRects = [...range.getClientRects()].filter(item => item.width > 0 && item.height > 0);
          textLineCount = textRects.length;
          if (textRects.length) {
            const minLeft = Math.min(...textRects.map(item => item.left));
            const minTop = Math.min(...textRects.map(item => item.top));
            const maxRight = Math.max(...textRects.map(item => item.right));
            const maxBottom = Math.max(...textRects.map(item => item.bottom));
            textTop = Math.round(minTop);
            textHeight = Math.round(maxBottom - minTop);
            textWidth = Math.round(maxRight - minLeft);
            textHorizontalOverflow = minLeft < rect.left - 1 || maxRight > rect.right + 1;
            textCenterOffset = Math.round(((minTop + ((maxBottom - minTop) / 2)) - (rect.top + (rect.height / 2))) * 10) / 10;
          }
          range.detach();
        } catch (error) {}
        return {
          left: Math.round(rect.left),
          top: Math.round(rect.top),
          width: Math.round(rect.width),
          right: Math.round(rect.right),
          height: Math.round(rect.height),
          center: Math.round(rect.top + (rect.height / 2)),
          display: style.display,
          alignItems: style.alignItems,
          justifyItems: style.justifyItems,
          backgroundColor: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          backgroundClip: style.backgroundClip,
          backgroundOrigin: style.backgroundOrigin,
          borderColor: style.borderTopColor,
          paddingTop: Math.round(parseFloat(style.paddingTop || "0")),
          paddingBottom: Math.round(parseFloat(style.paddingBottom || "0")),
          lineHeight: style.lineHeight,
          textTop,
          textHeight,
          textWidth,
          textCenterOffset,
          textLineCount,
          textHorizontalOverflow
        };
      });
    const operatorMobileDockButtonHeights = operatorMobileDockButtonRects.map(item => item.height);
    const operatorMobileDockAlignmentV249 = {
      count: operatorMobileDockButtonRects.length,
      heightDelta: operatorMobileDockButtonRects.length ? Math.max(...operatorMobileDockButtonRects.map(item => item.height)) - Math.min(...operatorMobileDockButtonRects.map(item => item.height)) : 0,
      topDelta: operatorMobileDockButtonRects.length ? Math.max(...operatorMobileDockButtonRects.map(item => item.top)) - Math.min(...operatorMobileDockButtonRects.map(item => item.top)) : 0,
      centerDelta: operatorMobileDockButtonRects.length ? Math.max(...operatorMobileDockButtonRects.map(item => item.center)) - Math.min(...operatorMobileDockButtonRects.map(item => item.center)) : 0,
      badDisplay: operatorMobileDockButtonRects.filter(item => !/grid/.test(item.display))
    };
    const operatorMobileDockOpticalV251 = {
      count: operatorMobileDockButtonRects.length,
      textCenterOffsetDelta: operatorMobileDockButtonRects.length ? Math.max(...operatorMobileDockButtonRects.map(item => item.textCenterOffset)) - Math.min(...operatorMobileDockButtonRects.map(item => item.textCenterOffset)) : 0,
      maxAbsTextCenterOffset: operatorMobileDockButtonRects.length ? Math.max(...operatorMobileDockButtonRects.map(item => Math.abs(item.textCenterOffset))) : 0,
      badLines: operatorMobileDockButtonRects.filter(item => item.textLineCount > 1),
      badOverflow: operatorMobileDockButtonRects.filter(item => item.textHorizontalOverflow),
      badPadding: operatorMobileDockButtonRects.filter(item => item.paddingTop !== item.paddingBottom),
      badPlacement: operatorMobileDockButtonRects.filter(item => !/grid/.test(item.display) || item.alignItems !== "center" || item.justifyItems !== "center")
    };
    const operatorMobileDockBackgroundV252 = (() => {
      const buttons = operatorMobileDockButtonRects;
      const secondary = buttons.slice(1);
      const secondaryBackgrounds = [...new Set(secondary.map(item => item.backgroundColor))];
      const secondaryBorders = [...new Set(secondary.map(item => item.borderColor))];
      return {
        count: buttons.length,
        primaryBackground: buttons[0]?.backgroundColor || "",
        secondaryBackgrounds,
        secondaryBorders,
        badImages: buttons.filter(item => item.backgroundImage !== "none"),
        badTransparent: buttons.filter(item => /rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)|transparent/i.test(item.backgroundColor)),
        badClip: buttons.filter(item => item.backgroundClip !== "border-box" || item.backgroundOrigin !== "border-box")
      };
    })();
    const operatorMobileDockWidthV253 = (() => {
      const buttons = operatorMobileDockButtonRects;
      const widths = buttons.map(item => item.width);
      const leftGaps = buttons.slice(1).map((item, index) => Math.round(item.left - buttons[index].right));
      return {
        count: buttons.length,
        widths,
        widthDelta: widths.length ? Math.max(...widths) - Math.min(...widths) : 0,
        leftGaps,
        gapDelta: leftGaps.length ? Math.max(...leftGaps) - Math.min(...leftGaps) : 0
      };
    })();
    const operatorMobileDockFrameV262 = (() => {
      const buttons = operatorMobileDockButtonRects;
      const first = buttons[0];
      const dockBottom = operatorDockRect ? Math.round(operatorDockRect.bottom) : 0;
      const buttonInsets = operatorDockRect ? buttons.map(button => ({
        top: Math.round(button.top - operatorDockRect.top),
        bottom: Math.round(dockBottom - (button.top + button.height))
      })) : [];
      const insetDeltas = buttonInsets.map(inset => Math.abs(inset.top - inset.bottom));
      return {
        count: buttons.length,
        height: operatorDockRect ? Math.round(operatorDockRect.height) : 0,
        paddingTop: operatorDockStyle ? Math.round(parseFloat(operatorDockStyle.paddingTop || "0")) : 0,
        paddingBottom: operatorDockStyle ? Math.round(parseFloat(operatorDockStyle.paddingBottom || "0")) : 0,
        topInset: operatorDockRect && first ? Math.round(first.top - operatorDockRect.top) : 0,
        bottomInset: operatorDockRect && first ? Math.round(dockBottom - (first.top + first.height)) : 0,
        insetDelta: operatorDockRect && first ? Math.abs(Math.round(first.top - operatorDockRect.top) - Math.round(dockBottom - (first.top + first.height))) : 0,
        buttonInsets,
        maxButtonInsetDelta: insetDeltas.length ? Math.max(...insetDeltas) : 0
      };
    })();
    const operatorFrameRhythmV254 = (() => {
      const measureStack = (selector, name) => {
        const stack = document.querySelector(selector);
        const items = stack ? [...stack.children].filter(visible) : [];
        const rects = items.map(item => {
          const rect = item.getBoundingClientRect();
          return {
            className: String(item.className || item.id || item.tagName || ""),
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            width: Math.round(rect.width),
            top: Math.round(rect.top),
            bottom: Math.round(rect.bottom)
          };
        }).filter(item => item.width > 0);
        const sideBySide = name === "side" && window.innerWidth > 760 && stack?.closest('[data-racing="true"]');
        const gaps = rects.slice(1).map((item, index) => sideBySide ? item.left - rects[index].right : item.top - rects[index].bottom);
        return {
          name,
          count: rects.length,
          sideBySide: Boolean(sideBySide),
          topDelta: rects.length ? Math.max(...rects.map(item => item.top)) - Math.min(...rects.map(item => item.top)) : 0,
          leftDelta: rects.length ? Math.max(...rects.map(item => item.left)) - Math.min(...rects.map(item => item.left)) : 0,
          rightDelta: rects.length ? Math.max(...rects.map(item => item.right)) - Math.min(...rects.map(item => item.right)) : 0,
          widthDelta: rects.length ? Math.max(...rects.map(item => item.width)) - Math.min(...rects.map(item => item.width)) : 0,
          gaps,
          gapDelta: gaps.length ? Math.max(...gaps) - Math.min(...gaps) : 0
        };
      };
      const buttonGroupSelectors = [
        ".operator-mobile-dock-v233",
        ".operator-round-rail-v226",
        ".heat-size-options",
        ".operator-static-panel-v236 .btnrow",
        ".operator-static-panel-v236 .operator-download-button-row-v243",
        ".operator-static-panel-v236 .ops-buttons",
        ".point-buttons"
      ];
      const buttonGroups = buttonGroupSelectors.flatMap(selector => [...document.querySelectorAll(selector)].filter(visible).map((group, index) => {
        const buttons = [...group.querySelectorAll(":scope > button")].filter(visible);
        const paddingSets = [...new Set(buttons.map(button => {
          const style = getComputedStyle(button);
          return [
            Math.round(parseFloat(style.paddingTop || "0")),
            Math.round(parseFloat(style.paddingRight || "0")),
            Math.round(parseFloat(style.paddingBottom || "0")),
            Math.round(parseFloat(style.paddingLeft || "0"))
          ].join("/");
        }))];
        return {
          selector,
          index,
          count: buttons.length,
          paddingSets
        };
      })).filter(item => item.count > 1);
      return {
        stacks: [
          measureStack(".operator-task-stack-v227", "task"),
          measureStack(".operator-side-v227", "side")
        ],
        badButtonGroups: buttonGroups.filter(item => item.paddingSets.length > 1)
      };
    })();
    const operatorMobileRewriteV255 = (() => {
      const normalizeHref = href => String(href || "").replace(/\\/g, "/");
      const styleHrefs = [...document.styleSheets].map(sheet => normalizeHref(sheet.href)).filter(Boolean);
      const appCssOrder = styleHrefs.findIndex(href => /src\/styles\/app\.css/.test(href));
      const rewriteCssOrder = styleHrefs.findIndex(href => /src\/styles\/operator-mobile\.css/.test(href));
      const columnCount = selector => {
        const element = document.querySelector(selector);
        if (!element || !visible(element)) return 0;
        const columns = getComputedStyle(element).gridTemplateColumns;
        if (!columns || columns === "none") return 0;
        return columns.split(" ").filter(Boolean).length;
      };
      const frameSelectors = [
        ".race-masthead",
        ".race-status",
        ".race-workspace",
        ".operator-round-rail-v226",
        ".operator-current-task-v227",
        "#operatorSetupAreaV214",
        "#operatorOpsAreaV183",
        ".operator-mobile-dock-v233"
      ];
      const frames = frameSelectors.flatMap(selector => [...document.querySelectorAll(selector)]
        .filter(visible)
        .slice(0, 1)
        .map(element => {
          const rect = element.getBoundingClientRect();
          return {
            selector,
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            width: Math.round(rect.width),
            top: Math.round(rect.top),
            bottom: Math.round(rect.bottom)
          };
        }));
      const shell = document.querySelector(".race-workbench");
      const shellChildren = shell ? [...shell.children].filter(child => visible(child) && getComputedStyle(child).position !== "fixed") : [];
      const shellGaps = shellChildren.slice(1).map((child, index) => {
        const previousRect = shellChildren[index].getBoundingClientRect();
        const rect = child.getBoundingClientRect();
        return Math.round(rect.top - previousRect.bottom);
      });
      const frameLefts = frames.map(item => item.left);
      const frameRights = frames.map(item => item.right);
      const frameWidths = frames.map(item => item.width);
      return {
        styleOrderOk: appCssOrder >= 0 && rewriteCssOrder > appCssOrder,
        topRouteColumns: columnCount(".race-routes"),
        dockColumns: columnCount(".operator-mobile-dock-v233"),
        overviewColumns: columnCount(".race-status"),
        roundColumns: columnCount(".operator-round-rail-v226"),
        frames,
        frameEdgeDelta: frames.length ? Math.max(
          Math.max(...frameLefts) - Math.min(...frameLefts),
          Math.max(...frameRights) - Math.min(...frameRights)
        ) : 999,
        frameWidthDelta: frames.length ? Math.max(...frameWidths) - Math.min(...frameWidths) : 999,
        shellGaps,
        shellGapDelta: shellGaps.length ? Math.max(...shellGaps) - Math.min(...shellGaps) : 0,
        badShellGaps: shellGaps.filter(gap => gap < 6 || gap > 10)
      };
    })();
    const raceMasthead = (() => {
      const header = document.querySelector(".race-masthead");
      return {
        count: document.querySelectorAll(".race-masthead").length,
        event: String(header?.querySelector("h1")?.innerText || "").trim(),
        status: String(header?.querySelector(".race-state")?.innerText || "").trim(),
        routes: header?.querySelectorAll("nav button").length || 0
      };
    })();
    const operatorEmergencyPanelV249 = (() => {
      const card = document.querySelector(".emergency-adjust-card-v99");
      const style = card ? getComputedStyle(card) : null;
      return {
        count: document.querySelectorAll(".emergency-adjust-card-v99").length,
        radius: style ? parseFloat(style.borderTopLeftRadius || "0") : 0,
        borderTop: style ? parseFloat(style.borderTopWidth || "0") : 0
      };
    })();
    const operatorCompactRhythmV250 = (() => {
      const shell = document.querySelector(".race-workbench");
      const visibleButtons = [...document.querySelectorAll(".race-workbench button")]
        .filter(visible)
        .map(button => {
          const rect = button.getBoundingClientRect();
          const childTops = [...button.children]
            .filter(visible)
            .map(child => Math.round(child.getBoundingClientRect().top));
          return {
            text: String(button.innerText || button.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60),
            className: String(button.className || ""),
            height: Math.round(rect.height),
            childTopCount: new Set(childTops).size
          };
        });
      const roundTabHeights = [...document.querySelectorAll(".operator-round-tab-v226")]
        .filter(visible)
        .map(tab => Math.round(tab.getBoundingClientRect().height));
      const taskStack = document.querySelector(".operator-task-stack-v227");
      const taskItems = taskStack ? [...taskStack.children].filter(visible).map(item => item.getBoundingClientRect()) : [];
      const taskGaps = taskItems.slice(1).map((rect, index) => Math.round(rect.top - taskItems[index].bottom));
      return {
        badButtons: visibleButtons.filter(item => item.childTopCount > 1 || item.height > (window.innerWidth <= 760 ? 42 : 46)).slice(0, 8),
        maxRoundTabHeight: roundTabHeights.length ? Math.max(...roundTabHeights) : 0,
        maxTaskGap: taskGaps.length ? Math.max(...taskGaps) : 0
      };
    })();
    const operatorRoundRail = document.querySelector(".operator-round-rail-v226");
    const operatorFinalShortcut = document.querySelector(".operator-final-shortcut-v245");
    const operatorPendingFinalBoxes = [...document.querySelectorAll(".operator-final-area-v227 > .final-box")].filter(visible);
    const raceStatus = {
      overviewCount: document.querySelectorAll(".race-status").length,
      controlsInOverview: statusPanel ? statusPanel.querySelectorAll(":scope > .race-actions").length : 0,
      feedbackInOverview: statusPanel ? statusPanel.querySelectorAll(":scope > .operator-feedback-v228").length : 0,
      standaloneControllerCount: document.querySelectorAll(".operator-task-stack-v227 > .race-actions").length,
      progressLabels: statusPanel ? statusPanel.querySelectorAll(".race-progress strong").length : 0,
      stageHeadings: statusPanel ? statusPanel.querySelectorAll(".race-status-line h2").length : 0,
      text: String(statusPanel?.innerText || statusPanel?.textContent || "").trim().slice(0, 220)
    };
    const operatorFinalShortcutV245 = (() => {
      const railRect = operatorRoundRail?.getBoundingClientRect();
      const shortcutRect = operatorFinalShortcut?.getBoundingClientRect();
      const text = String(operatorFinalShortcut?.innerText || operatorFinalShortcut?.textContent || "").trim();
      let finalRaceStarted = false;
      let isRevival = false;
      let finalDecisionReady = false;
      try {
        finalRaceStarted = typeof state !== "undefined" && !!state.finalRace;
        isRevival = typeof state !== "undefined" && state.settings?.matchMode === "revival";
        const running = typeof state !== "undefined" && state.tournament?.status === "running";
        const crow = typeof state !== "undefined" && state.settings?.matchMode === "crow";
        const roundsComplete = typeof state !== "undefined"
          && Array.isArray(state.qualifierRounds)
          && state.qualifierRounds.length > 0
          && state.qualifierRounds.every(isRoundCompleteV275);
        finalDecisionReady = Boolean(running && !finalRaceStarted && !isRevival && (crow ? areCrowRoundsCompleteV275() : roundsComplete));
      } catch (error) {}
      return {
        count: operatorFinalShortcut && visible(operatorFinalShortcut) ? 1 : 0,
        text,
        finalRaceStarted,
        isRevival,
        finalDecisionReady,
        pendingFinalBoxCount: operatorPendingFinalBoxes.length,
        topGap: railRect && shortcutRect ? Math.round(shortcutRect.top - railRect.bottom) : 999,
        leftDelta: railRect && shortcutRect ? Math.round(Math.abs(shortcutRect.left - railRect.left)) : 999,
        rightDelta: railRect && shortcutRect ? Math.round(Math.abs(shortcutRect.right - railRect.right)) : 999
      };
    })();
    const operatorBorderSample = [
      [".race-status", "overview"],
      [".operator-round-rail-v226", "round-rail"],
      [".operator-round-tab-v226", "round-tab"],
      [".operator-current-task-v227", "current-task"],
      [".operator-side-panel-v227", "side-panel"],
      [".operator-mobile-dock-v233", "mobile-dock"]
    ].flatMap(([selector, name]) => [...document.querySelectorAll(selector)]
      .filter(visible)
      .slice(0, 3)
      .map(element => {
        const style = getComputedStyle(element);
        return {
          name,
          radius: parseFloat(style.borderTopLeftRadius || "0"),
          borderTop: parseFloat(style.borderTopWidth || "0")
        };
      }));
    const operatorFinalistConfirmButtons = [...document.querySelectorAll("button[onclick*='confirmRoundFinalist']")]
      .filter(visible)
      .map(button => String(button.innerText || button.textContent || "").trim());
    const operatorLowerPanels = {
      currentTask: document.querySelectorAll(".operator-current-task-v227").length,
      stageBoard: document.querySelectorAll(".operator-stage-board-v227").length,
      queuePanel: document.querySelectorAll(".operator-queue-panel-v227").length,
      sidePanel: document.querySelectorAll(".operator-side-panel-v227").length,
      stageCard: document.querySelectorAll(".operator-stage-v227").length,
      group: document.querySelectorAll(".operator-group-v227").length
    };
    const operatorQueuePanelGoneV248 = document.querySelectorAll(".operator-queue-panel-v227").length === 0
      && !String(document.body.innerText || document.body.textContent || "").includes("대기열");
    const operatorSideUnified = {
      sections: document.querySelectorAll(".operator-unified-section-v230").length,
      subheads: document.querySelectorAll(".race-setup-heading").length,
      toolPrimaryRows: document.querySelectorAll(".operator-tool-primary-row-v230").length
    };
    const operatorPointStageTrimV247 = [...document.querySelectorAll(".point-stage-trim-v247")]
      .filter(visible)
      .map(card => {
        const text = String(card.innerText || card.textContent || "");
        return {
          headCount: card.querySelectorAll(".race-stage-bar").length,
          hasBroadcastCopy: text.includes("TV 송출중"),
          hasPointRuleCopy: /3\s*\/\s*2\s*\/\s*1\s*\/\s*0점/.test(text),
          text: text.slice(0, 160)
        };
      });
    const contentBounds = element => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const left = rect.left + (parseFloat(style.paddingLeft || "0") || 0);
      const right = rect.right - (parseFloat(style.paddingRight || "0") || 0);
      return { left, right, width: right - left };
    };
    const operatorSideAlignmentV243 = ["operatorSetupAreaV214", "operatorOpsAreaV183"].map(id => {
      const panel = document.getElementById(id);
      if (!panel) return { id, missing: true, headerEdgeDelta: 999, headerHeight: 0, badRows: [] };
      const panelRect = panel.getBoundingClientRect();
      const header = panel.querySelector(":scope > .ui-panel-head-v224");
      const headerRect = header ? header.getBoundingClientRect() : null;
      const rows = [...panel.querySelectorAll(".btnrow, .operator-tool-primary-row-v230, .operator-download-button-row-v243, .ops-buttons")]
        .filter(visible)
        .map(row => {
          const rowRect = row.getBoundingClientRect();
          const box = contentBounds(row.closest(".finalist-item, .operator-unified-section-v230, .ops-panel, .emergency-adjust-card-v99") || row.parentElement || row);
          const buttons = [...row.querySelectorAll(":scope > button")].filter(visible).map(button => button.getBoundingClientRect());
          const buttonLeft = buttons.length ? Math.min(...buttons.map(rect => rect.left)) : rowRect.left;
          const buttonRight = buttons.length ? Math.max(...buttons.map(rect => rect.right)) : rowRect.right;
          return {
            className: row.className,
            rowEdgeDelta: Math.max(Math.abs(rowRect.left - box.left), Math.abs(rowRect.right - box.right)),
            buttonEdgeDelta: Math.max(Math.abs(buttonLeft - rowRect.left), Math.abs(buttonRight - rowRect.right))
          };
        });
      return {
        id,
        missing: false,
        headerEdgeDelta: headerRect ? Math.max(Math.abs(headerRect.left - panelRect.left), Math.abs(headerRect.right - panelRect.right)) : 999,
        headerHeight: headerRect ? Math.round(headerRect.height) : 0,
        badRows: rows.filter(row => row.rowEdgeDelta > 2 || row.buttonEdgeDelta > 2)
      };
    });
    const operatorWrap = document.querySelector(".race-workbench");
    const operatorWrapStyle = operatorWrap ? getComputedStyle(operatorWrap) : null;
    const rosterRowHeights = [...document.querySelectorAll(".roster-table-v121 tbody tr")]
      .filter(row => row.querySelector("input[data-roster-select]"))
      .slice(0, 6)
      .map(row => Math.round(row.getBoundingClientRect().height));
    return {
      innerWidth: window.innerWidth,
      surface: doc.getAttribute("data-ui-surface") || "",
      build: doc.getAttribute("data-build-version") || "",
      bodyClass: body.className,
      textSample: text.slice(0, 220),
      appChildren: app ? app.children.length : 0,
      headerTop: headerRect ? Math.round(headerRect.top) : null,
      shellTop: shellRect ? Math.round(shellRect.top) : null,
      shellPaddingTop: shellStyle ? shellStyle.paddingTop : "",
      shellMarginTop: shellStyle ? shellStyle.marginTop : "",
      headerMarginTop: headerStyle ? headerStyle.marginTop : "",
      replacement: text.includes("\uFFFD"),
      questionCount: (text.match(/\?/g) || []).length,
      overflowX: Math.max(doc.scrollWidth, body.scrollWidth) - Math.max(doc.clientWidth, body.clientWidth),
      offscreen: controls.filter(item => !item.inHorizontalScroller && (item.left < -2 || item.right > window.innerWidth + 2)).slice(0, 8),
      buttons: [...document.querySelectorAll("button")].map(button => String(button.innerText || button.textContent || "").trim()).filter(Boolean).slice(0, 30),
      rosterRowCount: document.querySelectorAll(".roster-table-v121 tbody tr").length,
      rosterTableDisplay: rosterTable ? getComputedStyle(rosterTable).display : "",
      rosterWrapScrollable: rosterWrap ? rosterWrap.scrollWidth > rosterWrap.clientWidth + 2 : false,
      rosterMaxRowHeight: rosterRowHeights.length ? Math.max(...rosterRowHeights) : 0,
      rosterStarHeight: rosterStarRect ? Math.round(rosterStarRect.height) : 0,
      rosterStarOverflow: !!(rosterStarRect && rosterStarCellRect && (rosterStarRect.left < rosterStarCellRect.left - 1 || rosterStarRect.right > rosterStarCellRect.right + 1)),
      dbAddButtonHeight: dbAddButtonRect ? Math.round(dbAddButtonRect.height) : 0,
      dbCommandBarHeight: dbCommandBarRect ? Math.round(dbCommandBarRect.height) : 0,
      dbEmailPillDisplay: dbEmailPill ? getComputedStyle(dbEmailPill).display : "",
      dashboardAccountStripWidth: dashboardAccountStripRect ? Math.round(dashboardAccountStripRect.width) : 0,
      dashboardAccountButtonsWidth: dashboardAccountButtonsRect ? Math.round(dashboardAccountButtonsRect.width) : 0,
      dashboardAccountPillCount: document.querySelectorAll(".dashboard-account-strip-v207 .pill").length,
      dbToolbarGroups,
      dbMobileListRhythmV261,
      operatorMobileSlots,
      heatDesk,
      operatorFoldPanels,
      operatorStaticPanels,
      operatorTextClutterCount: operatorTextClutter.length,
      operatorTextClutterSample: operatorTextClutter.slice(0, 6),
      operatorSystemCopy,
      operatorDockHeight: operatorDockRect ? Math.round(operatorDockRect.height) : 0,
      operatorDockRadius: operatorDockStyle ? parseFloat(operatorDockStyle.borderTopLeftRadius || "0") : 0,
      operatorDockBorderTop: operatorDockStyle ? parseFloat(operatorDockStyle.borderTopWidth || "0") : 0,
      operatorDockBackdrop: operatorDockStyle ? String(operatorDockStyle.backdropFilter || operatorDockStyle.webkitBackdropFilter || "") : "",
      operatorControllerCount: document.querySelectorAll(".race-actions").length,
      operatorReadyConsoleVisibleV240: operatorReadyConsoleV240 ? visible(operatorReadyConsoleV240) : false,
      operatorGroupCopyV241: {
        hasNew: operatorSettingsTextV241.includes("\uC870 \uD3B8\uC131"),
        hasOld: operatorSettingsTextV241.includes("\uC870 \uC218")
      },
      operatorLivePanelGoneV242: !document.querySelector("#operatorOpsAreaV183 .live-sync-panel")
        && !operatorToolsTextV242.includes("\uB77C\uC774\uBE0C \uC1A1\uCD9C")
        && !operatorToolsTextV242.includes("\uC1A1\uCD9C \uC5C6\uC74C")
        && !operatorToolsTextV242.includes("\uC1A1\uCD9C \uC911"),
      operatorControllerPrimaryText: String(operatorControllerPrimary?.innerText || operatorControllerPrimary?.textContent || "").trim(),
      operatorDockPrimaryText: String(operatorDockPrimary?.innerText || operatorDockPrimary?.textContent || "").trim(),
      operatorMobileTopRouteLabels,
      operatorMobileDockLabels,
      operatorMobileDockButtonHeights,
      operatorMobileDockAlignmentV249,
      operatorMobileDockOpticalV251,
      operatorMobileDockBackgroundV252,
      operatorMobileDockWidthV253,
      operatorMobileDockFrameV262,
      operatorFrameRhythmV254,
      operatorMobileRewriteV255,
      raceMasthead,
      operatorEmergencyPanelV249,
      operatorCompactRhythmV250,
      raceStatus,
      operatorFinalShortcutV245,
      operatorBorderSample,
      operatorFinalistConfirmButtons,
      operatorFeedbackNearController: !!document.querySelector(".race-actions + .operator-feedback-v228"),
      operatorLowerPanels,
      operatorQueuePanelGoneV248,
      operatorSideUnified,
      operatorPointStageTrimV247,
      operatorSideAlignmentV243,
      operatorOpBadgeCount: document.querySelectorAll(".operator-avatar-v225").length,
      operatorWrapPaddingBottom: operatorWrapStyle ? parseFloat(operatorWrapStyle.paddingBottom || "0") : 0,
      currentStage: !!document.querySelector("#currentStageTop"),
      pointRows: document.querySelectorAll(".score-row").length,
      liveCards: document.querySelectorAll(".live-card-v89").length
    };
  });
  if (info.appChildren < 1) failures.push(`${label}: empty app root`);
  if (Number.isFinite(info.headerTop) && info.headerTop > (info.innerWidth <= 760 ? 10 : 16)) failures.push(`${label}: header top gap too large ${info.headerTop}px`);
  if (info.replacement || info.questionCount > 12) failures.push(`${label}: text encoding suspect ${info.textSample}`);
  if (info.overflowX > 2) failures.push(`${label}: horizontal overflow ${info.overflowX}px`);
  if (info.offscreen.length) failures.push(`${label}: offscreen controls ${JSON.stringify(info.offscreen)}`);
  if (info.surface === "operator" && info.operatorControllerCount !== 1) failures.push(`${label}: operator controller count ${info.operatorControllerCount} !== 1`);
  if (info.surface === "operator" && info.innerWidth <= 760 && !info.currentStage && info.operatorReadyConsoleVisibleV240) failures.push(`${label}: mobile ready current-game console should be hidden`);
  if (info.surface === "operator" && !info.operatorGroupCopyV241.hasNew) failures.push(`${label}: operator group composition copy missing`);
  if (info.surface === "operator" && info.operatorGroupCopyV241.hasOld) failures.push(`${label}: old operator group-count copy still visible`);
  if (info.surface === "operator" && !info.operatorLivePanelGoneV242) failures.push(`${label}: operator live broadcast panel should be removed`);
  if (info.surface === "operator" && info.operatorSystemCopy.length) failures.push(`${label}: operator system copy visible ${JSON.stringify(info.operatorSystemCopy)}`);
  if (info.surface === "operator" && info.operatorOpBadgeCount) failures.push(`${label}: operator OP badge still visible`);
  if (info.surface === "operator" && info.operatorFoldPanels) failures.push(`${label}: operator setup/tools still use folding details panels ${info.operatorFoldPanels}`);
  if (info.surface === "operator" && info.operatorStaticPanels !== 2) failures.push(`${label}: operator static side panel count ${info.operatorStaticPanels} !== 2`);
  if (info.surface === "operator") {
    const header = info.raceMasthead;
    if (header.count !== 1 || !header.event || !header.status || header.routes < 3) {
      failures.push(`${label}: race masthead is missing competition identity or navigation ${JSON.stringify(header)}`);
    }
    const emergency = info.operatorEmergencyPanelV249;
    if (emergency.count !== 1 || Math.round(emergency.radius) !== 8 || emergency.borderTop < 1) {
      failures.push(`${label}: operator v249 emergency panel border mismatch ${JSON.stringify(emergency)}`);
    }
    const compact = info.operatorCompactRhythmV250;
    if (compact.badButtons.length || compact.maxRoundTabHeight > (info.innerWidth <= 760 ? 40 : 42) || compact.maxTaskGap > 10) {
      failures.push(`${label}: operator v250 compact rhythm mismatch ${JSON.stringify(compact)}`);
    }
  }
  if (info.surface === "operator") {
    const badBorder = info.operatorBorderSample.filter(item => Math.round(item.radius) !== 8 || item.borderTop < 1);
    if (badBorder.length) failures.push(`${label}: operator border contract mismatch ${JSON.stringify(badBorder)}`);
  }
  if (info.surface === "operator") {
    const merged = info.raceStatus;
    if (merged.overviewCount !== 1 || merged.controlsInOverview !== 1 || merged.feedbackInOverview !== 1 || merged.standaloneControllerCount !== 0) {
      failures.push(`${label}: expected one status panel with its actions and feedback ${JSON.stringify(merged)}`);
    }
    if (info.currentStage && (!merged.progressLabels || !merged.stageHeadings)) {
      failures.push(`${label}: stage heading or progress missing ${JSON.stringify(merged)}`);
    }
  }
  if (info.surface === "operator") {
    const shortcut = info.operatorFinalShortcutV245;
    if (shortcut.finalDecisionReady) {
      if (shortcut.count !== 1) failures.push(`${label}: ready final shortcut missing under round tabs ${JSON.stringify(shortcut)}`);
      if (!/최종 결승 진행|9강 준결 생성|결승 미성립|9강 미성립/.test(shortcut.text)) failures.push(`${label}: final shortcut text mismatch ${JSON.stringify(shortcut)}`);
      if (shortcut.topGap < 0 || shortcut.topGap > 16 || shortcut.leftDelta > 1 || shortcut.rightDelta > 1) failures.push(`${label}: final shortcut not aligned below round tabs ${JSON.stringify(shortcut)}`);
    } else if (shortcut.count !== 0) {
      failures.push(`${label}: final shortcut visible before final decision ${JSON.stringify(shortcut)}`);
    }
    if (!shortcut.finalRaceStarted && shortcut.pendingFinalBoxCount !== 0) failures.push(`${label}: old pending final summary card still visible ${JSON.stringify(shortcut)}`);
  }
  if (info.surface === "operator" && !info.operatorFeedbackNearController) failures.push(`${label}: operator feedback is not beside the controller`);
  if (/^(start-point-round|point-scores)$/.test(label) && info.surface === "operator" && info.operatorFinalistConfirmButtons.length) failures.push(`${label}: finalist confirm button visible before final stage ${JSON.stringify(info.operatorFinalistConfirmButtons)}`);
  if (/^(start-point-round|point-scores)$/.test(label) && info.surface === "operator") {
    if (!info.operatorPointStageTrimV247.length) failures.push(`${label}: point stage trim card missing`);
    const badPointStageTrim = info.operatorPointStageTrimV247.filter(item => item.headCount || item.hasBroadcastCopy || item.hasPointRuleCopy);
    if (badPointStageTrim.length) failures.push(`${label}: point stage header/rule copy still visible ${JSON.stringify(badPointStageTrim)}`);
  }
  if (info.surface === "operator" && info.operatorLowerPanels.currentTask !== 1) failures.push(`${label}: operator v227 current task count ${info.operatorLowerPanels.currentTask} !== 1`);
  if (info.surface === "operator" && info.currentStage && !info.operatorLowerPanels.stageBoard) failures.push(`${label}: operator v227 stage board missing`);
  if (info.surface === "operator" && !info.operatorQueuePanelGoneV248) failures.push(`${label}: operator v248 queue panel still visible ${info.operatorLowerPanels.queuePanel}`);
  if (info.surface === "operator" && info.operatorLowerPanels.sidePanel !== 2) failures.push(`${label}: operator v227 side panel count ${info.operatorLowerPanels.sidePanel} !== 2`);
  if (info.surface === "operator" && info.operatorSideUnified.sections < 4) failures.push(`${label}: operator v230 unified sections missing ${JSON.stringify(info.operatorSideUnified)}`);
  if (info.surface === "operator" && info.operatorSideUnified.subheads < 4) failures.push(`${label}: operator v230 subheads missing ${JSON.stringify(info.operatorSideUnified)}`);
  if (info.surface === "operator" && info.operatorSideUnified.toolPrimaryRows !== 1) failures.push(`${label}: operator v230 tool primary row count ${info.operatorSideUnified.toolPrimaryRows} !== 1`);
  if (info.surface === "operator") {
    const badSideAlignment = info.operatorSideAlignmentV243.filter(item => item.missing || item.headerEdgeDelta > 1 || item.headerHeight < (info.innerWidth <= 760 ? 42 : 44) || item.badRows.length);
    if (badSideAlignment.length) failures.push(`${label}: operator side panel header/button alignment mismatch ${JSON.stringify(badSideAlignment)}`);
  }
  if (info.surface === "operator") {
    const rhythm = info.operatorFrameRhythmV254;
    const badStacks = rhythm.stacks.filter(item => item.count > 1 && (item.widthDelta > 1 || item.gapDelta > 2 || (item.sideBySide ? item.topDelta > 1 || item.gaps.some(gap => gap < 4) : item.leftDelta > 1 || item.rightDelta > 1)));
    if (badStacks.length || rhythm.badButtonGroups.length) {
      failures.push(`${label}: operator frame/button rhythm mismatch ${JSON.stringify({ badStacks, badButtonGroups: rhythm.badButtonGroups })}`);
    }
  }
  if (info.surface === "operator" && info.currentStage && !info.operatorLowerPanels.group) failures.push(`${label}: operator v227 group DOM missing`);
  if (info.surface === "operator" && info.innerWidth > 760 && !info.operatorControllerPrimaryText) failures.push(`${label}: operator controller primary action missing`);
  if (info.surface === "operator" && info.innerWidth <= 760 && !info.operatorDockPrimaryText) failures.push(`${label}: operator mobile dock primary action missing`);
  if (info.surface === "operator" && info.innerWidth <= 760) {
    const rewrite = info.operatorMobileRewriteV255;
    if (!rewrite.styleOrderOk || rewrite.topRouteColumns !== 4 || rewrite.dockColumns !== 4 || rewrite.overviewColumns !== 1 || rewrite.roundColumns !== 3) {
      failures.push(`${label}: operator mobile rewrite v255 contract mismatch ${JSON.stringify(rewrite)}`);
    }
    if (rewrite.frameEdgeDelta > 1 || rewrite.frameWidthDelta > 1 || rewrite.shellGapDelta > 1 || rewrite.badShellGaps.length) {
      failures.push(`${label}: operator mobile rewrite v255 alignment mismatch ${JSON.stringify({ frameEdgeDelta: rewrite.frameEdgeDelta, frameWidthDelta: rewrite.frameWidthDelta, shellGaps: rewrite.shellGaps, badShellGaps: rewrite.badShellGaps, frames: rewrite.frames })}`);
    }
    const dockAlignment = info.operatorMobileDockAlignmentV249;
    if (dockAlignment.count !== 4 || dockAlignment.heightDelta > 1 || dockAlignment.topDelta > 1 || dockAlignment.centerDelta > 1 || dockAlignment.badDisplay.length) {
      failures.push(`${label}: operator mobile dock vertical alignment mismatch ${JSON.stringify(dockAlignment)}`);
    }
    const dockOptical = info.operatorMobileDockOpticalV251;
    if (dockOptical.count !== 4 || dockOptical.textCenterOffsetDelta > 1 || dockOptical.maxAbsTextCenterOffset > 1 || dockOptical.badLines.length || dockOptical.badOverflow.length || dockOptical.badPadding.length || dockOptical.badPlacement.length) {
      failures.push(`${label}: operator mobile dock optical alignment mismatch ${JSON.stringify(dockOptical)}`);
    }
    const dockBackground = info.operatorMobileDockBackgroundV252;
    if (dockBackground.count !== 4 || !dockBackground.primaryBackground || dockBackground.secondaryBackgrounds.length !== 1 || dockBackground.secondaryBorders.length !== 1 || dockBackground.badImages.length || dockBackground.badTransparent.length || dockBackground.badClip.length) {
      failures.push(`${label}: operator mobile dock background mismatch ${JSON.stringify(dockBackground)}`);
    }
    const dockWidth = info.operatorMobileDockWidthV253;
    if (dockWidth.count !== 4 || dockWidth.widthDelta > 1 || dockWidth.gapDelta > 1) {
      failures.push(`${label}: operator mobile dock background width mismatch ${JSON.stringify(dockWidth)}`);
    }
    const dockFrame = info.operatorMobileDockFrameV262;
    if (dockFrame.count !== 4 || dockFrame.height !== 58 || dockFrame.paddingTop !== 8 || dockFrame.paddingBottom !== 8 || dockFrame.topInset !== 9 || dockFrame.bottomInset !== 9 || dockFrame.insetDelta > 1 || dockFrame.maxButtonInsetDelta > 1) {
      failures.push(`${label}: operator mobile dock vertical frame mismatch ${JSON.stringify(dockFrame)}`);
    }
    const missingRoutes = ["선수", "기록", "라이브", "관리"].filter(item => !info.operatorMobileTopRouteLabels.includes(item));
    const missingDock = ["경기", "설정", "기타"].filter(item => !info.operatorMobileDockLabels.includes(item));
    if (missingRoutes.length) failures.push(`${label}: operator mobile top route buttons missing ${missingRoutes.join(", ")} from ${JSON.stringify(info.operatorMobileTopRouteLabels)}`);
    if (missingDock.length) failures.push(`${label}: operator mobile dock buttons missing ${missingDock.join(", ")} from ${JSON.stringify(info.operatorMobileDockLabels)}`);
    if (info.operatorMobileDockButtonHeights.length) {
      const minDockButtonHeight = Math.min(...info.operatorMobileDockButtonHeights);
      const maxDockButtonHeight = Math.max(...info.operatorMobileDockButtonHeights);
      if (maxDockButtonHeight - minDockButtonHeight > 1) failures.push(`${label}: operator mobile dock button heights differ ${JSON.stringify(info.operatorMobileDockButtonHeights)}`);
      if (minDockButtonHeight < 40 || maxDockButtonHeight > 40) failures.push(`${label}: operator mobile dock buttons must be 40px ${JSON.stringify(info.operatorMobileDockButtonHeights)}`);
    }
    if (info.operatorDockHeight > 70) failures.push(`${label}: operator mobile dock too tall ${info.operatorDockHeight}px`);
    if (info.operatorDockRadius > 10) failures.push(`${label}: operator mobile dock radius too round ${info.operatorDockRadius}px`);
    if (info.operatorDockBorderTop < 1) failures.push(`${label}: operator mobile dock border missing ${info.operatorDockBorderTop}px`);
    if (info.operatorDockBackdrop && info.operatorDockBackdrop !== "none") failures.push(`${label}: operator mobile dock backdrop should be flat ${info.operatorDockBackdrop}`);
  }
  if (info.surface === "player-management" && info.innerWidth > 760 && info.rosterWrapScrollable) failures.push(`${label}: DB desktop table should not horizontally scroll`);
  if (info.surface === "player-management" && info.innerWidth > 760 && info.rosterMaxRowHeight > 44) failures.push(`${label}: DB desktop row too tall ${info.rosterMaxRowHeight}px`);
  if (info.surface === "player-management" && info.innerWidth > 760 && info.rosterStarHeight > 28) failures.push(`${label}: DB favorite star too tall ${info.rosterStarHeight}px`);
  if (info.surface === "player-management" && info.innerWidth > 760 && info.rosterStarOverflow) failures.push(`${label}: DB favorite star overlaps its cell`);
  if (info.surface === "player-management" && info.innerWidth <= 760 && info.rosterTableDisplay !== "block") failures.push(`${label}: DB mobile roster should render as card list, got ${info.rosterTableDisplay}`);
  if (info.surface === "player-management" && info.innerWidth <= 760 && info.rosterWrapScrollable) failures.push(`${label}: DB mobile roster should not require horizontal scroll`);
  if (info.surface === "player-management" && info.innerWidth <= 760 && info.rosterMaxRowHeight > 360) failures.push(`${label}: DB mobile roster card too tall ${info.rosterMaxRowHeight}px`);
  if (info.surface === "player-management" && info.innerWidth <= 760 && info.dbAddButtonHeight > 34) failures.push(`${label}: DB add-player button too tall ${info.dbAddButtonHeight}px`);
  if (info.surface === "player-management" && info.dbToolbarGroups.length !== 3) failures.push(`${label}: DB toolbar groups ${info.dbToolbarGroups.length} !== 3`);
  if (info.surface === "player-management" && info.innerWidth > 760 && info.dbCommandBarHeight > 54) failures.push(`${label}: DB toolbar too tall ${info.dbCommandBarHeight}px`);
  if (info.surface === "player-management" && info.innerWidth > 760 && info.dbToolbarGroups.some(group => group.itemTopCount > 1)) failures.push(`${label}: DB toolbar group wrapped ${JSON.stringify(info.dbToolbarGroups)}`);
  if (info.surface === "player-management" && info.innerWidth <= 760 && info.dbEmailPillDisplay !== "none") failures.push(`${label}: DB mobile email pill is visible`);
  if (info.surface === "player-management" && info.innerWidth <= 760 && info.dbCommandBarHeight > 145) failures.push(`${label}: DB mobile toolbar too tall ${info.dbCommandBarHeight}px`);
  if (info.surface === "player-management" && info.innerWidth <= 760) {
    const rhythm = info.dbMobileListRhythmV261 || {};
    if (rhythm.workspaceDisplay !== "flex" || rhythm.workspaceGap !== 10) failures.push(`${label}: DB mobile workspace rhythm drift ${JSON.stringify(rhythm)}`);
    if (rhythm.rosterCardDisplay !== "flex" || rhythm.rosterCardGap !== 8) failures.push(`${label}: DB mobile list card rhythm drift ${JSON.stringify(rhythm)}`);
    if (rhythm.commandToWorkspaceGap < 8) failures.push(`${label}: DB command buttons overlap workspace ${JSON.stringify(rhythm)}`);
    if (rhythm.bulkToTableGap < 8) failures.push(`${label}: DB bulk buttons overlap roster list ${JSON.stringify(rhythm)}`);
    if (rhythm.rosterWrapOverflowX !== "hidden") failures.push(`${label}: DB mobile roster should hide horizontal overflow ${JSON.stringify(rhythm)}`);
    if (rhythm.tableDisplay !== "block" || rhythm.tableHeadDisplay !== "none" || rhythm.tableBodyDisplay !== "grid" || rhythm.firstRowDisplay !== "grid" || rhythm.firstRowGridColumns !== 3) {
      failures.push(`${label}: DB mobile roster card structure mismatch ${JSON.stringify(rhythm)}`);
    }
    if (rhythm.firstRowBadCellCount > 0 || rhythm.firstRowBadControlCount > 0) {
      failures.push(`${label}: DB mobile roster card cells overflow ${JSON.stringify(rhythm)}`);
    }
    if (rhythm.tableHeaderPosition !== "static") failures.push(`${label}: DB mobile roster header should not be sticky ${JSON.stringify(rhythm)}`);
    if (rhythm.buttonListOverlapCount > 0) failures.push(`${label}: DB mobile buttons overlap roster list ${JSON.stringify(rhythm)}`);
  }
  if (info.surface === "dashboard" && info.innerWidth <= 760 && info.dashboardAccountPillCount !== 1) failures.push(`${label}: dashboard account pills ${info.dashboardAccountPillCount} !== 1`);
  if (info.surface === "dashboard" && info.innerWidth <= 760 && info.dashboardAccountStripWidth && info.dashboardAccountButtonsWidth < info.dashboardAccountStripWidth - 16) failures.push(`${label}: dashboard account buttons do not fill the card ${info.dashboardAccountButtonsWidth}/${info.dashboardAccountStripWidth}`);
  if (info.surface === "operator" && info.innerWidth <= 760 && info.currentStage && info.operatorMobileSlots.length) {
    const badSlots = info.operatorMobileSlots.filter(slot => slot.columns !== 2 || slot.h2hWidth < 100 || slot.h2hRightOverflow || slot.laneClipped);
    const minSlotHeight = Math.min(...info.operatorMobileSlots.map(slot => slot.height));
    const maxSlotHeight = Math.max(...info.operatorMobileSlots.map(slot => slot.height));
    if (badSlots.length) failures.push(`${label}: mobile operator slot content cramped ${JSON.stringify(badSlots.slice(0, 3))}`);
    if (minSlotHeight < 84) failures.push(`${label}: mobile operator slot too short ${minSlotHeight}px`);
    if (maxSlotHeight > 150) failures.push(`${label}: mobile operator slot too tall ${maxSlotHeight}px`);
    if (info.operatorDockHeight && info.operatorWrapPaddingBottom < info.operatorDockHeight + 36) failures.push(`${label}: mobile operator dock clearance too small ${info.operatorWrapPaddingBottom}/${info.operatorDockHeight}`);
  }
  if (info.surface === "operator" && info.currentStage) {
    const density = info.heatDesk;
    const groups = density?.groups || [];
    if (!density.fits) failures.push(label + ": current heat and schedule overlap or appear out of order");
    if (density?.unfinishedCount > 0 && (density.currentCount !== 1 || density.firstState !== "current")) {
      failures.push(`${label}: v285 current bracket group is not first ${JSON.stringify(density)}`);
    }
    const expandedNonCurrent = groups.filter(group => group.state !== "current" && (group.tagName !== "DETAILS" || (!group.open && (group.height > 60 || group.totalSlots > 0))));
    if (expandedNonCurrent.length) {
      failures.push(`${label}: v285 non-current bracket groups are not compact ${JSON.stringify(expandedNonCurrent.slice(0, 3))}`);
    }
    if (info.innerWidth <= 760 && groups.length >= 4 && density.stageHeight > 900) {
      failures.push(`${label}: v285 mobile bracket remains too tall ${density.stageHeight}px/${groups.length} groups`);
    }
  }
  if (/^(start-point-round|point-scores)$/.test(label) && info.surface === "operator" && info.innerWidth <= 760 && info.currentStage) {
    if (info.operatorTextClutterCount > 3) failures.push(`${label}: mobile operator text clutter ${info.operatorTextClutterCount} ${JSON.stringify(info.operatorTextClutterSample)}`);
  }
  return info;
}

async function clickByText(page, text, failures, label = text) {
  const locator = page.getByRole("button", { name: text }).first();
  const count = await locator.count();
  if (!count) {
    failures.push(`missing button: ${label}`);
    return false;
  }
  await locator.click();
  await page.waitForTimeout(250);
  return true;
}

async function showOperatorPage(page) {
  await page.evaluate(() => {
    location.hash = "";
    renderOperator();
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => document.documentElement.getAttribute("data-ui-surface") === "operator", null, { timeout: 10000 });
  // Let the hashchange boot and its lease/background-sync callbacks settle
  // before the next page.evaluate mutates the same operator state.
  await page.waitForTimeout(180);
}

async function clickOperatorMobileRoute(page, label, failures) {
  const locator = page.locator(".race-routes button").filter({ hasText: label }).first();
  const count = await locator.count();
  if (!count) {
    failures.push(`missing mobile operator route: ${label}`);
    return false;
  }
  await locator.click();
  await page.waitForTimeout(350);
  return true;
}

async function checkHeatCorrection(page, failures) {
  const correct = page.getByRole("button", { name: "1조 결과 정정" });
  const dialog = page.getByRole("dialog", { name: "1조 결과 정정" });
  const replacement = dialog.getByRole("button", { name: /2레인.*Advance B/ });
  await correct.click();
  await page.keyboard.press("Escape");
  if (!await correct.evaluate(button => button === document.activeElement)) failures.push("cancel did not return to the last result");
  await correct.click();
  await page.evaluate(() => renderOperator());
  await replacement.click();
  if (!await dialog.getByRole("alert").isVisible()) failures.push("stale correction was accepted after a redraw");
  await dialog.getByRole("button", { name: "취소" }).click();

  await correct.click();
  await replacement.click();
  await page.waitForFunction(() => {
    const saved = JSON.parse(localStorage.getItem("mini4wdTournamentLiveState") || "{}");
    return saved.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.advanceIds?.includes("qa-advance-b");
  });
  const check = await page.evaluate(() => {
    const stage = state.qualifierRounds[0].stages[0];
    const undo = loadOperatorUndoSnapshotV266();
    const input = document.querySelector(".heat-input");
    const receipt = document.querySelector(".recent-heat");
    const dockTop = document.querySelector(".operator-mobile-dock-v233")?.getBoundingClientRect().top || innerHeight;
    return {
      replaced: stage.groups[0].advanceIds.join() === "qa-advance-b" && stage.resultEntryIds.join() === "qa-advance-b",
      unchangedDraw: stage.groups[0].slots.map(slot => slot.lane).join() === "1,2,3" && !stage.groups[1].advanceIds.length,
      reversible: undo?.state.qualifierRounds[0].stages[0].groups[0].advanceIds.join() === "qa-advance-a",
      summary: receipt?.innerText.includes("Advance B") && !receipt.innerText.includes("Advance A"),
      next: input?.querySelector('[data-operator-group-index="1"]') && input.contains(document.activeElement),
      visible: receipt?.getBoundingClientRect().top >= 0 && input?.getBoundingClientRect().bottom <= dockTop + 1
    };
  });
  if (!Object.values(check).every(Boolean)) failures.push("correction did not preserve the draw and reveal the next heat " + JSON.stringify(check));
}

async function checkOperatorViews(page, failures) {
  const change = view => page.locator(`.view-switch:visible [data-view="${view}"]`).click({ timeout: 4000 });
  const race = () => page.evaluate(() => JSON.stringify([state.qualifierRounds, state.finalRace, activeRoundIndex]));
  const before = await race();
  await change("focus");
  if (!(await page.locator('.race-pad[data-index="1"][data-view="pick"]').count())) failures.push("focus did not offer the current heat");
  await page.locator(".race-alternate [data-view=records]").click();
  await page.keyboard.press("Escape");
  await change("draw");
  const search = page.getByRole("searchbox", { name: "선수, 팀, 조 검색" });
  await search.fill("Advance B");
  if (await page.locator(".draw-line[data-status]:visible").count() !== 1) failures.push("draw search did not isolate a heat");
  await page.locator('[data-view="locate"]').click();
  if (await search.inputValue() || !await page.locator('.draw-line[data-status="current"]').isVisible()) failures.push("locate did not clear the filter");
  if (await race() !== before) failures.push("navigation changed the tournament");
  await change("focus");
  const pick = page.locator(".race-pad[data-view=pick]").first();
  const position = Number(await pick.getAttribute("data-pos"));
  await pick.click();
  await change("draw");
  const row = page.locator('.draw-line[data-index="1"]');
  if (!await row.locator(`.is-picked[data-pos="${position}"]`).count()) failures.push("draw lost the focus selection");
  await row.locator('[data-view="correct"]').click({ timeout: 4000 });
  const replace = page.locator(`dialog [data-position]:not([data-position="${position}"])`).first();
  const newPosition = Number(await replace.getAttribute("data-position", { timeout: 4000 }));
  await replace.click();
  await change("race");
  const ok = await page.evaluate(pos => {
    const group = state.qualifierRounds[0].stages[0].groups[1];
    return group.advanceIds.join() === group.slots[pos].id && !document.querySelector(".race-alternate, .race-workbench[inert]");
  }, newPosition);
  if (!ok) failures.push("race did not restore the corrected result");
}

async function runViewport(browser, meta, viewport) {
  const failures = [];
  const logs = [];
  const page = await browser.newPage({ viewport });
  await installFirebaseStub(page, firebaseStub);
  page.on("console", msg => {
    if (msg.type() === "error") failures.push(`console error: ${msg.text()}`);
  });
  page.on("pageerror", error => failures.push(`pageerror: ${error.message}`));
  page.on("dialog", dialog => dialog.accept());
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: "domcontentloaded", timeout: 25000 });
  try {
    await page.waitForFunction(() => document.documentElement.getAttribute("data-ui-surface") === "operator", null, { timeout: 10000 });
  } catch (error) {
    throw new Error(`${error.message}; startup failures: ${failures.join(" | ")}`);
  }

  logs.push({ step: "operator-load", info: await assertNoUiBreakage(page, "operator-load", failures) });

  const draftLayout = await page.evaluate(async () => {
    await document.fonts.ready;
    const heading = document.querySelector("#operatorCurrentRoundV147 .heat-heading h3");
    const editor = heading?.parentElement.querySelector("button");
    const actions = [...document.querySelectorAll("button[onclick='startTournament()']")].filter(node => node.getClientRects().length);
    const luminance = color => {
      const [r, g, b] = color.match(/[0-9.]+/g).map(value => Number(value) / 255)
        .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
      return .2126 * r + .7152 * g + .0722 * b;
    };
    const ink = heading && luminance(getComputedStyle(heading).color);
    const surface = heading && luminance(getComputedStyle(heading.parentElement).backgroundColor);
    const contrast = (Math.max(ink, surface) + .05) / (Math.min(ink, surface) + .05);
    return {
      titleVisible: Boolean(heading && heading.offsetHeight > 0 && heading.offsetHeight <= 32 && contrast >= 4.5),
      canEdit: Boolean(editor && editor.getBoundingClientRect().left > heading.getBoundingClientRect().right),
      starts: actions.length
    };
  });
  if (!draftLayout.titleVisible || !draftLayout.canEdit || draftLayout.starts !== 1) {
    failures.push("draft roster heading, edit or start action unavailable " + JSON.stringify(draftLayout));
  }

  for (const command of ["openPrintView()", "logoutUser()"]) {
    const entry = page.locator(`.race-workbench button[onclick="${command}"]`);
    if (await entry.count() !== 1 || !await entry.isVisible()) failures.push(`operator command unavailable or duplicated: ${command}`);
  }

  const originalRoster = await page.evaluate(() => {
    const previous = state.inputText;
    state.inputText = "세나/블루\n레이/TeamRed";
    renderOperator();
    return previous;
  });
  const lineup = page.getByRole("searchbox", { name: "참가 명단 검색" });
  await lineup.fill("red");
  const matches = page.locator(".draft-roster li:visible");
  if (await matches.count() !== 1 || !await matches.first().getByText("레이").count()) failures.push("draft team search matched incorrect players");
  await lineup.fill("없는 선수");
  if (await matches.count() || !await page.locator(".lineup-empty").isVisible()) failures.push("draft empty search feedback missing");
  await lineup.fill("");
  if (await matches.count() !== 2 || await page.evaluate(() => state.inputText) !== "세나/블루\n레이/TeamRed") failures.push("draft filter changed the original roster");
  await page.evaluate(previous => { state.inputText = previous; renderOperator(); }, originalRoster);

  await checkOperatorLeases(page, logs, failures);

  const functionTypes = await page.evaluate(() => ({
    setMatchMode: typeof window.setMatchMode,
    startQualifierRound: typeof window.startQualifierRound,
    setTournamentField: typeof window.setTournamentField,
    createNextStage: typeof window.createNextStage,
    goToNextRoundAfterFinalist: typeof window.goToNextRoundAfterFinalist,
    setPointScore: typeof window.setPointScore,
    setForcedGroupCountDraft: typeof window.setForcedGroupCountDraft,
    restoreOperatorUndoV266: typeof window.restoreOperatorUndoV266,
    scrollOperatorSectionV147: typeof window.scrollOperatorSectionV147,
    requestActiveTournamentListV135: typeof window.requestActiveTournamentListV135,
    retryFinishSyncV278: typeof window.retryFinishSyncV278
  }));
  Object.entries(functionTypes).forEach(([name, type]) => {
    if (type !== "function") failures.push(`global function missing: ${name} (${type})`);
  });

  const firebaseServerClockLeaseV279 = await page.evaluate(async () => {
    const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
    const clock = window.__mini4wdFirebaseServerClockV279;
    const store = window.__qaFirebaseStore;
    const venueId = "qa-clock-offset-v279";
    if (!clock || typeof clock.now !== "function" || typeof clock.refresh !== "function") {
      return { supported: false };
    }
    const backupInfo = clone(store[".info"]);
    const backupLease = clone(store.operationLocks?.leases?.[venueId]);
    const backupState = exportState();
    const backupActiveRoundIndex = activeRoundIndex;
    const backupFirebaseTournamentId = firebaseTournamentId;
    const originalDateNow = Date.now;
    let result = { supported: true };
    try {
      store[".info"] = { ...(store[".info"] || {}), serverTimeOffset: 30_000 };
      const offsetLoaded = await clock.refresh(true);
      store[".info"].serverTimeOffset = 31_000;
      Date.now = () => originalDateNow() - 120_000;
      const rollbackRefresh = await clock.refresh(false);
      const rollbackOffset = clock.offset();
      Date.now = originalDateNow;
      store[".info"].serverTimeOffset = 30_000;
      await clock.refresh(true);
      state.tournament.status = "draft";
      firebaseTournamentId = "";
      const claimed = await window.claimOperationLeaseV178("qa-server-clock-v279", true, {
        venueId,
        venueName: "QA Clock Venue",
        tournamentId: "",
        tournamentName: "",
        registryGeneration: "",
        status: "draft"
      });
      const lease = clone(store.operationLocks?.leases?.[venueId]);
      const serverRemainingMs = Number(lease?.leaseUntil || 0) - clock.now();
      const clientRemainingMs = Number(lease?.leaseUntil || 0) - Date.now();
      result = {
        supported: true,
        offsetLoaded,
        loadedOffset: clock.offset(),
        rollbackRefresh,
        rollbackOffset,
        rollbackClockRefetched: rollbackRefresh && rollbackOffset === 31_000,
        specialInfoReadsV286: clone(window.__qaFirebaseSpecialInfoReadsV286),
        claimed,
        lease,
        serverRemainingMs,
        clientRemainingMs,
        leaseUsesServerClock: Boolean(
          claimed
          && Number(lease?.leaseUntil || 0) > 0
          && serverRemainingMs >= 43_000
          && serverRemainingMs <= 45_500
          && clientRemainingMs >= 73_000
          && clientRemainingMs <= 75_500
        )
      };
    } finally {
      Date.now = originalDateNow;
      store[".info"] = { ...(store[".info"] || {}), serverTimeOffset: 0 };
      await clock.refresh(true);
      result.offsetRestored = clock.offset() === 0;
      if (backupInfo == null) delete store[".info"];
      else store[".info"] = backupInfo;
      store.operationLocks = store.operationLocks || {};
      store.operationLocks.leases = store.operationLocks.leases || {};
      if (backupLease == null) delete store.operationLocks.leases[venueId];
      else store.operationLocks.leases[venueId] = backupLease;
      state = normalizeImportedState(backupState);
      activeRoundIndex = backupActiveRoundIndex;
      state.activeRoundIndex = backupActiveRoundIndex;
      firebaseTournamentId = backupFirebaseTournamentId;
      persistCurrentState();
    }
    return result;
  });
  logs.push({ step: "firebase-server-clock-lease-v279", info: { firebaseServerClockLeaseV279 } });
  if (
    !firebaseServerClockLeaseV279.supported
    || !firebaseServerClockLeaseV279.offsetLoaded
    || firebaseServerClockLeaseV279.loadedOffset !== 30_000
    || !firebaseServerClockLeaseV279.rollbackClockRefetched
    || firebaseServerClockLeaseV279.specialInfoReadsV286?.get !== 0
    || !(firebaseServerClockLeaseV279.specialInfoReadsV286?.once > 0)
    || !firebaseServerClockLeaseV279.claimed
    || !firebaseServerClockLeaseV279.leaseUsesServerClock
    || !firebaseServerClockLeaseV279.offsetRestored
  ) {
    failures.push(`firebase server clock lease v279 failed ${JSON.stringify(firebaseServerClockLeaseV279)}`);
  }

  const finalShortcutGateV286 = await page.evaluate(() => {
    const backupState = exportState();
    const backupActiveRoundIndex = activeRoundIndex;
    try {
      state = makeInitialState(3);
      state.settings.matchMode = "basic";
      state.tournament.status = "draft";
      const draftHtml = renderOperatorFinalShortcutV245();

      state.tournament.status = "running";
      const incompleteHtml = renderOperatorFinalShortcutV245();

      state.qualifierRounds.forEach((round, index) => {
        round.finalist = { id: `qa-final-gate-${index + 1}`, name: `Finalist ${index + 1}`, team: "QA" };
        round.noFinalist = false;
        round.finalistStatus = "";
      });
      const readyHtml = renderOperatorFinalShortcutV245();

      state.finalRace = { id: "qa-final-gate-created", name: "최종 결승", group: { id: "qa-final-gate-group", slots: [], advanceIds: [] } };
      const createdHtml = renderOperatorFinalShortcutV245();
      return {
        draftHidden: draftHtml === "",
        incompleteHidden: incompleteHtml === "",
        readyVisible: /operator-final-shortcut-v245/.test(readyHtml) && /최종 결승 진행/.test(readyHtml),
        createdHidden: createdHtml === ""
      };
    } finally {
      state = normalizeImportedState(backupState);
      activeRoundIndex = backupActiveRoundIndex;
      state.activeRoundIndex = backupActiveRoundIndex;
      persistCurrentState();
      renderOperator();
    }
  });
  logs.push({ step: "final-shortcut-gate-v286", info: finalShortcutGateV286 });
  if (!finalShortcutGateV286.draftHidden || !finalShortcutGateV286.incompleteHidden || !finalShortcutGateV286.readyVisible || !finalShortcutGateV286.createdHidden) {
    failures.push(`final shortcut gate v286 failed ${JSON.stringify(finalShortcutGateV286)}`);
  }

  await checkPublicRecords(page, logs, failures);

  await checkAutoClose(page, logs, failures);

  await checkFinishRecovery(page, logs, failures);

  await checkStartRecoveryAndHistory(page, logs, failures);

  await page.evaluate(() => {
    state.inputText = Array.from({ length: 20 }, (_, index) => `연습${index + 1}/QA`).join("\n");
    window.setTournamentField("name", "QA Operator Rehearsal");
    window.setTournamentField("venue", "QA Venue");
    window.setMatchMode("points5Tree");
  });
  await page.waitForTimeout(300);
  logs.push({ step: "points5-mode", info: await assertNoUiBreakage(page, "points5-mode", failures) });

  const forcedGroupManualInputStart = await page.evaluate(async () => {
    renderOperator();
    await new Promise(resolve => requestAnimationFrame(resolve));
    const input = document.querySelector(".forced-group-count-input-v265");
    if (input) {
      input.scrollIntoView({ block: "center", inline: "nearest" });
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    const beforeScroll = Math.round(window.scrollY);
    const beforeNode = input;
    const beforeRenderState = document.querySelector(".race-workbench")?.innerHTML || "";
    if (input) {
      try { input.focus({ preventScroll: true }); }
      catch (error) { input.focus(); }
      await new Promise(resolve => requestAnimationFrame(resolve));
      window.scrollTo(0, beforeScroll);
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    window.__forcedGroupManualInputStartV265 = { beforeScroll, beforeNode, beforeRenderState };
    return { exists: !!input, beforeScroll };
  });
  if (forcedGroupManualInputStart.exists) {
    await page.keyboard.type("2a");
    await page.keyboard.press("Control+A");
    await page.keyboard.type("03");
    await page.keyboard.press("Enter");
  }
  const forcedGroupManualInput = await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const before = window.__forcedGroupManualInputStartV265 || {};
    const afterInput = document.querySelector(".forced-group-count-input-v265");
    const afterRenderState = document.querySelector(".race-workbench")?.innerHTML || "";
    const forcedCount = getForcedGroupCount();
    const invalidBefore = state.settings.forcedGroupCount;
    const invalidInputBefore = afterInput?.value || "";
    if (afterInput) afterInput.value = "0";
    state.settings.forcedGroupCount = "0";
    const invalidError = validateStart(parseParticipants(), "예선");
    state.settings.forcedGroupCount = invalidBefore;
    if (afterInput) afterInput.value = invalidInputBefore;
    const result = {
      exists: !!afterInput,
      sameNode: before.beforeNode === afterInput,
      value: afterInput?.value || "",
      stateValue: state.settings.forcedGroupCount,
      forcedCount,
      type: afterInput?.type || "",
      oninput: afterInput?.getAttribute("oninput") || "",
      beforeScroll: before.beforeScroll || 0,
      afterScroll: Math.round(window.scrollY),
      rerendered: (before.beforeRenderState || "") !== afterRenderState,
      invalidError
    };
    state.settings.forcedGroupCount = "";
    if (afterInput) afterInput.value = "";
    return result;
  });
  logs.push({ step: "forced-group-manual-input", info: { forcedGroupManualInput } });
  if (!forcedGroupManualInput.exists || !forcedGroupManualInput.sameNode || forcedGroupManualInput.rerendered) {
    failures.push(`forced group manual input rerendered or lost focus target ${JSON.stringify(forcedGroupManualInput)}`);
  }
  if (forcedGroupManualInput.value !== "3" || forcedGroupManualInput.stateValue !== "3") {
    failures.push(`forced group manual input did not sanitize and commit cleanly ${JSON.stringify(forcedGroupManualInput)}`);
  }
  if (Math.abs(forcedGroupManualInput.afterScroll - forcedGroupManualInput.beforeScroll) > 2) {
    failures.push(`forced group manual input changed scroll position ${JSON.stringify(forcedGroupManualInput)}`);
  }
  if (!String(forcedGroupManualInput.invalidError || "").includes("1 이상의 숫자")) {
    failures.push(`forced group invalid input did not validate ${JSON.stringify(forcedGroupManualInput)}`);
  }

  await page.evaluate(() => window.startQualifierRound(0));
  await page.waitForTimeout(500);
  logs.push({ step: "start-point-round", info: await assertNoUiBreakage(page, "start-point-round", failures) });

  const liveConnectV267 = await page.evaluate(async () => {
    const id = getCurrentTournamentId();
    if (window.__qaFirebaseStore?.publicLive) delete window.__qaFirebaseStore.publicLive[id];
    const published = typeof forcePublishPublicLiveV50 === "function"
      ? await forcePublishPublicLiveV50("qa-live-connect-v267")
      : false;
    location.hash = `view=mobile-live&t=${encodeURIComponent(id)}`;
    if (typeof bootV33 === "function") await bootV33();
    await new Promise(resolve => setTimeout(resolve, 120));
    const before = {
      surface: document.documentElement.getAttribute("data-ui-surface") || "",
      publicLiveExists: !!window.__qaFirebaseStore?.publicLive?.[id],
      hasMobileView: !!document.querySelector(".mobile-view")
    };
    await new Promise(resolve => setTimeout(resolve, 450));
    const text = String(document.body.innerText || document.body.textContent || "").replace(/\s+/g, " ").trim();
    const pollTitle = "QA Live Poll Updated";
    const liveRecord = window.__qaFirebaseStore?.publicLive?.[id];
    if (liveRecord?.state?.tournament) {
      liveRecord.state.tournament.name = pollTitle;
      liveRecord.state.updatedAt = Date.now() + 10000;
      liveRecord.updatedAt = liveRecord.state.updatedAt;
      liveRecord.tournamentName = pollTitle;
    }
    await new Promise(resolve => setTimeout(resolve, 3200));
    const pollText = String(document.body.innerText || document.body.textContent || "").replace(/\s+/g, " ").trim();
    return {
      id,
      before,
      published,
      surface: document.documentElement.getAttribute("data-ui-surface") || "",
      publicLiveExists: !!window.__qaFirebaseStore?.publicLive?.[id],
      hasMobileView: !!document.querySelector(".mobile-view"),
      hasLiveLobby: !!document.querySelector(".live-lobby-shell-v212"),
      hasCurrentGroups: document.querySelectorAll(".mobile-view .group, .mobile-view .slot").length,
      textSample: text.slice(0, 260),
      pollTitle,
      pollUpdated: pollText.includes(pollTitle),
      pollTextSample: pollText.slice(0, 260)
    };
  });
  logs.push({ step: "live-connect-v267", info: { liveConnectV267 } });
  if (!liveConnectV267.published || !liveConnectV267.publicLiveExists || liveConnectV267.surface !== "mobile-live" || !liveConnectV267.hasMobileView || liveConnectV267.hasLiveLobby || liveConnectV267.hasCurrentGroups < 1 || !liveConnectV267.pollUpdated) {
    failures.push(`live connect v267 failed ${JSON.stringify(liveConnectV267)}`);
  }
  await showOperatorPage(page);

  const liveRoundFallbackV269 = await page.evaluate(async () => {
    const backupState = exportState();
    const backupActiveRoundIndex = activeRoundIndex;
    const backupBroadcast = state.broadcast ? { ...state.broadcast } : null;
    const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    const store = window.__qaFirebaseStore;
    const venueId = "qa-venue";
    const id = `qa-live-round-fallback-v269-${Date.now()}`;
    const fixtureBackup = {
      tournament: clone(store.tournaments?.[id]),
      publicLive: clone(store.publicLive?.[id]),
      active: clone(store.activeTournaments?.[venueId]),
      lease: clone(store.operationLocks?.leases?.[venueId])
    };
    const originalSync = forceLiveBroadcastSync;
    state.inputText = ["Alpha/QA", "Beta/QA", "Gamma/QA", "Delta/QA", "Echo/QA", "Foxtrot/QA"].join("\n");
    const parsed = parseParticipants();
    const winner = { ...parsed[0], lane: 1 };
    const finalistSlots = parsed.slice(0, 3).map((player, index) => ({ ...player, lane: index + 1 }));
    state.settings.matchMode = "points3";
    state.settings.laneCount = 3;
    state.tournament.status = "running";
    state.tournament.name = "QA Live Round Fallback";
    state.tournament.venue = "QA Venue";
    state.tournament.venueId = venueId;
    state.tournament.liveId = id;
    state.tournament.liveSignature = `${id}-signature`;
    state.tournament.activeRegistryGeneration = "qa-live-round-fallback-generation-v269";
    state.qualifierRounds = [0, 1, 2].map(index => ({
      id: `qa-live-round-${index + 1}`,
      index: index + 1,
      title: `${index + 1}차 라운드`,
      finalist: index === 0 ? winner : null,
      stagePlan: [],
      stages: index === 0
        ? [{ id: "qa-live-final-decision", name: "포인트 상위 3명 결정전", type: "pointFinal", pointFinalRule: "top-score", groups: [{ id: "qa-live-final-group", name: "1조", slots: finalistSlots, advanceIds: [winner.id] }] }]
        : [{ id: `qa-live-next-${index}`, name: "본선", type: "normal", groups: [{ id: `qa-live-next-group-${index}`, name: "1조", slots: parsed.slice(index, index + 3).map((player, laneIndex) => ({ ...player, lane: laneIndex + 1 })), advanceIds: [] }] }]
    }));
    state.finalRace = null;
    activeRoundIndex = 0;
    state.activeRoundIndex = 0;
    state.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
    state.updatedAt = Date.now();
    firebaseTournamentId = id;
    localStorage.setItem("mini4wdTournamentId", id);
    localStorage.setItem("mini4wdActiveLiveId", id);
    localStorage.setItem("mini4wdActiveLiveSignature", state.tournament.liveSignature);
    const privateSeed = exportState();
    store.tournaments[id] = { state: clone(privateSeed), updatedAt: privateSeed.updatedAt };
    store.activeTournaments[venueId] = {
      venueId,
      venueName: "QA Venue",
      tournamentId: id,
      registryGeneration: state.tournament.activeRegistryGeneration,
      tournamentName: state.tournament.name,
      status: "running",
      updatedAt: state.updatedAt
    };
    const activeStartedLegacy = Boolean(
      !store.activeTournaments[venueId].protocolVersion
      && !store.activeTournaments[venueId].uid
      && !store.activeTournaments[venueId].fenceToken
      && !store.activeTournaments[venueId].fenceSequence
    );
    delete store.publicLive[id];
    let result = null;
    try {
      await window.releaseOperationLeaseV178(true, venueId);
      const leaseClaimed = await window.claimOperationLeaseV178("qa-live-round-fallback-v269", true, {
        venueId,
        venueName: "QA Venue",
        tournamentId: id,
        tournamentName: state.tournament.name,
        registryGeneration: state.tournament.activeRegistryGeneration,
        status: "running"
      });
      forceLiveBroadcastSync = () => Promise.resolve(false);
      const activated = activateNextRoundAfterFinalist(0, true);
      renderOperator();
      await new Promise(resolve => setTimeout(resolve, 1300));
      const live = store.publicLive?.[id];
      const active = store.activeTournaments?.[venueId];
      const lease = store.operationLocks?.leases?.[venueId];
      result = {
        activated,
        leaseClaimed,
        activeStartedLegacy,
        activeConvergedV279: Boolean(
          active?.protocolVersion === 279
          && active?.uid === "qa-uid"
          && active?.tournamentId === id
          && active?.registryGeneration === state.tournament.activeRegistryGeneration
          && active?.fenceToken === lease?.fenceToken
          && Number(active?.fenceSequence || 0) === Number(lease?.claimSequence || 0)
          && Number(active?.fenceSequence || 0) > 0
        ),
        active,
        lease,
        id,
        localActiveRoundIndex: activeRoundIndex,
        localBroadcast: state.broadcast,
        publicExists: !!live,
        publicActiveRoundIndex: live?.state?.activeRoundIndex,
        publicBroadcast: live?.state?.broadcast,
        publicStageName: live?.state?.qualifierRounds?.[live?.state?.broadcast?.roundIndex || 0]?.stages?.[live?.state?.broadcast?.stageIndex || 0]?.name || "",
        syncReason: live?.syncReason || ""
      };
    } finally {
      forceLiveBroadcastSync = originalSync;
      const restore = (collection, key, value) => value === undefined ? delete collection[key] : (collection[key] = value);
      restore(store.tournaments, id, fixtureBackup.tournament);
      restore(store.publicLive, id, fixtureBackup.publicLive);
      restore(store.activeTournaments, venueId, fixtureBackup.active);
      store.operationLocks = store.operationLocks || {};
      store.operationLocks.leases = store.operationLocks.leases || {};
      restore(store.operationLocks.leases, venueId, fixtureBackup.lease);
      state = normalizeImportedState(backupState);
      activeRoundIndex = backupActiveRoundIndex;
      state.activeRoundIndex = backupActiveRoundIndex;
      if (backupBroadcast) state.broadcast = backupBroadcast;
      persistCurrentState();
      if (typeof refreshOperationLeaseV178 === "function") await refreshOperationLeaseV178();
      renderOperator();
    }
    return result;
  });
  logs.push({ step: "live-round-fallback-v269", info: { liveRoundFallbackV269 } });
  if (!liveRoundFallbackV269.activated || !liveRoundFallbackV269.leaseClaimed || !liveRoundFallbackV269.activeStartedLegacy || !liveRoundFallbackV269.activeConvergedV279 || !liveRoundFallbackV269.publicExists || liveRoundFallbackV269.publicActiveRoundIndex !== 1 || liveRoundFallbackV269.publicBroadcast?.roundIndex !== 1) {
    failures.push(`live round fallback v269 failed ${JSON.stringify(liveRoundFallbackV269)}`);
  }
  await showOperatorPage(page);
  // The preceding fallback schedules settled LIVE retries through 1600ms.
  // Keep this fixture from racing those claims on the same exact venue.
  await page.waitForTimeout(1800);

  const liveLeaseRetryV270 = await page.evaluate(async () => {
    const backupState = exportState();
    const backupActiveRoundIndex = activeRoundIndex;
    const backupBroadcast = state.broadcast ? { ...state.broadcast } : null;
    const alerts = [];
    const originalAlert = window.alert;
    let firebaseFixtureBackup = null;
    window.alert = message => alerts.push(String(message || ""));
    try {
      state.inputText = ["LeaseA/QA", "LeaseB/QA", "LeaseC/QA", "LeaseD/QA", "LeaseE/QA", "LeaseF/QA"].join("\n");
      const parsed = parseParticipants();
      state.settings.matchMode = "points3";
      state.settings.laneCount = 3;
      state.tournament.status = "running";
      state.tournament.name = "QA Live Lease Retry";
      state.tournament.venue = "QA Venue";
      state.qualifierRounds = [0, 1, 2].map(index => ({
        id: `qa-live-lease-${index + 1}`,
        index: index + 1,
        title: `${index + 1}차 라운드`,
        finalist: index === 0 ? parsed[0] : null,
        stagePlan: [],
        stages: [{ id: `qa-live-lease-stage-${index}`, name: index === 1 ? "준결승" : "본선", type: "normal", groups: [{ id: `qa-live-lease-group-${index}`, name: "1조", slots: parsed.slice(index, index + 3).map((player, laneIndex) => ({ ...player, lane: laneIndex + 1 })), advanceIds: [] }] }]
      }));
      activeRoundIndex = 1;
      state.activeRoundIndex = 1;
      state.broadcast = { mode: "stage", roundIndex: 1, stageIndex: 0 };
      state.updatedAt = Date.now();
      const id = getCurrentTournamentId();
      const venueId = normalizeKey(currentVenueId() || currentVenueName() || "default");
      const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
      firebaseFixtureBackup = {
        id,
        venueId,
        tournament: clone(window.__qaFirebaseStore?.tournaments?.[id]),
        publicLive: clone(window.__qaFirebaseStore?.publicLive?.[id]),
        active: clone(window.__qaFirebaseStore?.activeTournaments?.[venueId]),
        lease: clone(window.__qaFirebaseStore?.operationLocks?.leases?.[venueId])
      };
      state.tournament.liveId = id;
      state.tournament.venueId = venueId;
      state.tournament.activeRegistryGeneration = state.tournament.activeRegistryGeneration || "qa-live-lease-generation-v278";
      const currentLease = window.__qaFirebaseStore?.operationLocks?.leases?.[venueId];
      if (currentLease?.fenceToken) {
        state.tournament.liveWriteFenceV278 = currentLease.fenceToken;
        state.tournament.liveWriteFenceSequenceV278 = Number(currentLease.claimSequence || 0);
      }
      const seededPrivateState = exportState();
      window.__qaFirebaseStore.tournaments[id] = { state: JSON.parse(JSON.stringify(seededPrivateState)), updatedAt: seededPrivateState.updatedAt };
      window.__qaFirebaseStore.activeTournaments[venueId] = {
        venueId,
        venueName: currentVenueName(),
        tournamentId: id,
        registryGeneration: state.tournament.activeRegistryGeneration,
        tournamentName: state.tournament.name,
        status: "running",
        updatedAt: state.updatedAt
      };
      if (window.__qaFirebaseStore?.publicLive) delete window.__qaFirebaseStore.publicLive[id];
      if (typeof window.releaseOperationLeaseV178 === "function") {
        await window.releaseOperationLeaseV178(true, venueId);
      }
      await new Promise(resolve => setTimeout(resolve, 120));
      if (typeof refreshOperationLeaseV178 === "function") await refreshOperationLeaseV178();
      const beforeCanPublish = typeof window.__mini4wdCanPublishLiveNowV270 === "function" ? window.__mini4wdCanPublishLiveNowV270("qa-before") : null;
      const syncResult = await Promise.race([
        Promise.resolve(syncOperatorLiveStateV269("operator-render-v270-qa")),
        new Promise(resolve => setTimeout(() => resolve("qa-sync-timeout-v278"), 6000))
      ]);
      await new Promise(resolve => setTimeout(resolve, 1100));
      const live = window.__qaFirebaseStore?.publicLive?.[id];
      const lease = window.__qaFirebaseStore?.operationLocks?.leases?.[venueId];
      return {
        id,
        beforeCanPublish,
        syncResult,
        syncTimedOut: syncResult === "qa-sync-timeout-v278",
        alertCount: alerts.length,
        alerts,
        leaseExists: !!lease,
        leaseSessionId: lease?.sessionId || "",
        publicExists: !!live,
        publicActiveRoundIndex: live?.state?.activeRoundIndex,
        publicBroadcast: live?.state?.broadcast,
        syncReason: live?.syncReason || "",
        canPublishAfter: typeof window.__mini4wdCanPublishLiveNowV270 === "function" ? window.__mini4wdCanPublishLiveNowV270("qa-after") : null
      };
    } finally {
      window.alert = originalAlert;
      state = normalizeImportedState(backupState);
      activeRoundIndex = backupActiveRoundIndex;
      state.activeRoundIndex = backupActiveRoundIndex;
      if (backupBroadcast) state.broadcast = backupBroadcast;
      if (firebaseFixtureBackup) {
        const store = window.__qaFirebaseStore;
        const restore = (collection, key, value) => {
          if (value === undefined) delete collection[key];
          else collection[key] = value;
        };
        restore(store.tournaments, firebaseFixtureBackup.id, firebaseFixtureBackup.tournament);
        restore(store.publicLive, firebaseFixtureBackup.id, firebaseFixtureBackup.publicLive);
        restore(store.activeTournaments, firebaseFixtureBackup.venueId, firebaseFixtureBackup.active);
        store.operationLocks = store.operationLocks || {};
        store.operationLocks.leases = store.operationLocks.leases || {};
        restore(store.operationLocks.leases, firebaseFixtureBackup.venueId, firebaseFixtureBackup.lease);
        if (typeof refreshOperationLeaseV178 === "function") await refreshOperationLeaseV178();
      }
      persistCurrentState();
      renderOperator();
    }
  });
  logs.push({ step: "live-lease-retry-v270", info: { liveLeaseRetryV270 } });
  if (liveLeaseRetryV270.syncTimedOut || liveLeaseRetryV270.alertCount !== 0 || !liveLeaseRetryV270.leaseExists || !liveLeaseRetryV270.publicExists || liveLeaseRetryV270.publicActiveRoundIndex !== 1 || liveLeaseRetryV270.publicBroadcast?.roundIndex !== 1 || liveLeaseRetryV270.canPublishAfter !== true) {
    failures.push(`live lease retry v270 failed ${JSON.stringify(liveLeaseRetryV270)}`);
  }
  await showOperatorPage(page);

  const reloadMutationSetupV278 = await page.evaluate(async () => {
    const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
    const pendingRuntime = window.__mini4wdPendingMutationRuntimeV278;
    if (!pendingRuntime) return { supported: false };
    const sessionValue = key => {
      try { return sessionStorage.getItem(key); } catch (error) { return null; }
    };
    const original = {
      state: exportState(),
      activeRoundIndex,
      firebaseTournamentId,
      store: clone(window.__qaFirebaseStore),
      localIds: {
        tournamentId: localStorage.getItem("mini4wdTournamentId"),
        activeId: localStorage.getItem("mini4wdActiveLiveId"),
        signature: localStorage.getItem("mini4wdActiveLiveSignature")
      },
      session: {
        pending: sessionValue(pendingRuntime.pendingKey),
        ack: sessionValue(pendingRuntime.ackKey),
        revision: sessionValue("mini4wdLiveMutationRevisionV278")
      }
    };
    sessionStorage.setItem("__qaReloadRestoreV278", JSON.stringify(original));
    sessionStorage.removeItem(pendingRuntime.pendingKey);
    sessionStorage.removeItem(pendingRuntime.ackKey);
    sessionStorage.removeItem("mini4wdLiveMutationRevisionV278");

    const id = `qa-reload-mutation-v278-${Date.now()}`;
    const venueId = "qa-venue";
    const generation = `qa-reload-generation-${Date.now()}`;
    const playerId = "qa-reload-player-1";
    const next = makeInitialState(3);
    next.inputText = "Reload Racer A/QA\nReload Racer B/QA";
    next.settings = { ...next.settings, laneCount: 3, matchMode: "points3", firebaseAutoSave: true };
    next.tournament = {
      ...next.tournament,
      name: "QA Reload Mutation",
      venue: "QA Venue",
      venueId,
      status: "running",
      liveId: id,
      liveSignature: `${id}-signature`,
      activeRegistryGeneration: generation,
      lockedParticipants: next.inputText,
      startedAtISO: new Date().toISOString()
    };
    next.qualifierRounds = [{
      id: "qa-reload-round",
      index: 1,
      title: "1차 라운드",
      stagePlan: ["포인트 1차전"],
      finalist: null,
      stages: [{
        id: "qa-reload-stage",
        name: "포인트 1차전",
        type: "points",
        pointOptions: [0, 3, 5, 9],
        groups: [{
          id: "qa-reload-group",
          name: "1조",
          slots: [
            { id: playerId, name: "Reload Racer A", nickname: "Reload A", team: "QA", lane: 1 },
            { id: "qa-reload-player-2", name: "Reload Racer B", nickname: "Reload B", team: "QA", lane: 2 }
          ],
          advanceIds: [],
          points: {}
        }]
      }]
    }];
    next.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
    next.activeRoundIndex = 0;
    next.updatedAt = Date.now();
    state = normalizeImportedState(next);
    activeRoundIndex = 0;
    firebaseTournamentId = id;
    localStorage.setItem("mini4wdTournamentId", id);
    localStorage.setItem("mini4wdActiveLiveId", id);
    localStorage.setItem("mini4wdActiveLiveSignature", state.tournament.liveSignature);
    persistCurrentState();

    const store = window.__qaFirebaseStore;
    store.tournaments[id] = { state: clone(exportState()), updatedAt: state.updatedAt };
    store.activeTournaments[venueId] = {
      venueId,
      venueName: "QA Venue",
      tournamentId: id,
      registryGeneration: generation,
      tournamentName: state.tournament.name,
      status: "running",
      updatedAt: state.updatedAt
    };
    const activeStartedLegacy = Boolean(
      !store.activeTournaments[venueId].protocolVersion
      && !store.activeTournaments[venueId].uid
      && !store.activeTournaments[venueId].fenceToken
      && !store.activeTournaments[venueId].fenceSequence
    );
    delete store.publicLive[id];
    await window.releaseOperationLeaseV178(true, venueId);
    const claimed = await window.claimOperationLeaseV178("qa-reload-base-v278", true, {
      venueId,
      venueName: "QA Venue",
      tournamentId: id,
      tournamentName: state.tournament.name,
      registryGeneration: generation,
      status: "running"
    });
    const baseSynced = claimed && await forceLiveBroadcastSync("qa-reload-base-v278");
    const basePrivate = store.tournaments[id]?.state || store.tournaments[id];
    const baseUpdatedAt = Number(basePrivate?.updatedAt || 0);
    const baseLease = store.operationLocks?.leases?.[venueId];
    const baseActive = store.activeTournaments?.[venueId];
    const baseActiveConvergedV279 = Boolean(
      baseActive?.protocolVersion === 279
      && baseActive?.uid === "qa-uid"
      && baseActive?.tournamentId === id
      && baseActive?.registryGeneration === generation
      && baseActive?.fenceToken === baseLease?.fenceToken
      && Number(baseActive?.fenceSequence || 0) === Number(baseLease?.claimSequence || 0)
      && Number(baseActive?.fenceSequence || 0) > 0
    );
    const oldLeaseSessionId = baseLease?.sessionId || "";
    const group = state.qualifierRounds[0].stages[0].groups[0];
    group.points[playerId] = 9;
    window.__qaRejectFirebaseTransactionPaths = [`tournaments/${id}`];
    saveLiveState();
    const pending = JSON.parse(sessionStorage.getItem(pendingRuntime.pendingKey) || "null");
    sessionStorage.setItem("__qaFirebaseStoreReloadV278", JSON.stringify(store));
    return {
      supported: true,
      id,
      venueId,
      generation,
      playerId,
      claimed,
      activeStartedLegacy,
      baseActiveConvergedV279,
      baseSynced,
      baseUpdatedAt,
      oldLeaseSessionId,
      pendingCreated: Boolean(pending?.eligible && pending?.state?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.points?.[playerId] === 9)
    };
  });

  let reloadMutationReplayV278 = { ...reloadMutationSetupV278, replayed: false };
  if (reloadMutationSetupV278.supported && reloadMutationSetupV278.claimed && reloadMutationSetupV278.baseSynced) {
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(({ id, playerId }) => {
      const privateState = window.__qaFirebaseStore?.tournaments?.[id]?.state || window.__qaFirebaseStore?.tournaments?.[id];
      const publicState = window.__qaFirebaseStore?.publicLive?.[id]?.state;
      const privatePoints = privateState?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.points || {};
      const publicPoints = publicState?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.points || {};
      const pendingKey = window.__mini4wdPendingMutationRuntimeV278?.pendingKey || "";
      return privatePoints[playerId] === 9
        && Object.values(publicPoints).includes(9)
        && pendingKey
        && !sessionStorage.getItem(pendingKey);
    }, { id: reloadMutationSetupV278.id, playerId: reloadMutationSetupV278.playerId }, { timeout: 12000 });
    reloadMutationReplayV278 = await page.evaluate(setup => {
      const privateRecord = window.__qaFirebaseStore?.tournaments?.[setup.id];
      const privateState = privateRecord?.state || privateRecord;
      const publicState = window.__qaFirebaseStore?.publicLive?.[setup.id]?.state;
      const lease = window.__qaFirebaseStore?.operationLocks?.leases?.[setup.venueId];
      const active = window.__qaFirebaseStore?.activeTournaments?.[setup.venueId];
      const pendingKey = window.__mini4wdPendingMutationRuntimeV278?.pendingKey || "";
      return {
        ...setup,
        privateScore: privateState?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.points?.[setup.playerId],
        publicScores: Object.values(publicState?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.points || {}),
        localScore: state?.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.points?.[setup.playerId],
        envelopeProtocolVersion: Number(privateRecord?.protocolVersion || 0),
        stateProtocolVersion: Number(privateState?.remoteWriteProtocolV279 || 0),
        tournamentProtocolVersion: Number(privateState?.tournament?.remoteWriteProtocolV279 || 0),
        remoteUpdatedAt: Number(privateState?.updatedAt || 0),
        envelopeUpdatedAt: Number(privateRecord?.updatedAt || 0),
        newLeaseSessionId: lease?.sessionId || "",
        replayActiveConvergedV279: Boolean(
          active?.protocolVersion === 279
          && active?.uid === "qa-uid"
          && active?.tournamentId === setup.id
          && active?.registryGeneration === setup.generation
          && active?.fenceToken === lease?.fenceToken
          && Number(active?.fenceSequence || 0) === Number(lease?.claimSequence || 0)
          && Number(active?.fenceSequence || 0) > 0
        ),
        pendingCleared: Boolean(pendingKey && !sessionStorage.getItem(pendingKey)),
        conflictBackupAbsent: !localStorage.getItem(`mini4wdUnsyncedLiveConflictV278:${normalizeKey(setup.id)}`),
        replayed: true
      };
    }, reloadMutationSetupV278);
  }
  logs.push({ step: "reload-pending-mutation-v278", info: { reloadMutationReplayV278 } });
  if (
    !reloadMutationReplayV278.supported
    || !reloadMutationReplayV278.claimed
    || !reloadMutationReplayV278.activeStartedLegacy
    || !reloadMutationReplayV278.baseActiveConvergedV279
    || !reloadMutationReplayV278.baseSynced
    || !reloadMutationReplayV278.pendingCreated
    || !reloadMutationReplayV278.replayed
    || reloadMutationReplayV278.privateScore !== 9
    || !reloadMutationReplayV278.publicScores?.includes(9)
    || reloadMutationReplayV278.localScore !== 9
    || reloadMutationReplayV278.envelopeProtocolVersion !== 279
    || reloadMutationReplayV278.stateProtocolVersion !== 279
    || reloadMutationReplayV278.tournamentProtocolVersion !== 279
    || reloadMutationReplayV278.remoteUpdatedAt <= reloadMutationReplayV278.baseUpdatedAt
    || reloadMutationReplayV278.envelopeUpdatedAt !== reloadMutationReplayV278.remoteUpdatedAt
    || !reloadMutationReplayV278.newLeaseSessionId
    || reloadMutationReplayV278.newLeaseSessionId === reloadMutationReplayV278.oldLeaseSessionId
    || !reloadMutationReplayV278.replayActiveConvergedV279
    || !reloadMutationReplayV278.pendingCleared
    || !reloadMutationReplayV278.conflictBackupAbsent
  ) {
    failures.push(`reload pending mutation replay failed ${JSON.stringify(reloadMutationReplayV278)}`);
  }

  await page.evaluate(async () => {
    const original = JSON.parse(sessionStorage.getItem("__qaReloadRestoreV278") || "null");
    if (!original) return;
    const store = window.__qaFirebaseStore;
    Object.keys(store).forEach(key => delete store[key]);
    Object.assign(store, original.store || {});
    state = normalizeImportedState(original.state);
    activeRoundIndex = Number(original.activeRoundIndex || 0);
    state.activeRoundIndex = activeRoundIndex;
    firebaseTournamentId = original.firebaseTournamentId || "";
    const restoreLocal = (key, value) => value == null ? localStorage.removeItem(key) : localStorage.setItem(key, value);
    restoreLocal("mini4wdTournamentId", original.localIds?.tournamentId);
    restoreLocal("mini4wdActiveLiveId", original.localIds?.activeId);
    restoreLocal("mini4wdActiveLiveSignature", original.localIds?.signature);
    const runtime = window.__mini4wdPendingMutationRuntimeV278;
    const restoreSession = (key, value) => value == null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key, value);
    if (runtime) {
      restoreSession(runtime.pendingKey, original.session?.pending);
      restoreSession(runtime.ackKey, original.session?.ack);
    }
    restoreSession("mini4wdLiveMutationRevisionV278", original.session?.revision);
    sessionStorage.removeItem("__qaFirebaseStoreReloadV278");
    sessionStorage.removeItem("__qaReloadRestoreV278");
    window.__qaRejectFirebaseTransactionPaths = [];
    const venueId = normalizeKey(currentVenueId() || currentVenueName() || "default");
    if (state.tournament?.status === "running") {
      const id = getWritableTournamentIdV278(state);
      state.tournament.venueId = venueId;
      state.tournament.activeRegistryGeneration = state.tournament.activeRegistryGeneration || `qa-post-reload-generation-${Date.now()}`;
      delete state.tournament.liveWriteFenceV278;
      delete state.tournament.liveWriteFenceSequenceV278;
      state.updatedAt = Date.now();
      const privateState = exportState();
      store.tournaments[id] = { state: JSON.parse(JSON.stringify(privateState)), updatedAt: privateState.updatedAt };
      store.activeTournaments[venueId] = {
        venueId,
        venueName: state.tournament.venue || currentVenueName(),
        tournamentId: id,
        registryGeneration: state.tournament.activeRegistryGeneration,
        tournamentName: state.tournament.name,
        status: "running",
        updatedAt: state.updatedAt
      };
      store.publicLive[id] = makePublicLivePayload(privateState);
      await window.releaseOperationLeaseV178(true, venueId);
      await window.claimOperationLeaseV178("qa-post-reload-restore-v278", true, {
        venueId,
        venueName: state.tournament.venue || currentVenueName(),
        tournamentId: id,
        tournamentName: state.tournament.name,
        registryGeneration: state.tournament.activeRegistryGeneration,
        status: "running"
      });
    }
    persistCurrentState();
    if (typeof refreshOperationLeaseV178 === "function") await refreshOperationLeaseV178();
    renderOperator();
  });
  await showOperatorPage(page);

  let operatorMobileUndoV266 = { skipped: true, viewport };
  const isMobileUndoViewport = await page.evaluate(() => document.body.classList.contains("ui-mode-mobile") && !!document.querySelector(".operator-mobile-dock-v233"));
  if (isMobileUndoViewport) {
    const undoSnapshot = async () => page.evaluate(() => {
      const round = state.qualifierRounds[activeRoundIndex];
      const stage = round?.stages?.[round.stages.length - 1];
      const undo = document.querySelector("[data-race-undo]");
      const undoRect = undo?.getBoundingClientRect();
      return {
        activeRoundIndex,
        stageCount: round?.stages?.length || 0,
        stageName: stage?.name || "",
        pointSelections: (stage?.groups || []).reduce((count, heat) => count + Object.keys(heat.points || {}).length, 0),
        undoExists: !!undo,
        undoVisible: !!undoRect && undoRect.width > 0 && undoRect.height > 0 && getComputedStyle(undo).position !== "fixed",
        undoText: String(undo?.innerText || undo?.textContent || "").replace(/\s+/g, " ").trim(),
        undoBottom: undoRect ? Math.round(undoRect.bottom) : 0,
        dockTop: Math.round(document.querySelector(".operator-mobile-dock-v233")?.getBoundingClientRect().top || 0)
      };
    });
    await page.evaluate(() => {
      const round = state.qualifierRounds[activeRoundIndex];
      const stage = round?.stages?.[round.stages.length - 1];
      if (stage?.type !== "points") return;
      stage.groups.forEach(group => {
        group.points = group.points || {};
        (group.slots || []).filter(player => player && !player.isEmptyLane && !isPlayerWithdrawn(player.id)).forEach(player => {
          group.points[player.id] = 0;
        });
      });
      clearOperatorUndoSnapshotV266();
      renderOperator();
    });
    const beforeNext = await undoSnapshot();
    await page.locator(".operator-mobile-dock-v233 > button").first().click();
    await page.waitForTimeout(350);
    const afterNext = await undoSnapshot();
    if (await page.locator("[data-race-undo]").count()) {
      await page.locator("[data-race-undo]").click();
      await page.waitForTimeout(350);
    }
    const afterNextUndo = await undoSnapshot();
    await page.evaluate(() => {
      const round = state.qualifierRounds[activeRoundIndex];
      const stage = round?.stages?.[round.stages.length - 1];
      const group = stage?.groups?.[0];
      const player = (group?.slots || []).find(item => item && !item.isEmptyLane && !isPlayerWithdrawn(item.id));
      if (stage?.type === "points" && group && player) delete group.points[player.id];
      clearOperatorUndoSnapshotV266();
      renderOperator();
    });
    const beforeScore = await undoSnapshot();
    const firstPointButton = page.locator(".point-buttons").first().locator("button").first();
    await firstPointButton.click();
    await page.waitForTimeout(250);
    const afterScore = await undoSnapshot();
    if (await page.locator("[data-race-undo]").count()) {
      await page.locator("[data-race-undo]").click();
      await page.waitForTimeout(350);
    }
    const afterScoreUndo = await undoSnapshot();
    operatorMobileUndoV266 = { skipped: false, beforeNext, afterNext, afterNextUndo, beforeScore, afterScore, afterScoreUndo };
  }
  logs.push({ step: "operator-mobile-undo-v266", info: { operatorMobileUndoV266 } });
  if (!operatorMobileUndoV266.skipped) {
    if (operatorMobileUndoV266.afterNext.stageCount !== operatorMobileUndoV266.beforeNext.stageCount + 1 || !operatorMobileUndoV266.afterNext.undoVisible || operatorMobileUndoV266.afterNext.undoBottom >= operatorMobileUndoV266.afterNext.dockTop) {
      failures.push(`mobile undo did not appear above dock after next-game action ${JSON.stringify(operatorMobileUndoV266)}`);
    }
    if (operatorMobileUndoV266.afterNextUndo.stageCount !== operatorMobileUndoV266.beforeNext.stageCount || operatorMobileUndoV266.afterNextUndo.undoExists) {
      failures.push(`mobile undo did not restore next-game action ${JSON.stringify(operatorMobileUndoV266)}`);
    }
    if (operatorMobileUndoV266.afterScore.pointSelections <= operatorMobileUndoV266.beforeScore.pointSelections || !operatorMobileUndoV266.afterScore.undoVisible) {
      failures.push(`mobile undo did not appear after score action ${JSON.stringify(operatorMobileUndoV266)}`);
    }
    if (operatorMobileUndoV266.afterScoreUndo.pointSelections !== operatorMobileUndoV266.beforeScore.pointSelections || operatorMobileUndoV266.afterScoreUndo.undoExists) {
      failures.push(`mobile undo did not restore score action ${JSON.stringify(operatorMobileUndoV266)}`);
    }
  }

  const pointButtons = await page.locator(".point-buttons button").count();
  if (pointButtons < 4) failures.push(`point buttons too few: ${pointButtons}`);
  const playerCount = await page.evaluate(() => state.qualifierRounds[activeRoundIndex].stages.at(-1).groups.flatMap(group => group.slots).filter(player => !player.isEmptyLane).length);
  let visiblePointIndexV285 = 0;
  for (let index = 0; index < Math.min(playerCount, 8); index += 1) {
    const visiblePointGroupsV285 = page.locator(".point-buttons:visible");
    const visibleCountV285 = await visiblePointGroupsV285.count();
    if (!visibleCountV285) break;
    const targetIndexV285 = Math.min(visiblePointIndexV285, visibleCountV285 - 1);
    await visiblePointGroupsV285.nth(targetIndexV285).locator("button").nth(index % 4).click();
    visiblePointIndexV285 = targetIndexV285 + 1 >= visibleCountV285 ? 0 : targetIndexV285 + 1;
    await page.waitForTimeout(120);
  }
  logs.push({ step: "point-scores", info: await assertNoUiBreakage(page, "point-scores", failures) });
  const scoredHeat = page.locator('.heat-schedule details[data-operator-group-state="complete"]').first();
  if (await scoredHeat.count()) {
    const summary = scoredHeat.locator("summary");
    if (!await scoredHeat.evaluate(heat => heat.open)) await summary.click();
    const previous = await summary.innerText();
    const correction = scoredHeat.locator(".point-buttons").first().locator('button[aria-pressed="false"]').first();
    await correction.click();
    if (await summary.innerText() === previous || !await scoredHeat.evaluate(heat => heat.open)) {
      failures.push("point correction did not update the heat summary and preserve the open editor");
    }
  }
  const selectedPointButtons = await page.locator(".point-buttons button.primary").count();
  if (selectedPointButtons < 1) failures.push("point score clicks did not leave a selected score");
  const mismatchedScores = await page.evaluate(() => {
    const stage = state.qualifierRounds[activeRoundIndex].stages.at(-1);
    return [...document.querySelectorAll(".current-stage .point-buttons")].some(controls => {
      const group = stage.groups.find(item => String(item.id) === controls.dataset.groupId);
      const score = group?.points?.[controls.dataset.playerId];
      const pressed = [...controls.querySelectorAll('[aria-pressed="true"]')];
      if (score == null) return pressed.length !== 0;
      return pressed.length !== 1 || Number(pressed[0].dataset.score) !== Number(score);
    }) || [...document.querySelectorAll('.current-stage [data-operator-group-state="current"]')].some(card =>
      groupHasCompletePointScoresV280(stage.groups[Number(card.dataset.operatorGroupIndex)]));
  });
  if (mismatchedScores) failures.push("score buttons or current group did not reflect the stored points");

  if (await scoredHeat.count()) {
    const previous = await scoredHeat.locator("summary").innerText();
    await page.locator(".recent-heat [data-correct-heat]").click();
    const dialog = page.getByRole("dialog", { name: /결과 정정/ });
    await dialog.locator(".correction-scores button:enabled").first().click();
    if (await scoredHeat.locator("summary").innerText() === previous) failures.push("quick score correction did not update the completed heat");
  }

  const operatorMutationLeaseV279 = await page.evaluate(async () => {
    const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
    const players = [
      { id: "qa-advance-a", name: "Advance A", team: "QA", lane: 1 },
      { id: "qa-advance-b", name: "Advance B", team: "QA", lane: 2 },
      { id: "qa-advance-c", name: "Advance C", team: "QA", lane: 3 }
    ];
    state.settings.matchMode = "basic";
    state.settings.laneCount = 3;
    state.tournament.status = "running";
    state.tournament.name = "QA Advance Selection";
    state.tournament.venue = "QA Venue";
    state.finalRace = null;
    state.qualifierRounds[0] = {
      id: "qa-advance-round",
      index: 0,
      title: "1차 라운드",
      finalist: null,
      stagePlan: [],
      stages: [{
        id: "qa-advance-stage",
        name: "본선",
        type: "normal",
        groups: [
          { id: "qa-advance-group", name: "1조", slots: players, advanceIds: [] },
          { id: "qa-next-group", name: "2조", slots: players.map(player => ({ ...player, id: "next-" + player.lane, name: "Next " + player.lane })), advanceIds: [] }
        ]
      }]
    };
    activeRoundIndex = 0;
    state.activeRoundIndex = 0;
    state.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
    const venueId = "qa-venue";
    const id = `qa-operator-mutations-v278-${Date.now()}`;
    const generation = `qa-operator-mutations-generation-v278-${Date.now()}`;
    state.tournament.venueId = venueId;
    state.tournament.liveId = id;
    state.tournament.liveSignature = `${id}-signature`;
    state.tournament.activeRegistryGeneration = generation;
    state.updatedAt = Date.now();
    firebaseTournamentId = id;
    localStorage.setItem("mini4wdTournamentId", id);
    localStorage.setItem("mini4wdActiveLiveId", id);
    localStorage.setItem("mini4wdActiveLiveSignature", state.tournament.liveSignature);
    const store = window.__qaFirebaseStore;
    const privateState = exportState();
    store.tournaments[id] = { state: clone(privateState), updatedAt: privateState.updatedAt };
    store.activeTournaments[venueId] = {
      venueId,
      venueName: "QA Venue",
      tournamentId: id,
      registryGeneration: generation,
      tournamentName: state.tournament.name,
      status: "running",
      updatedAt: state.updatedAt
    };
    const activeStartedLegacy = Boolean(
      !store.activeTournaments[venueId].protocolVersion
      && !store.activeTournaments[venueId].uid
      && !store.activeTournaments[venueId].fenceToken
      && !store.activeTournaments[venueId].fenceSequence
    );
    store.publicLive[id] = makePublicLivePayload(privateState);
    await window.releaseOperationLeaseV178(true, venueId);
    const claimed = await window.claimOperationLeaseV178("qa-operator-mutations-v278", true, {
      venueId,
      venueName: "QA Venue",
      tournamentId: id,
      tournamentName: state.tournament.name,
      registryGeneration: generation,
      status: "running"
    });
    state.tournament.operationLock = {
      uid: "qa-stale-legacy-owner-v281",
      email: "stale-legacy-owner@example.invalid",
      lockedAt: new Date().toISOString(),
      expiresAt: Date.now() + (6 * 60 * 60 * 1000)
    };
    window.__qaOperationLeaseAlertsV281 = [];
    window.__qaOriginalOperationLeaseAlertV281 = window.alert;
    window.alert = message => window.__qaOperationLeaseAlertsV281.push(String(message || ""));
    const lease = store.operationLocks?.leases?.[venueId];
    const active = store.activeTournaments?.[venueId];
    persistCurrentState();
    renderOperator();
    return {
      claimed,
      activeStartedLegacy,
      activeConvergedV279: Boolean(
        active?.protocolVersion === 279
        && active?.uid === "qa-uid"
        && active?.tournamentId === id
        && active?.registryGeneration === generation
        && active?.fenceToken === lease?.fenceToken
        && Number(active?.fenceSequence || 0) === Number(lease?.claimSequence || 0)
        && Number(active?.fenceSequence || 0) > 0
      ),
      active,
      lease
    };
  });
  const operatorMutationLeaseClaimedV278 = Boolean(
    operatorMutationLeaseV279.claimed
    && operatorMutationLeaseV279.activeStartedLegacy
    && operatorMutationLeaseV279.activeConvergedV279
  );
  if (!operatorMutationLeaseClaimedV278) failures.push(`operator mutation fixture could not claim and converge exact v279 lease ${JSON.stringify(operatorMutationLeaseV279)}`);
  await page.waitForTimeout(300);
  const advanceBefore = await page.evaluate(() => {
    const group = state.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0];
    return { advanceIds: [...(group?.advanceIds || [])] };
  });
  const advanceChoice = page.locator("button[onclick*='qa-advance-a']").first();
  const selectedName = (await advanceChoice.locator(".race-driver strong").innerText()).trim();
  await advanceChoice.click();
  await page.waitForTimeout(500);
  const completedHeat = page.locator('.current-stage details[data-operator-group-index="0"]');
  if (!(await completedHeat.locator("summary").innerText()).includes(selectedName)) failures.push("completed heat did not show the selected player");
  if (!await completedHeat.evaluate(heat => heat.open)) await completedHeat.locator("summary").click();
  await advanceChoice.waitFor({ state: "visible" });
  const advanceAfter = await page.evaluate(() => {
    const group = state.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0];
    const slot = [...document.querySelectorAll("button[onclick*='toggleAdvance']")]
      .find(button => String(button.getAttribute("onclick") || "").includes("qa-advance-a"));
    let storedSelected = false;
    try {
      const stored = JSON.parse(localStorage.getItem("mini4wdTournamentLiveState") || "{}");
      storedSelected = (stored.qualifierRounds?.[0]?.stages?.[0]?.groups?.[0]?.advanceIds || []).includes("qa-advance-a");
    } catch (error) {}
    const alerts = [...(window.__qaOperationLeaseAlertsV281 || [])];
    if (typeof window.__qaOriginalOperationLeaseAlertV281 === "function") {
      window.alert = window.__qaOriginalOperationLeaseAlertV281;
    }
    delete window.__qaOperationLeaseAlertsV281;
    delete window.__qaOriginalOperationLeaseAlertV281;
    const result = {
      advanceIds: [...(group?.advanceIds || [])],
      slotSelected: !!slot?.classList.contains("selected"),
      storedSelected,
      alerts,
      legacyOperationLockPresent: Boolean(state.tournament?.operationLock),
      legacyOperationControlCount: document.querySelectorAll("button[onclick*='acquireOperationLock'], button[onclick*='releaseOperationLock']").length,
      serverOperationPanelCount: document.querySelectorAll(".session-lease-panel-v178").length
    };
    state.tournament.operationLock = null;
    persistCurrentState();
    renderOperator();
    return result;
  });
  logs.push({ step: "operation-lease-single-authority-v281", info: { leaseClaimed: operatorMutationLeaseClaimedV278, lease: operatorMutationLeaseV279, before: advanceBefore, after: advanceAfter } });
  if (advanceBefore.advanceIds.includes("qa-advance-a")) failures.push("advance selection started preselected");
  if (!advanceAfter.advanceIds.includes("qa-advance-a")) failures.push(`advance click did not update advanceIds ${JSON.stringify(advanceAfter)}`);
  if (!advanceAfter.slotSelected) failures.push(`advance click did not leave selected UI ${JSON.stringify(advanceAfter)}`);
  if (!advanceAfter.storedSelected) failures.push(`advance click did not persist local state ${JSON.stringify(advanceAfter)}`);
  if (advanceAfter.alerts.length) failures.push(`stale legacy operation lock blocked the authoritative server lease ${JSON.stringify(advanceAfter.alerts)}`);
  if (advanceAfter.legacyOperationLockPresent) failures.push("stale legacy operation lock was not retired after the server lease became authoritative");
  if (advanceAfter.legacyOperationControlCount !== 0 || advanceAfter.serverOperationPanelCount !== 1) {
    failures.push(`operator ownership UI is duplicated or missing ${JSON.stringify(advanceAfter)}`);
  }

  await checkHeatCorrection(page, failures);
  await checkOperatorViews(page, failures);

  await page.evaluate(() => {
    const players = [
      { id: "qa-point-final-a", name: "A", team: "QA", lane: 1 },
      { id: "qa-point-final-b", name: "B", team: "QA", lane: 2 },
      { id: "qa-point-final-c", name: "C", team: "QA", lane: 3 }
    ];
    state.settings.matchMode = "points3";
    state.settings.laneCount = 3;
    state.tournament.status = "running";
    state.tournament.name = "QA Point Final Trim";
    state.tournament.venue = "QA Venue";
    state.finalRace = null;
    state.qualifierRounds[0] = {
      id: "qa-point-final-round",
      index: 0,
      title: "1차 라운드",
      finalist: null,
      stagePlan: [],
      stages: [{
        id: "qa-point-final-stage",
        name: "포인트 상위 3명 결정전",
        type: "pointFinal",
        pointFinalRule: "top-score",
        meta: { sameTeam: 2 },
        groups: [{ id: "qa-point-final-group", name: "1조", slots: players, advanceIds: [] }]
      }]
    };
    activeRoundIndex = 0;
    state.activeRoundIndex = 0;
    state.broadcast = { mode: "stage", roundIndex: 0, stageIndex: 0 };
    renderOperator();
  });
  await page.waitForTimeout(300);
  const pointFinalTrim = await page.evaluate(() => {
    const card = document.querySelector(".point-final-stage-v239");
    const text = String(card?.innerText || card?.textContent || "");
    return {
      exists: !!card,
      headCount: card ? card.querySelectorAll(".race-stage-bar").length : 0,
      hasPointFinalTitle: text.includes("포인트 상위 3명 결정전"),
      hasSameTeamCopy: text.includes("같은 팀"),
      text: text.slice(0, 180)
    };
  });
  logs.push({ step: "point-final-trim", info: { pointFinalTrim } });
  if (!pointFinalTrim.exists) failures.push(`point final trim card missing ${JSON.stringify(pointFinalTrim)}`);
  if (pointFinalTrim.headCount !== 0) failures.push(`point final header still visible ${JSON.stringify(pointFinalTrim)}`);
  if (pointFinalTrim.hasPointFinalTitle || pointFinalTrim.hasSameTeamCopy) failures.push(`point final removed copy still visible ${JSON.stringify(pointFinalTrim)}`);

  await checkOperatorFinals(page, logs, failures);

  await page.evaluate(() => {
    state.settings.matchMode = "basic";
    state.tournament.status = "ready";
    state.finalRace = null;
    state.qualifierRounds = makeQualifierRounds(state.settings.laneCount, state.settings.matchMode);
    activeRoundIndex = 0;
    state.activeRoundIndex = 0;
    state.broadcast = { mode: "none", roundIndex: null, stageIndex: null };
    renderOperator();
  });
  await page.waitForTimeout(300);

  await page.evaluate(() => {
    if (typeof window.scrollOperatorSectionV147 === "function") window.scrollOperatorSectionV147("operatorOpsAreaV183");
  });
  await page.waitForTimeout(350);
  const opsPanel = await page.evaluate(() => {
    const element = document.getElementById("operatorOpsAreaV183");
    const rect = element?.getBoundingClientRect();
    return {
      exists: !!element,
      isDetails: element?.tagName === "DETAILS",
      height: rect ? Math.round(rect.height) : 0
    };
  });
  if (!opsPanel.exists || opsPanel.isDetails || opsPanel.height <= 0) failures.push(`operator ops dock target is not a visible static panel ${JSON.stringify(opsPanel)}`);
  const opsInfo = await assertNoUiBreakage(page, "ops-open", failures);
  const leaseLayout = await page.evaluate(() => {
    const head = document.querySelector(".session-lease-head-v178");
    const title = head?.querySelector("strong");
    const actions = head?.querySelector(".session-actions-v178");
    const panel = document.querySelector(".session-lease-panel-v178");
    const titleRect = title?.getBoundingClientRect();
    const actionsRect = actions?.getBoundingClientRect();
    const panelRect = panel?.getBoundingClientRect();
    return {
      exists: !!head,
      titleWidth: titleRect ? Math.round(titleRect.width) : 0,
      titleHeight: titleRect ? Math.round(titleRect.height) : 0,
      panelWidth: panelRect ? Math.round(panelRect.width) : 0,
      actionsBelowTitle: !!(titleRect && actionsRect && actionsRect.top >= titleRect.bottom - 2),
      actionColumns: actions ? getComputedStyle(actions).gridTemplateColumns.split(" ").length : 0
    };
  });
  logs.push({ step: "ops-open", info: { ...opsInfo, leaseLayout } });
  if (!leaseLayout.exists) failures.push("operation lease panel missing");
  if (viewport.width <= 760 && leaseLayout.titleWidth < Math.min(140, leaseLayout.panelWidth * 0.45)) {
    failures.push(`operation lease title squeezed ${JSON.stringify(leaseLayout)}`);
  }
  if (!leaseLayout.actionsBelowTitle) failures.push(`operation lease actions overlap title row ${JSON.stringify(leaseLayout)}`);

  await page.evaluate(() => {
    const players = Array.from({ length: 24 }, (_, index) => {
      const venue = ["QA Venue", "Athens", "Gimhae"][index % 3];
      const venueId = venue.toLowerCase().replace(/\s+/g, "-");
      return {
        id: `qa-roster-${index}`,
        realName: `Racer${String(index).padStart(2, "0")}`,
        nickname: `Nick${String(index).padStart(2, "0")}`,
        team: ["ATHENS", "UDG", "RC"][index % 3],
        contact: index % 4 === 0 ? "" : `010${String(63000000 + index).padStart(8, "0")}`,
        memo: index % 5 === 0 ? "memo" : "",
        favorite: index % 4 === 0,
        active: index % 6 !== 0,
        venueId,
        venueName: venue,
        createdAt: new Date(Date.now() - index * 86400000).toISOString()
      };
    });
    const venues = {};
    players.forEach(player => {
      venues[player.venueId] = venues[player.venueId] || { players: {} };
      venues[player.venueId].players[player.id] = player;
    });
    if (window.__qaFirebaseStore) window.__qaFirebaseStore.venues = venues;
    if (typeof window.saveRoster === "function") window.saveRoster(players);
  });

  if (viewport.width <= 760) {
    await showOperatorPage(page);
    if (await clickOperatorMobileRoute(page, "선수", failures)) {
      await page.waitForFunction(() => document.documentElement.getAttribute("data-ui-surface") === "player-management", null, { timeout: 10000 });
      logs.push({ step: "mobile-route-db-click", info: await assertNoUiBreakage(page, "mobile-route-db-click", failures) });
    }

    await showOperatorPage(page);
    if (await clickOperatorMobileRoute(page, "기록", failures)) {
      await page.waitForFunction(() => document.documentElement.getAttribute("data-ui-surface") === "dashboard", null, { timeout: 10000 });
      logs.push({ step: "mobile-route-dashboard-click", info: await assertNoUiBreakage(page, "mobile-route-dashboard-click", failures) });
    }

    await showOperatorPage(page);
    const livePopupPromise = page.waitForEvent("popup", { timeout: 3000 }).catch(() => null);
    const liveRouteBeforeV267 = await page.evaluate(() => ({
      status: state?.tournament?.status || "",
      id: typeof getCurrentTournamentId === "function" ? getCurrentTournamentId() : ""
    }));
    if (await clickOperatorMobileRoute(page, "라이브", failures)) {
      const livePopup = await livePopupPromise;
      const liveUrl = livePopup ? livePopup.url() : "";
      logs.push({ step: "mobile-route-live-click", info: { popup: !!livePopup, url: liveUrl, before: liveRouteBeforeV267 } });
      const expectedLiveRoute = liveRouteBeforeV267.status === "running" ? "#view=mobile-live&t=" : "#view=live-lobby";
      if (!livePopup || !liveUrl.includes(expectedLiveRoute)) failures.push(`mobile live route did not open expected route ${expectedLiveRoute}: ${liveUrl}`);
      if (livePopup) await livePopup.close().catch(() => {});
    }

    await showOperatorPage(page);
    if (await clickOperatorMobileRoute(page, "관리", failures)) {
      await page.waitForFunction(() => document.documentElement.getAttribute("data-ui-surface") === "admin-accounts", null, { timeout: 10000 });
      logs.push({ step: "mobile-route-admin-click", info: await assertNoUiBreakage(page, "mobile-route-admin-click", failures) });
    }
  }

  await page.evaluate(() => { location.hash = "view=db"; });
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
  logs.push({ step: "db-route", info: await assertNoUiBreakage(page, "db-route", failures) });
  const dbSurface = logs[logs.length - 1].info.surface;
  if (dbSurface !== "player-management") failures.push(`db surface ${dbSurface} !== player-management`);

  await page.evaluate(() => { location.hash = "view=dashboard"; });
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
  logs.push({ step: "dashboard-route", info: await assertNoUiBreakage(page, "dashboard-route", failures) });
  const dashboardSurface = logs[logs.length - 1].info.surface;
  if (dashboardSurface !== "dashboard") failures.push(`dashboard surface ${dashboardSurface} !== dashboard`);

  const forcedGroupFirstStageV276 = await page.evaluate(() => {
    state.inputText = Array.from({ length: 15 }, (_, index) => `FG${index + 1}/QA`).join("\n");
    state.settings.laneCount = 5;
    state.settings.matchMode = "basic";
    state.settings.forcedGroupCount = "5";
    state.settings.nextGroupSize = "";
    state.qualifierRounds = makeQualifierRounds(5, "basic");
    const players = parseParticipants();
    const plan = makeStagePlan(players.length, state.settings.laneCount);
    const stage = generateStage(players, 1, 1, plan[0]);
    const laterStage = generateStage(players, 1, 2, plan[1] || "다음 단계");
    return {
      playerCount: players.length,
      laneCount: state.settings.laneCount,
      forcedGroupCount: state.settings.forcedGroupCount,
      firstStageName: plan[0],
      firstStageGroupCount: stage.groups.length,
      firstStageGroupSizes: stage.groups.map(group => group.slots.filter(slot => !slot.isEmptyLane).length),
      laterStageGroupCount: laterStage.groups.length
    };
  });
  logs.push({ step: "forced-group-first-stage-v276", info: { forcedGroupFirstStageV276 } });
  if (forcedGroupFirstStageV276.playerCount !== 15 || forcedGroupFirstStageV276.laneCount !== 5 || forcedGroupFirstStageV276.forcedGroupCount !== "5") {
    failures.push(`forced group first-stage setup failed ${JSON.stringify(forcedGroupFirstStageV276)}`);
  }
  if (forcedGroupFirstStageV276.firstStageGroupCount !== 5 || forcedGroupFirstStageV276.firstStageGroupSizes.some(size => size !== 3)) {
    failures.push(`forced group first-stage did not produce 5 balanced groups ${JSON.stringify(forcedGroupFirstStageV276)}`);
  }
  if (forcedGroupFirstStageV276.laterStageGroupCount === 5) {
    failures.push(`forced group leaked into non-first stage ${JSON.stringify(forcedGroupFirstStageV276)}`);
  }

  if (String(logs[0].info.build) !== String(meta.version)) {
    failures.push(`build mismatch ${logs[0].info.build} expected ${meta.version}`);
  }
  await page.close();
  return { viewport, ok: failures.length === 0, failures, logs };
}

async function main() {
  const meta = readBuildMeta();
  const server = await startServer(port);
  const browser = await launchBrowser();
  const desktopOnly = !process.argv.includes("--full") && process.env.MINI4WD_QA_OPERATOR_DESKTOP_ONLY === "1";
  const viewports = desktopOnly ? [
    { width: 1365, height: 900 }
  ] : [
    { width: 1365, height: 900 },
    { width: 390, height: 844 },
    { width: 320, height: 720 }
  ];
  const results = [];
  for (const viewport of viewports) results.push(await runViewport(browser, meta, viewport));
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  const failed = results.filter(result => !result.ok);
  const report = { version: meta.version, label: meta.label, checked: results.length, failed: failed.length, results };
  const printableReport = process.env.MINI4WD_QA_OPERATOR_SUMMARY === "1"
    ? {
        ...report,
        results: results.map(result => ({ viewport: result.viewport, ok: result.ok, failures: result.failures }))
      }
    : report;
  console.log(JSON.stringify(printableReport, null, 2));
  if (failed.length) process.exit(1);
}

main().catch(error => {
  console.error(error.stack || error.message || String(error));
  process.exit(1);
});
