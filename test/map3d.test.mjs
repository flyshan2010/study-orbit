// P4 真實景 3D 地圖（SPEC §8 第 1 項）：進度接線、位置與進度脫鉤、科目與島數保底、邊界規則
// 題本結構讀班網 data/study-orbit/index.json（公開、無學生資料）；讀不到就用同樣形狀的假結構。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import * as R0 from "../src/rules.mjs";
import { nextLevelKey } from "../src/sync.mjs";

const rules = { ...R0, nextLevelKey };

const here = path.dirname(fileURLToPath(import.meta.url));
const src = (f) => fs.readFileSync(path.join(here, "../src", f), "utf8");
const IDX = path.join(here, "../../class-website/data/study-orbit/index.json");
const fakeIsl = (n, m) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: "單元" + (i + 1), levels: Array.from({ length: m }, (_, k) => ({ code: `z-${i + 1}-${k + 1}`, name: "關" + (k + 1), exam: "期中" })) }));
const books = fs.existsSync(IDX) ? JSON.parse(fs.readFileSync(IDX, "utf8")).books
  : [["國語", 12, 5], ["數學", 10, 3], ["社會", 4, 3], ["校本", 1, 5]].map(([subject, n, m]) => ({ code: "z", subject, title: subject, structure: { islands: fakeIsl(n, m) } }));

/* data.js 是瀏覽器腳本：給它需要的規則函式後取出要測的幾支 */
const D = new Function(...Object.keys(rules), "location", "localStorage", "fetch",
  src("data.js") + ";return{DATA,THEME,SUBJ_ORDER,buildRegions,applyProgress,applyExams,setExams,examState,examTx,EXAM,nextOfBook,nextRegion}")(...Object.values(rules), { search: "" }, { getItem: () => null }, () => { throw new Error("不可連網"); });
const regionsOf = (bs, save = {}) => { D.DATA.index = { books: bs }; const R = D.buildRegions(); D.applyProgress(R, save); return R; };
/* 進度：fn(關序, 島序, 單元) → 星數 */
const saveOf = (R, fn) => Object.fromEntries(R.map((r) => [r.book, { lv: Object.fromEntries(r.units.flatMap((u, i) => u.keys.map((k, l) => [k, [fn(l, i, u, r), fn(l, i, u, r) === 3 ? 1 : 0, 1]]).filter((x) => x[1][0]))) }]));
/* 組出場景（不含 WebGL）：跟 build.py 接的順序一樣 */
const scene = (R, next) => new Function("IN", "W3", ["geo", "props", "world", "life"].map((f) => src(`map3d/${f}.js`)).join("\n")
  + ";return{INST,ISL,PATHS,ACT,R_,CASTLE,DYN,dress,takeProgress,setNext,shoreR,lampsNow,nextOf,next:()=>NEXT,lifeStep}")({ regions: R, next }, { guide: null });
const nextIn = (R) => { const r = D.nextRegion(R); return r ? { r: r.id, ...r.next } : null; };
/* 所有零件的位置（隨進度變的大小、顏色不算） */
const places = (s) => { const dyn = new Set(s.DYN.map((d) => d.key + d.i));
  return createHash("md5").update(JSON.stringify([Object.keys(s.INST).sort().map((k) => [k, s.INST[k].map((q, i) => (dyn.has(k + i) ? [q[0], q[1], q[2], q[3], q[7]] : q))]), s.PATHS, s.ACT.map((a) => [a.k, a.mode, a.x, a.z, a.rot, a.seed])])).digest("hex"); };

test("真題本排得出來：每一科都有位置、每一關都有石台", () => {
  const R = regionsOf(books), s = scene(R, nextIn(R));
  assert.equal(s.R_.length, R.length);
  s.R_.forEach((r, i) => r.units.forEach((u, k) => assert.equal(u.I.pads.length, R[i].units[k].total, r.subj + k)));
});

test("跳著過關：只過第 3 關 → 只有第 3 關的石台亮", () => {
  const R = regionsOf(books); D.applyProgress(R, saveOf(R, (l) => (l === 2 ? 2 : 0)));
  const s = scene(R, nextIn(R)); s.DYN.forEach(s.dress);
  const pads = s.DYN.filter((d) => d.kind === "pad"); assert.ok(pads.length > 80);
  s.R_.forEach((r, i) => r.units.forEach((u, k) => assert.deepEqual(u.on, R[i].units[k].keys.map((_, l) => l === 2 && R[i].units[k].keys.length > 2))));
  const look = (d) => JSON.stringify(Array.from(s.INST[d.key][d.i] || d.row).slice(8)), on = new Set(), off = new Set();
  pads.forEach((d) => (d.u.on[d.l] ? on : off).add(look(d)));
  assert.ok(on.size && off.size); for (const x of on) assert.ok(!off.has(x), "過關與沒過關的石台長得一樣");
});

test("進度全空與全滿：所有零件、小徑、居民的位置完全相同；更新後的樣子＝直接用新進度排", () => {
  const A = regionsOf(books), B = regionsOf(books); D.applyProgress(B, saveOf(B, () => 3));
  const a = scene(A, nextIn(A)), b = scene(B, nextIn(B));
  assert.equal(places(a), places(b));
  a.takeProgress(B); a.setNext(nextIn(B)); a.DYN.forEach(a.dress); b.DYN.forEach(b.dress);
  assert.ok(a.DYN.every((d, i) => d.key === b.DYN[i].key && String(d.row) === String(b.DYN[i].row)), "更新後的零件外觀和直接排的不同");
  assert.equal(nextIn(B), null); assert.equal(a.next(), null, "全部過關時貓頭鷹要收起來");
});

test("下一關：全站同一支；貓頭鷹不站到還沒開放的島心", () => {
  const R = regionsOf(books); let s = scene(R, nextIn(R)); assert.equal(s.next().l, 0);
  for (const f of [(l, i, u) => (l === u.core ? 0 : 1), (l) => (l === 1 ? 1 : 0), () => 0]) {
    D.applyProgress(R, saveOf(R, f)); s = scene(R, nextIn(R));
    R.forEach((r, i) => { if (!r.next) return; const u = r.units[r.next.u], p = s.nextOf(s.R_[i]);
      assert.ok(!u.on[r.next.l]); if (r.next.l === u.core) assert.ok(u.open); assert.equal(p.l, r.next.l); assert.equal(p.ui, r.next.u); });
  }
  assert.match(src("app.js"), /function findNext\(\)\{const r=nextRegion\(R\)/); assert.match(src("app.js"), /isNext:!!r&&nextOfBook\(r,m\.lv\)\.k===LV\.key/);
  assert.equal((src("app.js") + src("boot.js") + src("map3d/view.js") + src("map3d/world.js")).match(/nextLevelKey\(/g), null, "下一關只在 data.js nextOfBook 算");
});

test("四科輪流拿掉一科：照樣排得出來、居民走得動", () => {
  for (const b of books) { const R = regionsOf(books.filter((x) => x !== b)), s = scene(R, nextIn(R)); assert.equal(s.R_.length, R.length); for (let i = 0; i < 20; i++) s.lifeStep(0.1, i * 0.1, 0); assert.ok(s.ACT.every((a) => Number.isFinite(a.x + a.z))); }
});

test("每科 1–14 島、每島 2–8 關：島不相疊、不壓皇城、石台不相撞", () => {
  const head = src("map3d/world.js").split("/* ---- 地形高度 ---- */")[0], run = new Function("IN", ["geo", "props"].map((f) => src(`map3d/${f}.js`)).join("\n") + head + ";return{ISL,CASTLE,shoreR}");
  const mk = (subject, n, m) => ({ code: "z", subject, title: subject, structure: { islands: fakeIsl(n, m) } });
  const gap = (o, A, B) => { const a = Math.atan2(B.z - A.z, B.x - A.x); return Math.hypot(A.x - B.x, A.z - B.z) - o.shoreR(A, a) - o.shoreR(B, a + Math.PI); };
  for (const b of books) for (let n = 1; n <= 14; n++) for (let m = 2; m <= 8; m++) {
    const o = run({ regions: regionsOf(books.map((x) => (x === b ? mk(b.subject, n, m) : x))) }), U = o.ISL.filter((I) => I.kind === "unit" || I === o.CASTLE);
    U.forEach((A, i) => U.slice(i + 1).forEach((B) => assert.ok(gap(o, A, B) > -0.45, `${b.subject} ${n} 島 ${m} 關：兩島相疊 ${gap(o, A, B).toFixed(2)}`))); // 範本 14 現況最近的兩島沙灘就碰到 -0.41
    for (const I of U) if (I.pads) I.pads.forEach((p, i) => I.pads.slice(i + 1).forEach((q) => assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 0.82 * I.pk, `${b.subject} ${n} 島 ${m} 關：石台相撞`)));
  }
});

test("出現地圖上沒有位置的科目（自然、英語）：快速前往列一定有它，不會整科消失", () => {
  const R = regionsOf([...books, { code: "n-x-4a", subject: "自然", title: "四上自然", structure: { islands: fakeIsl(4, 3) } }]);
  assert.ok(R.some((r) => r.subj === "自然"));
  const dock = new Function(src("app.js").match(/function dockItems\([\s\S]*?\n(?=function drawNav)/)[0] + ";return dockItems")();
  assert.deepEqual(dock(R, { p: 1, n: 4 }).map((d) => d.t), ["全島", "皇城", ...R.map((r) => r.subj), "百鍊之塔"]);
  assert.deepEqual(dock(R, null).map((d) => d.k), ["world", "castle", ...R.map((r) => r.id)], "塔關閉時不顯示");
  const s = scene(R, nextIn(R)); assert.equal(s.R_.length, books.length);
});

test("⚠️ 線上題本的科目在 3D 地圖都有島（亮紅字＝有新科目上線，要在 map3d/world.js 的 REG 補島）", () => {
  const reg = new Set([...src("map3d/world.js").matchAll(/^ '([^']+)':\{id:'\w+',zone:/gm)].map((m) => m[1]));
  assert.deepEqual([...new Set(books.map((b) => b.subject))].filter((s) => !reg.has(s)), []);
});

test("地圖程式的區碼、區名和 data.js 一致", () => {
  for (const m of src("map3d/world.js").matchAll(/^ '([^']+)':\{id:'(\w+)',zone:'([^']+)'/gm)) { assert.equal(D.THEME[m[1]].id, m[2]); assert.equal(D.THEME[m[1]].zone, m[3]); assert.ok(m.input.slice(m.index, m.input.indexOf("\n", m.index)).includes(`ui:'${D.THEME[m[1]].ui}'`), m[1] + " 科別色"); }
});

test("開場圖依月份挑選，和 season() 一整年都相同；四張圖都在", () => {
  const code = src("shell.html").match(/<script>\/\* 開場圖[\s\S]*?\*\/([\s\S]*?)<\/script>/)[1];
  const got = new Set();
  for (let m = 1; m <= 12; m++) for (const d of ["01", "28"]) {
    const ymd = `2027-${String(m).padStart(2, "0")}-${d}`, l = { style: {}, className: "" }, T = Date.parse(ymd + "T00:30:00+08:00");
    class FD extends Date { constructor(...a) { a.length ? super(...a) : super(T); } static now() { return T; } }
    new Function("Date", "location", "document", "localStorage", "matchMedia", "URLSearchParams", "window", "fetch", code)(FD, { search: "" }, { getElementById: () => l }, { getItem: () => null }, () => ({ matches: false }), URLSearchParams, {}, (u) => { got.add(u); return Promise.resolve(null); });
    const s = l.style.backgroundImage.match(/poster-(\w+)\.webp/)[1];
    assert.equal(s, rules.season(ymd), ymd); assert.ok(fs.existsSync(path.join(here, `../assets/poster-${s}.webp`)));
  }
  /* 頁首先抓的網址要和 data.js 的 DATA_BASE 一字不差，不然會抓兩次 */
  const base = src("data.js").match(/return UP\+'(\.\.\/class-website[^']+)'/)[1];
  assert.deepEqual([...got].sort(), ["index.json", "../calendar.json", "../site-config.json"].map((n) => "/*UP*/" + base + n).sort());
});

test("邊界：map3d 不讀 DATA／APP／本機儲存、不連網；全站沒有外部字型與函式庫", () => {
  for (const f of ["geo", "props", "world", "life", "render", "view"]) { const c = src(`map3d/${f}.js`).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
    for (const w of ["DATA", "APP", "localStorage", "sessionStorage", "fetch", "XMLHttpRequest"]) assert.ok(!new RegExp(`(?<![\\w.$])${w}(?![\\w$])`).test(c), `${f}.js 用到 ${w}`); }
  assert.ok(!/@import|url\(["']?https?:|@font-face/.test(src("style.css") + src("map.css")));
  for (const l of src("map.css").replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|\})\s*([^{}@]+)\{/g)) for (const s of l[1].split(",")) assert.match(s.trim(), /^(#t1|#t4|\.hit|\.lbl|\.sub|from|to)/, "地圖樣式要收在 #t1 底下：" + s);
});

/* ---------- 考試狀態：這次要考／考過了／還沒要考／不考試 ---------- */
const CAL = [["期中考", "2026-11-05", "2026-11-06"], ["期末考", "2027-01-12", "2027-01-13"], ["期中考", "2027-04-15", "2027-04-16"], ["期末考", "2027-06-22", "2027-06-23"]].map(([title, date, endDate]) => ({ type: "考試", title, date, endDate }))
  .concat([{ type: "考試", title: "發平考數（6-7）", date: "2026-12-31", endDate: "" }, { type: "活動", title: "期末考週提醒", date: "2026-12-20", endDate: "" }]);
test("考試狀態：依行事曆與學期判斷，考試當天還算「這次要考」", () => {
  D.DATA.exams = {}; D.setExams(CAL); const f = D.examState;
  for (const [sem, ex, day, want] of [
    ["4上", "期中", "2026-10-01", "now"], ["4上", "期末", "2026-10-01", "later"], ["4上", "期中", "2026-11-06", "now"], ["4上", "期中", "2026-11-07", "done"],
    ["4上", "期末", "2026-12-25", "now"], ["4上", "期末", "2027-01-13", "now"], ["4上", "期末", "2027-01-14", "done"],
    ["4下", "期中", "2026-12-25", "later"], ["4下", "期中", "2027-02-20", "now"], ["4下", "期末", "2027-02-20", "later"], ["4下", "期末", "2027-05-01", "now"],
    ["4上", "四上", "2026-12-25", "none"], ["4上", "", "2026-12-25", ""]]) assert.equal(f(sem, ex, day), want, [sem, ex, day].join());
  assert.equal(D.examTx("4上", "期末"), "期末考 1/12～1/13");
});
test("行事曆讀不到：期中期末都不標（不猜），校本仍標不考試；晚到再補", () => {
  D.DATA.exams = {}; assert.equal(D.examState("4上", "期末"), ""); assert.equal(D.examState("4上", "四上"), "none");
  const u = { sem: "4上", exam: ["期中", ""], core: 1, virt: true }; D.applyExams([{ units: [u] }]); assert.deepEqual([u.xs, u.xt], ["", ""]);
  D.setExams([{ type: "考試", title: "期中考", date: "2020-11-05", endDate: "2020-11-06" }]); D.applyExams([{ units: [u] }]); assert.deepEqual([u.xs, u.xt], ["done", "考過了"]);
});
test("考試狀態不只靠顏色：四種都有圖示與文字，三個底色彼此不同", () => {
  for (const k of ["now", "done", "later", "none"]) assert.ok(D.EXAM[k][0] && D.EXAM[k][1]);
  const c = [...src("map.css").matchAll(/#t1 \.x-(\w+)\{--xb:(#\w+)/g)].map((m) => m[2]); assert.equal(c.length, 4); assert.equal(new Set(c).size, 4);
});
test("手機深色模式：頁面宣告只用淺色，瀏覽器不自動改色", () => {
  assert.match(src("shell.html"), /<meta name="color-scheme" content="only light">/); assert.match(src("style.css"), /:root\{color-scheme:only light\}/);
});

/* ---------- 「接著玩」「今日任務・前進」先帶去這次要考的島 ---------- */
{
  /* 仿四上題本：國語兩課期中、兩課期末（第 5 關＝島心），數學期中期末各一單元，校本不考 */
  const isl = (id, n, exam, last) => ({ id: String(id), name: "單元" + id, levels: Array.from({ length: n }, (_, k) => ({ code: `z-${id}-${k + 1}`, name: k + 1 === n && last ? "課・評量複習" : "課・關" + (k + 1), exam })) });
  const BK = [["國語", [isl(1, 5, "期中", 1), isl(2, 5, "期中", 1), isl(3, 5, "期末", 1), isl(4, 5, "期末", 1)]], ["數學", [isl(1, 3, "期中"), isl(2, 3, "期末")]], ["校本", [isl(1, 5, "四上")]]]
    .map(([subject, islands], i) => ({ code: "b" + i, subject, semester: "4上", title: subject, structure: { islands: islands.map((x) => ({ ...x, levels: x.levels.map((l) => ({ ...l, code: l.code.replace("z-", `b${i}-`) })) })) } }));
  const at = (day, cal, pass) => { /* pass(科, 單元序, 考試狀態) → 這座島全過 */
    const Real = Date, t = Real.parse(day + "T04:00:00Z"); globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } };
    try { D.DATA.exams = {}; D.setExams(cal); D.DATA.index = { books: BK }; const R = D.buildRegions(), save = {};
      R.forEach((r) => { save[r.book] = { lv: {} }; r.units.forEach((u, i) => pass(r.subj, i, u.xs) && u.keys.forEach((k) => { save[r.book].lv[k] = [3, 1, 1]; })); });
      D.applyProgress(R, save); const r = D.nextRegion(R); return { R, save, to: r && [r.subj, r.next.u, r.next.l].join() };
    } finally { globalThis.Date = Real; } };
  test("接著玩：期末前先去期末範圍第一個還沒過的關，每一科的貓頭鷹也一樣", () => {
    const { R, to } = at("2026-12-25", CAL, () => false); assert.equal(to, "國語,2,0");
    assert.deepEqual(R.map((r) => [r.subj, r.next.u, r.next.now].join()), ["國語,2,true", "數學,1,true", "校本,0,false"]);
    assert.equal(at("2026-10-10", CAL, () => false).to, "國語,0,0"); // 期中前＝從第一課
    assert.equal(at("2027-01-13", CAL, () => false).to, "國語,2,0"); // 考試最後一天仍算
  });
  test("接著玩：一科的範圍過完換下一科；全部範圍都過了才照課次順序", () => {
    assert.equal(at("2026-12-25", CAL, (s, i, x) => s === "國語" && x === "now").to, "數學,1,0");
    assert.equal(at("2026-12-25", CAL, (s, i, x) => x === "now").to, "國語,0,0");
    assert.equal(at("2026-12-25", CAL, () => true).to, null);
  });
  test("接著玩：1/14 起、行事曆讀不到，都照課次順序", () => {
    assert.equal(at("2027-01-14", CAL, () => false).to, "國語,0,0");
    assert.equal(at("2026-12-25", [], () => false).to, "國語,0,0");
    assert.equal(at("2026-12-25", [], (s, i) => s === "國語" && i === 0).to, "國語,1,0");
  });
  test("接著玩：範圍內的島心還沒開放就跳過，開放後才帶去", () => {
    const { R } = at("2026-12-25", CAL, () => false), zh = R[0], u = zh.units[2], lv = {};
    const D2 = Date.now; Date.now = () => Date.parse("2026-12-25T04:00:00Z");
    try { u.keys.forEach((k, i) => { if (i !== 1 && i !== u.core) lv[k] = [1, 0, 1]; }); assert.equal(D.nextOfBook(zh, lv).k, u.keys[1]);
      lv[u.keys[1]] = [1, 0, 1]; assert.equal(D.nextOfBook(zh, lv).k, u.keys[u.core]); } finally { Date.now = D2; }
  });
}
