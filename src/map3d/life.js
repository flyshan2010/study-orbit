/* ===== 島上的生活：居民、動物、飛鳥（零件＋路線＋每幀更新） =====
   關節代號寫在 aM.y（這些材質用不到 uv）：1/2 腿、3/4 手、5 頭（act＝低頭角度）、6 尾巴、7 翅膀、8 上下揮（鋤頭、槌子）、9 晚上才出現的燈籠、10 左右掃、11 揮手
   aM.z＝轉軸：高度＋floor(前後×100)×10 */
M.CLOTH=15;/* 只有衣服會吃每個人的顏色 */
const lb=(g,L,y,fn,z=0)=>{const a=g.L,b=g.W;g.L=L;g.W=y+Math.floor(z*100)*10;fn();g.L=a;g.W=b};
const SKIN=lin(0xffdcbf),HAIR=lin(0x3b2a26),W1=[1,1,1];
function person(g,o){const cl=o.cl||W1,rb=o.robe,hair=o.hair||HAIR,sit=o.sit;g.L=0;g.W=0;
  /* 腿 */for(const s of[-1,1])lb(g,s<0?1:2,.32,()=>{if(sit){g.tube([[s*.1,.14,.05],[s*.12,.13,.36]],.075,6,o.pant||C.navy);g.ball(s*.12,.13,.4,.07,.07,.09,o.shoe||C.dwood,0,7,5);return}
    g.tube([[s*.095,.34,0],[s*.095,.08,0]],.066,6,o.pant||SKIN);g.ball(s*.095,.05,.035,.075,.055,.115,o.shoe||C.dwood,0,7,5)});
  /* 身體 */const y0=sit?.08:rb?.12:.26;g.lathe(0,0,[[0,y0],[rb?.215:.2,y0],[rb?.2:.195,.42],[.15,.6],[.08,.68]],12,cl,M.CLOTH);if(rb)g.lathe(0,0,[[.19,.4],[.197,.42],[.18,.52],[.165,.53]],12,o.obi||C.red);
  if(o.apron)g.ball(0,.4,.1,.15,.18,.12,o.apron,0,8,6);
  /* 手 */for(const s of[-1,1]){const work=o.work&&(s>0||o.both),L=work?o.work:s<0?4:3;lb(g,L,.6,()=>{const e=work&&o.work===11?[s*.36,.92,.05]:work||sit?[s*.17,.42,.27]:[s*.26,.36,.03];g.tube([[s*.15,.6,0],e],rb?.07:.058,6,cl,M.CLOTH,rb?.09:.055);g.ball(...e,.055,.055,.055,SKIN,0,6,5);if(work&&s>0&&o.tool)o.tool(g)})}
  /* 頭 */lb(g,5,.66,()=>{g.ball(0,.95,.02,.29,.27,.27,SKIN,0,14,9);if(!o.bald)g.ball(0,1.0,-.045,.315,.285,.285,hair,0,14,9);
    for(const s of[-1,1]){g.ball(s*.112,.93,.272,.034,.047,.024,C.black,M.GLOSS,6,5);g.ball(s*.185,.865,.232,.048,.03,.026,C.blush,0,6,4);if(!o.bald)g.ball(s*.19,1.09,.17,.13,.075,.1,hair,0,7,5)}
    g.ball(0,.852,.284,.03,.016,.012,C.dred,0,6,4);if(o.head)o.head(g)});
  if(o.extra)o.extra(g);
  if(o.lamp!==0)lb(g,9,.4,()=>{g.tube([[.2,.42,.12],[.33,.5,.36]],.016,4,C.dwood);g.ball(.33,.34,.36,.1,.12,.1,C.orange,M.LAMP,8,6)})}
const straw=(g,c=C.straw)=>g.lathe(0,0,[[.47,1.07],[.45,1.09],[.2,1.27],[0,1.36]],14,c);
const satchel=(g,c)=>{g.box(0,.36,-.24,.3,.3,.15,c,M.GLOSS,.05,1);g.box(0,.5,-.3,.26,.14,.05,dk(c,.75),M.GLOSS,.02,1)};
const capY=g=>{g.lathe(0,0,[[.4,1.09],[.38,1.12],[.31,1.14],[.27,1.24],[.15,1.32],[0,1.34]],14,C.yellow);g.lathe(0,0,[[.316,1.14],[.3,1.18]],14,C.red)};
/* 四足動物：大頭短腿 */
function beast(g,o){const h=o.h,l=o.l,b=o.b,w=o.w||.17,R=o.r||.22,hz=l*.95,hy=h+(o.up||.26),leg=o.leg||b;g.L=0;g.W=0;
  g.ball(0,h,0,w,w*.95,l,b,0,12,8);g.ball(0,h-.04,.02,w*.86,w*.8,l*.86,o.belly||b,0,10,7);
  for(const s of[-1,1])for(const f of[-1,1])lb(g,s*f>0?1:2,h,()=>{g.tube([[s*w*.62,h,f*l*.62],[s*w*.62,.05,f*l*.62]],o.lr||.05,6,leg);g.ball(s*w*.62,.035,f*l*.62+.015,(o.lr||.05)*1.2,.04,(o.lr||.05)*1.35,o.hoof||leg,0,6,4)});
  lb(g,5,h+.05,()=>{g.tube([[0,h+.02,l*.6],[0,hy-.05,hz]],w*.62,8,b);g.ball(0,hy,hz,R*1.05,R,R,b,0,13,9);if(o.sn)g.ball(0,hy-R*.32,hz+R*.75,R*.5,R*.4,R*.46,o.sn,0,8,6);g.ball(0,hy-R*.2,hz+R*(o.sn?1.18:.98),.035,.026,.025,o.nose||C.black,M.GLOSS,6,4);
    for(const s of[-1,1]){if(o.patch)g.ball(s*R*.45,hy+.01,hz+R*.78,.06,.07,.05,o.patch,0,7,5);g.ball(s*R*.45,hy+.02,hz+R*.9,.03,.04,.022,C.black,M.GLOSS,6,5);g.ball(s*R*.72,hy-R*.32,hz+R*.66,.04,.025,.03,C.blush,0,6,4);
      if(o.ear==='tri')g.at(T(s*R*.62,hy+R*.62,hz,0,1,0,-s*.35),()=>g.lathe(0,0,[[.09,0],[.05,.1],[0,.16]],7,o.earC||b));
      if(o.ear==='round')g.ball(s*R*.76,hy+R*.72,hz-.02,.085,.085,.05,o.earC||b,0,8,6);
      if(o.ear==='long')g.at(T(s*R*.4,hy+R*.8,hz-.04,0,1,-.25,-s*.18),()=>{g.ball(0,.14,0,.055,.19,.04,b,0,8,6);g.ball(0,.14,.022,.03,.14,.03,C.pink,0,6,5)});
      if(o.ear==='leaf')g.at(T(s*R*.95,hy+R*.45,hz-.03,0,1,0,-s*1.15),()=>g.ball(0,.07,0,.045,.11,.03,o.earC||b,0,7,5));
      if(o.horn)o.horn(g,s,hy,hz,R)}},l*.6);
  lb(g,6,h,()=>{const t=o.tail;if(t==='curl')g.ball(0,h+.17,-l*.92,.07,.1,.09,b,0,8,6);if(t==='long')g.tube([[0,h+.05,-l*.9],[0,h+.13,-l*1.25],[.02,h+.34,-l*1.4]],.033,6,b);if(t==='puff')g.ball(0,h+.06,-l*1.0,.07,.07,.07,o.tc||C.white,0,7,5);if(t==='cow'){g.tube([[0,h+.08,-l*.95],[0,h-.15,-l*1.12]],.02,5,b);g.ball(0,h-.18,-l*1.13,.04,.06,.04,C.dwood,0,6,4)}},l*.85);
  if(o.extra)o.extra(g,h,l)}
const bird=(g,b,tip,neck)=>{g.L=0;g.W=0;g.ball(0,0,0,.11,.1,.3,b,0,9,6);g.tube([[0,.02,.22],[0,.05,neck]],.045,6,b);g.ball(0,.06,neck,.075,.07,.09,b,0,8,6);g.at(T(0,.05,neck+.07,0,1,Math.PI/2),()=>g.lathe(0,0,[[.028,0],[0,.16]],5,C.orange));g.ball(0,0,-.34,.08,.025,.14,tip,0,6,4);
  lb(g,7,0,()=>{for(const s of[-1,1]){const N=[0,1,0];g.quad([s*.06,.03,.16],[s*.62,.05,.18],[s*.62,.05,-.06],[s*.06,.03,-.08],N,b);g.quad([s*.62,.05,.18],[s*1.0,.04,.04],[s*.95,.04,-.04],[s*.62,.05,-.06],N,b);g.quad([s*.06,.03,-.08],[s*.62,.05,-.06],[s*.6,.05,-.15],[s*.06,.03,-.17],N,tip);g.quad([s*.62,.05,-.06],[s*.95,.04,-.04],[s*.9,.04,-.1],[s*.6,.05,-.15],N,tip)}})};
Object.assign(PR,{
/* ---- 居民 ---- */
pupil:g=>person(g,{pant:C.navy,shoe:C.white,lamp:0,head:capY,extra:g=>satchel(g,C.black)}),
pupilG:g=>person(g,{pant:C.white,shoe:C.red,lamp:0,hair:lin(0x5a3a28),head:g=>{capY(g);for(const s of[-1,1]){g.ball(s*.33,.9,-.08,.085,.15,.085,lin(0x5a3a28),0,8,6);g.ball(s*.3,1.02,-.06,.045,.045,.045,C.red,0,6,4)}},extra:g=>{satchel(g,C.red);g.lathe(0,0,[[.27,.2],[.19,.42]],12,C.navy)}}),
lady:g=>person(g,{robe:1,obi:C.gold,work:12,head:g=>{g.ball(0,1.28,-.12,.14,.12,.14,HAIR,0,9,6);g.ball(.17,1.22,.06,.06,.06,.05,C.pink,0,7,5)},tool:g=>{/* 和傘 */g.tube([[.17,.4,.27],[.15,1.52,.08]],.016,4,C.wood);g.at(T(.15,1.36,.08,0,1,-.14),()=>{g.lathe(0,0,[[.62,0],[.42,.115],[.4,.125]],18,W1,M.CLOTH);g.lathe(0,0,[[.42,.115],[.28,.175]],18,C.white);g.lathe(0,0,[[.28,.175],[.03,.25],[0,.3]],18,W1,M.CLOTH);g.lathe(0,0,[[.02,.17],[.61,-.008]],18,dk(C.red,.6))})}}),
man:g=>person(g,{pant:lin(0x3a4a66),head:g=>g.lathe(0,0,[[.318,1.06],[.325,1.1],[.31,1.14]],14,C.white),extra:g=>g.box(0,.3,.185,.05,.34,.03,C.white,0,.01,1)}),
scholar:g=>person(g,{robe:1,obi:C.navy,head:g=>{g.box(0,1.2,-.04,.3,.16,.26,lin(0x2c3148),0,.05,1);for(const s of[-1,1])g.ball(s*.27,1.25,-.1,.13,.03,.05,lin(0x2c3148),0,7,4)},work:12,both:1,tool:g=>{g.at(T(0,.46,.33,0,1,-.5),()=>{g.box(0,0,0,.34,.03,.24,C.white,0,.01,1);for(const s of[-1,1])g.tube([[s*.18,.015,-.13],[s*.18,.015,.13]],.03,5,C.wood)})}}),
farmer:g=>person(g,{pant:lin(0x59708f),both:1,work:8,head:g=>straw(g),tool:g=>{g.tube([[0,.3,.18],[0,.62,.98]],.022,5,C.wood);g.box(0,.42,.98,.17,.2,.04,C.dstone,M.GLOSS,.01,1)}}),
porter:g=>person(g,{pant:lin(0x59708f),head:g=>straw(g),extra:g=>{/* 挑扁擔 */g.tube([[-.72,.66,-.02],[0,.72,-.02],[.72,.66,-.02]],.022,5,C.wood);for(const s of[-1,1]){for(const d of[-.1,.1])g.tube([[s*.7,.66,-.02],[s*.7+d,.34,-.02]],.008,3,C.dwood);g.lathe(s*.7,-.02,[[.1,.16],[.16,.34],[.15,.34],[0,.3]],10,C.straw);for(let k=0;k<4;k++)g.ball(s*.7+Math.cos(k*1.6)*.07,.35,-.02+Math.sin(k*1.6)*.07,.065,.06,.065,s<0?C.orange:C.lgreen,0,6,5)}}}),
smith:g=>person(g,{pant:lin(0x5b4a78),both:1,work:8,apron:C.dwood,head:g=>{g.lathe(0,0,[[.36,1.08],[.33,1.1],[.31,1.2],[.2,1.31],[0,1.35]],14,C.gold,M.GLOSS);g.ball(0,1.2,.29,.06,.06,.04,C.white,M.WIN,7,5)},tool:g=>{g.tube([[0,.34,.2],[0,.6,.8]],.024,5,C.wood);g.box(0,.5,.8,.12,.2,.3,C.dstone,M.GLOSS,.02,1)}}),
grandpa:g=>person(g,{robe:1,obi:C.dwood,hair:lin(0xe9e6e0),work:12,head:g=>g.ball(0,.8,.22,.12,.12,.07,C.white,0,8,6),tool:g=>g.tube([[.17,.42,.27],[.17,.02,.32]],.02,5,C.dwood)}),
miko:g=>person(g,{robe:1,obi:C.dred,cl:C.white,both:1,work:10,head:g=>{g.ball(0,.8,-.24,.12,.26,.09,HAIR,0,8,6);g.ball(0,.86,-.3,.08,.05,.05,C.red,0,6,4)},extra:g=>g.lathe(0,0,[[.235,.08],[.2,.4]],12,C.red),tool:g=>{g.tube([[.1,.72,.1],[.06,.14,.5]],.018,5,C.wood);g.at(T(.05,.0,.53,0,1,-.25),()=>g.lathe(0,0,[[.12,0],[.04,.2],[0,.21]],8,C.straw))}}),
vendor:g=>person(g,{pant:C.navy,apron:C.white,work:11,head:g=>g.lathe(0,0,[[.318,1.06],[.325,1.12],[.3,1.17]],14,C.red)}),
angler:g=>person(g,{sit:1,both:1,work:12,lamp:0,head:g=>straw(g),tool:g=>{g.tube([[.12,.34,.2],[.1,.8,.9],[.08,1.0,1.4]],.016,4,C.wood,0,.007);g.tube([[.08,1.0,1.4],[.08,-.35,1.55]],.005,3,C.white)}}),
/* ---- 動物 ---- */
dog:g=>beast(g,{h:.27,l:.26,b:lin(0xe39a4f),belly:lin(0xfff1dc),sn:lin(0xfff1dc),ear:'tri',tail:'curl',extra:(g,h,l)=>g.lathe(0,l*.8,[[.13,h+.08],[.14,h+.11],[.13,h+.14]],10,C.red)}),
kitty:g=>beast(g,{h:.22,l:.23,w:.14,r:.2,b:C.white,ear:'tri',earC:C.orange,tail:'long',nose:C.pink,up:.2,extra:(g,h)=>{g.ball(.03,h+.05,-.06,.13,.1,.12,C.orange,0,8,6)}}),
rabbit:g=>beast(g,{h:.17,l:.18,w:.14,r:.17,b:lin(0xf3ecff),ear:'long',tail:'puff',nose:C.pink,up:.14,lr:.045}),
deer:g=>beast(g,{h:.5,l:.33,w:.17,r:.2,up:.42,lr:.038,b:lin(0xc98a4e),belly:lin(0xf6e6cc),sn:lin(0xf6e6cc),hoof:C.dwood,ear:'leaf',tail:'puff',horn:(g,s,y,z,R)=>g.tube([[s*.07,y+R*.85,z-.02],[s*.14,y+R*1.5,z-.05],[s*.1,y+R*2.1,z-.02]],.02,5,C.dwood,0,.012),extra:(g,h,l)=>{for(let k=0;k<8;k++)g.ball((k%2?1:-1)*.1,h+.12,-l*.6+k*.055,.022,.016,.022,C.white,0,5,4)}}),
cow:g=>beast(g,{h:.42,l:.42,w:.26,r:.24,up:.16,lr:.07,b:lin(0x5a4a45),belly:lin(0x8a7468),sn:lin(0xf2cdb8),ear:'leaf',tail:'cow',hoof:C.black,horn:(g,s,y,z,R)=>g.tube([[s*.12,y+R*.8,z],[s*.27,y+R*1.15,z+.02],[s*.25,y+R*1.55,z+.05]],.032,6,C.cream,0,.012)}),
pandaW:g=>beast(g,{h:.29,l:.29,w:.23,r:.25,up:.2,lr:.085,b:C.white,leg:C.black,ear:'round',earC:C.black,patch:lin(0x35343c),tail:'puff',extra:(g,h)=>g.ball(0,h+.02,.14,.24,.225,.1,C.black,0,10,7)}),
hen:g=>{g.L=0;g.W=0;for(const s of[-1,1])lb(g,s<0?1:2,.16,()=>{g.tube([[s*.05,.16,0],[s*.05,.02,0]],.014,4,C.orange);g.ball(s*.05,.012,.03,.03,.012,.045,C.orange,0,5,3)});g.ball(0,.25,0,.14,.13,.18,C.white,0,10,7);g.ball(0,.34,-.18,.07,.12,.06,C.white,0,7,5);lb(g,5,.3,()=>{g.ball(0,.42,.13,.09,.11,.09,C.white,0,9,6);g.ball(0,.54,.13,.02,.05,.055,C.red,0,6,4);g.ball(0,.36,.22,.02,.035,.02,C.red,0,5,4);g.ball(0,.42,.235,.022,.018,.035,C.orange,0,6,4);for(const s of[-1,1])g.ball(s*.055,.45,.2,.014,.018,.012,C.black,M.GLOSS,5,4)},.08)},
chick:g=>{g.L=0;g.W=0;for(const s of[-1,1])lb(g,s<0?1:2,.1,()=>g.tube([[s*.04,.1,0],[s*.04,.0,.01]],.012,4,C.orange));g.ball(0,.15,0,.1,.09,.11,C.yellow,0,9,6);g.ball(0,.27,.05,.085,.08,.08,C.yellow,0,9,6);g.ball(0,.26,.14,.02,.014,.025,C.orange,0,5,4);for(const s of[-1,1])g.ball(s*.045,.29,.115,.012,.015,.01,C.black,M.GLOSS,5,4)},
crane:g=>{bird(g,C.white,lin(0x3c3f4a),.5);g.ball(0,.11,.5,.04,.03,.05,C.red,0,6,4);g.tube([[.03,-.03,-.25],[.03,-.02,-.62]],.013,4,C.black);g.tube([[-.03,-.03,-.25],[-.03,-.02,-.62]],.013,4,C.black)},
gull:g=>bird(g,C.white,lin(0x9fb0c0),.3),
butter:g=>{g.L=0;g.W=0;g.ball(0,0,0,.02,.02,.11,C.black,0,5,4);lb(g,7,0,()=>{for(const s of[-1,1]){const n=1;g.quad([s*.01,.01,.03],[s*.2,.02,.16],[s*.22,.02,.02],[s*.01,.01,-.01],[0,n,0],W1,M.CLOTH);g.quad([s*.01,.01,0],[s*.18,.02,0],[s*.14,.02,-.14],[s*.01,.01,-.05],[0,n,0],[.8,.8,.8],M.CLOTH)}})}
});
/* ---- 走路網：由小徑與橋接成，居民在路上遇到岔路就隨機選一條 ---- */
const NODE=[],BRG=[];
LINKS.forEach(l=>{const L=l.L+.9,b=INST.bridge.find(b=>Math.abs(b[0]-(l.p[0]+l.q[0])/2)<1e-6&&Math.abs(b[2]-(l.p[1]+l.q[1])/2)<1e-6);BRG.push({x:b[0],y:b[1],z:b[2],c:(l.q[0]-l.p[0])/l.L,s:(l.q[1]-l.p[1])/l.L,h:L/2,k:b[5]})});
const PADL=ISL.flatMap(I=>(I.pads||[]).filter(p=>!p.core));
function gy(x,z){let h=hAt(x,z);for(const p of PADL){const dx=x-p.x,dz=z-p.z;if(dx*dx+dz*dz<.2)h=Math.max(h,mix(h,p.y+.115,sst(.45,.37,Math.hypot(dx,dz))))}
  for(const b of BRG){const dx=x-b.x,dz=z-b.z,u=dx*b.c+dz*b.s;if(Math.abs(u)<b.h&&Math.abs(-dx*b.s+dz*b.c)<.44)h=Math.max(h,b.y+b.k*(.231*Math.sin((u/b.h*.5+.5)*Math.PI)+.09))}return h}
{const SEG=[],near=(x,z)=>{let n=NODE.find(n=>Math.hypot(n.x-x,n.z-z)<.12);if(!n){const o={};hAt(x,z,o);n={x,z,I:o.I,e:[]};NODE.push(n)}return n};
  const core=ISL.flatMap(I=>(I.pads||[]).filter(p=>p.core));
  PATHS.forEach(p=>{const e=p[p.length-1];if(p.length===2&&core.some(c=>c.x===e[0]&&Math.abs(c.z+.5-e[1])<1e-6))return;/* 島心那段有小鳥居，不走 */
    let q=p;if(p.length===4){/* 皇城的彎路：照畫出來的曲線走 */q=[p[0]];let a=p[0];for(let i=1;i<3;i++){const m=i===2?p[3]:[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2];for(let k=1;k<=5;k++){const t=k/5;q.push([0,1].map(j=>(1-t)*(1-t)*a[j]+2*t*(1-t)*p[i][j]+t*t*m[j]))}a=m}}
    for(let i=1;i<q.length;i++)SEG.push([q[i-1],q[i]])});
  LINKS.forEach(l=>SEG.push([l.p,l.q]));const V=SEG.flat();
  SEG.forEach(([a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.05)return;/* 別條路的端點落在這段上就切開 */
    const cut=[[0,a],[1,b]];V.forEach(v=>{const t=((v[0]-a[0])*dx+(v[1]-a[1])*dz)/L/L;if(t>.02&&t<.98&&Math.hypot(a[0]+dx*t-v[0],a[1]+dz*t-v[1])<.12)cut.push([t,v])});cut.sort((m,n)=>m[0]-n[0]);
    for(let i=1;i<cut.length;i++){const m=near(...cut[i-1][1]),n=near(...cut[i][1]);if(m!==n&&!m.e.includes(n)){m.e.push(n);n.e.push(m)}}})}
/* ---- 安排居民 ---- */
const ACT=[],LR=rnd(2026),pickOf=a=>a[Math.floor(LR()*a.length)];
const KIMONO=[0xe8708a,0x5f8fd0,0x8f7be0,0x4fa38c,0xf0a04a,0xd65a4a,0xf3c4d2,0x7fb35a].map(lin);
function addAct(k,mode,o={}){const a=Object.assign({k,mode,x:0,z:0,y:0,rot:0,s:.4,ph:LR()*TAU,am:0,act:0,wait:0,sp:.4,tint:pickOf(KIMONO),seed:LR()*9},o);ACT.push(a);return a}
const walker=(k,I,o={})=>{const N=NODE.filter(n=>n.I===I&&n.e.length);if(!N.length)return null;const n=pickOf(N),m=pickOf(n.e);return addAct(k,'walk',{n0:n,n1:m,d:0,lane:.06+LR()*.1,x:n.x,z:n.z,sp:.34+LR()*.14,...o})};
const okAt=(x,z,I,r=.14)=>{const o={},h=hAt(x,z,o);if(o.I!==I||h<.55)return false;const e=.14;return Math.abs(hAt(x+e,z)-h)<.12&&Math.abs(hAt(x,z+e)-h)<.12&&free(x,z,r)};
const spot=(I,r0,r1,test)=>{for(let t=0;t<160;t++){const a=LR()*TAU,d=shoreR(I,a)*(r0+Math.sqrt(LR())*(r1-r0)),x=I.x+Math.cos(a)*d,z=I.z+Math.sin(a)*d;if(okAt(x,z,I)&&!onPath(x,z,.22)&&(!test||test(a,x,z)))return[x,z]}return null};
const still=(k,I,r0,r1,o={},test)=>{const p=spot(I,r0,r1,test);if(!p)return null;occ.push([p[0],p[1],.26]);return addAct(k,'still',{x:p[0],z:p[1],rot:(LR()-.5)*1.6,...o})};
const roam=(k,I,r0,r1,o={},test)=>{const p=spot(I,r0,r1,test);return p?addAct(k,'roam',{I,r1,x:p[0],z:p[1],tx:p[0],tz:p[1],wait:LR()*4,sp:.22,rot:LR()*TAU,...o}):null};
const follow=(k,L,lag,o={})=>{if(!L)return null;L.tr=L.tr||[];return addAct(k,'follow',{L,lag,x:L.x,z:L.z,...o})};
/* 岸邊釣魚：面向海 */
const fish=I=>{for(let t=0;t<60;t++){const a=.35+LR()*2.4,r=shoreR(I,a)*.9,x=I.x+Math.cos(a)*r,z=I.z+Math.sin(a)*r,h=hAt(x,z);if(h<.35||onPath(x,z,.6)||!free(x,z,.25)||BRG.some(b=>Math.hypot(b.x-x,b.z-z)<b.h+.4))continue;occ.push([x,z,.3]);return addAct('angler','still',{x,z,rot:Math.PI/2-a,s:.42})}return null};
const chat=(I,a,b)=>{const p=spot(I,.3,.78,(q,x,z)=>okAt(x+.36,z,I)&&!onPath(x+.36,z,.2));if(!p)return;occ.push([p[0]+.18,p[1],.4]);addAct(a,'chat',{x:p[0],z:p[1],rot:Math.PI/2,s:.4});addAct(b,'chat',{x:p[0]+.4,z:p[1],rot:-Math.PI/2,s:.4})};
const KID={s:.33,kid:1};
{const RM0={},by=id=>RM0[id]?RM0[id].isl:[];R_.forEach(r=>RM0[r.id]=r);/* 有這一區才安排，少任何一科都能開 */
  /* 國語：書生、和傘姑娘、散步的貓熊 */by('zh').forEach((I,i)=>{walker(i%2?'lady':'scholar',I);walker(i%2?'man':'lady',I);if(i%3!==2)walker(i%2?'pupil':'pupilG',I,{...KID,sp:.5});if(i%3===0)walker('grandpa',I,{sp:.2,s:.38});if(i%4===1)fish(I);if(i%4===2)chat(I,'lady','scholar');if(i%3===1)roam('pandaW',I,.2,.8,{s:.62})});
  /* 數學：工匠敲打、挑貨、兔子 */by('ma').forEach((I,i)=>{still('smith',I,.3,.8,{s:.41});walker(i%2?'porter':'man',I);walker(i%2?'lady':'porter',I);if(i%2)walker('pupilG',I,{...KID,sp:.5});else roam('rabbit',I,.2,.82,{s:.7,sp:.5,hop:1});if(i%3===1)roam('rabbit',I,.2,.82,{s:.55,sp:.5,hop:1});if(i===3)fish(I)});
  /* 社會：村民、遛狗、母雞帶小雞 */by('so').forEach((I,i)=>{walker('porter',I);walker(i%2?'man':'lady',I);walker(i%2?'pupil':'pupilG',I,{...KID,sp:.5});const d=walker('grandpa',I,{sp:.26,s:.38});follow('dog',d,.4,{s:.48});const h=roam('hen',I,.2,.8,{s:.58,sp:.2});for(let k=1;k<4;k++)follow('chick',h,.1+k*.12,{s:.5});roam('kitty',I,.2,.8,{s:.48,sp:.3});if(i===1)fish(I);if(i%2===0)chat(I,'man','lady')});
  /* 校本：操場賽跑、上學的孩子 */by('xb').forEach((I,xi)=>{if(I.R<4){/* 校本變成好幾座小島：沒有操場，改成散步 */walker(xi%2?'pupilG':'pupil',I,{...KID,sp:.45});walker(xi%2?'pupil':'pupilG',I,{...KID,sp:.5});walker(xi%2?'man':'lady',I);roam('kitty',I,.3,.8,{s:.48,sp:.3});return}const c=[I.x-I.R*.02,I.z+I.R*.29];for(let k=0;k<4;k++)addAct(k%2?'pupilG':'pupil','loop',{...KID,cx:c[0],cz:c[1],a:1.31-k%3*.2,b:.75-k%3*.16,w:k*1.45,sp:.95-k*.06});for(let k=0;k<6;k++)walker(k%2?'pupilG':'pupil',I,{...KID,sp:.4+k*.04});walker('man',I);walker('lady',I);chat(I,'pupil','pupilG');chat(I,'pupilG','pupilG');still('miko',I,.35,.8);const d=walker('lady',I,{sp:.36});follow('dog',d,.4,{s:.48});roam('kitty',I,.3,.8,{s:.48,sp:.3});roam('hen',I,.3,.8,{s:.58,sp:.2})});
  /* 皇城：廣場人來人往、糰子攤、掃地的巫女、庭園的鹿 */{const I=CASTLE;['lady','man','scholar','lady','porter','grandpa'].forEach((k,i)=>walker(k,I,{trip:i>3,...(k==='grandpa'?{sp:.22,s:.38}:{})}));walker('pupil',I,{...KID,trip:1,sp:.52});walker('pupilG',I,{...KID,trip:1,sp:.5});
    addAct('vendor','still',{x:STALL.x,z:STALL.z-.24,rot:0});addAct('pupilG','still',{...KID,x:STALL.x-.2,z:STALL.z+.72,rot:Math.PI-.15});addAct('man','still',{x:STALL.x+.26,z:STALL.z+.76,rot:Math.PI+.2});addAct('miko','still',{x:-1.35,z:4.55,rot:.7});for(let k=0;k<3;k++)roam('deer',I,.62,.88,{s:.66,sp:.24});fish(I)}
  /* 遠景：梯田農夫與牛、鹿林、竹山貓熊、礦山工匠 */ISL.forEach(I=>{if(I.kind==='terrace'){for(let k=0;k<6;k++)still('farmer',I,.25,.74,{s:.5},k<5?a=>Math.sin(a)>.1:null);const front=(a,x,z)=>Math.sin(a)>.35;roam('cow',I,.62,.86,{s:.85,sp:.13},front);roam('cow',I,.62,.86,{s:.78,sp:.13},front);const h=roam('hen',I,.4,.8,{s:.8});for(let k=1;k<4;k++)follow('chick',h,.13+k*.13,{s:.66})}
    if(I.kind==='grove'){for(let k=0;k<(I.R>3?5:2);k++)roam('deer',I,.05,.8,{s:.62+LR()*.14,sp:.24});roam('rabbit',I,.1,.8,{s:.62,sp:.5,hop:1})}
    if(I.kind==='mt'&&I.reg==='zh')for(let k=0;k<2;k++)roam('pandaW',I,.4,.86,{s:.74,sp:.16});if(I.kind==='mt'&&I.reg==='ma')for(let k=0;k<2;k++)still('smith',I,.45,.86,{s:.46});if(I.kind==='mid'&&I.i%2)walker('man',I,{trip:1})})}
/* 船上的漁夫 */FLOAT.forEach((f,i)=>{if(f[0]==='boat')addAct('angler','boat',{f:i,s:.46*f[7]/1.35})});
/* 天空：白鶴人字隊、海鷗；花間蝴蝶 */
for(let g=0;g<2;g++)for(let k=0;k<5;k++)addAct('crane','fly',{cx:g?6:-4,cz:g?4:-4,a:g?30:24,b:g?17:13,y0:g?9.6:8.8,w0:g*2.6,lag:Math.ceil(k/2)*.05,side:(k%2?1:-1)*Math.ceil(k/2)*1.05,sp:g?-.052:.06,s:.52});
for(let k=0;k<6;k++)addAct('gull','fly',{cx:[-6,24,-26,8,34,-36][k],cz:[19,1,1,-12,24,-6][k],a:3+k%3,b:2.4+k%2,y0:3.2+k%3*.7,w0:k*1.7,lag:0,side:0,sp:k%2?.24:-.2,s:.42});
(INST.flower||[]).filter((_,i)=>i%4===0).slice(0,26).forEach(f=>addAct('butter','flit',{hx:f[0],hz:f[2],hy:f[1],s:.55,tint:pickOf([[1,.75,.2],[1,1,1],[.55,.75,1],[1,.6,.75]])}));
ACT.forEach(a=>a.noSh=['boat','fly','flit'].includes(a.mode)||a.k==='angler');ACT.sort((a,b)=>a.noSh-b.noSh);ACT.forEach((a,i)=>a.id=i);const WALK=ACT.filter(a=>a.mode==='walk');
/* ---- 每幀更新 ---- */
const angTo=(a,b,k)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return a+d*k};
function moveTo(a,x,z,dt,turn=7){const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);if(d>1e-5&&dt>0){a.rot=angTo(a.rot,Math.atan2(dx,dz),1-Math.exp(-dt*turn))}a.x=x;a.z=z;a.ph+=d*(5.6/a.s);const v=dt>0?Math.min(1,d/dt/(a.sp*.7)):0;a.am+=(v-a.am)*Math.min(1,dt*8);if(a.tr){a.dist=(a.dist||0)+d;const q=a.tr;if(!q.length||a.dist-q[0][2]>.04){q.unshift([a.x,a.z,a.dist]);if(q.length>40)q.pop()}}}
function floatPos(f,i,T){const a=f[6]+T*f[5],s=Math.sign(f[5]),dx=-Math.sin(a)*f[3]*s,dz=Math.cos(a)*f[4]*s;return[f[1]+Math.cos(a)*f[3],-.02+Math.sin(T*1.5+i*2)*.035,f[2]+Math.sin(a)*f[4],f[0]==='duck'?Math.atan2(dx,dz):Math.atan2(-dz,dx)+Math.PI]}
/* 踩地高度：三幀算一次，中間平滑補上 */
let LF=0,WARM=false;function yOf(a,f,dt){if(WARM)return;if(a.ty===undefined||(LF+a.id)%3===0){const n=f(a.x,a.z);if(a.ty===undefined)a.y=n;a.ty=n}a.y+=(a.ty-a.y)*(1-Math.exp(-dt*14))}
function lifeStep(dt,T,night){LF++;for(const a of ACT){a.y0f=0;switch(a.mode){
  case'walk':{if(a.wait>0){a.wait-=dt;a.am*=Math.exp(-dt*8);break}
    const p=a.n0,q=a.n1,dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz)||1;
    /* 前面有人就放慢，不疊在一起 */let v=a.sp;for(const o of WALK)if(o!==a){const ex=o.x-a.x,ez=o.z-a.z,e=ex*ex+ez*ez;if(e<.1&&(ex*dx+ez*dz>0||e<.01&&o.seed>a.seed)){v*=.15;break}}a.d+=v*dt;
    if(a.d>=L){a.d-=L;const I=q.I,op=q.e.filter(n=>n!==p&&(a.trip||n.I===I||a.kid&&n.I&&n.I.r===I.r));a.n0=q;a.n1=op.length?pickOf(op):p;if(LR()<.1)a.wait=.8+LR()*2.4;break}
    /* 靠右走，迎面不相撞；貓頭鷹站的那一關繞過去 */const t=a.d/L;let x=p.x+dx*t-dz/L*a.lane,z=p.z+dz*t+dx/L*a.lane;const g=W3.guide||(NEXT&&NEXT.p);if(g){const ex=x-g.x,ez=z-g.z,e=Math.hypot(ex,ez)||1;if(e<.5){x=g.x+ex/e*.5;z=g.z+ez/e*.5}}
    const k=1-Math.exp(-dt*5);moveTo(a,a.x+(x-a.x)*k,a.z+(z-a.z)*k,dt);yOf(a,gy,dt);break}
  case'roam':{const dx=a.tx-a.x,dz=a.tz-a.z,d=Math.hypot(dx,dz);if(a.wait>0){a.wait-=dt;a.am*=Math.exp(-dt*6);const e=a.wait>.7&&a.wait<a.w0-.4?.95:0;a.act+=(e-a.act)*Math.min(1,dt*3)}
    else if(d<.05){const n=[];for(let t=0;t<10&&!n.length;t++){const g=LR()*TAU,r=.22+LR()*1.4,x=a.x+Math.cos(g)*r,z=a.z+Math.sin(g)*r;let ok=Math.hypot(x-a.I.x,z-a.I.z)<a.I.R*a.r1;for(let m=1;m<=8&&ok;m++)ok=okAt(mix(a.x,x,m/8),mix(a.z,z,m/8),a.I,.1);if(ok)n.push(x,z)}if(n.length){a.tx=n[0];a.tz=n[1];a.go=1}else a.go=0;a.wait=a.w0=n.length?1.2+LR()*4:3}
    else{a.act*=Math.exp(-dt*6);const v=Math.min(a.sp*dt,d);moveTo(a,a.x+dx/d*v,a.z+dz/d*v,dt,5);if(a.hop)a.y0f=Math.abs(Math.sin(a.ph*.35))*.13}
    yOf(a,hAt,dt);break}
  case'follow':{const q=a.L.tr,D=a.L.dist||0;let h=null;for(let i=0;i<q.length;i++)if(D-q[i][2]>=a.lag){h=q[i];break}a.sp=a.L.sp;if(h){const k=1-Math.exp(-dt*7);moveTo(a,a.x+(h[0]-a.x)*k,a.z+(h[1]-a.z)*k,dt)}yOf(a,gy,dt);break}
  case'loop':{a.w-=a.sp*dt/((a.a+a.b)/2);moveTo(a,a.cx+Math.cos(a.w)*a.a,a.cz+Math.sin(a.w)*a.b,dt,12);yOf(a,hAt,dt);break}
  case'chat':a.act=Math.max(0,Math.sin(T*1.7+a.seed))*.16;if(!a.set){a.set=1;a.y=hAt(a.x,a.z)}break;
  case'still':if(!a.set){a.set=1;a.y=hAt(a.x,a.z)}break;
  case'boat':{const f=FLOAT[a.f],p=floatPos(f,FLOAT.filter((q,i)=>q[0]==='boat'&&i<a.f).length,T),c=Math.cos(p[3]),s=Math.sin(p[3]),u=.42*f[7];a.x=p[0]+u*c;a.z=p[2]-u*s;a.y=p[1]+.14*f[7];a.rot=p[3]+(a.f%2?Math.PI*.9:.2);break}
  case'fly':{const w=a.w0+T*a.sp-a.lag*Math.sign(a.sp)*(24/a.a),g=Math.sign(a.sp),tx=-Math.sin(w)*a.a*g,tz=Math.cos(w)*a.b*g,l=Math.hypot(tx,tz);a.x=a.cx+Math.cos(w)*a.a+tz/l*a.side;a.z=a.cz+Math.sin(w)*a.b-tx/l*a.side;a.y=a.y0+Math.sin(T*.5+a.w0)*.4;a.rot=Math.atan2(tx,tz);a.ph=T*(a.k==='crane'?4.2:5)+a.seed;a.am=.35+.65*sst(-.3,.5,Math.sin(T*.45+a.w0*2));break}
  case'flit':{const t=T*.5+a.seed*5,x=a.hx+Math.sin(t*1.3)*.5+Math.sin(t*2.9)*.16,z=a.hz+Math.cos(t*1.1)*.45,dx=x-a.x,dz=z-a.z;if(dx*dx+dz*dz>1e-7)a.rot=angTo(a.rot,Math.atan2(dx,dz),.1);a.x=x;a.z=z;a.y=a.hy+.42+Math.sin(t*3.1)*.12;a.ph=T*17+a.seed;a.am=1.5}}}}
function lifeFill(set,night,camR,see){const kid=1-sst(.65,.95,night),fs=clamp(camR/36,1,1.75),lamps=[];for(const m of set){let i=0,h=0;for(const a of m.acts){if(!see(a.x,a.y,a.z,1.6))continue;let s=a.s*(a.mode==='boat'||a.mode==='flit'||a.mode==='fly'?1:fs);if(a.kid||a.mode==='flit')s*=kid;if(s<.01)continue;if(!a.noSh)h++;m.f.set([a.x,a.y+a.y0f,a.z,a.rot,s,a.act,a.seed,a.ph,...a.tint,a.am],i*12);i++;
    if(night>.05&&m.lamp&&lamps.length<400){const c=Math.cos(a.rot),n=Math.sin(a.rot);lamps.push(a.x+(.33*c+.36*n)*s,a.y+.34*s,a.z+(-.33*n+.36*c)*s,1.15)}}m.c=m.far.c=i;m.sh=h}return lamps}
