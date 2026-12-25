/* ===== 鏡頭、名牌、手勢、每幀迴圈（側欄、快速前往列、按鈕都在外面的 app.js） ===== */
const RM={};R_.forEach(r=>RM[r.id]=r);const UC=['#3f7d55','#9a5c17','#4d6fb0','#a94f81'];
let vw={k:'world'},START=false;const PINS=[];
const panelEl=()=>document.getElementById('panel');
const wide=()=>innerWidth>900||innerHeight<=480;
const starTx=n=>n?`<span class="st" aria-label="${n} 顆星">${'★'.repeat(n)}</span>`:'';
const dots=u=>`<span class="dots">${u.on.map((v,k)=>`<i class="${v?'on':''}${k===u.core?' core':''}"></i>`).join('')}</span>`;
/* 全島名牌：這一科這次要考幾座島 */
const xReg=r=>{const n=r.units.filter(u=>u.xs==='now').length,k=n?'now':r.units.length&&r.units.every(u=>u.xs===r.units[0].xs)?r.units[0].xs:'',u=k&&r.units.find(u=>u.xs===k);return u&&k!=='later'?`<b class="xt x-${k}">${u.xi}${n?`要考 ${n} 座島`:u.xt}</b>`:''};
/* 名牌：html() 依現在的進度回傳 [樣式, 內容, 朗讀文字]；進度變了只換內容，不重建 */
function pin(o,html,to){const b=document.createElement(to?'button':'div');if(to)b.onclick=()=>IN.onGo(to);b.style.display='none';IN.pins.appendChild(b);const p=Object.assign(o,{el:b,html});PINS.push(p);fillPin(p);return b}
function fillPin(p){const[c,h,l]=p.html(),k=c+'|'+h;if(p.last===k)return;p.last=k;p.el.className='pin '+c+(p.sel?' sel':'');p.el.innerHTML=h;if(l)p.el.setAttribute('aria-label',l);p.w=0;W3.pd=1}
function buildPins(){
  pin({k:'w',p:[0,8.6,-.6]},()=>['p-reg','<i style="background:#3f5f95">城</i><span>皇城<small><em>我的自學情況</em></small></span>'],{k:'castle'});
  if(IN.tower)pin({k:'w',p:[TOWER.x-1.6,6.4,TOWER.z]},()=>['p-reg','<i style="background:#7a5fc0">塔</i><span>百鍊之塔<small><em>基本功挑戰</em></small></span>'],{k:'tower'});
  R_.forEach(r=>{const one=r.isl[0].R>4;pin({k:'w',p:[r.X,one?5.6:3.4,r.Z-r.D*.5+(one?2.2:1.6)]},()=>['p-reg',`<i>${r.subj[0]}</i><span>${r.subj}<em>・${r.zone}</em><small>${r.done}／${r.total} 關</small>${xReg(r)}</span>`],{k:'region',r:r.id}).style.setProperty('--c',r.ui);
    const grp={};r.units.forEach((u,i)=>{const I=u.I,no=u.uno,c=no?UC[(no-1)%4]:r.ui;if(no)(grp[no]=grp[no]||[]).push(I);
      pin({k:'r',r:r.id,p:[I.x,.2,I.z+I.R*.98]},()=>['p-isl'+(u.done===u.total?' done':'')+(u.xs?' x-'+u.xs:''),`<span class="nf">${u.un}</span><span class="ns">${u.xs&&u.xs!=='later'?u.xi:''}${u.sn}</span><span class="xr">${u.xt&&u.xs!=='later'?`<em>${u.xi}${u.xt}</em>`:''}${dots(u)}</span>`,`${u.un}，${u.xt?u.xt+'，':''}完成 ${u.done}／${u.total} 關`],{k:'island',r:r.id,u:i}).style.setProperty('--c',c);
      I.pads.forEach(p=>pin({k:'i',r:r.id,u:i,l:p.k,ax:p.core?0:Math.cos(p.a),p:p.core?[p.x,p.y+1.75*(I.R>4?1.15:.85*I.pk),p.z]:[p.x+Math.cos(p.a)*.42,p.y-.02,p.z+.5*Math.max(0,1-Math.abs(Math.cos(p.a)))+.12]},
        ()=>{const n=nextOf(r),now=n&&n.p===p,lk=p.core&&!u.open;return['p-lv'+(u.on[p.k]?' on':'')+(now?' now':'')+(p.core?' core':'')+(lk?' lk':''),`<i>${p.core?'心':u.keys[p.k]}</i>${lk?`🔒 島心試煉，還差 ${u.left} 關`:u.pin[p.k]}${starTx(u.best[p.k])}`]},{k:'level',r:r.id,u:i,l:p.k}))});
    Object.entries(grp).forEach(([n,Is])=>{const x=Math.min(...Is.map(I=>I.x)),z=Is.reduce((a,I)=>a+I.z,0)/Is.length;pin({k:'r',r:r.id,p:[x-4.6,.3,z]},()=>['p-unit',Is[0].u.ul]).style.setProperty('--c',UC[(n-1)%4])})})}
/* 名牌防重疊：由近到遠擺，撞到就往上讓 */
function layoutPins(){if(W3.pv===W3.lvp&&!W3.pd)return;W3.pv=W3.lvp;W3.pd=0;/* 鏡頭沒動就不必重排 */
  /* 手機看整科：島名牌只留「第一課」，放大後才顯示課名 */const sh=(W3.w<=560||W3.h<=480)&&vw.k==='region'&&CAM.r>(W3.fitR||0)*.62;if(sh!==W3.sh){W3.sh=sh;IN.pins.classList.toggle('short',sh);PINS.forEach(p=>p.w=0)}
  /* 名牌只放在頁首以下、側欄與快速前往列以上 */const v=vw,vis=[],pn=panelEl(),tl=W3.w<=560?124:66,bl=pn&&!pn.hidden&&!wide()?pn.offsetTop-6:W3.h-86,lim=pn&&!pn.hidden&&wide()?innerWidth-pn.offsetWidth-20:innerWidth;for(const p of PINS){let on=v.k==='world'||v.k==='castle'||v.k==='tower'?p.k==='w':v.k==='region'?p.k==='r'&&p.r===v.r:p.k==='i'&&p.r===v.r&&p.u===v.u;const s=on&&!W3.intro?W3.proj(...p.p):null;
    if(s&&s[0]>-20&&s[0]<lim+30&&s[1]>tl&&s[1]<bl+20){if(p.el.style.display){p.el.style.display='';p.w=0}if(!p.w){p.w=p.el.offsetWidth;p.h=p.el.offsetHeight}if(p.w)vis.push([p,s])}else if(!p.el.style.display)p.el.style.display='none'}
  vis.sort((a,b)=>b[1][1]-a[1][1]);const done=[];for(const[p,s]of vis){let l=s[0]-p.w/2+(p.ax||0)*p.w/2,t=s[1]-(p.k==='w'?p.h:p.k==='i'&&p.ax?p.h*.5*Math.abs(p.ax):p.h/2);const mr=Math.max(8,lim-p.w-8),hit=(l,t)=>done.find(q=>l<q[0]+q[2]+4&&l+p.w+4>q[0]&&t<q[1]+q[3]+3&&t+p.h+3>q[1]);l=clamp(l,8,mr);t=Math.min(t,bl-p.h);const t0=t;for(let n=0;n<14;n++){const h=hit(l,t);if(!h)break;t=h[1]-p.h-3.01}
    if(t<tl){/* 往上讓會壓到頁首：皇城、塔近看時的遠處名牌就不顯示，其他改找最近的空位 */if(p.k==='w'&&v.k!=='world'){p.el.style.display='none';continue}
      let best=null,bd=1e9;for(const y of[Math.max(tl,t0),...done.flatMap(q=>[q[1]-p.h-3.01,q[1]+q[3]+3.01])])if(y>=tl&&y+p.h<=bl)for(const x of[l,...done.flatMap(q=>[q[0]-p.w-4.01,q[0]+q[2]+4.01])])if(x>=8&&x<=mr){const d=Math.hypot(x-l,y-t0);if(d<bd&&!hit(x,y)){bd=d;best=[x,y]}}
      if(best)[l,t]=best;else t=tl}
    done.push([l,t,p.w,p.h]);p.el.style.transform=`translate(${l.toFixed(1)}px,${t.toFixed(1)}px)`}}
/* ---- 鏡頭 ---- */
const TN=Math.tan(FOV/2);
/* 把一組地面點剛好放進可用畫面（扣掉頁首、快捷列、側欄），任何螢幕比例都適用 */
function margins(){const pn=panelEl(),o=pn&&!pn.hidden,W=wide();return{l:16,t:W3.w<=560?150:W&&W3.h>480?74:vw.k==='castle'||vw.k==='tower'?64:96,r:o&&W?pn.offsetWidth+26:16,b:(o&&!W?pn.offsetHeight+94:W3.h<=480?84:94)+(vw.k==='region'?26:0)}}
function fitPts(P,el,az=0,m=margins()){const g={az,el,r:60,tx:0,ty:.6,tz:0},T=TN,A=W3.w/W3.h,L=m.l/W3.w*2-1,R=1-m.r/W3.w*2,B=m.b/W3.h*2-1,Tp=1-m.t/W3.h*2;W3.oxT=-(L+R)/2;W3.oyT=-(B+Tp)/2;const c=Math.cos(az),s=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);
  g.tx=P.reduce((a,p)=>a+p[0],0)/P.length;g.tz=P.reduce((a,p)=>a+p[2],0)/P.length;
  for(let n=0;n<26;n++){let x0=9,x1=-9,y0=9,y1=-9;for(const p of P){const dx=p[0]-g.tx,dy=p[1]-g.ty,dz=p[2]-g.tz,X=dx*c-dz*s,Zg=dx*s+dz*c,Z=g.r-(Zg*ce+dy*se),Y=dy*ce-Zg*se,u=X/(Z*T*A),v=Y/(Z*T);x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}
    const mx_=(x0+x1)/2,my=(y0+y1)/2,k=Math.max((x1-x0)/(R-L),(y1-y0)/(Tp-B));const ox=mx_*g.r*T*A,oz=-my*g.r*T/se;g.tx+=(ox*c+oz*s)*.8;g.tz+=(-ox*s+oz*c)*.8;g.r*=mix(1,k,.8)}return g}
const ring=(x,z,r,y=0)=>[[x-r,y,z],[x+r,y,z],[x,y,z-r],[x,y,z+r]];
/* 沒有位置的科目（自然、英語）鏡頭停在全島；寶箱＝那座島 */
const seen=v=>v.r&&!RM[v.r]?{k:'world'}:v.k==='chest'?{k:'island',r:v.r,u:v.u}:v;
function camTo(v,now){v=vw=seen(v);W3.intro=0;W3.pd=1;W3.shDirty=true;aim();PINS.forEach(p=>{p.sel=v.k==='level'&&p.k==='i'&&p.r===v.r&&p.u===v.u&&p.l===v.l;p.el.classList.toggle('sel',p.sel)});if(!W3.w)return;
  let g;const port=W3.w<W3.h;
  if(v.k==='world'){const P=[];ISL.forEach(I=>{if(I.kind==='unit'||I===CASTLE||(!port&&I.kind==='mt'&&I.peak>4)||(!port&&I.kind==='terrace'))P.push(...ring(I.x,I.z,I.R*(I.kind==='mt'?.7:1)))});P.push([-20,9.5,-15],[20,8.5,-18]);g=fitPts(P,port?1.22:.86)}
  else if(v.k==='castle')g=fitPts([[-7,0,0],[7,0,0],[0,0,7],[0,8.4,-1]],.42);
  else if(v.k==='tower')g=fitPts([[TOWER.x-3.4,0,TOWER.z],[TOWER.x+3.4,0,TOWER.z],[TOWER.x,.6,TOWER.z+3.5],[TOWER.x,7,TOWER.z]],.34,-.35);
  else if(v.k==='region'){const r=RM[v.r],P=[];r.isl.forEach(I=>P.push(...ring(I.x,I.z,I.R)));P.push([r.X,2.6,r.Z-r.D/2+1.6]);if(r.units.some(u=>u.uno)&&W3.w>560&&W3.h>480)P.push([r.X-r.W/2-2.6,0,r.Z]);g=fitPts(P,port&&r.units.length>1?1.25:r.units.length>1?.9:.7);W3.fitR=g.r}
  else{const I=RM[v.r].units[v.u].I;g=fitPts([...ring(I.x,I.z,I.R*(port?.95:1.02)),[I.x,I.R>4?5:3,I.z-I.R*.5]],.66);if(v.k==='level'){const p=I.pads.find(p=>p.k===v.l);g.tx=mix(g.tx,p.x,.45);g.tz=mix(g.tz,p.z+.6,.45);g.r*=.78}}
  const a=((CAM.az%TAU)+TAU)%TAU;CAM.az=a>Math.PI?a-TAU:a;if(now||RD){Object.assign(CAM,g);CAM.goal=null;W3.ox=W3.oxT;W3.oy=W3.oyT;W3.shDirty=true}else CAM.goal=g}
/* 貓頭鷹站哪裡：在某一科裡＝那一科的下一關，其他＝全島的下一關 */
function aim(){const n=vw.r?nextOf(RM[vw.r]):null;W3.guide=n&&(vw.k==='region'||n.ui===vw.u)?n.p:null}
/* ---- 手勢：單指／左鍵拖曳＝移動地圖（在島上＝繞島轉），雙指＝縮放＋旋轉，右鍵拖曳＝旋轉 ---- */
function gestures(cv){const P=new Map();let mv=0,pd=0,pa=0,rot=false;const lim=()=>{CAM.tx=clamp(CAM.tx,-40,40);CAM.tz=clamp(CAM.tz,-27,27);CAM.r=clamp(CAM.r,7,W3.w>W3.h?110:230);CAM.el=clamp(CAM.el,.1,1.35)};
  const zoom=(k,x,y)=>{const a=W3.pick(x,y);CAM.goal=null;CAM.r*=k;lim();if(a&&(vw.k==='world'||vw.k==='region')){const f=1-k;CAM.tx+=(a[0]-CAM.tx)*f;CAM.tz+=(a[1]-CAM.tz)*f;lim()}};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1){mv=0;rot=e.button===2||e.shiftKey}else{const[a,b]=[...P.values()];pd=Math.hypot(a[0]-b[0],a[1]-b[1]);pa=Math.atan2(b[1]-a[1],b[0]-a[0]);mv=99}});
  cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];P.set(e.pointerId,[e.clientX,e.clientY]);
    if(P.size===1){mv+=Math.abs(dx)+Math.abs(dy);if(mv<6)return;CAM.goal=null;const pan=(vw.k==='world'||vw.k==='region')&&!rot;if(pan){const s=2*CAM.r*TN/W3.h,c=Math.cos(CAM.az),n=Math.sin(CAM.az),q=dy/Math.sin(CAM.el);CAM.tx-=(dx*c+q*n)*s;CAM.tz-=(-dx*n+q*c)*s}else{CAM.az-=dx*.006;CAM.el+=dy*.004}lim()}
    else if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),g=Math.atan2(b[1]-a[1],b[0]-a[0]);if(pd)zoom(pd/d,(a[0]+b[0])/2,(a[1]+b[1])/2);let r=g-pa;if(r>Math.PI)r-=TAU;if(r<-Math.PI)r+=TAU;CAM.az+=r;pd=d;pa=g}});
  const up=e=>{if(!P.delete(e.pointerId))return;pd=0;if(e.type==='pointerup'&&P.size===0&&mv<6&&!rot)tap(e.clientX,e.clientY)};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-90,90)*.0016),e.clientX,e.clientY)},{passive:false})}
/* 直接點 3D 的島、關卡或寶箱也能進去 */
function tap(x,y){const to=IN.onGo;if(W3.intro){camTo({k:'world'});return}const a=W3.pick(x,y,1);if(!a)return;if(vw.u!==undefined){const I=RM[vw.r].units[vw.u].I;if(I.chest){const c=W3.pick(x,y,I.pads.find(p=>p.core).y+.15);if(c&&Math.hypot(I.chest[0]-c[0],I.chest[1]-c[1])<.42){to({k:'chest',r:vw.r,u:vw.u});return}}
    const p=I.pads.map(p=>[Math.hypot(p.x-a[0],p.z-a[1]),p]).sort((m,n)=>m[0]-n[0])[0];if(p[0]<.85){to({k:'level',r:vw.r,u:vw.u,l:p[1].k});return}}
  if(IN.tower&&Math.hypot(a[0]-TOWER.x,a[1]-TOWER.z+1.5)<1.8){to({k:'tower'});return}if(Math.hypot(a[0],a[1])<7){to({k:'castle'});return}
  for(const I of ISL)if(I.kind==='unit'&&Math.hypot(a[0]-I.x,a[1]-I.z)<I.R*1.05){to(vw.k==='world'&&I.r.units.length>1?{k:'region',r:I.r.id}:{k:'island',r:I.r.id,u:I.ui});return}
  for(const I of ISL)if(I.reg&&RM[I.reg]&&Math.hypot(a[0]-I.x,a[1]-I.z)<I.R){to({k:'region',r:I.reg});return}}
/* ---- 啟動：先出開場圖與按鈕，3D 在背後分段準備 ---- */
let raf=0,last=0,loop=null;const idleBreak=()=>new Promise(f=>setTimeout(f,0));
async function start(){const cv=W3.cv=IN.canvas,fixQ=IN.q!==undefined;if(SEASON[IN.season])W3.season=IN.season;if(TIME[IN.time])W3.time=IN.time;W3.snap&&W3.snap();
  if(fixQ)W3.q=IN.q;else while(W3.q<3&&DPR[W3.q+1]>=(window.devicePixelRatio||1))W3.q++;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!W3.lost){W3.lost=1;IN.onLost&&IN.onLost()}});
  const t0=performance.now();W3.resize();camTo(vw,true);if(!await initGL(cv,p=>IN.onProgress&&IN.onProgress(p)))return false;
  buildPins();gestures(cv);
  /* 準備期間學生已經點了別處，就直接到那裡，不播開場 */
  if(vw.k!=='world')camTo(vw,true);else if(!RD&&IN.intro!==false){Object.assign(CAM,{az:-.12,el:.105,r:40,tx:-2,ty:4.4,tz:2,goal:null});W3.ox=W3.oy=W3.oxT=W3.oyT=0;W3.intro=1.6}else camTo(vw,true);
  /* 在開場圖後面先畫幾張：讓著色器就緒，並量這台載具的速度來決定清晰度 */
  {const g=W3.gl,b=new Uint8Array(4),one=()=>{const t=performance.now();W3.draw(.016);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);return performance.now()-t};one();await idleBreak();if(!fixQ){const t=Math.min(one(),one()),d=W3.dpr;W3.probe=t;let q=W3.q;while(q<3&&t*(.25+.75*Math.min(1,DPR[q]/d)**2)>20)q++;if(q!==W3.q){W3.q=q;W3.resize();one()}}}
  if(W3.lost||W3.gl.isContextLost())throw new Error('顯示晶片被收回');
  W3.ready=1;W3.bootMs=Math.round(performance.now()-t0);
  addEventListener('resize',()=>{const p=cv.parentElement;if(!p.clientWidth||p.clientWidth===W3.w&&p.clientHeight===W3.h)return;W3.resize();W3.pd=1;PINS.forEach(p=>p.w=0);if(!W3.intro)camTo(vw,true)});
  let fc=0,ft=0,low=0,auto=!fixQ,was=0,act=performance.now(),odd=0,bad=0,asked=false;for(const e of['pointerdown','pointermove','wheel','keydown'])addEventListener(e,()=>act=performance.now(),{passive:true,capture:true});
  return new Promise(shown=>{
  loop=ms=>{raf=0;if(HOLD.on||W3.lost)return;raf=requestAnimationFrame(loop);if(document.hidden||ms-last<9.5)return;/* 半分鐘沒人碰就降到每秒 30 張省電 */const idle=ms-act>3e4;if(idle&&(odd^=1))return;
    const dt=Math.max(0,Math.min(.1,(ms-last)/1000));if(ms-last>400){fc=ft=0}last=ms;if(!RD)W3.t+=dt;
    if(W3.intro){W3.intro-=dt;CAM.az+=dt*.03;if(W3.intro<=0){W3.intro=0;camTo({k:'world'})}}
    if(CAM.goal){const g=CAM.goal,k=1-Math.exp(-dt*3);let d=0;for(const p in g){const v=g[p]-CAM[p];CAM[p]+=v*k;d+=Math.abs(v)*(p==='az'||p==='el'?20:1)}if(d<.02){CAM.goal=null;W3.shDirty=true}}
    {const k=RD?1:1-Math.exp(-dt*4);W3.ox+=((W3.oxT||0)-W3.ox)*k;W3.oy+=((W3.oyT||0)-W3.oy)*k}
    if(W3.rs){W3.rs=0;W3.resize()}W3.draw(dt);layoutPins();W3.frames=(W3.frames||0)+1;fc++;ft+=dt;
    /* 跑不到每秒 40 張就降一階清晰度；降了沒變快代表瓶頸不在畫素，就退回去不再降 */
    if(ft>=.8){W3.fps=fc/ft;if(!idle&&W3.frames>20){if(auto){if(was){if(++low>=2){if(W3.fps<was*1.08){W3.q--;W3.rs=1;auto=false}was=low=0}}else if(W3.fps<40&&W3.q<DPR.length-1){if(++low>=2){was=W3.fps;W3.q++;W3.rs=1;low=0}}else low=0}
        /* 清晰度已經沒得降、每秒還是不到 15 張，連續 10 秒 → 問要不要改平面地圖（只問一次） */
        if(!asked&&W3.fps<15&&(!auto||W3.q===DPR.length-1)){bad+=ft;if(bad>=10){asked=true;IN.onSlow&&IN.onSlow()}}else bad=0}fc=0;ft=0}
    if(W3.frames===1){W3.late();shown(true)}};
  last=performance.now();if(!HOLD.on)raf=requestAnimationFrame(loop)})}
/* ---- 給外面用的 ---- */
const update=(regions,next)=>{takeProgress(regions);setNext(next);aim();const ch=DYN.filter(dress);
  if(!W3.baked)ch.forEach(d=>{if(d.ao&&d.vis){DISCS.push(d.ao);d.ao=null}});/* 底圖還沒畫：直接併進去 */
  if(W3.applyGL&&!W3.lost)W3.applyGL(ch);else if(W3.mesh)ch.forEach(d=>{const m=W3.mesh[d.key];if(m){m.f.set(d.row,d.i*12);W3.gl.bindBuffer(W3.gl.ARRAY_BUFFER,m.ib);W3.gl.bufferSubData(W3.gl.ARRAY_BUFFER,d.i*48,m.f,d.i*12,12)}});
  PINS.forEach(fillPin)};
const pause=b=>{hold(b);if(!b&&loop&&!raf&&!W3.lost){last=performance.now();raf=requestAnimationFrame(loop)}};
/*DEBUG*/
return{start,update,camTo:v=>camTo(v),pause,setTime(k){if(TIME[k]){W3.time=k;W3.shDirty=true}},setSeason(k){if(SEASON[k]){W3.season=k;W3.shDirty=true}}};
