# 重拍開場圖（四季白天各一張 → assets/poster-*.webp）。3D 畫面有改時才需要：
#   先用 python3 build.py --out preview/dbg/index.html --debug 建檢查版，照 CLAUDE.md「預覽」起本機伺服器，再跑
#   python3 tools/poster.py http://127.0.0.1:埠號/study-orbit/preview/dbg/index.html
#   鏡頭＝開場第一格（map3d/view.js start() 的 intro 起點），3D 好了才能無縫疊上去。
import asyncio, io, os, sys
from playwright.async_api import async_playwright
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
os.makedirs(D, exist_ok=True)
FZ = """()=>{const{W3,CAM}=__m;W3.life&&0;W3.ox=W3.oy=W3.oxT=W3.oyT=0;const d=W3.draw;W3.draw=()=>{Object.assign(CAM,{az:-.12,el:.105,r:40,tx:-2,ty:4.4,tz:2,goal:null});W3.ox=W3.oy=0;W3.shDirty=true;d(0)};
document.querySelectorAll('#top,#dock,#go,#pins,#load,#toast').forEach(e=>e.style.visibility='hidden')}"""
async def one(br, s):
    pg = await br.new_page(viewport={'width': 1600, 'height': 900})
    await pg.goto(f'{sys.argv[1]}?q=0&intro=0&season={s}')
    await pg.wait_for_function("typeof MAP!=='undefined'&&MAP.state==='ok'", timeout=40000)
    await pg.evaluate(FZ); await pg.wait_for_timeout(700)
    f = os.path.join(D, f'poster-{s}.webp')
    Image.open(io.BytesIO(await pg.screenshot())).convert('RGB').resize((1200, 675), Image.LANCZOS).save(f, quality=52, method=6)
    print(s, os.path.getsize(f)); await pg.close()
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
        for s in ['spring', 'summer', 'autumn', 'winter']: await one(br, s)
        await br.close()
asyncio.run(main())
