/* ---------- 資料：讀班網的題本檔（公開、無學生資料），排成地圖用的 R ----------
   題本檔由班網同步產生（P2 SPEC §3）：data/study-orbit/index.json＋<題本代碼>.json。
   GitHub Pages 上兩站同網域：本站 /study-orbit/、班網 /class-website/，所以用相對路徑。 */
/* 這一頁放在幾層底下（正式頁＝空字串、預覽頁＝../../），build.py 填 */
const UP='/*UP*/';
const DATA_BASE=(()=>{try{const d=new URLSearchParams(location.search).get('data');
  /* 只接受同網域的相對路徑（預覽用），避免被帶去讀別人的檔案 */
  if(d&&/^\.{1,2}\/[\w\-./]*\/$/.test(d)&&!d.includes('//'))return d}catch(e){}
  return UP+'../class-website/data/study-orbit/'})();
/* 看圖題的圖：公開教材庫 lessons/study-orbit/<題本代碼>/<檔名>（題目只存檔名；預覽可用 ?img=./相對路徑/ 改讀本機） */
const IMG_BASE=(()=>{try{const d=new URLSearchParams(location.search).get('img');
  if(d&&/^\.{1,2}\/[\w\-./]*\/$/.test(d)&&!d.includes('//'))return d}catch(e){}
  return UP+'../lessons/study-orbit/'})();

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* 六區風景（範本 10 定案；FQ 線 2026-12-20 加第 6 區「校本」）：區＝科目；小島地標依序輪用 lm，ui＝和紙版面上的科別色。
   平面地圖的角度＝六區平均（每區 60 度，國語在正上方、順時針）；3D 地圖的位置與造型在 map3d/world.js 的 REG */
const THEME={
 '國語':{id:'zh',ui:'#3f7d55',zone:'墨竹書鄉',style:'竹林、遠山、書院亭——水墨山水',ang:-90,c:{land:'#b7d3bb',edge:'#7fa58b',t1:'#3f7d5a',t2:'#67a47c',m1:'#7f93a8'},gl:['bamboo','bamboo','inkmt','pine','pav'],lm:['book','pav','brush','inkmt']},
 '數學':{id:'ma',ui:'#6d58c2',zone:'晶礦機關城',style:'水晶、方塊、齒輪——幾何與機關',ang:-30,c:{land:'#bdb7ee',edge:'#857dcc',t1:'#5a4fb8',t2:'#8f86e6',m1:'#6e68b0'},gl:['crystal','crystal','cube','gear','pine'],lm:['tower','cube','protr','pie','sign','gear','tri','gear','drop','bars']},
 '社會':{id:'so',ui:'#985910',zone:'家鄉聚落',style:'屋舍、田地、廟埕、牌樓——暖色鄉鎮',ang:30,c:{land:'#ecd09a',edge:'#b9975a',t1:'#b5683a',t2:'#9fbf6a',m1:'#a58a6a'},gl:['house','house','field','pine','temple'],lm:['inkmt','house','gate','lantern']},
 '自然':{id:'sc',ui:'#2f7d62',zone:'雨林觀測站',style:'闊葉林、火山、觀測鏡——生態探險',ang:90,c:{land:'#86cc93',edge:'#4f9460',t1:'#2f7d48',t2:'#58b06f',m1:'#6b7f6a'},gl:['broad','broad','flower','volcano','scope'],lm:['scope','volcano','broad','flower']},
 '英語':{id:'en',ui:'#2b7f97',zone:'熱氣球海港',style:'棕櫚、帆船、旗幟、熱氣球——環遊世界',ang:150,c:{land:'#f1dfa6',edge:'#c2a868',t1:'#2e9c93',t2:'#ff8f6b',m1:'#8fb7c9'},gl:['palm','palm','flag','balloon','house'],lm:['balloon','sail','flag']},
 '校本':{id:'xb',ui:'#b84c38',zone:'校園學苑',style:'紅磚校舍、鐘樓、榕樹、操場——校園風景',ang:210,c:{land:'#f3cbbb',edge:'#c48873',t1:'#b5483a',t2:'#4f9d7a',m1:'#9a8a9e'},gl:['banyan','banyan','school','flag','clock'],lm:['school','clock','banyan','book']},
};
const SUBJ_ORDER=['國語','數學','社會','自然','英語','校本'];

const DATA={index:null,books:{},bad:{},exams:{}};
/* 頁首已經先抓的（PRE）只用一次；沒抓到就照常再抓 */
async function getJSON(url){const P=window.PRE||{},p=P[url];delete P[url];const r=(p&&await p)||await fetch(url,{cache:'no-cache'});if(!r.ok)throw new Error(url+' '+r.status);return r.json()}
async function loadIndex(){DATA.index=await getJSON(DATA_BASE+'index.json');return DATA.index}
async function loadBook(code){if(!/^[a-z0-9-]+$/.test(code))throw new Error('題本代碼不對');
  if(DATA.books[code])return DATA.books[code];try{const b=await getJSON(DATA_BASE+code+'.json');delete DATA.bad[code];return DATA.books[code]=b}catch(e){DATA.bad[code]=true;throw e}}
/* 定期評量的日子：讀班網行事曆（type＝考試、標題含期中／期末），上下學期分開記，例：DATA.exams['上期中'] */
async function loadExams(){try{setExams(await getJSON(DATA_BASE+'../calendar.json'))}catch(e){}}
function setExams(cal){for(const e of cal){if(e.type!=='考試')continue;const k=/期中/.test(e.title)?'期中':/期末/.test(e.title)?'期末':null,m=+String(e.date).slice(5,7);
  if(k&&m)DATA.exams[(m>=8||m===1?'上':'下')+k]={s:e.date,e:e.endDate||e.date}}}
/* 考試狀態：now＝這次要考、done＝考過了、later＝還沒要考（前面還有別的評量）、none＝不考試（校本）。
   行事曆讀不到、或題本沒填，就回空字串：畫面不標，不可以猜 */
const EXAM={now:['🚩','這次要考'],done:['✓','考過了'],later:['⏳','還沒要考'],none:['🎈','不考試']};
const examAt=(sem,ex)=>DATA.exams[String(sem).slice(-1)+ex];
function examState(sem,ex,today=todayStr()){if(!ex)return'';if(!/^期[中末]$/.test(ex))return'none';const x=examAt(sem,ex);if(!x)return'';
  if(x.e<today)return'done';return Object.values(DATA.exams).some(y=>y.e>=today&&y.s<x.s)?'later':'now'}
/* 一座島的狀態：有一關這次要考就算這次要考；有一關不確定就不標 */
function setExam(u){const L=u.exam.filter((_,i)=>!(u.virt&&i===u.core)).map(e=>examState(u.sem,e)),k=L.includes('')?'':['now','later','done','none'].find(k=>L.includes(k))||'';
  u.xs=k;[u.xi,u.xt]=EXAM[k]||['','']}
const dayTx=d=>+d.slice(5,7)+'/'+ +d.slice(8,10);
/* 「期末考 1/12～1/13」 */
const examTx=(sem,ex)=>{const x=examAt(sem,ex);return x?ex+'考 '+dayTx(x.s)+(x.e>x.s?'～'+dayTx(x.e):''):''};
function todayStr(){return new Date(Date.now()+8*3600e3).toISOString().slice(0,10)}

/* 每科選哪一本：記在這台載具；沒選過就用最後一本（學期最新） */
function bookOf(subj){const bs=DATA.index.books.filter(b=>b.subject===subj);if(!bs.length)return null;
  let c=null;try{c=localStorage.getItem('so-book-'+subj)}catch(e){}
  return bs.find(b=>b.code===c)||bs[bs.length-1]}
function setBookOf(subj,code){try{localStorage.setItem('so-book-'+subj,code)}catch(e){}}
const shortKey=(book,code)=>code.slice(book.length+1); /* c-h-4a-1-1 → 1-1（存檔的鍵省略題本代碼） */

/* 單元／課次名稱：國語「第一課 美麗島」（課名取關卡名「・」前段），其他科「三、家鄉的傳統信仰與老街」 */
const zhNum=n=>{n=Number(n);const d='〇一二三四五六七八九';if(!(n>0&&n<100))return String(n);return n<10?d[n]:(n<20?'':d[Math.floor(n/10)])+'十'+(n%10?d[n%10]:'')};
function unitName(subj,isl){const id=isl.id,lv=(isl.levels||[])[0];
  if(subj==='國語'){const ln=lv&&String(lv.name).includes('・')?String(lv.name).split('・')[0]:isl.name;return '第'+zhNum(id)+'課 '+ln}
  return zhNum(id)+'、'+isl.name}

/* 短名（麵包屑、星座圖、手機名牌）：國語「第一課」、其他科「三單元」、校本用單元名 */
const shortName=(subj,un,n)=>{const h=un.split(/[ 、]/)[0];return subj==='國語'?h:subj==='校本'?n:h+'單元'};

/* 由題本結構排出 R（字串一律先跳脫，地圖用 innerHTML 畫）；進度另由 applyProgress 填（地圖物件要沿用，不能重建） */
function buildRegions(){
  return SUBJ_ORDER.map(subj=>{const T=THEME[subj],b=bookOf(subj);if(!b)return null;
    const islands=(b.structure&&b.structure.islands)||[];
    /* 國語：一座島＝一課，島名＝單元名；單元序號讀題本 islands[].unit，沒填就依島名出現順序推（SPEC §7 地圖命名規則） */
    const unames=[...new Set(islands.map(x=>x.name))],uno=isl=>subj==='國語'?(Number(isl.unit)||unames.indexOf(isl.name)+1):0;
    const units=islands.map((isl,i)=>{const real=isl.levels||[],no=uno(isl),ul=no?esc(zhNum(no)+'、'+isl.name):'';
      /* P3 §3.1 島心：國語＝第 5 關「評量複習」原地升格；數學社會＝虛擬島心 <島>-0（排在各關之後，從各關題池抽題） */
      const core=islandCore(isl),lvs=core.virtual&&real.length?[...real,{code:core.key,name:'島心試煉',exam:'',slots:[]}]:real,ci=lvs.findIndex(l=>l.code===core.key);
      const o={sem:b.semester,n:esc(isl.name),un:esc(unitName(subj,isl)),sn:esc(shortName(subj,unitName(subj,isl),isl.name)),uno:no,ul,u:ul||'第 '+esc(isl.id)+' 單元',lm:T.lm[i%T.lm.length],
        lv:lvs.map(l=>esc(l.name)),pin:lvs.map((l,k)=>k===ci?'島心試煉':esc(String(l.name).split('・').pop())),codes:lvs.map(l=>l.code),
        keys:lvs.map(l=>shortKey(b.code,l.code)),exam:lvs.map(l=>l.exam||''),slots:lvs.map(l=>l.slots||[]),
        core:ci,virt:core.virtual,coreLv:core.levels,isl:{id:isl.id,levels:real.map(l=>({code:shortKey(b.code,l.code),name:l.name}))},
        best:[],on:[],done:0,total:lvs.length,chest:false,open:false,left:0};setExam(o);return o});
    return{id:T.id,name:esc(subj),subj,zone:T.zone,style:T.style,ang:T.ang,c:T.c,ui:T.ui,gl:T.gl,per:1,
      book:b.code,bookTitle:esc(b.title),units,done:0,total:units.reduce((a,u)=>a+u.total,0)}}).filter(Boolean)}
/* 某一關的考試狀態；虛擬島心沒有自己的評量欄，看整座島 */
const levelExam=(u,i)=>u.virt&&i===u.core?u.xs:examState(u.sem,u.exam[i]);
/* 這一本的下一關（全站只有這一套：貓頭鷹、「接著玩」、今日任務「前進」都看它）；島心還沒開放就先跳過。
   先挑「這次要考」裡還沒過的；範圍內都過了、行事曆讀不到或沒有下一次考試，就照課次順序（老師 12/25 同意） */
function nextOfBook(r,lv){const all=[],now=[];r.units.forEach(u=>u.keys.forEach((k,i)=>{if(i===u.core&&!coreOpen(u.isl,lv))return;all.push(k);if(levelExam(u,i)==='now')now.push(k)}));
  const k=nextLevelKey(now,lv);return k?{k,now:true}:{k:nextLevelKey(all,lv),now:false}}
/* 全站的下一關在哪一科：先找還有「這次要考」沒過的科，都沒有才照科目順序 */
const nextRegion=R=>R.find(r=>r.next&&r.next.now)||R.find(r=>r.next)||null;
/* save＝{題本代碼: decodeSave() 的形狀} */
function applyProgress(R,save){R.forEach(r=>{const m=save[r.book]||{lv:{}};
  r.units.forEach(u=>{u.best=u.keys.map(k=>(m.lv[k]||[0])[0]);u.on=u.best.map(s=>s>=1);
    u.done=u.on.filter(Boolean).length;u.chest=chestOpen(u.isl,m.lv);u.open=coreOpen(u.isl,m.lv);u.left=coreLeft(u.isl,m.lv)});
  r.done=r.units.reduce((a,u)=>a+u.done,0);
  r.next=null;const{k,now}=nextOfBook(r,m.lv);
  if(k)for(let u=0;u<r.units.length;u++){const l=r.units[u].keys.indexOf(k);if(l>=0){r.next={u,l,now};break}}})}
/* 行事曆比地圖晚到時補上考試狀態 */
function applyExams(R){R.forEach(r=>r.units.forEach(setExam))}
