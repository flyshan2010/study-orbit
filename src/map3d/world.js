/* ===== 地圖配置：皇城在中央，每科一片群島；小島照上課順序蛇行排列，北方永遠在上 =====
   IN＝外面傳進來的資料（regions＝data.js 排好的各區）；進度只看每一關自己的 on／best，不可當成「前 N 關都過了」 */
const REG={
 '國語':{id:'zh',zone:'墨竹書鄉',cx:-20,cz:13,cols:3,dx:7.5,dz:6.1,R:2.8,ui:'#3f7d55',rock:lin(0x8d9a94),grass:lin(0x6fa650),lm:['book','pav','brush'],tall:['bamboo','bamboo','pine','bamboo'],low:['ajisai','flower','bush','rock'],pet:'panda'},
 '數學':{id:'ma',zone:'晶礦機關城',cx:20,cz:13,cols:3,dx:7.5,dz:6.1,R:2.8,ui:'#6d58c2',rock:lin(0x9c90b8),grass:lin(0x7db06a),lm:['gear','dice','abacus','wheel'],tall:['pine','crystal','broad','crystal'],low:['crystal','flower','bush','rock'],pet:'bunny'},
 '社會':{id:'so',zone:'家鄉聚落',cx:20.5,cz:-12.6,cols:2,dx:9,dz:8.4,R:3.35,ui:'#985910',rock:lin(0xb39a78),grass:lin(0x9db653),lm:['minka','house','gate','houseR'],tall:['sakura','broad','pine','sakura'],low:['flower','bush','flower','rock'],pet:'cat'},
 '校本':{id:'xb',zone:'校園學苑',cx:-20.5,cz:-12.4,cols:1,dx:9,dz:9,R:5.1,ui:'#b84c38',rock:lin(0xb58f7d),grass:lin(0x86b85a),lm:['school'],tall:['sakura','broad','sakura'],low:['flower','ajisai','bush','rock'],pet:'shiba'}};
/* 每科可用的地盤（島心座標範圍：x0,x1,z0,z1）與一座島時的樣子；島變多就先加欄、再一起縮小，四科方位不變 */
const BOX={zh:[-28.2,-11.6,3,22.8],ma:[11.6,28.2,3,22.8],so:[14.4,26.2,-24.6,-7],xb:[-26.2,-14.4,-24.6,-7]};
/* 沒有位置的科目（自然、英語）不畫島，側欄與快速前往列照樣進得去 */
const R_=IN.regions.filter(d=>REG[d.subj]).map(d=>{const g=REG[d.subj],units=d.units.map(u=>({}));return Object.assign({subj:d.subj,units},g,d.id?{id:d.id}:{},plan(g,units.length))});
function plan(g,n){let{cx,cz,cols,dx,dz,R}=g;if(g.id==='xb'&&n>1){cols=2;dx=9;dz=8.4;R=3.35}
  const B=BOX[g.id],fit=c=>Math.min(1,c>1?(B[1]-B[0])/((Math.min(c,n)-1)*dx||1):1,(B[3]-B[2])/((Math.ceil(n/c)-1)*dz||1));
  let best=cols,k=fit(cols);for(let c=cols+1;c<6;c++)if(fit(c)>k+.02){best=c;k=fit(c)}
  if(k<1){cx=(B[0]+B[1])/2;cz=(B[2]+B[3])/2}return{cx,cz,cols:best,dx:dx*k,dz:dz*k,R:R*k,k}}
/* 進度從外面抄進來（位置建好後也會再抄一次） */
const PF=['un','sn','ul','uno','lv','pin','keys','core','xs','xi','xt','best','on','done','total','chest','open','left'];
function takeProgress(regions){R_.forEach(r=>{const d=regions.find(x=>x.id===r.id);if(!d)return;r.done=d.done;r.total=d.total;r.nextAt=d.next||null;r.units.forEach((u,i)=>{for(const k of PF)u[k]=d.units[i][k]})})}
takeProgress(IN.regions);
const ISL=[],LINKS=[],PADS=[],PATHS=[];
const noiseA=(a,s)=>1+.085*Math.sin(2*a+s)+.06*Math.sin(3*a+s*1.7)+.045*Math.sin(5*a+s*2.3);
function addI(o){o.i=ISL.length;ISL.push(o);return o}
const shoreR=(I,a)=>I.R*noiseA(a,I.s);
const CASTLE=addI({x:0,z:-.6,R:7.2,s:1.4,H:1.15,cliff:.75,kind:'castle',grass:lin(0x8fbf5a),rock:lin(0xa79c8c)});
R_.forEach((r,ri)=>{const n=r.units.length,rows=Math.ceil(n/r.cols),rr=rnd(ri*77+5);r.isl=[];
  r.units.forEach((u,i)=>{const row=Math.floor(i/r.cols),inRow=Math.min(r.cols,n-row*r.cols),k=i%r.cols,left=r.cx<0;/* 第一列從靠皇城的一側出發 */
    const dir=(row%2===0)===left?-1:1,cx=dir*(k-(r.cols-1)/2),zz=(row-(rows-1)/2)*r.dz,jit=n>1?r.k:0;
    const I=addI({x:r.cx+cx*r.dx+(row%2?.9:-.9)*jit*(left?1:-1)+(rr()-.5)*.9*jit,z:r.cz+zz+((k%2)?-1.1:.6)*jit*(r.cols>2?1:.8)+(rr()-.5)*.5*jit,R:r.R*(1+(rr()-.5)*.08),s:ri*3.1+i*1.93,H:.95+rr()*.3,cliff:.35+rr()*.5,kind:'unit',r,u,ui:i,grass:r.grass,rock:r.rock});
    u.I=I;r.isl.push(I)});
  const xs=r.isl.map(I=>I.x),zs=r.isl.map(I=>I.z);r.X=(Math.min(...xs)+Math.max(...xs))/2;r.Z=(Math.min(...zs)+Math.max(...zs))/2;r.W=Math.max(...xs)-Math.min(...xs)+r.R*2.4;r.D=Math.max(...zs)-Math.min(...zs)+r.R*2.4});
/* 各科遠景：一眼認得出是哪一區 */
addI({x:-35,z:5,R:5.2,s:.7,H:1,cliff:1,kind:'mt',peak:5.6,grass:lin(0x4f8f56),rock:lin(0x7f918c),reg:'zh'});
addI({x:-34.5,z:16.5,R:3.6,s:2.7,H:1,cliff:1,kind:'mt',peak:3.4,grass:lin(0x5a9a58),rock:lin(0x7f918c),reg:'zh'});
addI({x:35,z:5,R:5,s:4.1,H:1,cliff:1,kind:'mt',peak:4.6,grass:lin(0x8a82b8),rock:lin(0x9384bd),reg:'ma'});
addI({x:34.5,z:16.5,R:3.4,s:5.2,H:1,cliff:.8,kind:'mt',peak:2.4,grass:lin(0x86a878),rock:lin(0x9384bd),reg:'ma'});
addI({x:33.5,z:-17,R:6.4,s:3.3,H:.9,cliff:.2,kind:'terrace',peak:3.6,grass:lin(0x9dbb4c),rock:lin(0xb0946c),reg:'so'});
addI({x:-32.5,z:-18.5,R:4.2,s:1.1,H:.9,cliff:.5,kind:'grove',grass:lin(0x86b85a),rock:lin(0xb58f7d),reg:'xb'});
addI({x:-8.5,z:-20.5,R:2.6,s:2.2,H:.8,cliff:.6,kind:'grove',grass:lin(0x86b85a),rock:lin(0xa79c8c),reg:'cs'});
/* 連接：皇城→各科第一島→依序下一島；太遠就補一座中繼小島 */
function shorePt(I,x,z,k=.93){const a=Math.atan2(z-I.z,x-I.x),r=shoreR(I,a)*k;return[I.x+Math.cos(a)*r,I.z+Math.sin(a)*r]}
/* 中繼小島落在別座島上（島變多時會發生）就往旁邊讓開 */
function midPt(x,z,nx,nz,lim){const bad=(X,Z)=>ISL.some(I=>(I.kind==='unit'||I.kind==='castle')&&Math.hypot(I.x-X,I.z-Z)<I.R+1.35);if(!bad(x,z))return[x,z];for(let d=.6;d<lim;d+=.6)for(const s of[1,-1])if(!bad(x+nx*d*s,z+nz*d*s))return[x+nx*d*s,z+nz*d*s];return[x,z]}
function link(A,B,path){const p=shorePt(A,B.x,B.z),q=shorePt(B,A.x,A.z),L=Math.hypot(q[0]-p[0],q[1]-p[1]);
  if(L>6.2){const mp=midPt((p[0]+q[0])/2,(p[1]+q[1])/2+.4,(q[1]-p[1])/L,-(q[0]-p[0])/L,L*.45),m=addI({x:mp[0],z:mp[1],R:1.25,s:L,H:.7,cliff:.2,kind:'mid',grass:B.grass,rock:B.rock});link(A,m,path);PATHS.push([[...shorePt(m,A.x,A.z)],[m.x,m.z],[...shorePt(m,B.x,B.z)]]);link(m,B,path);return}
  LINKS.push({p,q,L,A,B})}
R_.forEach(r=>{link(CASTLE,r.isl[0]);for(let i=1;i<r.isl.length;i++)link(r.isl[i-1],r.isl[i])});
const linkPt=(I,o)=>{for(const l of LINKS){if(l.A===I&&l.B!==o)return null}return null};
/* 關卡位置：從左後方繞過島的正面（南側）到右後方，最後上到中央的島心 */
ISL.filter(I=>I.kind==='unit').forEach(I=>{const u=I.u,n=u.lv.length-(u.core>=0?1:0),big=I.R>4,q0=big?2.75:3.5,q1=big?.4:-.36;I.pads=[];let jj=0;
  I.pk=Math.min(1,I.R/2.68);/* 島縮小時，石台、燈籠、神社跟著縮 */
  u.lv.forEach((nm,k)=>{if(k===u.core){I.pads.push({x:I.x,z:I.z-I.R*(big?.02:.05),core:1,k});return}
    const j=jj++,t=n>1?j/(n-1):.5,a=mix(q0,q1,t),d=I.R*(big?.6:.6)*(1+.05*Math.sin(j*2.1+I.s));I.pads.push({x:I.x+Math.cos(a)*d*1.04,z:I.z+Math.sin(a)*d*.96,k,a})});
  /* 小徑：沿關卡弧線繞一圈再上島心；頭尾接到橋 */
  const ring=[],np=I.pads.filter(p=>!p.core),core=I.pads.find(p=>p.core);
  for(let i=0;i<np.length;i++){ring.push([np[i].x,np[i].z]);if(i<np.length-1){const a=(np[i].a+np[i+1].a)/2,d=(Math.hypot(np[i].x-I.x,np[i].z-I.z)+Math.hypot(np[i+1].x-I.x,np[i+1].z-I.z))/2*1.03;ring.push([I.x+Math.cos(a)*d*1.04,I.z+Math.sin(a)*d*.96])}}
  if(core&&np.length){const f=np[Math.floor(np.length/2)];PATHS.push([[f.x,f.z],[core.x,core.z+.5]])}PATHS.push(ring);
  LINKS.forEach(l=>{const e=l.A===I?l.p:l.B===I?l.q:null;if(!e)return;let b=np[0];for(const p of np)if(Math.hypot(p.x-e[0],p.z-e[1])<Math.hypot(b.x-e[0],b.z-e[1]))b=p;PATHS.push([e,[b.x,b.z]])})});
LINKS.forEach(l=>{if(l.A===CASTLE)PATHS.push([l.p,[l.p[0]*.62,l.p[1]*.62+.6],[Math.sign(l.p[0])*2.2,3.1],[0,3.7]])});PATHS.push([[0,2.2],[0,4.6],[.4,6.1]]);
const TOWER={x:-4.6,z:-1.7},STALL={x:3.45,z:2.1};
/* ---- 地形高度 ---- */
const SEAB=-2.3;
function rawH(I,x,z){const dx=x-I.x,dz=z-I.z,D=Math.sqrt(dx*dx+dz*dz);if(D>I.far)return SEAB;const a=Math.atan2(dz,dx),r=shoreR(I,a),d=D/r,cl=clamp(I.cliff*(.5+.62*Math.sin(a*1+I.s*3.1)),0,1)*(I.kind==='unit'&&Math.sin(a)>.2?.75:1),e0=mix(.75,.9,cl),e1=mix(.94,1,cl);
  if(d>e1){const q=(d-e1)*I.R;return Math.max(SEAB,.3-q*.62-(q>.75?(q-.75)*.5:0)-cl*Math.min(.5,q*2.2))}
  let top=I.H+(fbm(x*.55+I.s,z*.55)-.5)*.22;
  if(I.kind==='mt'){const t=1-d/e0;if(t>0){const rg=1-Math.abs(vnoise(x*.42+I.s*5,z*.42)*2-1);top+=I.peak*Math.pow(t,1.15)*(.5+.75*rg)}}
  else if(I.kind==='terrace'){const t=clamp((e0-d)/e0,0,1),hh=I.peak*Math.pow(t,.9)*(.85+.3*vnoise(x*.25,z*.25)),st=.42,q=hh/st,f=q-Math.floor(q);top=I.H+(Math.floor(q)+sst(.82,1,f))*st}
  else if(I.kind==='unit')top+=.55*sst(.36,.1,Math.hypot(dx,(dz+I.R*.05))/I.R);
  return mix(.3,top,sst(e1,e0,d))}
const GRID=[];/* 粗格索引，查高度不必掃所有島 */
const gk=(i,j)=>(i+64)*128+j+64;
ISL.forEach(I=>{const c=4,q=I.far=Math.min(I.R*2.2,I.R*1.19+3.17);/* 再遠一定是海底 */for(let i=Math.floor((I.x-q)/c);i<=(I.x+q)/c;i++)for(let j=Math.floor((I.z-q)/c);j<=(I.z+q)/c;j++)(GRID[gk(i,j)]=GRID[gk(i,j)]||[]).push(I)});
ISL.forEach(I=>(I.pads||[]).forEach(p=>{p.y=rawH(I,p.x,p.z);if(!p.core)p.y=Math.max(p.y,I.H-.05)}));
function hAt(x,z,out){const L=Math.abs(x)<250&&Math.abs(z)<250?GRID[gk(Math.floor(x/4),Math.floor(z/4))]:null;let h=SEAB,who=null;if(L)for(const I of L){let q=rawH(I,x,z);if(I.pads)for(const p of I.pads){const dx=x-p.x,dz=z-p.z;if(dx<1&&dx>-1&&dz<1&&dz>-1){const d=Math.hypot(dx,dz);if(d<1)q=mix(q,p.y,sst(.95,.5,d))}}if(I===CASTLE&&x*x+(z+.6)*(z+.6)<90){q=mix(q,I.H,sst(4.4,3,Math.hypot(x,z+.6)));q=mix(q,I.H,sst(2,1.3,Math.hypot(x-TOWER.x,z-TOWER.z)))}if(q>h){h=q;who=I}}if(out)out.I=who;return h}
/* ---- 擺放 ---- */
const INST={};const DISCS=[],LAMPS=[];
function put(k,x,z,rot=0,s=1,o={}){const y=o.y??hAt(x,z);(INST[k]=INST[k]||[]).push([x,y+(o.dy||0),z,rot,s*(o.sx||1),s*(o.sy||1),s*(o.sz||o.sx||1),o.ph??hsh(x*91,z*57),...(o.tint||[1,1,1]),o.lit??1]);if(o.ao!==0)DISCS.push([x,z,(o.ao||.42)*s]);return y}
const pathPts=[];PATHS.forEach(p=>{for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/.3);for(let k=0;k<=n;k++)pathPts.push([mix(a[0],b[0],k/n),mix(a[1],b[1],k/n)])}});
/* 已占用與小徑都先分格，只比對附近的 */
const OC={},occ={push(...L){for(const o of L){const q=o[2]+1.3;for(let i=Math.floor((o[0]-q)/2);i<=(o[0]+q)/2;i++)for(let j=Math.floor((o[1]-q)/2);j<=(o[1]+q)/2;j++)(OC[gk(i,j)]=OC[gk(i,j)]||[]).push(o)}}};
const free=(x,z,r)=>{const L=OC[gk(Math.floor(x/2),Math.floor(z/2))];if(L)for(const o of L)if(Math.hypot(o[0]-x,o[1]-z)<o[2]+r)return false;return true};
const PC={};pathPts.forEach(p=>{const k=gk(Math.floor(p[0]),Math.floor(p[1]));(PC[k]=PC[k]||[]).push(p)});
const onPath=(x,z,r)=>{for(let i=Math.floor(x-r);i<=x+r;i++)for(let j=Math.floor(z-r);j<=z+r;j++){const L=PC[gk(i,j)];if(L)for(const p of L)if(Math.abs(p[0]-x)<r&&Math.abs(p[1]-z)<r)return true}return false};
/* 會跟著進度變的零件：位置、占位、亂數一律先擺好，之後只改顏色、亮度、大小（位置與進度脫鉤） */
const DYN=[],SAK=4;
function dyn(kind,u,l,k,...a){const n=DISCS.length;put(k,...a);const row=INST[k][INST[k].length-1],d=kind==='sak'||kind==='flag'?DISCS.splice(n,1)[0]:null;DYN.push({kind,u,l,key:k,i:INST[k].length-1,row,s:row.slice(4,7),ao:d})}
const sakN=u=>1+Math.round(3*(u.total?u.done/u.total:0));
/* 回傳這個零件的外觀有沒有變 */
function dress(d){const u=d.u,r=d.row,o=[r[4],r[5],r[6],r[8],r[9],r[10],r[11]].join();const tint=(a,b,c)=>{r[8]=a;r[9]=b;r[10]=c},show=v=>{for(let i=0;i<3;i++)r[4+i]=v?d.s[i]:0;d.vis=v};
  if(d.kind==='pad'){const on=!!u.on[d.l];on?tint(1.12,.98,.62):tint(1,1,1);r[11]=on?1:0}
  else if(d.kind==='lamp')r[11]=u.on[d.l]?1:0;
  else if(d.kind==='shrine'){const v=u.chest?1:u.open?.96:.6;tint(v,v,v);r[11]=u.chest?1:u.open?.6:.25}
  else if(d.kind==='chest')u.chest?tint(1,1,1):tint(.72,.72,.78);
  else if(d.kind==='sak')show(d.l<sakN(u));
  else if(d.kind==='flag')show(u.xs==='now');/* 紅旗＝這次要考 */
  return o!==[r[4],r[5],r[6],r[8],r[9],r[10],r[11]].join()}
/* 夜燈光點：固定的＋過關才亮的 */
const lampsNow=()=>LAMPS.concat(DYN.filter(d=>d.kind==='lamp'&&d.u.on[d.l]).map(d=>[d.row[0],d.row[1]+.48,d.row[2],1]),DYN.filter(d=>d.kind==='shrine'&&d.u.open).map(d=>[d.row[0],d.row[1]+.5,d.row[2]+.5,d.u.chest?1.3:.7]));
/* 貓頭鷹：NEXT＝全島的下一關；各科的下一關看 nextOf()。還沒開放的島心不站 */
let NEXT=null;
const padOf=(r,u,l)=>{const x=r&&r.units[u],p=x&&x.I.pads.find(p=>p.k===l);return p&&!(p.core&&!x.open)?{r,ui:u,l,p}:null};
const nextOf=r=>r&&r.nextAt?padOf(r,r.nextAt.u,r.nextAt.l):null;
const setNext=n=>{NEXT=n?padOf(R_.find(r=>r.id===n.r),n.u,n.l):null};setNext(IN.next);
ISL.forEach(I=>{const rr=rnd(Math.floor(I.s*999)+I.i*13+3),R=I.R;
  const scat=(n,kinds,r0,r1,rad,sc,test,du)=>{for(let k=0,t=0;k<n&&t<n*14;t++){const a=rr()*TAU,d=shoreR(I,a)*(r0+Math.sqrt(rr())*(r1-r0)),x=I.x+Math.cos(a)*d,z=I.z+Math.sin(a)*d;if(!free(x,z,rad)||onPath(x,z,rad*.55+.16)||(test&&!test(x,z,a)))continue;const key=kinds[Math.floor(rr()*kinds.length)],s=sc*(.82+rr()*.4);const ro=rr()*TAU,o={tint:[.92+rr()*.16,.92+rr()*.16,.92+rr()*.16]};if(du)dyn('sak',du,k,key,x,z,ro,s,o);else put(key,x,z,ro,s,o);occ.push([x,z,rad]);k++}};
  if(I.kind==='unit'){const r=I.r,u=I.u,big=R>4,pk=I.pk;
    I.pads.forEach(p=>{if(p.core){dyn('shrine',u,p.k,'shrine',p.x,p.z,0,big?1.1:.78*pk,{ao:.9});occ.push([p.x,p.z,.85*pk]);
        const tz=p.z+(big?1.75:.98*pk);put('torii',p.x,tz,0,big?.72:.5*pk,{ao:.4});occ.push([p.x,tz,.4*pk]);I.chest=[p.x+(big?1.25:.86*pk),p.z+.2];dyn('chest',u,p.k,'chest',...I.chest,-.35,big?.62:.5*pk);occ.push([p.x+.85*pk,p.z+.2,.35*pk]);return}
      dyn('pad',u,p.k,'pad',p.x,p.z,0,.82*pk,{dy:.02,ao:.62});occ.push([p.x,p.z,.62*pk]);
      const a=Math.atan2(p.z-I.z,p.x-I.x),lx=p.x+Math.cos(a-.75)*.62*pk,lz=p.z+Math.sin(a-.75)*.5*pk;dyn('lamp',u,p.k,'lampS',lx,lz,0,.62*pk,{ao:.3});occ.push([lx,lz,.28*pk])});
    /* 地標放在島心後方，不擋關卡 */
    const lm=r.lm[I.ui%r.lm.length],lx=I.x+(big?0:(I.ui%2?.95:-.95)),lz=I.z-R*(big?.52:.56),ls=big?1.25:(lm==='minka'||lm==='gate'?.92:lm==='school'?.62:.98)*pk;put(lm,lx,lz,big?0:(I.ui%2?-.2:.2),ls,{ao:big?2.2:1});occ.push([lx,lz,big?2.3:.95*pk]);if(big){occ.push([lx-1.5,lz,1.1],[lx+1.5,lz,1.1]);LAMPS.push([lx,hAt(lx,lz)+1.2,lz+1,1.6]);put('track',I.x-R*.02,I.z+R*.29,0,1.25,{ao:0,dy:.03});put('koi',I.x+R*.62,I.z-R*.33,-.5,1,{ao:.3});occ.push([I.x+R*.62,I.z-R*.33,.6])}
    else LAMPS.push([lx,hAt(lx,lz)+.6,lz,.8]);
    /* 完成越多，花樹越多：4 棵的位置永遠先占好，還沒到的大小設 0 */
    const back=(x,z,a)=>Math.sin(a)<-.05||Math.abs(Math.cos(a))>.86;
    scat(big?10:4,r.tall,.45,.8,.42,.78,back);big?scat(5,['sakura'],.5,.8,.45,.68,back):scat(SAK,['sakura'],.5,.8,.45,.68,back,u);
    scat(big?16:8,r.low,.3,.84,.2,.78);scat(big?6:3,['rock'],.8,1.05,.2,.7);
    if(I.ui%2===0||big){const p=I.pads[Math.min(1,I.pads.length-1)],a=2.25;for(let t=0;t<9;t++){const aa=a+t*.35,x=I.x+Math.cos(aa)*R*.3,z=I.z+Math.sin(aa)*R*.34;if(free(x,z,.24)){put(r.pet,x,z,(rr()-.5)*.8,big?.72:.52,{ph:1+rr()*9,ao:.45});occ.push([x,z,.3]);break}}}
    {const a=-2.62;dyn('flag',u,0,'flagRed',I.x+Math.cos(a)*R*.8,I.z+Math.sin(a)*R*.8,0,1.25,{ao:.2})}
    if(I.ui%3===1){const x=I.x+R*.05,z=I.z+R*.86;if(!onPath(x,z,.5))put('lanternP',x,z,0,.72,{ao:.2}),LAMPS.push([x,hAt(x,z)+.8,z,1.1])}}
  else if(I===CASTLE){put('castle',0,-.6,0,1,{ao:3.4,y:I.H});occ.push([0,-.6,3.2],[0,2.6,1.2]);put('pagoda',TOWER.x,TOWER.z,.25,.92,{ao:1.5,y:I.H});occ.push([TOWER.x,TOWER.z,1.5]);LAMPS.push([0,3,1.9,3.2],[TOWER.x,3.2,TOWER.z+.8,2.4],[0,I.H+.5,2,2]);
    put('torii',.2,5.15,0,1.25,{ao:.8});occ.push([.2,5.2,.9]);for(const s of[-1,1]){for(const z of[3.9,4.6])put('lampS',s*.85+.1,z,0,.8),LAMPS.push([s*.85+.1,I.H+.6,z,1]),occ.push([s*.85,z,.35])}
    put('shiba',1.75,3.75,-.3,.72,{ph:2});occ.push([1.75,3.75,.5]);put('cat',-1.75,3.8,.35,.66,{ph:5});occ.push([-1.75,3.8,.5]);
    put('stall',STALL.x,STALL.z,0,.78,{ao:.8});occ.push([STALL.x,STALL.z,.85],[STALL.x-.1,STALL.z+1.3,.9],[STALL.x-.2,STALL.z+2.5,.9]);LAMPS.push([STALL.x,I.H+.7,STALL.z+.5,1.3]);
    put('pav',4.7,-1.6,-.4,1.05,{ao:1});occ.push([4.7,-1.6,1.2]);
    scat(17,['sakura','sakura','pine','broad'],.5,.86,.62,1);scat(26,['ajisai','bush','flower','flower','rock'],.42,.88,.24,.95)}
  else if(I.kind==='mt'){const zh=I.reg==='zh';scat(zh?46:20,zh?['bamboo','bamboo','bamboo','pine']:['pine','crystal','broad'],.08,.84,.42,zh?1.25:1.15);if(!zh)scat(15,['crystal'],0,.7,.5,2.1);scat(10,['rock'],.8,1.05,.3,1.3);
    if(I.peak>4){const x=I.x+(zh?2.3:-2.2),z=I.z+R*.55;put(zh?'pav':'wheel',x,z,zh?.3:-.2,1.35,{ao:1.2});LAMPS.push([x,hAt(x,z)+.9,z+.5,1.6])}}
  else if(I.kind==='terrace'){[[-2.9,2.2,'minka',1.2],[-.9,3.6,'minka',1.1],[1.6,3.4,'house',1.05],[3.3,1.6,'minka',1.15],[-4,-.4,'houseR',1]].forEach(([x,z,k,s])=>{put(k,I.x+x,I.z+z,-.1+rr()*.3,s,{ao:1.1});occ.push([I.x+x,I.z+z,1.1]);LAMPS.push([I.x+x,hAt(I.x+x,I.z+z)+.5,I.z+z+.7,1.1])});
    put('shrine',I.x,I.z-.3,0,1.2,{ao:1});occ.push([I.x,I.z,1.3]);for(let k=0;k<4;k++)put('torii',I.x+.1,I.z+1+k*.62,0,.62,{ao:.3});occ.push([I.x,I.z+1.8,1.2]);LAMPS.push([I.x,hAt(I.x,I.z)+1,I.z+.6,1.3]);scat(17,['sakura','broad','pine'],.5,.88,.5,1.05,(x,z,a)=>Math.sin(a)<.12)}
  else if(I.kind==='grove'){scat(13,['sakura','broad','sakura','pine'],.1,.8,.6,1.1);scat(9,['flower','bush','rock'],.2,.95,.25,1)}
  else if(I.kind==='mid'){scat(2,['pine','sakura'],.35,.72,.35,.75);scat(3,['bush','rock','flower'],.3,.95,.18,.7);put('lampS',I.x+.5,I.z-.35,0,.6);LAMPS.push([I.x+.5,hAt(I.x+.5,I.z-.35)+.5,I.z-.35,.8])}});
LINKS.forEach(l=>{const x=(l.p[0]+l.q[0])/2,z=(l.p[1]+l.q[1])/2,a=-Math.atan2(l.q[1]-l.p[1],l.q[0]-l.p[0]),y0=Math.max(.2,hAt(...l.p)),y1=Math.max(.2,hAt(...l.q)),L=l.L+.9;(INST.bridge=INST.bridge||[]).push([x,(y0+y1)/2+.06,z,a,L,clamp(L/3.4,.62,1.5),.78,0,1,1,1,1])});
/* 海上：大鳥居、荷葉、小船、鴨子 */
(INST.torii).push([0,-.55,-14.2,0,3.4,3.4,3.4,0,1,1,1,1]);
{const rr=rnd(404);for(let k=0;k<60;k++){const x=(rr()-.5)*92,z=(rr()-.5)*56,h=hAt(x,z);if(h>-.35||h<-1.7)continue;if(k%3)(INST.lotus=INST.lotus||[]).push([x,0,z,rr()*TAU,.9,.9,.9,0,1,1,1,1]);else (INST.rock).push([x,-.25,z,rr()*TAU,1.6,1.6,1.6,0,1,1,1,1])}}
/* 會動的：[零件,中心x,中心z,半徑x,半徑z,速度,相位,大小] */
const FLOAT=[['boat',0,2,44,30,.022,0,2],['boat',0,2,44,30,.022,3.3,1.7],['boat',0,18,4.6,7,-.07,1,1.35],['duck',0,-.6,9.7,9.4,.045,1,1.1],['duck',0,-.6,9.7,9.4,.045,1.1,.75],['duck',0,-.6,9.7,9.4,.045,1.17,.75],['duck',0,-.6,9.7,9.4,.045,1.24,.75]];
DYN.forEach(d=>{dress(d);if(d.ao&&d.vis){DISCS.push(d.ao);d.ao=null}});/* 櫻花的接地陰影：現在看得到的先畫進底圖，之後長出來的由 update 補 */
