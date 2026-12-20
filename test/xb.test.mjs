// 校本區成語島（FQ 線 2026-12-20，範本 v3）：第 6 區、是非題、看圖題、配合題 3 配 4、單格閱讀題組、塔 xb 階
// 用班網的沙盒假題本（class-website/scripts/classos/study-orbit/fixture-xb.mjs）；讀不到班網就跳過那幾項。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { planRound, planCore, judgeChoice, judgeMatch, cardsFor, cardQuestion, optKey, TF_KEYS } from "../src/play.mjs";
import { islandCore, towerPool, towerFloors, towerFloorBank, TOWER_STAIR_TITLE } from "../src/rules.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const FX = path.join(here, "../../class-website/scripts/classos/study-orbit/fixture-xb.mjs");
const hasFx = fs.existsSync(FX);
const XB = hasFx ? (await import(pathToFileURL(FX).href)).buildXb() : null;
const src = (f) => fs.readFileSync(path.join(here, "../src", f), "utf8");

test("是非題：按鈕代表 ○／×；判對錯、發卡用同一個字", () => {
  assert.deepEqual(TF_KEYS, ["○", "×"]);
  const q = { type: "是非", answer: "×", ob: { "○": "x-sb-4a-1-1-B2" } };
  assert.equal(optKey(q, 0), "○"); assert.equal(optKey(q, 1), "×");
  assert.equal(optKey({ type: "選擇" }, 2), "C");
  assert.equal(judgeChoice(q, optKey(q, 1)), true);
  assert.equal(judgeChoice(q, optKey(q, 0)), false);
  assert.deepEqual(cardsFor(q, "○"), ["x-sb-4a-1-1-B2"]);
  assert.deepEqual(cardsFor(q, "×"), []);
});

test("配合題 3 句配 4 個成語：逐對判、多出的干擾選項不影響", () => {
  const q = { type: "配合", left: ["甲", "乙", "丙"], right: ["A1", "B1", "C1", "D1"], answer: "1C,2D,3A", ob: { 1: "b1", 2: "b1", 3: "b2" } };
  assert.deepEqual(judgeMatch(q, { 1: "C", 2: "D", 3: "A" }), [true, true, true]);
  assert.deepEqual(judgeMatch(q, { 1: "B", 2: "D", 3: "A" }), [false, true, true]);
  assert.deepEqual(cardsFor(q, { 1: "B", 2: "D", 3: "C" }), ["b1", "b2"]);
});

test("假校本題本：每關排出 7 格（1–3 配合、4 是非、5 看圖、6 選擇、7 閱讀），再挑戰同格換一題", { skip: !hasFx }, () => {
  const qs = XB.book.questions;
  for (const isl of XB.entry.structure.islands) for (const lv of isl.levels) {
    for (let k = 0; k < 30; k++) {
      const items = planRound(qs, lv.code);
      assert.deepEqual(items.map((x) => x.slots), [[1, 2, 3], [4], [5], [6], [7]], lv.code);
      assert.deepEqual(items.map((x) => x.q.type), ["配合", "是非", "選擇", "選擇", "選擇"]);
      assert.equal(items[2].q.materialType, "圖片");
      assert.equal(items[4].q.materialType, "文章");
      for (const it of items) { assert.ok(it.alt, `${lv.code} 第 ${it.slots[0]} 格沒有第二題`); assert.notEqual(it.alt.id, it.q.id); }
    }
  }
});

test("單格閱讀題組：同一篇 3 題輪流出，再挑戰從同篇其餘題隨機抽（不再固定第一題）", { skip: !hasFx }, () => {
  const qs = XB.book.questions, lv = "x-sb-4a-1-1", seen = new Set(), alts = new Set();
  for (let k = 0; k < 200; k++) { const it = planRound(qs, lv)[4]; seen.add(it.q.id); alts.add(it.alt.id); assert.equal(it.alt.group, it.q.group); }
  assert.equal(seen.size, 3); assert.equal(alts.size, 3);
});

test("島心試煉（虛擬島心）：五關混合抽 7 格、不出配合題", { skip: !hasFx }, () => {
  const isl = XB.entry.structure.islands[0], core = islandCore(isl);
  assert.equal(core.virtual, true);
  const slotsOf = (c) => isl.levels.find((l) => l.code === c)?.slots;
  for (let k = 0; k < 30; k++) {
    const p = planCore(XB.book.questions, core, slotsOf);
    assert.equal(p.length, 7);
    assert.ok(p.every((x) => x.q.type !== "配合"));
    assert.equal(new Set(p.map((x) => x.q.level)).size, 5, "每關至少一格");
  }
});

test("複習卡冊：是非題的盲點也抽得到題", { skip: !hasFx }, () => {
  const tf = XB.book.questions.find((q) => q.type === "是非"), bs = Object.values(tf.ob)[0];
  assert.ok(cardQuestion(XB.book.questions, bs));
});

test("塔 xb 階：前台用的題池和層數（第 1 層可出 10 題）", { skip: !hasFx }, () => {
  const pool = towerPool("xb", XB.book, XB.entry.structure);
  assert.deepEqual(towerFloors("xb", pool), [1, 2, 3, 4, 5]);
  assert.equal(towerFloorBank(pool, 1, 777).length, 10);
  assert.equal(TOWER_STAIR_TITLE.xb, "校本・成語階");
  assert.match(src("tower.js"), /TOWER_STAIRS=\['ch','ma','so','xb'\]/);
});

test("地圖六區：六科平均 60 度、區碼不重複；各區用到的景物 2D、3D 都畫得出來", () => {
  const d = src("data.js"), m = src("map.js");
  const subj = JSON.parse(/const SUBJ_ORDER=(\[[^\]]*\])/.exec(d)[1].replace(/'/g, '"'));
  assert.deepEqual(subj, ["國語", "數學", "社會", "自然", "英語", "校本"]);
  const rows = [...d.matchAll(/^ '([^']+)':\{id:'(\w+)',zone:'([^']+)'.*?ang:(-?\d+).*?gl:(\[[^\]]*\]),lm:(\[[^\]]*\])/gm)];
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.map((r) => r[1]), subj);
  assert.deepEqual(rows.map((r) => Number(r[4])), [-90, -30, 30, 90, 150, 210]);
  assert.equal(new Set(rows.map((r) => r[2])).size, 6);
  assert.equal(rows[5][2], "xb"); assert.equal(rows[5][3], "校園學苑");
  const gl = new Set([...m.slice(m.indexOf("const GL={"), m.indexOf("};", m.indexOf("const GL={"))).matchAll(/^(\w+):c=>/gm)].map((x) => x[1]));
  const prS = m.indexOf("const PR={"), pr = new Set([...m.slice(prS, m.indexOf("\n};", prS)).matchAll(/^\s+(\w+):\(g,c\)=>/gm)].map((x) => x[1]));
  for (const r of rows) for (const k of JSON.parse((r[5] + r[6]).replace("][", ",").replace(/'/g, '"'))) {
    assert.ok(gl.has(k), `2D 沒有景物 ${k}（${r[1]}）`); assert.ok(pr.has(k), `3D 沒有景物 ${k}（${r[1]}）`);
  }
});

test("前台程式：是非題兩鈕、看圖題讀 lessons 圖片、島標四上不寫成評量範圍", () => {
  const g = src("game.js"), d = src("data.js"), a = src("app.js");
  assert.match(g, /q\.type==='是非'\?tfHTML\(\)/);
  assert.match(g, /q\.materialType==='圖片'/);
  assert.match(d, /return '\.\.\/lessons\/study-orbit\/'/);
  assert.match(a, /\/\^期\[中末\]\$\/\.test\(u\.exam\[li\]\)/);
  assert.ok(!/LETTER\[st\.sel\]/.test(g), "選項代表的字一律用 optKey");
});
