/* ---------- 地圖開關：3D 地圖（map3d/）與平面地圖（map.js）二選一；側欄、闖關兩邊共用 ----------
   退路（P4 SPEC §6）：MAP3D_ON 改 false＝全班退平面地圖。
   記在載具：so-map＝"flat"（學生自己選的）。記在分頁：so-view＝重新載入後要回到的位置、so-lost＝上次顯示晶片被收回的時間。 */
const MAP3D_ON=true;
const SS={get(k){try{return JSON.parse(sessionStorage.getItem(k))}catch(e){return null}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{sessionStorage.removeItem(k)}catch(e){}}};
const MAP=(()=>{const q=new URLSearchParams(location.search),k=q.get('map'),load=$('#load');
  let state='',lost=''; /* state：''＝還沒開、going＝準備中、ok＝3D 好了、bad＝這台開不了 */
  const M={flat:k==='flat'||!MAP3D_ON||(k!=='3d'&&LS.get('so-map')==='flat'),season:SZK==='off'?'spring':SZK,time:/^(dusk|night)$/.test(q.get('time'))?q.get('time'):'day',get state(){return state},
    /* go() 換畫面時呼叫；keep＝鏡頭不動 */
    show(v,keep){if(M.flat)drawFlat();else if(!keep)MAP3D.camTo(v)},
    update(){if(state)MAP3D.update(R,findNext())},
    look(key,v){M[key]=v;key==='season'?MAP3D.setSeason(v):MAP3D.setTime(v)},
    /* 闖關、塔、排行榜開著或用平面地圖時，3D 完全不畫 */
    sync(){MAP3D.pause(M.flat||!$('#g8play').hidden||!$('#t4').hidden);if(lost)M.recover()},
    /* 重新載入，回來停在同一個位置 */
    reload(v){SS.set('so-view',v||view);location.reload()},
    async start(){if(!M.flat&&!MAP3D.supported()){state='bad';M.flat=true}
      if(M.flat){M.apply();return}
      if(state==='going')return;state='going';load.classList.remove('off');load.hidden=false;
      const t=(n,d)=>q.has(n)?Number(q.get(n)):d; /* 檢查用：?q=0 固定清晰度、?intro=0 不播開場 */
      const ok=await MAP3D.init({canvas:$('#gl'),pins:$('#pins'),regions:R,next:findNext(),season:M.season,time:M.time,tower:TWR.on(),q:t('q'),intro:t('intro')!==0,
        onGo:v=>go(v),onProgress:p=>{const i=load.querySelector('i');if(i)i.style.transform=`scaleX(${Math.max(.03,p).toFixed(3)})`},onSlow:M.slow,onLost:M.onLost});
      state=ok?'ok':'bad';if(ok){load.classList.add('off');setTimeout(()=>{load.hidden=true;M.update()},500)} /* 準備期間的進度變動已經即時套用，這次只是保險，等畫面出來再做 */
      else if(!M.flat){lost='';M.flat=true;M.apply();toast('這台載具開不了 3D 地圖，改用平面地圖，闖關照常。')}},
    apply(){$('#t1').classList.toggle('flat',M.flat);$('#stage').hidden=M.flat;$('#flat').hidden=!M.flat;if(M.flat)load.hidden=true;M.sync();
      if(M.flat){go(view,true);const f=$('#flat');f.scrollLeft=(f.scrollWidth-f.clientWidth)/2}
      else if(state==='ok'){dispatchEvent(new Event('resize'));go(view)}else M.start()},
    setFlat(on,save){if(!on&&(state==='bad'||!MAP3D_ON)){toast('這台載具開不了 3D 地圖。');return}
      M.flat=on;if(save)on?LS.set('so-map','flat'):LS.del('so-map');M.apply()},
    /* 清晰度降到最低還是很慢：問一次 */
    slow(){ask('地圖跑得有點慢，要改用平面地圖嗎？','改用平面地圖','繼續用 3D',()=>M.setFlat(true,true))},
    /* 顯示晶片被收回：正在作答就等答完；5 分鐘內第二次就改平面地圖 */
    onLost(){if(state!=='ok')return;const t=Date.now(),p=Number(SS.get('so-lost'))||0;SS.set('so-lost',t);lost=t-p<3e5?'flat':'reload';M.recover()},
    recover(){if(!lost||!$('#g8play').hidden||$('#dlg'))return;const w=lost;lost='';if(w==='reload'){M.reload();return}state='bad';if(!M.flat){M.flat=true;M.apply();toast('3D 地圖一直中斷，先改用平面地圖，闖關照常。')}}};
  new MutationObserver(()=>M.sync()).observe($('#g8play'),{attributes:true,attributeFilter:['hidden']});
  return M})();

/* ---------- 開機：題本目錄＋行事曆 → 先畫地圖；登入、各本題目同時在背後載，到了再補上（P4 SPEC §5） ---------- */
let BOOTED=false;
/* 重新載入前停在哪裡；題本換了就可能沒有那座島，逐層檢查 */
function backView(){const v=SS.get('so-view');SS.del('so-view');if(!v||typeof v!=='object')return{k:'world'};if(v.k==='castle'||(v.k==='tower'&&TWR.on()))return{k:v.k};
  const r=R.find(x=>x.id===v.r),u=r&&r.units[v.u];if(!r)return{k:'world'};if(!u)return{k:'region',r:r.id};return v.k==='level'&&v.l in u.keys?{k:'level',r:r.id,u:v.u,l:v.l}:{k:'island',r:r.id,u:v.u}}
async function boot(){const msg=$('#loading');G8.setLabel();addEventListener('pointerdown',()=>{if(G8.snd)G8.unlock()},{once:true});drawSegs();
  try{const exams=loadExams(),me=API.init();
    /* 行事曆影響考試狀態與「接著玩」，最多等 1.2 秒，晚到再補 */
    let late=true;await Promise.all([loadIndex(),Promise.race([exams.then(()=>{late=false}),sleep(1200)])]);
    R=buildRegions();
    if(!R.length){msg.textContent='目前還沒有開放的題本，請等老師準備好。';return}
    applyProgress(R,APP.save);BOOTED=true;go(backView());await sleep(0); /* 先讓按鈕畫出來，再做重的 */
    if(late)exams.then(()=>{applyExams(R);applyProgress(R,APP.save);MAP.update();refresh()});
    /* 登入狀態與存檔 → 補上進度 → 向伺服器拉最新的 */
    me.then(()=>{APP.restore();APP.ready=true;APP.afterPlay();acctUI();API.start()});
    /* 用得到的那幾本題目；一本讀不到只影響那一科 */
    for(const c of new Set(R.map(r=>r.book)))loadBook(c).catch(e=>console.warn(e)).then(refreshSoon);
    await MAP.start()}
  catch(e){console.error(e);$('#load').hidden=false;$('#load').className='plain';msg.innerHTML='題本讀不到，請檢查網路後<button class="btn" onclick="location.reload()">重新整理</button>'}}
boot();
