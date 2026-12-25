# 自學星圖前台建置：src/ → 單一 HTML（題本檔另外從班網讀；開場圖在 assets/）
# 用法：python3 build.py             → 施工中：只寫預覽頁 preview/map15/index.html，正式頁 index.html 不動
#       python3 build.py --release   → 寫正式頁 index.html（P4 第④步，老師說可以才用）
#       python3 build.py --out 路徑 [--debug]   （--debug＝把地圖內部變數露出來給檢查腳本用，不可部署）
#       會先把班網的 rules.mjs 正本複製到 src/rules.mjs
# 規則：rules.mjs 只改班網的正本（class-website/scripts/classos/study-orbit/rules.mjs），這裡的複本勿手改（P2 SPEC §8）
import argparse, gzip, os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(here, 'src')
RULES = os.path.normpath(os.path.join(here, '..', 'class-website', 'scripts', 'classos', 'study-orbit', 'rules.mjs'))
HEAD = '// ⚠️ 自動複製，勿手改。正本：class-website/scripts/classos/study-orbit/rules.mjs（改正本後跑 study-orbit/build.py）\n'
WIP = True  # P4 施工中：沒加 --release 就不寫正式頁；第④步換正式頁後改成 False
ap = argparse.ArgumentParser()
ap.add_argument('--out'); ap.add_argument('--release', action='store_true'); ap.add_argument('--debug', action='store_true')
A = ap.parse_args()
FORMAL = os.path.join(here, 'index.html')
out = os.path.abspath(A.out) if A.out else FORMAL if (A.release or not WIP) else os.path.join(here, 'preview', 'map15', 'index.html')
if os.path.realpath(out) == os.path.realpath(FORMAL) and WIP and not A.release:
    sys.exit('✗ P4 施工中：正式頁要加 --release 才會寫')
assert not (A.debug and out == FORMAL), '檢查用的版本不可寫成正式頁'
# 頁面放在幾層底下，讀題本、插圖、開場圖就往上退幾層
rel = os.path.relpath(os.path.dirname(out), here)
UP = '' if rel == '.' else '../' * len(rel.split(os.sep)) if not rel.startswith('..') else ''

def read(n): return open(os.path.join(SRC, n), encoding='utf-8').read()

# 1. 複製 rules.mjs 正本（內容沒變就不寫）
if os.path.exists(RULES):
    body = HEAD + open(RULES, encoding='utf-8').read()
    if read('rules.mjs') != body:
        open(os.path.join(SRC, 'rules.mjs'), 'w', encoding='utf-8').write(body)
else:
    print('⚠️ 找不到班網的 rules.mjs 正本，沿用 src/rules.mjs 現有複本', file=sys.stderr)

# 2. ES 模組 → 包成 IIFE，只露出 export 的名字（內部名稱不外洩、不和地圖程式撞名）
def module(name):
    s = read(name)
    names = re.findall(r'^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)', s, re.M)
    assert names, name
    s = re.sub(r'^export\s+', '', s, flags=re.M)
    assert 'import ' not in s, f'{name} 不能有 import'
    return names, f'const {{{",".join(names)}}}=(()=>{{\n{s}\nreturn{{{",".join(names)}}}}})();'

# 3. 3D 地圖：map3d/ 六支依序接起來，塞進 mod.js 的外殼，只露出 MAP3D（P4 SPEC §2）
MAP3D = ['geo.js', 'props.js', 'world.js', 'life.js', 'render.js', 'view.js']
DEBUG = 'globalThis.__m={W3,CAM,PINS,ISL,ACT,DYN,INST,R_,HOLD,camTo,layoutPins,view:()=>vw};'
def map3d(outer):
    body = '\n'.join(read('map3d/' + n) for n in MAP3D)
    code = re.sub(r'/\*.*?\*/|//[^\n]*', '', body, flags=re.S)
    for w in ['DATA', 'APP', 'localStorage', 'sessionStorage', 'fetch']:
        assert not re.search(r'(?<![\w.$])%s(?![\w$])' % w, code), f'map3d 不可直接用 {w}，資料一律由參數傳進來'
    hit = {x for x in outer if re.search(r'^(?:function|class|const|let|var)\s+%s\b' % re.escape(x), body, re.M)}
    assert not hit, f'map3d 和外層撞名：{hit}'
    shell = read('map3d/mod.js'); assert shell.count('/*BODY*/') == 1
    s = shell.replace('/*BODY*/', body); assert s.count('/*DEBUG*/') == 1
    return s.replace('/*DEBUG*/', DEBUG if A.debug else '')

parts, exported = [], []
for n in ['rules.mjs', 'play.mjs', 'sync.mjs', 'chart.mjs']:
    names, code = module(n)
    exported += names
    parts.append(f'/* ===== {n} ===== */\n' + code)
plain = ['data.js', 'map.js', 'game.js', 'app.js', 'api.js', 'tower.js', 'music.js', 'boot.js']
outer = set(exported) | {'G8', 'MUS', 'TW'}
for n in plain:
    s = read(n)
    for x in exported + ['MAP3D']:   # 撞名檢查：一般腳本不可再宣告同名的頂層函式或變數
        assert not re.search(r'^(?:function|const|let|var)\s+%s\b' % re.escape(x), s, re.M), f'{n} 和模組撞名：{x}'
    if n not in ('game.js', 'music.js'):   # 這兩支整包在自己的函式裡，行首的宣告不是全站名稱
        outer |= set(re.findall(r'^(?:async\s+)?(?:function|const|let|var)\s+([A-Za-z_$][\w$]*)', s.split('const TW=(')[0], re.M))
    parts.append(f'/* ===== {n} ===== */\n' + s)
parts.insert(4, map3d(outer))

shell = read('shell.html')
css = read('style.css') + '\n' + read('map.css')
assert shell.count('/*CSS*/') == 1 and shell.count('/*JS*/') == 1
js = '\n'.join(parts)
assert '</script' not in js.replace('<\\/script', ''), '程式裡不能出現 </script>'
html = shell.replace('/*CSS*/', css).replace('/*JS*/', js).replace('/*UP*/', UP)
ids = re.findall(r'id="([^"$]+)"', shell)  # 只查靜態骨架；程式裡的樣板同時只會畫一份
dup = sorted(set(i for i in ids if ids.count(i) > 1))
assert not dup, dup
assert re.search(r'<meta name="robots" content="noindex', html)
assert not re.search(r'(?:src|href)="https?:|url\(["\']?https?:|@import', html), '不可有外部字型、圖片或函式庫'
z = len(gzip.compress(html.encode(), 6))
assert z <= 150 * 1024, f'壓縮後 {z} 位元組，超過 150KB'
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(html)
print('ok', out, len(html.encode()), 'bytes，壓縮後', z, '；往上退', UP or '0 層')
