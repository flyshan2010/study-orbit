
/* ---------- 工具 ---------- */
const $=s=>document.querySelector(s);
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function blob(cx,cy,rx,ry,seed,n=12,j=.16){const r=rng(seed),p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,k=1-j+r()*j*2;p.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k])}
  let d='';for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];d+=(i?'Q'+a[0].toFixed(1)+' '+a[1].toFixed(1)+' ':'M'+((p[n-1][0]+a[0])/2).toFixed(1)+' '+((p[n-1][1]+a[1])/2).toFixed(1)+'Q'+a[0].toFixed(1)+' '+a[1].toFixed(1)+' ')+m[0].toFixed(1)+' '+m[1].toFixed(1)}return d+'z'}
const at=(x,y,s,inner)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})">${inner}</g>`;

/* ---------- 風景零件（全部程式畫，無圖片檔） ---------- */
const GL={
pine:c=>`<path d="M0-22-8-4h16z" fill="${c.t1}"/><path d="M0-30-6-14h12z" fill="${c.t2}"/><rect x="-1.5" y="-4" width="3" height="4" fill="#6b4a2e"/>`,
bamboo:c=>`<path d="M-4 0v-26M0 0v-32M4 0v-22" stroke="${c.t1}" stroke-width="2"/><path d="M0-32l6-3M-4-26l-6-2M4-22l6-2M0-20l-6-3" stroke="${c.t2}" stroke-width="1.6"/>`,
inkmt:c=>`<path d="M-22 0-6-30 2-16 10-24 24 0z" fill="${c.m1}"/><path d="M-6-30-1-21-9-20z" fill="#fff" opacity=".7"/>`,
pav:c=>`<path d="M-14-14 0-24 14-14z" fill="#b5483a"/><rect x="-9" y="-14" width="18" height="12" fill="#f3e9d2"/><rect x="-11" y="-2" width="22" height="2" fill="#8a6a4a"/>`,
book:c=>`<path d="M-14-4q7-6 14 0q7-6 14 0v-14q-7-6-14 0q-7-6-14 0z" fill="#fff8e6" stroke="#8a6a4a"/>`,
brush:c=>`<path d="M-8 0 6-24" stroke="#8a6a4a" stroke-width="3"/><path d="M6-24l5-9-9 4z" fill="#22283f"/>`,
crystal:c=>`<path d="M0-26 7-14 0 0-7-14z" fill="${c.t2}"/><path d="M0-26 7-14 0-12z" fill="#fff" opacity=".45"/>`,
cube:c=>`<path d="M0-18 9-13 0-8-9-13z" fill="#e9e6ff"/><path d="M-9-13 0-8v10l-9-5z" fill="${c.t1}"/><path d="M9-13 0-8v10l9-5z" fill="${c.t2}"/>`,
gear:c=>`<circle r="9" cy="-11" fill="none" stroke="${c.t1}" stroke-width="5" stroke-dasharray="3.2 2.4"/><circle r="5.5" cy="-11" fill="${c.t2}"/>`,
bars:c=>`<rect x="-14" y="-16" width="7" height="16" fill="#ff9f6b"/><rect x="-4" y="-28" width="7" height="28" fill="#6bb7ff"/><rect x="6" y="-21" width="7" height="21" fill="#ffd166"/>`,
pie:c=>`<circle cy="-12" r="12" fill="#fff3e0"/><path d="M0-12V-24A12 12 0 0 1 12-12z" fill="#ff8f6b"/><path d="M0-12H12A12 12 0 0 1 0 0z" fill="#ffc46b"/>`,
protr:c=>`<path d="M-16 0A16 16 0 0 1 16 0z" fill="#e9e6ff" stroke="${c.t1}" stroke-width="2"/><path d="M0 0 10-12" stroke="#ff6b6b" stroke-width="2"/>`,
tri:c=>`<path d="M0-30 16 0h-32z" fill="${c.t2}"/><path d="M0-30 16 0H0z" fill="${c.t1}"/>`,
tower:c=>`<rect x="-12" y="-10" width="24" height="10" fill="${c.t1}"/><rect x="-9" y="-20" width="18" height="10" fill="${c.t2}"/><rect x="-6" y="-30" width="12" height="10" fill="#e9e6ff"/>`,
sign:c=>`<path d="M0 0v-22" stroke="#8a6a4a" stroke-width="2.5"/><path d="M-2-24h16l5 4-5 4H-2z" fill="#fff3c9"/><path d="M2-13h-16l-5 4 5 4H2z" fill="#ffd9a0"/>`,
drop:c=>`<path d="M0-26q10 14 0 22q-10-8 0-22z" fill="#7fd3ff"/>`,
house:c=>`<rect x="-7" y="-10" width="14" height="10" fill="#f6ead0"/><path d="M-9-10 0-18 9-10z" fill="${c.t1}"/>`,
field:c=>`<path d="M-14 0-8-8h22l-6 8z" fill="${c.t2}"/><path d="M-9-2h18M-6-5h18" stroke="#fff" stroke-opacity=".5"/>`,
temple:c=>`<path d="M-16-12q16-10 32 0z" fill="#c0503c"/><rect x="-11" y="-12" width="22" height="12" fill="#f3d9a8"/><rect x="-3" y="-8" width="6" height="8" fill="#7a3b2a"/>`,
gate:c=>`<path d="M-14 0v-18M14 0v-18" stroke="#b5483a" stroke-width="3"/><path d="M-18-18h36M-15-13h30" stroke="#b5483a" stroke-width="3"/>`,
lantern:c=>`<path d="M0-26v6" stroke="#fff"/><ellipse cy="-13" rx="7" ry="8" fill="#e5533d"/><rect x="-3" y="-6" width="6" height="2" fill="#ffd166"/>`,
broad:c=>`<circle cy="-16" r="9" fill="${c.t1}"/><circle cx="5" cy="-12" r="6" fill="${c.t2}"/><rect x="-1.5" y="-8" width="3" height="8" fill="#6b4a2e"/>`,
volcano:c=>`<path d="M-22 0-7-26h14l15 26z" fill="#7a6a62"/><path d="M-7-26h14l-3 6h-8z" fill="#ff7a45"/>`,
flower:c=>`<path d="M0 0v-5" stroke="#2f6b3d" stroke-width="1.5"/><circle cy="-7" r="3.2" fill="#ffd166"/>`,
scope:c=>`<path d="M-6 0 0-12 6 0" stroke="#dfe5ff" stroke-width="2" fill="none"/><path d="M-9-10 9-20" stroke="#dfe5ff" stroke-width="5" stroke-linecap="round"/>`,
palm:c=>`<path d="M0 0q3-12 0-22" stroke="#8a6a4a" stroke-width="2.5" fill="none"/><path d="M0-22q-10-6-14 2M0-22q10-6 14 2M0-22q-4-10-12-8M0-22q4-10 12-8" stroke="${c.t1}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
balloon:c=>`<circle cy="-34" r="9" fill="${c.t2}"/><path d="M-5-27-2-20h4l3-7" stroke="#fff" fill="none"/><rect x="-2.5" y="-20" width="5" height="4" fill="#8a6a4a"/>`,
flag:c=>`<path d="M0 0v-22" stroke="#fff" stroke-width="1.5"/><path d="M0-22h11l-3 4 3 4H0z" fill="${c.t2}"/>`,
sail:c=>`<path d="M-12-4h24l-4 5h-16z" fill="#8a5a3a"/><path d="M0-4v-22l11 18z" fill="#fff"/>`,
/* 校本「校園學苑」：校舍、鐘樓、榕樹 */
school:c=>`<rect x="-17" y="-13" width="34" height="13" fill="#f6ead0"/><path d="M-19-13h38v-3h-38z" fill="${c.t1}"/><rect x="-5" y="-24" width="10" height="11" fill="#f6ead0"/><path d="M-7-24 0-30 7-24z" fill="${c.t1}"/><circle cy="-19.5" r="2.6" fill="#fff" stroke="${c.t1}"/><path d="M-14-10h5v4h-5zM9-10h5v4h-5z" fill="#8fc3e6"/><rect x="-2.5" y="-6" width="5" height="6" fill="#8a5a3a"/>`,
clock:c=>`<rect x="-6" y="-30" width="12" height="30" fill="${c.t1}"/><path d="M-8-30 0-39 8-30z" fill="${c.t2}"/><circle cy="-22" r="4.2" fill="#fff"/><path d="M0-22v-3M0-22h2.4" stroke="#333" stroke-width="1"/><rect x="-2.5" y="-7" width="5" height="7" fill="#f6ead0"/>`,
banyan:c=>`<path d="M-1.8 0v-11h3.6V0z" fill="#6b4a2e"/><path d="M-9-11v9M8-11v7M-4-11v5" stroke="#6b4a2e" stroke-width="1"/><ellipse cy="-17" rx="15" ry="9" fill="${c.t2}"/><ellipse cx="-5" cy="-20" rx="7" ry="4.5" fill="#86cfa6" opacity=".75"/>`
};

/* ---------- 資料：由 data.js 依班網題本檔排出（R＝各區，見 buildRegions） ---------- */
let R=[];

/* ---------- 四季（P3 §2.2）：依臺北今天自動切換，學生不必設定；預覽用 ?season=spring|summer|autumn|winter，?season=off＝不套用 ----------
   3D 地圖的季節（樹色、積雪、飄落物）在 map3d/；這裡只留判斷和平面地圖的海色。
   退路：SEASON_ON 改 false＝預設關（網址參數仍可預覽） */
const SEASON_ON=true;
const SEASONS={
 off:{n:'',e:'',svg:['#0d1436','#3b82c4','#16306e']},
 spring:{n:'春',e:'🌸',svg:['#1a1640','#6f7fd0','#2a2a70']},
 summer:{n:'夏',e:'☀️',svg:['#08183a','#2f8fd6','#0f2f6e']},
 autumn:{n:'秋',e:'🍁',svg:['#1d1230','#8a5a7a','#2c2a5a']},
 winter:{n:'冬',e:'❄️',svg:['#0f1638','#6d7fb8','#1c2a5e']}};
const SZK=(()=>{let k=null;try{k=new URLSearchParams(location.search).get('season')}catch(e){}
  return SEASONS[k]?k:SEASON_ON?season(todayStr()):'off'})(),SZ=SEASONS[SZK];

/* ---------- 畫圖 ---------- */
const svg=$('#svg'),panel=$('#panel'),crumb=$('#crumb');
let view={k:'world'};
const sea=`<defs><radialGradient id="g" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="${SZ.svg[1]}"/><stop offset="1" stop-color="${SZ.svg[2]}"/></radialGradient></defs><rect width="1000" height="660" fill="${SZ.svg[0]}"/>`;
function starfield(seed){const r=rng(seed);let s='';for(let i=0;i<70;i++)s+=`<circle cx="${(r()*1000).toFixed(0)}" cy="${(r()*660).toFixed(0)}" r="${(r()*1.3+.3).toFixed(1)}" fill="#fff" opacity="${(r()*.5+.15).toFixed(2)}"/>`;return s}
function scatter(cx,cy,rx,ry,gl,c,n,seed,s=1,lm){const r=rng(seed),a=[];for(let i=0;i<n;i++){const t=r()*Math.PI*2,k=Math.sqrt(r())*.72;a.push([cx+Math.cos(t)*rx*k,cy+Math.sin(t)*ry*k-2,gl[Math.floor(r()*gl.length)]])}
  if(lm)a.push([cx,cy+ry*.1,lm,1.7]);a.sort((p,q)=>p[1]-q[1]);return a.map(p=>at(p[0],p[1],s*(p[3]||1),GL[p[2]](c))).join('')}
function land(cx,cy,rx,ry,c,seed,lock){return `<path d="${blob(cx,cy+7,rx+10,ry+8,seed)}" fill="#4f9ad6" opacity=".55"/><path d="${blob(cx,cy+5,rx,ry,seed)}" fill="${c.edge}"/><path class="land" d="${blob(cx,cy,rx,ry,seed)}" fill="${c.land}" ${lock?'opacity=".55"':''}/>`}
function label(x,y,t,s,col){return `<text x="${x}" y="${y}" text-anchor="middle" class="lbl" font-size="19" ${col?`style="fill:${col}"`:''}>${t}</text>`+(s?`<text x="${x}" y="${y+19}" text-anchor="middle" class="sub">${s}</text>`:'')}
function castle(x,y,s){return at(x,y,s,`<rect x="-34" y="-22" width="68" height="22" fill="#cfd5f5"/><path d="M-34-22h8v-6h8v6h8v-6h8v6h8v-6h8v6h8v-6h8v6" fill="none" stroke="#cfd5f5" stroke-width="5"/><rect x="-44" y="-36" width="16" height="36" fill="#aeb6ea"/><path d="M-46-36-36-52-26-36z" fill="#e5533d"/><rect x="28" y="-36" width="16" height="36" fill="#aeb6ea"/><path d="M26-36 36-52 46-36z" fill="#e5533d"/><rect x="-10" y="-62" width="20" height="62" fill="#e9ecff"/><path d="M-14-62 0-84 14-62z" fill="#ffd166"/><circle cy="-70" r="5" fill="#fff"><animate attributeName="opacity" values="1;.4;1" dur="2.4s" repeatCount="indefinite"/></circle><rect x="-6" y="-14" width="12" height="14" rx="6" fill="#5a4fb8"/><path d="M0-84v-14" stroke="#fff" stroke-width="1.5"/><path d="M0-98h12l-3 4 3 4H0z" fill="#6fe0a6"/>`)}

function drawWorld(){const cx=500,cy=335;let s=sea+starfield(3)+`<ellipse cx="${cx}" cy="${cy}" rx="470" ry="300" fill="url(#g)" opacity=".85"/>`;
  R.forEach(r=>{const a=r.ang*Math.PI/180;r.x=cx+Math.cos(a)*300;r.y=cy+Math.sin(a)*205;s+=`<path d="M${cx} ${cy}L${r.x.toFixed(0)} ${r.y.toFixed(0)}" stroke="#c9a56b" stroke-width="9" stroke-dasharray="3 5" opacity=".8"/>`});
  R.forEach((r,i)=>{s+=`<g class="hit" data-go="region" data-r="${r.id}" tabindex="0" role="button" aria-label="${r.name}區">`+land(r.x,r.y,128,82,r.c,i*13+2,r.lock)+scatter(r.x,r.y,118,66,r.gl,r.c,17,i*31+7,1)+label(r.x,r.y+70,`${r.name}・${r.zone}`,r.lock?'尚未建置':`${r.units.length} 島・已完成 ${r.done}／${r.total} 關`)+`</g>`});
  s+=`<g class="hit" data-go="castle" tabindex="0" role="button" aria-label="皇城：我的自學情況">`+land(cx,cy+8,96,58,{land:'#d9dcf2',edge:'#8d93c4'},99)+castle(cx,cy+22,1.15)+label(cx,cy+86,'皇城｜我的自學情況','星數、進度、複習卡冊','#ffd166')+`</g>`;
  svg.innerHTML=s}

function drawRegion(r){const U=r.units,n=U.length,rows=n>8?3:n>5?2:1,cols=Math.ceil(n/rows);let s=sea+starfield(11)+`<rect x="20" y="50" width="960" height="590" rx="40" fill="url(#g)" opacity=".8"/>`;
  const pos=U.map((u,i)=>{const row=Math.floor(i/cols),k=i%cols,cc=row%2?cols-1-k:k,w=920/cols;return[40+w*(cc+.5),rows>2?125+row*185:rows>1?215+row*250:330+(i%2?40:-40)]});
  s+=`<path d="M${pos.map(p=>p[0].toFixed(0)+' '+p[1].toFixed(0)).join('L')}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round" opacity=".7"/>`;
  U.forEach((u,i)=>{const[x,y]=pos[i],rx=n>5?74:100,ry=n>5?50:66,gl=r.gl.slice((i%2),(i%2)+4);u.x=x;u.y=y;
    s+=`<g class="hit" data-go="island" data-r="${r.id}" data-u="${i}" tabindex="0" role="button" aria-label="${u.n}${u.xt?'，'+u.xt:''}">`+land(x,y,rx,ry,r.c,i*19+r.ang+400,r.lock)+scatter(x,y,rx*.9,ry*.75,gl,r.c,n>5?6:9,i*23+r.ang+900,.9,u.lm)+label(x,y+ry+26,u.un,r.lock?u.u:`${u.xt?u.xi+' '+u.xt:u.u}・${u.done}／${u.total} 關`,{now:'#ffd166',done:'#b9c3d6',none:'#dcc8ff'}[u.xs])+`</g>`});
  svg.innerHTML=s}

function drawIsland(r,ui){const u=r.units[ui],L=u.lv,n=L.length;let s=sea+starfield(21)+`<ellipse cx="500" cy="350" rx="470" ry="290" fill="url(#g)" opacity=".8"/>`+land(500,350,400,215,r.c,ui*19+r.ang+400)+scatter(500,300,380,150,r.gl,r.c,34,ui*41+r.ang,1.25)+at(500,250,3.2,GL[u.lm](r.c));
  const pts=L.map((_,i)=>[190+620*(n>1?i/(n-1):.5),430+(i%2?-34:22)]);
  s+=`<path d="M${pts.map(p=>p.join(' ')).join('L')}" fill="none" stroke="#fff8e6" stroke-width="7" stroke-dasharray="2 12" stroke-linecap="round"/>`;
  L.forEach((t,i)=>{const[x,y]=pts[i],full=!!u.on[i],bst=u.best[i]||0;
    s+=`<g class="hit" data-go="level" data-r="${r.id}" data-u="${ui}" data-l="${i}" tabindex="0" role="button" aria-label="${t}"><circle cx="${x}" cy="${y}" r="30" fill="${full?'#ffd166':'#1b2766'}" stroke="${full?'#b8860b':'#aab3e6'}" stroke-width="4"/><text x="${x}" y="${y+7}" text-anchor="middle" font-size="17" font-weight="700" fill="${full?'#2a1d00':'#fff'}">${u.keys[i]}</text>`+label(x,y+56,u.pin[i],bst?'★'.repeat(bst)+'☆'.repeat(3-bst):'未挑戰')+`</g>`});
  svg.innerHTML=s}

/* 側欄（pWorld／pCastle／pRegion／pIsland／pLevel）在 app.js */
function setCrumb(a){crumb.innerHTML=a.map((x,i)=>`<button data-c="${i}"${i===a.length-1?' aria-current="true"':''}>${x[0]}</button>`).join('');crumb.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>go(a[i][1]))}
/* 平面地圖（退路）：只有用到時才畫 */
function drawFlat(){const v=view,r=R.find(x=>x.id===v.r);if(!r)drawWorld();else if(v.k==='region')drawRegion(r);else drawIsland(r,v.u)}
/* 全站換畫面都走這裡。keep＝只更新內容（進度變了、題本到了），鏡頭不動、側欄捲動位置與展開的項目照舊 */
function go(v,keep){const r=R.find(x=>x.id===v.r);if(v.r&&!r)v={k:'world'};view=v;const c=[['全島',{k:'world'}]];
  const top=keep?panel.scrollTop:0,open=keep?[...panel.querySelectorAll('details')].map(d=>d.open):[];
  panel.className='v-'+v.k;panel.hidden=v.k==='world';$('#t1').classList.toggle('pn',v.k!=='world');$('#t1').classList.toggle('big',v.k==='castle'||v.k==='tower');panel.style.setProperty('--c',r?r.ui:v.k==='tower'?'#6a50b5':'#3f5f95');
  if(v.k==='world')pWorld();
  else if(v.k==='castle'){pCastle();c.push(['皇城',v])}
  else if(v.k==='tower'){pTower();c.push(['百鍊之塔',v])}
  else{c.push([r.name,{k:'region',r:r.id}]);
    if(v.k==='region')pRegion(r);
    else{c.push([r.units[v.u].sn,{k:'island',r:r.id,u:v.u}]);v.k==='island'?pIsland(r,v.u):v.k==='chest'?pChest(r,v.u):pLevel(r,v.u,v.l)}}
  if(keep){panel.querySelectorAll('details').forEach((d,i)=>{if(open[i])d.open=true});panel.scrollTop=top}else panel.scrollTop=0;
  setCrumb(c);drawNav();MAP.show(v,keep)}
function act(e){const g=e.target.closest('.hit');if(!g)return;const d=g.dataset;
  if(d.go==='castle')go({k:'castle'});else if(d.go==='region')go({k:'region',r:d.r});
  else if(d.go==='island')go({k:'island',r:d.r,u:+d.u});
  else if(d.go==='level')go({k:'level',r:d.r,u:+d.u,l:+d.l})}
svg.addEventListener('click',act);svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act(e)}});
