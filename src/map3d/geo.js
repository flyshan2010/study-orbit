/* ===== 幾何工具：全部程式建模，沒有外部模型或圖片 ===== */
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const lin=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255].map(v=>Math.pow(v,2.2));
function rnd(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hsh=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hsh(i,j),hsh(i+1,j),u),mix(hsh(i,j+1),hsh(i+1,j+1),u),v)}
const fbm=(x,y)=>vnoise(x,y)*.55+vnoise(x*2.1+7,y*2.1+3)*.28+vnoise(x*4.3+1,y*4.3+9)*.17;
function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
/* 位移＋繞 y、x、z 旋轉＋縮放 */
function T(x=0,y=0,z=0,ry=0,s=1,rx=0,rz=0){const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx),cz=Math.cos(rz),sz=Math.sin(rz);
  const R=mul(mul(new Float32Array([cy,0,-sy,0,0,1,0,0,sy,0,cy,0,0,0,0,1]),new Float32Array([1,0,0,0,0,cx,sx,0,0,-sx,cx,0,0,0,0,1])),new Float32Array([cz,sz,0,0,-sz,cz,0,0,0,0,1,0,0,0,0,1]));
  for(let i=0;i<12;i++)R[i]*=s;R[12]=x;R[13]=y;R[14]=z;return R}
/* 材質代號（對應著色器） */
const M={CLAY:0,ROCK:3,TILE:4,WOOD:5,WALL:6,LAMP:7,STONE:8,WATER:9,GEM:10,THATCH:11,BLADE:12,WIN:13,GLOSS:14,LEAF:20,BLOOM:21,PINE:22,BAMBOO:23};
const C={wood:lin(0x9a6a43),dwood:lin(0x5d3d2a),red:lin(0xd8472f),dred:lin(0xa83224),white:lin(0xfdf8ec),cream:lin(0xf7e8c8),gold:lin(0xf2b632),stone:lin(0xb9b6ac),dstone:lin(0x8b8a86),navy:lin(0x3f5f95),teal:lin(0x3f8c8a),black:lin(0x23222b),pink:lin(0xffa9bd),blush:lin(0xff8f9c),green:lin(0x5a9444),dgreen:lin(0x356b42),lgreen:lin(0x86b34c),sky:lin(0x7fc4e8),purple:lin(0x8f7be0),orange:lin(0xf0913a),straw:lin(0xc9a262),yellow:lin(0xffd84d)};
const dk=(c,k)=>c.map(v=>v*k),mx=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
class Geo{
  /* f＝頂點（每點 12 個數），c＝頂點數，ix＝三角形索引：共用的頂點只算一次、只傳一次 */
  constructor(){this.f=new Float32Array(3072);this.c=0;this.ix=[];this.m=null}
  get n(){return this.ix.length}
  at(m,fn){const o=this.m;this.m=o?mul(o,m):m;fn();this.m=o;return this}
  v(p,n,c,m,u=0,w=0){this.ix.push(this.pv(p,n,c,m,u,w))}
  pv(p,n,c,m,u=0,w=0){if(this.L!==undefined){u=this.L;w=this.W}let[x,y,z]=p,[a,b,d]=n;const q=this.m;
    if(q){[x,y,z]=[q[0]*x+q[4]*y+q[8]*z+q[12],q[1]*x+q[5]*y+q[9]*z+q[13],q[2]*x+q[6]*y+q[10]*z+q[14]];[a,b,d]=[q[0]*a+q[4]*b+q[8]*d,q[1]*a+q[5]*b+q[9]*d,q[2]*a+q[6]*b+q[10]*d]}
    if(m<20||m>=30){const l=Math.hypot(a,b,d)||1;a/=l;b/=l;d/=l}
    let i=this.c*12,f=this.f;if(i===f.length){f=new Float32Array(i*2);f.set(this.f);this.f=f}f[i]=x;f[i+1]=y;f[i+2]=z;f[i+3]=a;f[i+4]=b;f[i+5]=d;f[i+6]=c[0];f[i+7]=c[1];f[i+8]=c[2];f[i+9]=m;f[i+10]=u;f[i+11]=w;return this.c++}
  /* 通用曲面：P(u,v)→[位置,法線,uv,顏色] */
  grid(nu,nv,P,col,m){if(this.lo){nu=nu>2?Math.max(3,Math.round(nu*this.lo)):nu;nv=nv>2?Math.max(2,Math.round(nv*this.lo)):nv}const s=this.c,X=this.ix,w=nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=P(i/nu,j/nv),t=q[2];this.pv(q[0],q[1],q[3]||col,m,t?t[0]:0,t?t[1]:0)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=s+j*w+i,b=a+w;X.push(a,a+1,b+1,a,b+1,b)}}
  ball(x,y,z,rx,ry,rz,col,m=0,nu=14,nv=9,lump=0,seed=0){ry=ry??rx;rz=rz??rx;this.grid(nu,nv,(u,v)=>{const t=v*Math.PI,a=u*TAU,sx=Math.sin(t)*Math.cos(a),sy=Math.cos(t),sz=Math.sin(t)*Math.sin(a),
      k=lump?1+lump*(Math.sin(sx*5+seed)+Math.sin(sy*6+seed*2)+Math.sin(sz*5+seed*3))/3:1;return[[x+sx*rx*k,y+sy*ry*k,z+sz*rz*k],[sx/rx,sy/ry,sz/rz],[u*4,v*2],lump?mx(dk(col,.72),col,sst(-.6,.8,sy)):null]},col,m)}
  /* 旋轉體：prof＝[[半徑,高],…]；法線平滑 */
  lathe(x,z,prof,n,col,m=0,rot=0){for(let k=0;k<prof.length-1;k++){const[a,b]=[prof[k],prof[k+1]];if(a[0]===b[0]&&a[1]===b[1])continue;const l=Math.hypot(b[0]-a[0],b[1]-a[1]),nr=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;
      this.grid(n,1,(u,v)=>{const t=rot+u*TAU,r=mix(a[0],b[0],v),c=Math.cos(t),s=Math.sin(t);return[[x+c*r,mix(a[1],b[1],v),z+s*r],[c*nr,ny,s*nr],[u*TAU*Math.max(a[0],b[0]),mix(a[1],b[1],v)]]},col,m)}}
  cyl(x,y,z,r0,r1,h,n,col,m=0,rot=0){this.lathe(x,z,[[r0,y],[r1,y+h],[0,y+h+.0001]],n,col,m,rot)}
  /* 圓角方塊（底面在 y） */
  box(x,y,z,w,h,d,col,m=0,r=.04,k=2){r=Math.min(r,w/2,h/2,d/2);const A=[],B=[];for(let q=0;q<4;q++)for(let j=0;j<=k;j++){const a=(q+j/k)*Math.PI/2;A.push([Math.cos(a),Math.sin(a),q===0||q===3?1:-1,q<2?1:-1])}A.push(A[0]);
    for(let h2=0;h2<2;h2++)for(let j=0;j<=k;j++){const t=(h2+j/k)*Math.PI/2;B.push([Math.sin(t),Math.cos(t),h2?-1:1])}
    const cy=y+h/2;const P=(a,b)=>{const nx=a[0]*b[0],ny=b[1],nz=a[1]*b[0],px=a[2]*(w/2-r)+nx*r,py=b[2]*(h/2-r)+ny*r,pz=a[3]*(d/2-r)+nz*r;return[[x+px,cy+py,z+pz],[nx,ny,nz],Math.abs(nx)>Math.abs(nz)?[pz,py+h/2]:[px,py+h/2]]};
    const s0=this.c,wd=A.length;for(const b of B)for(const a of A){const q=P(a,b);this.pv(q[0],q[1],col,m,q[2][0],q[2][1])}for(let j=0;j<B.length-1;j++)for(let i=0;i<wd-1;i++){const a=s0+j*wd+i,b=a+wd;this.ix.push(a,a+1,b+1,a,b+1,b)}
    const top=[[-1,-1],[1,-1],[1,1],[-1,1]].map(s=>[x+s[0]*(w/2-r),y+h,z+s[1]*(d/2-r)]),bot=top.map(p=>[p[0],y,p[2]]);for(const e of[0,1,2,0,2,3])this.v(top[e],[0,1,0],col,m,top[e][0],top[e][2]);for(const e of[0,1,2,0,2,3])this.v(bot[e],[0,-1,0],col,m)}
  quad(a,b,c,d,n,col,m=0,uv=[[0,0],[1,0],[1,1],[0,1]]){const q=[a,b,c,d];const s=this.c;for(let e=0;e<4;e++)this.pv(q[e],n,col,m,uv[e][0],uv[e][1]);this.ix.push(s,s+1,s+2,s,s+2,s+3)}
  tube(pts,r,n,col,m=0,r1=null){for(let k=0;k<pts.length-1;k++){const a=pts[k],b=pts[k+1],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,t=d.map(v=>v/l),ux=Math.abs(t[1])<.9?[0,1,0]:[1,0,0];
      let e=[t[1]*ux[2]-t[2]*ux[1],t[2]*ux[0]-t[0]*ux[2],t[0]*ux[1]-t[1]*ux[0]];const el=Math.hypot(...e);e=e.map(v=>v/el);const f=[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]];
      const R=i=>r1===null?r:mix(r,r1,i/(pts.length-1));this.grid(n,1,(u,v)=>{const w=u*TAU,c=Math.cos(w),s=Math.sin(w),N=[0,1,2].map(i=>e[i]*c+f[i]*s),q=R(k+v);return[[0,1,2].map(i=>mix(a[i],b[i],v)+N[i]*q),N,[u,v*l*2]]},col,m)}}
  /* 日式翹角屋頂：四坡，屋面微凹、簷角上翹；底面在 y */
  roof(x,y,z,w,d,h,o={}){const col=o.col||C.navy,rc=o.rc||dk(col,.7),up=o.up??h*.28,sw=d>w;if(sw)[w,d]=[d,w];const a=w/2,b=d/2,mt=o.mat??M.TILE,th=o.th??.07,lo=o.lo;
    const Y=(u,s)=>h*(.55*s+.45*s*s)+up*Math.pow(Math.abs(u),3)*(1-s)*(1-s),F=[(u,s)=>[u*(a-b*s),Y(u,s),b*(1-s)],(u,s)=>[u*(a-b*s),Y(u,s),-b*(1-s)],(u,s)=>[a-b*s,Y(u,s),u*b*(1-s)],(u,s)=>[-(a-b*s),Y(u,s),u*b*(1-s)]];
    const W=p=>sw?[x+p[2],y+p[1],z+p[0]]:[x+p[0],y+p[1],z+p[2]];
    F.forEach((P,fi)=>{const S=Math.hypot(b,h);const Q=(u0,s)=>{const u=u0*2-1,s2=Math.min(s,.97),e=.02,p=P(u,s),pu0=P(Math.max(-1,u-e),s2),pu1=P(Math.min(1,u+e),s2),pv0=P(u,Math.max(0,s2-e)),pv1=P(u,s2+e),du=pu1.map((v,i)=>v-pu0[i]),dv=pv1.map((v,i)=>v-pv0[i]);
        let n=[du[1]*dv[2]-du[2]*dv[1],du[2]*dv[0]-du[0]*dv[2],du[0]*dv[1]-du[1]*dv[0]];if(n[1]<0)n=n.map(v=>-v);if(sw)n=[n[2],n[1],n[0]];return[W(p),n,[fi<2?p[0]:p[2],s*S]]};
      this.grid(lo?4:12,lo?2:5,(u,v)=>Q(u,v),col,mt);
      this.grid(lo?2:8,1,(u,v)=>{const q=Q(u,v*.6);q[0][1]-=th;q[1]=[0,-1,0];return q},C.dwood,M.WOOD);
      const on=[[0,0,1],[0,0,-1],[1,0,0],[-1,0,0]][fi],no=sw?[on[2],0,on[0]]:on;this.grid(lo?4:12,1,(u,v)=>{const p=W(P(u*2-1,0));p[1]-=v*th;return[p,no]},rc,0)});
    const tr=o.tr??.035;for(const sx of[-1,1])for(const sz of[-1,1]){const pts=[];const kn=lo?2:5;for(let k=0;k<=kn;k++){const s=k/kn;pts.push(W([sx*(a-b*s),Y(1,s)+.015,sz*b*(1-s)]))}this.tube(pts,tr,lo?3:5,rc,0)}
    this.tube([W([-(a-b)-.05,h+.03,0]),W([a-b+.05,h+.03,0])],tr*1.7,6,rc,0);if(o.gold)for(const s of[-1,1])this.ball(...W([s*(a-b+.04),h+.09,0]),.07,.1,.07,C.gold,M.GLOSS,8,6)}
  /* 雙坡屋頂（合掌屋、山牆） */
  gable(x,y,z,w,d,h,o={}){const col=o.col||C.straw,mt=o.mat??M.THATCH,th=o.th??.12,a=w/2,b=d/2,l=Math.hypot(b,h);
    for(const s of[-1,1]){const n=[0,b/l,s*h/l];this.grid(4,5,(u,v)=>{const k=Math.sin(v*Math.PI)*.04;return[[x+mix(-a,a,u),y+h*v-k+th*.6,z+s*b*(1-v)],n,[mix(-a,a,u),v*l]]},col,mt);
      this.quad([x-a,y,z+s*b],[x+a,y,z+s*b],[x+a,y+th*.6,z+s*b],[x-a,y+th*.6,z+s*b],[0,-.2,s],dk(col,.6),mt);
      this.quad([x-a,y,z+s*b],[x+a,y,z+s*b],[x+a,y+h,z],[x-a,y+h,z],[0,-1,0],dk(col,.4),0);
      for(const e of[-1,1])this.quad([x+e*a,y,z+s*b],[x+e*a,y+h,z],[x+e*a,y+h+th*.6,z],[x+e*a,y+th*.6,z+s*b],[e,0,0],dk(col,.62),mt)}
    this.tube([[x-a-.03,y+h+th*.5,z],[x+a+.03,y+h+th*.5,z]],th*.55,7,o.rc||dk(col,.6),mt)}
  tri3(a,b,c,n,col,m=0){for(const p of[a,b,c])this.v(p,n,col,m,p[0],p[1])}
  /* 葉片雲團：n 張面向鏡頭的葉卡，法線取自球面（法線長度＝卡片大小） */
  leaves(x,y,z,rx,ry,rz,n,size,col,m,seed,core=true){const R=rnd(seed);if(core)this.ball(x,y,z,rx*.74,ry*.74,rz*.74,dk(col,.5),m===M.BLOOM?M.BLOOM+10:0,9,6);
    for(let i=0;i<n;i++){const yy=1-2*(i+.5)/n,rr=Math.sqrt(1-yy*yy),a=i*2.39996+R()*.5,nx=Math.cos(a)*rr,ny=yy,nz=Math.sin(a)*rr,k=.8+R()*.2,sz=size*(.8+R()*.45),
        p=[x+nx*rx*k,y+ny*ry*k,z+nz*rz*k],N=[nx*sz,(ny*.9+.12)*sz,nz*sz],l=Math.hypot(...N)/sz,nn=N.map(v=>v/l),c=dk(col,mix(.62,1.12,sst(-.8,.9,ny))*(.9+R()*.2));
      const s=this.c;this.pv(p,nn,c,m,0,0);this.pv(p,nn,c,m,1,0);this.pv(p,nn,c,m,1,1);this.pv(p,nn,c,m,0,1);this.ix.push(s,s+1,s+2,s,s+2,s+3)}}
}
