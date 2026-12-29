"use strict";

const assert = require("node:assert/strict");
const { startServer, launchBrowser } = require("./qa-browser.cjs");
const { installNetworkStubs } = require("./qa-match-simulation.cjs");

const sizes = [
  [390,844], [844,390], [568,320], [320,720], [740,900], [741,900], [768,1024],
  [1024,768], [1025,768], [1365,900], [1535,900], [1536,900], [1920,1080]
];

async function resize(page, width, height) {
  await page.setViewportSize({ width, height });
  const excess = await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    return document.documentElement.scrollWidth - innerWidth;
  });
  assert.ok(excess <= 1, "horizontal overflow at " + width + " by " + excess + "px");
}

async function checkRotation(page) {
  await page.evaluate(() => {
    state = makeInitialState(3);
    state.tournament.venue = "검증 경기장";
    state.inputText = Array.from({ length: 18 }, (_, i) => "선수" + (i + 1) + "/팀" + (i % 3)).join("\n");
    renderOperator();
  });
  await page.locator("#tournament-name").fill("화면 전환 리허설");
  const search = page.getByRole("searchbox", {name:"참가 명단 검색"});
  await search.fill("선수18");
  for (const [w,h] of sizes) {
    await resize(page,w,h);
    assert.equal(await page.getByRole("button",{name:"대회 시작",exact:true}).count(), 1, "start action at " + w);
    for (const name of ["출력","로그아웃"]) {
      assert.equal(await page.getByRole("button",{name,exact:true}).count(), 1, name + " at " + w);
    }
    assert.equal(await search.inputValue(), "선수18");
    assert.equal(await page.locator(".draft-roster li:visible").count(), 1);
    assert.equal(await page.locator(".draft-roster li:visible").getAttribute("value"), "18");
    assert.equal(await page.locator("#tournament-name").inputValue(), "화면 전환 리허설");
  }

  await page.evaluate(async () => {
    await startTournamentAsync();
    if (state.tournament.status !== "running") throw Error("race did not start " + document.querySelector("#error")?.textContent);
    window.__qaOriginalStage = state.qualifierRounds[0].stages[0];
  });
  for (const [w,h] of sizes) {
    await resize(page,w,h);
    const layout = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const entry = rect(".heat-input"), queue = rect(".heat-schedule"), status = rect(".race-status");
      const dock = rect(".operator-mobile-dock-v233");
      const primary = document.querySelectorAll(".operator-mobile-dock-v233 > button:first-child,[data-race-primary]");
      return {
        actions: [...primary].filter(btn => btn.getClientRects().length).length,
        columns: queue.left >= entry.right ? (status.left >= queue.right ? 3 : 2) : 1,
        usable: entry.left >= status.right && entry.top < 32 && entry.bottom <= dock.top,
        unchanged: window.__qaOriginalStage === state.qualifierRounds[0].stages[0] &&
          !window.__qaOriginalStage.groups.some(group => group.advanceIds.length)
      };
    });
    assert.equal(layout.actions, 1, "race action at " + w);
    assert.ok(layout.unchanged, "rotation must not reset or advance a race");
    if (h <= 540) assert.ok(layout.usable, "landscape dock over input at " + w);
    else assert.equal(layout.columns, w >= 1536 ? 3 : w >= 741 ? 2 : 1, "race columns at " + w);
  }

  await resize(page,390,844);
  await page.locator(".heat-input [data-race-choice]").first().click();
  await resize(page,844,390);
  await page.locator(".recent-heat [data-correct-heat]").click();
  await resize(page,1365,900);
  await page.locator('dialog [data-position="1"]').click();
  assert.ok(await page.evaluate(() => {
    const [first,second] = state.qualifierRounds[0].stages[0].groups;
    return first.advanceIds[0] === first.slots[1].id && second.advanceIds.length === 0;
  }), "wrong heat changed after correcting across a resize");

  const switchTo = mode => page.locator(".view-switch:visible [data-view=" + mode + "]").click();
  await switchTo("focus");
  await resize(page,844,390);
  const pads = await page.locator(".race-pad").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()));
  assert.ok(pads.length === 3 && pads.every(box => box.top === pads[0].top && box.bottom <= 390), "landscape lanes");
  await switchTo("draw");
  const query = page.locator('input[name="drawSearch"]');
  await query.fill("선수18");
  await resize(page,320,720);
  assert.equal(await query.inputValue(), "선수18");
  assert.equal(await page.locator(".draw-line[data-index]:visible").count(), 1);
  await switchTo("race");
}

async function checkRaceTools(page) {
  const queue = () => page.locator(".race-workbench .roll-call").first();
  const sheet = page.locator(".call-sheet");
  const mark = sheet.locator('[data-group="0"][data-entry="0"]');
  const stageState = () => page.evaluate(()=>JSON.stringify(state.qualifierRounds[0].stages[0].groups));
  const before = await stageState();
  await queue().click();
  const name = await mark.locator("span").innerText();
  await mark.click();
  assert.equal(await mark.getAttribute("aria-pressed"),"true");
  await sheet.locator(".primary").click();
  assert.ok((await queue().innerText()).includes("1/3"));
  assert.equal(await stageState(),before,"roll call wrote a result");
  await page.locator(".view-switch:visible [data-view=focus]").click();
  await page.locator(".race-alternate .roll-call").click();
  assert.equal(await mark.getAttribute("aria-pressed"),"true");
  await sheet.locator(".primary").click();
  await page.locator(".view-switch:visible [data-view=race]").click();
  await page.locator(".heat-order-button").first().click();
  const order = page.locator(".heat-order-dialog");
  await order.locator("select[name=heat]").selectOption({index:1});
  assert.ok((await order.locator(".heat-preview").innerText()).includes("이전 출전"));
  assert.equal(await stageState(),before,"preview changed the draw");
  await order.locator("[type=submit]").click();
  const initial = JSON.parse(before), moved = JSON.parse(await stageState());
  assert.deepEqual(moved,[initial[0],initial[2],initial[1],...initial.slice(3)]);
  await queue().click();
  const current = sheet.locator('[data-group="1"][data-entry="0"]');
  assert.equal(await current.locator("span").innerText(),name);
  assert.equal(await current.getAttribute("aria-pressed"),"true");
  await sheet.locator(".primary").click();
  const intervals = await page.evaluate(()=>{
    const a = {id:"seed1",sourcePlayerId:"driver",name:"가람"}, b = {...a,id:"seed2"};
    const group = p => ({slots:[p]});
    const first = group(a),second = group(b),other = group({id:"p",name:"여울"});
    const sorted = [other,second],movable = new Set([0,1]);
    const changed = reorderPendingHeats(sorted,[0,1],1,0);
    return [minimumHeatRest([first],sorted,movable).minimum,minimumHeatRest([first],changed,movable).minimum];
  });
  assert.deepEqual(intervals,[1,0],"multiple entries for the same driver");

  // Deterministic coordinates also cover slow CI, without relying on the viewport shift.
  for (const accept of [false,true]) {
    const index = await page.evaluate(()=>{
      const stage = state.qualifierRounds[0].stages[0];
      const i = getOperatorStageProgressV225(stage).nextIndex;
      for (const lane of [1,0]) {
        const target = currentHeatElement().querySelectorAll("[data-race-choice]")[lane];
        target.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,detail:1,clientX:88,clientY:120}));
      }
      return i+1;
    });
    const held = page.locator("dialog[aria-labelledby=held-input-title]");
    assert.equal(await held.isVisible(),true);
    const selected = () => page.evaluate(i=>state.qualifierRounds[0].stages[0].groups[i].advanceIds.length,index);
    assert.equal(await selected(),0);
    await held.locator(accept?".primary":"[autofocus]").click();
    assert.equal(await selected(),Number(accept));
  }
}

async function checkReceipts(page) {
  const matrix = await page.evaluate(async ()=>{
    const original = Storage.prototype.setItem, backup="mini4wdTournamentLastSafeStateV95";
    const read = name => document.querySelector(`[data-save="${name}"]`)?.dataset.result;
    const cases = [];
    try {
      for (const fail of ["local","backup","all","none"]) {
        localStorage.setItem(backup+"At","previous");
        Storage.prototype.setItem = function(key,value) {
          if (this === localStorage && (fail==="all" || (fail==="local" && key===STORAGE_KEY) || (fail==="backup" && key===backup))) {
            throw new DOMException("test","QuotaExceededError");
          }
          return original.call(this,key,value);
        };
        const success = flushStateBeforeUnloadV95("qa");
        Storage.prototype.setItem = original;
        cases.push([success,read("local"),read("backup"),localStorage.getItem(backup+"At")!=="previous"]);
      }
      const snapshot = exportState(), id = getWritableTournamentIdV278(snapshot);
      const old = structuredClone(snapshot);
      old.tournament.localMutationReplayIdV278 = "earlier";
      for (const fail of ["private","public","none"]) {
        const paths = [];
        const db = { ref: path => ({transaction: async () => {
          const part = path.startsWith("tournaments/") ? "private" : "public";
          paths.push(part);
          if (part === fail) throw Error("simulated rejection");
          return {committed:true};
        }}) };
        try {
          await writePrivateThenPublicLiveV278(db,id,snapshot,makePublicLivePayload(snapshot),"qa");
        } catch (error) {
          if (error.message !== "simulated rejection") throw error;
        }
        raceSave.update(old,{server:"완료",live:"완료"});
        cases.push([read("server"),read("live"),paths.join("/")]);
      }
    } finally { Storage.prototype.setItem=original; }
    return cases;
  });
  assert.deepEqual(matrix,[
    [false,"실패","완료",true],[false,"완료","실패",false],
    [false,"실패","실패",false],[true,"완료","완료",true],
    ["실패","대기","private"],["완료","실패","private/public"],["완료","완료","private/public"]
  ]);
}

async function checkScreens(page) {
  for (const route of ["db","dashboard","admin","records","lobby","viewer","print","login","restricted","error"]) {
    await page.evaluate(name => {
      const views = {
        db: renderDbPage, dashboard: () => renderDashboardWithRecords([]), admin: renderAdminPage,
        records: () => renderAdminMatchDataWithRecords([]), lobby: () => renderLiveLobbyWithData([],[],[]),
        viewer: () => renderMobileSnapshot(makePublicStatePayload(exportState())),
        print: renderPrintView, login: renderLoginPage, restricted: renderRestrictedPage,
        error: () => renderRecoveryError("연결을 확인하세요",true)
      };
      views[name]();
    },route);
    if (route === "db") await page.locator("#dbNickname").fill("작성 중");
    for (const [w,h] of [[320,720],[844,390],[768,1024],[1365,900]]) {
      await resize(page,w,h);
      if (route === "db") assert.equal(await page.locator("#dbNickname").inputValue(), "작성 중");
    }
  }
}

async function checkTv(page) {
  for (const lanes of [3,5]) {
    await page.evaluate(count => {
      const data = makePublicStatePayload(exportState());
      data.settings.laneCount = count;
      const stage = data.qualifierRounds[0].stages[0];
      const slots = stage.groups.flatMap(group => group.slots);
      stage.groups = Array.from({length:4}, (_,i) => ({
        id:"heat" + i, name:(i+1) + "조", advanceIds:[i+"-"+(count-1)],
        slots: Array.from({length:count}, (_,j) => ({...slots[j], lane:j+1, id:i+"-"+j, name:j ? "선수"+j : "바람의레이서7"}))
      }));
      renderTvSnapshot(data);
    },lanes);
    for (const [w,h] of [...sizes,[1280,720],[2560,1080],[3840,2160]]) {
      await resize(page,w,h);
      const fits = await page.evaluate(count => {
        const cards = Array.from(document.querySelectorAll(".tv90-group"));
        if (cards.length !== 4 || document.documentElement.scrollHeight > innerHeight + 1) return false;
        return cards.every(card => {
          const rows = card.querySelectorAll(".tv90-lane");
          return rows.length === count && [...rows].every(row => {
            const box = row.getBoundingClientRect();
            const label = row.querySelector(".tv90-name");
            if (!label || label.scrollWidth > label.clientWidth + 1) return false;
            return [...row.children].every(item => {
              const child = item.getBoundingClientRect();
              return child.top >= box.top-1 && child.bottom <= box.bottom+1 && box.bottom <= innerHeight+1;
            });
          });
        });
      },lanes);
      assert.ok(fits, "TV clipping at " + w + "x" + h + " with " + lanes + " lanes");
      if (w === 1280 || w === 1920) {
        const toggle = page.locator(".tv-inset");
        await toggle.click();
        const safe = await page.evaluate(() => {
          renderTvStage();
          const labels = document.querySelectorAll(".tv90-grid :is(.tv90-name,.tv90-group-title,.tv90-lane-no,.tv90-result)");
          return document.querySelectorAll(".tv90-group").length === 4 && [...labels].every(el=>{
            if (!el.textContent.trim()) return true;
            const r = document.createRange();
            r.selectNodeContents(el);
            const box = r.getBoundingClientRect();
            return box.left >= innerWidth*.05-1 && box.right <= innerWidth*.95+1 &&
              box.top >= innerHeight*.05-1 && box.bottom <= innerHeight*.95+1;
          });
        });
        assert.ok(safe, "TV safe area at "+w);
        await toggle.click();
        assert.equal(await toggle.getAttribute("aria-pressed"),"false");
      }
    }
  }
}

async function main() {
  const server = await startServer();
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ viewport: { width:390, height:844 }, hasTouch:true });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("dialog", dialog => dialog.accept());
    page.setDefaultTimeout(6000);
    await installNetworkStubs(page);
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.waitForSelector("#tournament-name");
    await checkRotation(page);
    await checkRaceTools(page);
    await checkReceipts(page);
    await checkScreens(page);
    await checkTv(page);
    assert.deepEqual(errors, []);
    console.log("Responsive QA passed. Draft, race, corrections, alternate views, management, public screens and TV.");
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
