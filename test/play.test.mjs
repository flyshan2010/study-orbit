// node --test test/  （出題、判題、卡冊；用班網真題本檔跑，讀不到就跳過那幾項）
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { planCore, planRound, parsePairs, pairsStr, judgeChoice, judgeMatch, cardsFor, cardQuestion, deckOf, cardAfter } from "../src/play.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(here, "../../class-website/data/study-orbit");
const has = fs.existsSync(path.join(DATA, "index.json"));
const load = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));
import { islandCore } from "../src/rules.mjs";

test("每一關都排得出剛好 7 格、每格一題、另一題留給再挑戰", { skip: !has }, () => {
  const idx = load("index.json");
  let n = 0;
  for (const b of idx.books) {
    const qs = load(b.code + ".json").questions;
    for (const isl of b.structure.islands) for (const lv of isl.levels) {
      for (let k = 0; k < 20; k++) {
        const items = planRound(qs, lv.code);
        const slots = items.flatMap((x) => x.slots);
        assert.deepEqual(slots, [1, 2, 3, 4, 5, 6, 7], lv.code);
        for (const it of items) {
          assert.ok(it.alt, `${lv.code} 第 ${it.slots[0]} 格沒有第二題`);
          assert.notEqual(it.alt.id, it.q.id);
          assert.equal(it.alt.type, it.q.type);
        }
      }
      n++;
    }
  }
  assert.ok(n >= 7, `只檢查到 ${n} 關`); // 試點 7 關起跳；題本續產後關數會增加（2026-11-20 已 12 關），不寫死
});

test("閱讀題組：同一回合整組同一篇", { skip: !has }, () => {
  const qs = load("c-h-4a.json").questions;
  const seen = new Set();
  for (let k = 0; k < 40; k++) {
    const g = new Set(planRound(qs, "c-h-4a-1-2").map((x) => x.q.group).filter(Boolean));
    assert.equal(g.size, 1);
    seen.add([...g][0]);
  }
  assert.equal(seen.size, 2); // 兩組都抽得到
});

test("固定亂數：兩題輪流抽得到", () => {
  const qs = [{ id: "A1", level: "x", slot: 1 }, { id: "A2", level: "x", slot: 1, mother: "A1" }];
  assert.equal(planRound(qs, "x", () => 0)[0].q.id, "A1");
  assert.equal(planRound(qs, "x", () => 0.9)[0].q.id, "A2");
  assert.equal(planRound(qs, "x", () => 0.9)[0].alt.id, "A1");
});

test("配合題逐對判、配錯發卡最多兩張", () => {
  const q = { type: "配合", left: ["a", "b", "c", "d"], answer: "1B,2D,3A,4C", ob: { 1: "X-B1", 2: "X-B2", 3: "X-B2", 4: "X-B3" } };
  assert.deepEqual(parsePairs("1b, 2D,3A,4C"), { 1: "B", 2: "D", 3: "A", 4: "C" });
  assert.equal(pairsStr({ 2: "D", 1: "B" }), "1B,2D");
  assert.deepEqual(judgeMatch(q, { 1: "B", 2: "D", 3: "C", 4: "A" }), [true, true, false, false]);
  assert.deepEqual(cardsFor(q, { 1: "A", 2: "A", 3: "B", 4: "D" }), ["X-B1", "X-B2"]);
  assert.deepEqual(cardsFor(q, { 1: "B", 2: "D", 3: "A", 4: "C" }), []);
});

test("選擇題判對錯與發卡", () => {
  const q = { type: "選擇", answer: "C", ob: { A: "X-B1", B: "X-B1" } };
  assert.ok(judgeChoice(q, "c"));
  assert.ok(!judgeChoice(q, "A"));
  assert.deepEqual(cardsFor(q, "A"), ["X-B1"]);
  assert.deepEqual(cardsFor(q, "D"), []); // 沒掛盲點的錯誤選項：不發卡
});

test("卡冊：抽得到掛這個盲點的題、到期判斷、改卡", () => {
  const qs = [{ id: "1", type: "配合", ob: { 1: "B9" } }, { id: "2", type: "選擇", ob: { A: "B9" } }, { id: "3", type: "選擇", ob: { A: "B8" } }];
  assert.equal(cardQuestion(qs, "B9").id, "2");
  assert.equal(cardQuestion(qs, "B7"), null);
  const m = { cd: { "1-1-B1": ["t", "2026-11-17"], "1-1-B2": ["d", "2026-11-10"], "1-1-B3": ["d", "2026-11-15"] }, ok: ["1-1-B4"] };
  assert.deepEqual(deckOf(m, "2026-11-17"), { todo: ["1-1-B1"], due: ["1-1-B2"], wait: ["1-1-B3"], ok: 1 });
  assert.deepEqual(cardAfter(["t", "2026-11-10"], true, "2026-11-17"), ["d", "2026-11-17"]);
  assert.equal(cardAfter(["d", "2026-11-10"], true, "2026-11-17"), "o");
  assert.deepEqual(cardAfter(["d", "2026-11-15"], true, "2026-11-17"), ["d", "2026-11-15"]);
  assert.deepEqual(cardAfter(["d", "2026-11-10"], false, "2026-11-17"), ["t", "2026-11-17"]);
});

test("P3 §3.1 虛擬島心 7 格：每關至少 1 格、同回合不重題、燈形照原格；三本真題本各島各跑 200 次", { skip: !has }, () => {
  const idx = load("index.json");
  let nCore = 0;
  for (const b of idx.books) {
    const bk = load(b.code + ".json"), slotsOf = (c) => b.structure.islands.flatMap((i) => i.levels).find((l) => l.code === c).slots;
    for (const isl of b.structure.islands) {
      const core = islandCore(isl);
      if (!core.virtual) continue;
      nCore++;
      for (let n = 0; n < 200; n++) {
        const plan = planCore(bk.questions, core, slotsOf);
        assert.equal(plan.length, 7, `${core.key} 第 ${n} 次`);
        assert.deepEqual(plan.map((x) => x.slots[0]), [1, 2, 3, 4, 5, 6, 7]);
        const ids = plan.flatMap((x) => [x.q.id, x.alt && x.alt.id].filter(Boolean));
        assert.equal(new Set(ids).size, ids.length, `${core.key} 重題`);
        for (const lv of core.levels.slice(0, 7)) assert.ok(plan.some((x) => x.q.level === lv), `${core.key} 少了 ${lv}`);
        for (const x of plan) {
          assert.ok(core.levels.includes(x.q.level));
          assert.equal(x.kind, slotsOf(x.q.level)[x.q.slot - 1]);
          assert.ok(!(Number(x.q.span) > 1), "配合題不進島心");
          if (x.alt) assert.equal(x.alt.slot, x.q.slot); // 再挑戰＝同一格的另一道變式
        }
        assert.ok(plan.some((x) => x.kind === "應用"), `${core.key} 沒有應用格`);
      }
    }
  }
  assert.ok(nCore >= 11, `虛擬島心 ${nCore} 座（數學、社會各島；題本長大只會變多）`);
});

// P3 §13.4：每格多題（塔題也是闖關題）
function many(n) {
  const qs = [];
  for (let s = 1; s <= 7; s++) for (let k = 0; k < (s === 2 ? n : 2); k++) qs.push({ id: `Q${s}-${k}`, level: "x-1-1", slot: s, span: 1, mother: k ? `Q${s}-0` : "" });
  // 配合格：第 4 格放 3 題配合（占 4 格的話另排一關測）
  return qs;
}
test("§13.4 一格 5 題：1,000 次每題都抽得到、再挑戰不重複、也每題都當過再挑戰", () => {
  const qs = many(5), seen = new Set(), alts = new Set();
  for (let k = 0; k < 1000; k++) {
    const it = planRound(qs, "x-1-1").find((x) => x.slots[0] === 2);
    assert.ok(it.alt && it.alt.id !== it.q.id);
    seen.add(it.q.id); alts.add(it.alt.id);
  }
  assert.equal(seen.size, 5); assert.equal(alts.size, 5);
});
test("§13.4 只有 2 題的格：亂數用量與結果和以前相同（固定亂數逐格對照）", () => {
  const qs = many(2), seq = [0.1, 0.9, 0.4, 0.6, 0.2, 0.8, 0.7];
  let i = 0; const r = () => seq[i++ % seq.length];
  const got = planRound(qs, "x-1-1", r).map((x) => [x.q.id, x.alt.id]);
  const want = seq.map((v, s) => { const j = Math.floor(v * 2); return [`Q${s + 1}-${j}`, `Q${s + 1}-${1 - j}`]; });
  assert.deepEqual(got, want);
  assert.equal(i, 7, "一格只用一次亂數");
});
test("§13.4 配合格多題：整格一起換（再挑戰是同格另一題配合）", () => {
  const qs = [0, 1, 2].map((k) => ({ id: `M${k}`, type: "配合", level: "y-1-1", slot: 1, span: 4, mother: k ? "M0" : "" }))
    .concat([5, 6, 7].flatMap((s) => [0, 1].map((k) => ({ id: `C${s}${k}`, level: "y-1-1", slot: s, span: 1, mother: k ? `C${s}0` : "" }))));
  const ids = new Set();
  for (let k = 0; k < 300; k++) {
    const it = planRound(qs, "y-1-1")[0];
    assert.deepEqual(it.slots, [1, 2, 3, 4]); assert.ok(it.alt.type === "配合" && it.alt.id !== it.q.id); ids.add(it.q.id);
  }
  assert.equal(ids.size, 3);
});
