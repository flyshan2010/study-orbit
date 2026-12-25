/* ===== WebGL2 繪圖：即時陰影、四季、日夜、海水、葉片雲團 ===== */
const SEASON={
 spring:{n:'春',bloom:[lin(0xffb3cb),lin(0xffe3ec)],leaf:[1,1.06,.82],gr:[1.04,1.05,.9],snow:0,fx:0},
 summer:{n:'夏',bloom:[lin(0x4f9a3f),lin(0x9fd05a)],leaf:[.86,1.02,.8],gr:[.86,1,.78],snow:0,fx:1},
 autumn:{n:'秋',bloom:[lin(0xd9431f),lin(0xf7ab35)],leaf:[1.32,1.0,.62],gr:[1.24,1.0,.62],snow:0,fx:2},
 winter:{n:'冬',bloom:[lin(0xf3f7ff),lin(0xffd9e4)],leaf:[.82,.95,.95],gr:[.86,.95,.95],snow:1,fx:3}};
const TIME={
 day:{sun:[2.75,2.3,1.72],dir:[-.56,.66,.46],sky:[.4,.58,.86],gnd:[.27,.25,.19],s0:lin(0xd9f0fb),s1:lin(0x4fa3dd),deep:lin(0x1c7fb0),shal:lin(0x6fe0d2),fog:lin(0xcfe9f5),night:0,exp:.8},
 dusk:{sun:[2.9,1.5,.72],dir:[-.72,.45,.42],sky:[.46,.4,.62],gnd:[.3,.2,.18],s0:lin(0xffd3a1),s1:lin(0x7a7fc0),deep:lin(0x355f95),shal:lin(0xe8b99a),fog:lin(0xf6cfae),night:.55,exp:.84},
 night:{sun:[.42,.56,.95],dir:[-.42,.78,.4],sky:[.17,.25,.52],gnd:[.09,.11,.2],s0:lin(0x3a4f8f),s1:lin(0x0e1738),deep:lin(0x10254f),shal:lin(0x2f6b8f),fog:lin(0x2c3f78),night:1,exp:1.12}};
const COMMON=`precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec3 uSun,uDir,uSkyC,uGnd,uFog,uCam;uniform float uNight,uExp,uT,uFogK,uFogS,uSnow;uniform sampler2DShadow uSh;uniform sampler2D uNoi,uLmp;uniform mat4 uLVP;uniform float uTexel;uniform vec4 uBnd;
float shadow(vec3 p,vec3 n){vec3 q=p+n*.045+uDir*.03;vec4 l=uLVP*vec4(q,1.);vec3 c=l.xyz*.5+.5;if(c.x<.01||c.x>.99||c.y<.01||c.y>.99||c.z>1.)return 1.;float t=uTexel*1.1,z=c.z-.0009,s=texture(uSh,vec3(c.xy+vec2(-t,-t),z))+texture(uSh,vec3(c.xy+vec2(t,-t),z))+texture(uSh,vec3(c.xy+vec2(-t,t),z))+texture(uSh,vec3(c.xy+vec2(t,t),z));if(s<.001||s>3.999)return s*.25;s+=texture(uSh,vec3(c.xy,z))+texture(uSh,vec3(c.xy+vec2(-t,0.),z))+texture(uSh,vec3(c.xy+vec2(t,0.),z))+texture(uSh,vec3(c.xy+vec2(0.,-t),z))+texture(uSh,vec3(c.xy+vec2(0.,t),z));return s/9.;}
float cloudSh(vec3 p){float c=texture(uNoi,p.xz*.0085+vec2(uT*.0022,uT*.0009)).r;return mix(1.,.62,smoothstep(.52,.68,c)*(1.-uNight*.6));}
vec3 lampL(vec3 p){vec2 uv=(p.xz-uBnd.xy)*uBnd.zw;vec3 l=texture(uLmp,uv).rgb;return l*l*vec3(3.4,1.75,.62)*uNight*exp(-max(p.y-1.9,0.)*.5);}
vec3 lit(vec3 a,vec3 n,vec3 p,float wrap,float ao){float s=shadow(p,n)*cloudSh(p);float d=max((dot(n,uDir)+wrap)/(1.+wrap),0.);vec3 am=mix(uGnd,uSkyC,n.y*.5+.5)*ao;vec3 v=normalize(uCam-p);float rim=pow(1.-max(dot(n,v),0.),3.)*.22*max(n.y*.5+.5,0.);return a*(uSun*d*s+am+lampL(p)*(.45+.55*max(n.y,0.))+uSkyC*rim);}
vec3 fin(vec3 c,vec3 p){float d=length(uCam-p);float f=1.-exp(-pow(max(d-uFogS,0.)*uFogK,1.35));c=mix(c,uFog*1.05,f);c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));float g=dot(c,vec3(.3,.59,.11));return mix(vec3(g),c,1.1);}
`;
const H3='#version 300 es\n';
const VSP=H3+`precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aM;layout(location=4)in vec4 i0;layout(location=5)in vec4 i1;layout(location=6)in vec4 i2;
uniform mat4 uVP;uniform vec3 uR,uU;uniform float uT,uBob,uWind,uLife,uFlat,uNt;uniform vec3 uDir,uCam;out vec3 vN,vP,vC,vM;out vec2 vL;flat out float vS;
void main(){float c=cos(i0.w),s=sin(i0.w);vec3 sc=uLife>.5?vec3(i1.x):i1.xyz;vec3 q=aP*sc;vec3 ln=aN;
 if(uLife>.5){float L=floor(aM.y+.5),pz=floor(aM.z/10.),py=aM.z-pz*10.;pz*=.01;float am=i2.a,ph=i1.w,S=sin(ph),D=max(py-aP.y,0.);vec3 b=aP;
  if(L==1.||L==2.){float k=L==1.?1.:-1.;b.z+=S*k*.85*am*D;b.y+=max(cos(ph)*k,0.)*.28*am*D;}else b.y+=abs(cos(ph))*.035*min(am,1.)*(L==7.?0.:1.);
  if(L==3.||L==4.)b.z+=S*(L==3.?1.:-1.)*.75*am*D;
  float an=0.;if(L==5.)an=i1.y;if(L==8.)an=-.55+.75*sin(uT*3.2+i1.z*3.+.5*sin(uT*3.2+i1.z*3.));if(an!=0.){float cc=cos(an),ss=sin(an);vec2 r=vec2(b.y-py,b.z-pz);b.y=py+r.x*cc-r.y*ss;b.z=pz+r.x*ss+r.y*cc;ln=vec3(aN.x,aN.y*cc-aN.z*ss,aN.y*ss+aN.z*cc);}
  if(L==6.)b.x+=sin(uT*9.+i1.z*5.)*.45*max(abs(b.z)-pz,0.);
  if(L==7.){float f=sin(ph)*am*.75;b.y+=abs(b.x)*f;b.x*=1.-.22*abs(f);}
  if(L==9.&&uNt<.5)b=vec3(0.,.4,0.);
  if(L==10.){float w=sin(uT*2.6+i1.z)*.42,cc=cos(w),ss=sin(w);b.xz=vec2(b.x*cc+b.z*ss,-b.x*ss+b.z*cc);}
  if(L==11.)b.x+=sin(uT*7.+i1.z)*.4*max(b.y-py,0.);
  q=b*sc;}if(uBob>.5&&i1.w>0.){float b=abs(sin(uT*2.1+i1.w*3.));q.y+=b*.12*sc.y;float k=1.+(b-.5)*.05;q=vec3(q.x/k,q.y*k,q.z/k);}
 vec3 p=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c)+i0.xyz;vM=aM;vS=0.;vec3 n=ln;
 if(aM.x>=19.5&&aM.x<29.5){float z=length(aN)*sc.y;vec2 k=aM.yz*2.-1.;float r=fract(sin(dot(aP,vec3(12.9,78.2,37.7)))*43758.5);vS=r;float a=r*6.283+sin(uT*1.3+i0.x+aP.x*3.)*.09*uWind;float ca=cos(a),sa=sin(a);k=vec2(k.x*ca-k.y*sa,k.x*sa+k.y*ca);p+=(uR*k.x+uU*k.y)*z;p.x+=sin(uT*1.1+i0.x*.7+i0.z*.4)*.035*aP.y*uWind;n=normalize(aN);}
 else{n=normalize(ln/max(sc,vec3(.01)));if(uLife<.5&&aM.x>11.5&&aM.x<12.5)p.xz+=vec2(sin(uT*1.6+i0.x*1.3+i0.z),cos(uT*1.2+i0.x))*.05*aM.z*uWind;}
 vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vP=p;vC=uLife>.5&&aM.x<14.5?aC:aC*i2.rgb;vL=vec2(uLife>.5?1.:i2.a,aP.y);
 if(uFlat>.5){/* 會動的角色：把身體沿日光壓平在地上當影子 */float h=max(p.y-i0.y,0.);p.xz-=uDir.xz/max(uDir.y,.3)*h;p.y=i0.y+.02;p+=normalize(uCam-p)*.09;}
 gl_Position=uVP*vec4(p,1.);}`;
const FSD=H3+`precision highp float;uniform vec3 uShc;out vec4 o;void main(){o=vec4(uShc,1.);}`;
const LEAFA=`float leafA(vec3 m,out float lum){float id=floor(m.x+.5)-20.;vec2 uv=(vec2(mod(id,2.),floor(id*.5))+clamp(m.yz,.01,.99))*.5;vec2 dx=dFdx(uv)*512.,dy=dFdy(uv)*512.;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));vec4 t=texture(uLeaf,uv);lum=t.r;return t.g*(1.+lod*.32);}`;
const FSP=H3+COMMON+`in vec3 vN,vP,vC,vM;in vec2 vL;flat in float vS;uniform sampler2D uLeaf;uniform vec3 uB0,uB1,uLf;out vec4 o;`+LEAFA+`
void main(){float m=floor(vM.x+.5);vec3 n=normalize(vN),a=vC;vec2 uv=vM.yz;vec3 e=vec3(0.),ex=vec3(0.);bool lf=m>19.5&&m<29.5;float wrap=.25,ao=mix(.62,1.,smoothstep(0.,.5,vL.y));
 if(lf){float lum;float al=leafA(vM,lum);if(al<.42)discard;bool bl=m>20.5&&m<21.5;if(bl)a=mix(uB0,uB1,fract(vS*7.3))*dot(vC,vec3(.333));else a*=uLf;a*=.55+.75*lum;if(uSnow>.5&&!bl)a=mix(a,vec3(.86,.92,1.),smoothstep(.25,.7,n.y+lum*.25-.15)*.9);
  vec3 v=normalize(uCam-vP);float tr=pow(max(dot(-uDir,v),0.),2.)*.35+.12;ex=a*uSun*tr*.3*(1.-uNight);wrap=.45;ao=mix(.62,1.1,n.y*.5+.5);}/* 打光只在最後呼叫一次，著色器小、載具編譯快 */
 if(m>30.5&&m<31.5){a=mix(uB0,uB1,.2)*.5;ao=.7;}
 else if(m==3.){vec3 w=abs(n);vec3 t=texture(uNoi,vP.xz*.35).rgb*w.y+texture(uNoi,vP.xy*.35).rgb*w.z+texture(uNoi,vP.zy*.35).rgb*w.x;a*=.55+t.g*.95;}
 else if(m==4.){float r=fract(uv.x*7.5);float k=sin(r*3.1416);float row=fract(uv.y*6.);a*=.62+.5*k;a*=mix(.72,1.05,smoothstep(0.,.25,row));n=normalize(n+vec3((r-.5)*.5,0.,0.));}
 else if(m==5.){float g=texture(uNoi,vec2(uv.x*1.7,uv.y*.22)+a.r).g;a*=.72+g*.55;}
 else if(m==6.){a*=.93+.14*texture(uNoi,uv*.6).g;}
 else if(m==8.){vec2 q=uv*vec2(2.6,3.1);q.x+=floor(q.y)*.47+texture(uNoi,uv*.13).r*1.3;vec2 f=fract(q),i=floor(q);float ed=min(min(f.x,1.-f.x)*1.1,min(f.y,1.-f.y));a*=mix(.42,.8+.38*fract(sin(dot(i,vec2(12.98,78.23)))*4375.5),smoothstep(.02,.13,ed))*(.85+.3*texture(uNoi,uv*.9).g);}
 else if(m==11.){float g=texture(uNoi,vec2(uv.x*3.2,uv.y*.35)).g;a*=.55+g*.85;a*=mix(.75,1.,smoothstep(0.,.18,fract(uv.y*3.)));}
 else if(m==12.){a=mix(a*.55,a*1.15,uv.y)*uLf;wrap=.6;ao=mix(.6,1.,uv.y);if(uSnow>.5)a=mix(a,vec3(.85,.9,1.),uv.y*.85);}
 else if(m==10.){vec3 v=normalize(uCam-vP);float f=pow(1.-abs(dot(n,v)),2.);a=mix(a,vec3(1.),f*.45);e=a*(.12+.75*uNight+.3*f);vec3 h=normalize(uDir+v);e+=uSun*pow(max(dot(n,h),0.),40.)*.6;}
 if(!lf&&uSnow>.5&&m!=7.&&m!=13.&&m!=12.&&vL.y>.09){float s=smoothstep(.52,.82,n.y+texture(uNoi,vP.xz*.4).g*.25-.1);if(m==4.||m==11.||m==3.||m==8.||m==5.||m==0.)a=mix(a,vec3(.88,.93,1.),s*(m==0.||m==5.?.35:.93));}
 if(m==7.){e=a*mix(.25,2.4,vL.x)*mix(.35,1.,uNight);a=mix(vec3(.75,.72,.66),a,.35+.65*vL.x);}
 if(m==13.){e=vec3(2.6,1.45,.5)*uNight*.95;a=mix(a*.8,vec3(.55,.62,.7),.25*(1.-uNight));}
 if(m==33.)e=vec3(.7);
 if(m==34.){a=mix(a*.92,vec3(1.,.78,.2),vL.x);e=vec3(1.4,.9,.25)*vL.x*(.12+.7*uNight);}
 vec3 c=lit(a,n,vP,wrap,ao)+ex;if(m==14.){vec3 v=normalize(uCam-vP),h=normalize(uDir+v);c+=uSun*pow(max(dot(n,h),0.),48.)*.4;c+=a*uSkyC*pow(1.-max(dot(n,v),0.),3.)*.5;}
 o=vec4(fin(c+e,vP),1.);}`;
const FSS=H3+`precision highp float;in vec3 vN,vP,vC,vM;in vec2 vL;flat in float vS;uniform sampler2D uLeaf;`+LEAFA+`void main(){if(vM.x>=19.5&&vM.x<29.5){float l;if(leafA(vM,l)<.42)discard;}}`;
const VST=H3+`precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in vec3 aM;uniform mat4 uVP;out vec3 vN,vP,vC,vM;out vec2 vL;flat out float vS;void main(){vN=aN;vP=aP;vC=aC;vM=aM;vL=vec2(0.);vS=0.;gl_Position=uVP*vec4(aP,1.);}`;
const FST=H3+COMMON+`in vec3 vN,vP,vC,vM;uniform sampler2D uSpl;uniform vec3 uGr;out vec4 o;
void main(){vec3 n=normalize(vN);vec2 uv=(vP.xz-uBnd.xy)*uBnd.zw;vec4 sp=texture(uSpl,uv);vec4 n1=texture(uNoi,vP.xz*.11),n2=texture(uNoi,vP.xz*.53),n3=texture(uNoi,vP.xz*2.1);
 vec3 gr=vC*uGr*(.72+.4*n1.g+.34*(n2.g-.5)+.42*(n3.g-.5));gr=mix(gr,gr*vec3(1.35,1.2,.7),smoothstep(.55,.75,n1.r)*.5);
 vec3 w=abs(n);w/=w.x+w.y+w.z;vec3 rk=vec3(vM.x,vM.y,vM.z);float st=texture(uNoi,vec2((vP.x+vP.z)*.16,vP.y*.75)).g,cr=texture(uNoi,vec2((vP.x-vP.z)*.7,vP.y*.5)).r;rk*=.3+.62*st+.42*(cr-.4);rk*=mix(.6,1.,smoothstep(.1,.7,vP.y));
 vec3 sand=vec3(.74,.59,.36)*(.86+.2*n3.g+.12*n2.r);
 float slope=1.-n.y;float g=smoothstep(.36,.5,vP.y+(n2.g-.5)*.16);float r=smoothstep(.27,.44,slope+(n2.r-.5)*.14)*smoothstep(.12,.34,vP.y);
 vec3 a=mix(sand,gr,g);
 if(uSnow>.5)a=mix(a,vec3(.87,.93,1.),smoothstep(.34,.56,vP.y+(n2.g-.5)*.2)*(.8+.2*n2.r)*smoothstep(.55,.8,n.y));
 vec3 pth=vec3(.58,.44,.28)*(.78+.34*n3.r+.1*n2.g);if(uSnow>.5)pth=mix(pth,vec3(.8,.82,.86),.45);float pk=smoothstep(.36,.62,sp.r+(n3.g-.5)*.32);a=mix(a,a*.62,smoothstep(.12,.4,sp.r)*(1.-pk)*.5);a=mix(a,pth,pk*(1.-r*.6));
 a=mix(a,rk,r);if(uSnow>.5)a=mix(a,vec3(.87,.93,1.),r*smoothstep(.55,.8,n.y+n2.g*.3-.1)*.8);
 if(sp.b>.5&&n.y>.965&&vP.y>1.){vec2 q=vP.xz*vec2(5.2,5.2);float pl=smoothstep(.32,.12,length(fract(q)-.5));vec3 wat=mix(uSkyC*.42,vec3(.2,.3,.25),.45);vec3 rice=vec3(.36,.6,.12)*uGr;if(uSnow>.5){wat=vec3(.75,.82,.92);rice=vec3(.6,.55,.4);}a=mix(wat,rice,pl*.9);}
 float wet=smoothstep(.17,.02,vP.y);a*=mix(1.,.62,wet);
 float ao=1.-sp.g*.62;vec3 c=lit(a,n,vP,.18,ao);c*=mix(1.,ao,.35);
 o=vec4(fin(c,vP),1.);}`;
const VSW=H3+`precision highp float;layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1.);}`;
const FSW=H3+COMMON+`in vec3 vP;uniform sampler2D uHgt;uniform vec3 uDeep,uShal,uS0,uS1;out vec4 o;
void main(){vec2 uv=(vP.xz-uBnd.xy)*uBnd.zw;vec2 ed=smoothstep(vec2(0.),vec2(.03),uv)*smoothstep(vec2(0.),vec2(.03),1.-uv);float in_=ed.x*ed.y;float h=mix(-2.3,texture(uHgt,clamp(uv,0.,1.)).r*2.8-2.3,in_);float d=max(-h,0.);float dist=length(uCam-vP);
 vec2 a=texture(uNoi,vP.xz*.06+vec2(uT*.008,uT*.005)).rg,b=texture(uNoi,vP.xz*.17-vec2(uT*.013,-uT*.009)).rg,c3=texture(uNoi,vP.zx*.41+vec2(uT*.02,0.)).rg;vec2 w=(a-.5)*.9+(b-.5)*.6+(c3-.5)*.35;float fl=1./(1.+dist*.018);vec3 n=normalize(vec3(w.x*.42*fl,1.,w.y*.42*fl));vec3 v=normalize(uCam-vP);
 float big=texture(uNoi,vP.xz*.012).g;vec3 col=mix(uDeep*(.8+.4*big),uShal,exp(-d*1.45));col=mix(col,vec3(.86,.76,.55)*mix(1.,.35,uNight)*uSkyC*.9+.05,exp(-d*7.5)*.55);
 float ca=1.-abs(texture(uNoi,vP.xz*.3+w*.12+uT*.01).r-texture(uNoi,vP.xz*.27-w*.1-uT*.012).g)*7.;col+=uShal*max(ca,0.)*.3*exp(-d*1.6)*(1.-uNight*.7);
 float sh=shadow(vec3(vP.x,.02,vP.z),vec3(0.,1.,0.))*cloudSh(vP);col*=mix(.62,1.,sh);
 float fr=.03+.75*pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);vec3 sk=mix(uS0,uS1,clamp(r.y*1.3,0.,1.));col=mix(col,sk,fr);
 vec3 hv=normalize(uDir+v);float sp=pow(max(dot(n,hv),0.),220.);col+=uSun*sp*.55*sh;float gl=pow(max(dot(normalize(vec3(w.x*.9,1.,w.y*.9)),hv),0.),700.);col+=uSun*gl*1.3*sh;
 float edge=d*2.2+(b.x-.5)*.55;float f=smoothstep(.17,.06,edge);float wv=sin(edge*8.5-uT*1.05+a.x*5.);f=max(f,smoothstep(.72,.97,wv)*smoothstep(1.55,.25,edge)*.62*smoothstep(.35,.62,c3.x+.12));col=mix(col,vec3(1.)*(uSkyC*.62+uSun*.26*sh+.04),f*.92*in_);
 col+=lampL(vec3(vP.x,.3,vP.z))*(.22+.35*c3.x);
 o=vec4(fin(col,vP),1.);}`;
const VSK=H3+`precision highp float;const vec2 P[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.));out vec2 vQ;void main(){vQ=P[gl_VertexID];gl_Position=vec4(vQ,.99999,1.);}`;
const FSK=H3+COMMON+`in vec2 vQ;uniform vec3 uS0,uS1,uF,uR,uU;uniform vec2 uTan;out vec4 o;void main(){vec3 d=normalize(uF+uR*vQ.x*uTan.x+uU*vQ.y*uTan.y);float y=max(d.y,0.);vec3 c=mix(uS0,uS1,pow(clamp(y*2.2,0.,1.),.7));float s=max(dot(d,uDir),0.);c+=uSun*(pow(s,700.)*1.6+pow(s,9.)*.05);
 vec2 q=d.xz/(y+.16);float cl=texture(uNoi,q*.045+uT*.0012).r*.6+texture(uNoi,q*.13-uT*.0016).g*.4;c=mix(c,mix(uS0,vec3(1.),.7)*(1.-uNight*.72),smoothstep(.52,.7,cl)*smoothstep(.0,.12,y)*.85);
 vec2 g=floor(d.xz/(y+.3)*70.);float st=fract(sin(dot(g,vec2(12.98,78.23)))*43758.5);c+=vec3(1.,.95,.85)*step(.988,st)*uNight*uNight*smoothstep(.02,.2,y)*(.6+.4*sin(uT*2.+st*900.));
 o=vec4(fin(c,uCam+d),1.);}`;
/* 光暈、雲、飄落物：點精靈 */
const VSG=H3+`precision highp float;layout(location=0)in vec4 aG;uniform mat4 uVP;uniform float uPx,uT,uK;out float vA;void main(){gl_Position=uVP*vec4(aG.xyz,1.);gl_PointSize=clamp(aG.w*uPx/gl_Position.w,1.,480.);vA=.85+.15*sin(uT*2.3+aG.x*9.);}`;
const FSG=H3+`precision highp float;in float vA;uniform float uK;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),2.4);o=vec4(vec3(1.,.62,.22)*a*vA*uK,0.);}`;
const VSC=H3+`precision highp float;layout(location=0)in vec4 aG;uniform mat4 uVP;uniform float uPx,uT,uNear;out float vS;out float vF;void main(){vec3 p=aG.xyz;p.x+=sin(uT*.03+aG.x)*2.;gl_Position=uVP*vec4(p,1.);gl_PointSize=clamp(aG.w*uPx/gl_Position.w,1.,900.);vS=fract(aG.x*7.31);vF=smoothstep(uNear*.45,uNear*.8,gl_Position.w);}`;
const FSC=H3+`precision highp float;in float vS,vF;uniform sampler2D uNoi;uniform vec3 uSkyC,uSun;uniform float uExp;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float n=texture(uNoi,gl_PointCoord*.42+vS).r*.6+texture(uNoi,gl_PointCoord*1.1+vS).g*.4;float d=length(q*vec2(1.,1.55));float a=smoothstep(1.,.25,d+(.5-n)*1.15);float l=smoothstep(.7,-.7,q.y+(n-.5)*.7);vec3 c=mix(uSkyC*1.25,uSun*.62+uSkyC*.7,l)*uExp;c=c/(1.+c*.55);o=vec4(pow(c,vec3(1./2.2)),a*.8*vF);}`;
const VSF=H3+`precision highp float;uniform mat4 uVP;uniform float uT,uPx,uFx;uniform vec3 uC,uBox;out float vR,vA;float h(float n){return fract(sin(n*127.1)*43758.5);}void main(){float i=float(gl_VertexID);vec3 r=vec3(h(i+1.),h(i+57.),h(i+113.));float sp=uFx<.5?.55:uFx<1.5?-.12:uFx<2.5?.75:.6;vec3 p=r*uBox;p.y=mod(p.y-uT*sp*(.7+.6*r.x),uBox.y);p.x+=sin(uT*(.5+r.y)+r.z*6.3)*.7+uT*.25;p.z+=cos(uT*(.4+r.x)+r.y*6.3)*.5;p.xz=mod(p.xz-uC.xz+uBox.xz*.5,uBox.xz)+uC.xz-uBox.xz*.5;gl_Position=uVP*vec4(p,1.);gl_PointSize=clamp((uFx<1.5&&uFx>.5?.5:.17)*uPx/gl_Position.w,1.5,34.);vR=uT*(1.+r.z*2.)+r.x*6.3;vA=r.y;}`;
const FSF=H3+`precision highp float;in float vR,vA;uniform float uFx,uNight,uL;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float c=cos(vR),s=sin(vR);vec2 k=vec2(q.x*c-q.y*s,q.x*s+q.y*c);if(uFx>.5&&uFx<1.5){float a=pow(max(1.-length(q),0.),3.)*(.4+.6*abs(sin(vR*1.3)));o=vec4(vec3(1.,.95,.45)*a,a*mix(.0,1.,uNight));return;}float d=uFx>2.5?length(q):length(k*vec2(1.,1.9));if(d>1.)discard;vec3 col=uFx<.5?mix(vec3(1.,.72,.82),vec3(1.,.9,.94),vA):uFx<2.5?mix(vec3(.86,.3,.12),vec3(.97,.7,.2),vA):vec3(1.);o=vec4(col*uL,(uFx>2.5?.9-.5*d:.95));}`;
/* 貼圖上的圓形漸層：uKind 0＝夜燈照地的光（相加）、1＝接地陰影（濾色）；和一開始畫布上的漸層同一條曲線 */
const VSB=H3+`precision highp float;layout(location=0)in vec4 aG;uniform vec4 uBnd;uniform float uPx;void main(){vec2 p=(aG.xy-uBnd.xy)*uBnd.zw*2.-1.;gl_Position=vec4(p,0.,1.);gl_PointSize=aG.z*2.*uPx;}`;
const FSB=H3+`precision highp float;uniform float uKind;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;if(uKind<.5){float a=d<.4?mix(.8,.35,d/.4):mix(.35,0.,(d-.4)/.6);o=vec4(vec3(a),0.);}else o=vec4(0.,.85*(1.-clamp(d*1.35-.35,0.,1.)),0.,0.);}`;
/* ---- 向量 ---- */
function persp(f,a,n,F,ox=0,oy=0){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,ox,oy,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0])}
function lookM(e,c){let f=[c[0]-e[0],c[1]-e[1],c[2]-e[2]];const l=Math.hypot(...f);f=f.map(v=>v/l);let r=[-f[2],0,f[0]];const q=Math.hypot(...r)||1;r=r.map(v=>v/q);const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];const d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];return{m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-d(r,e),-d(u,e),d(f,e),1]),r,u,f}}
const BND=[-46,-30,92,60];/* x0,z0,寬,深 */
const RD=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const W3={ok:false,q:0,t:0,season:'spring',time:'day',shDirty:true,ox:0,oy:0},FOV=33*Math.PI/180;
const CAM={az:0,el:.86,r:78,tx:0,ty:.6,tz:1,goal:null};
function makeNoise(){const N=256,d=new Uint8Array(N*N*4);const per=(s,f)=>{const g=[];const R=rnd(s);for(let i=0;i<f*f;i++)g.push(R());return(x,y)=>{const u=x*f,v=y*f,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b),G=(m,n)=>g[((n%f)+f)%f*f+((m%f)+f)%f];return mix(mix(G(i,j),G(i+1,j),p),mix(G(i,j+1),G(i+1,j+1),p),q)}};
  const A=[4,8,16,32].map((f,i)=>per(11+i,f)),B=[8,16,32,64].map((f,i)=>per(31+i,f)),k=[.5,.27,.15,.08];for(let y=0;y<N;y++)for(let x=0;x<N;x++){let a=0,b=0;for(let i=0;i<4;i++){a+=A[i](x/N,y/N)*k[i];b+=B[i](x/N,y/N)*k[i]}const o=(y*N+x)*4;d[o]=clamp((a-.5)*1.5+.5,0,1)*255;d[o+1]=clamp((b-.5)*1.5+.5,0,1)*255;d[o+2]=255-d[o+1];d[o+3]=255}return d}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* 葉片：一張畫布同時存明暗（紅）與形狀（綠），不必把像素讀回來再組 */
function makeLeaf(){const S=512,cv=canvas(S,S),c=cv.getContext('2d'),R=rnd(8);c.fillStyle='#8a0000';c.fillRect(0,0,S,S);
  const leaf=(cx,cy,x,y,a,l,w,g)=>{c.save();c.beginPath();c.rect(cx*256+3,cy*256+3,250,250);c.clip();c.translate(cx*256+x,cy*256+y);c.rotate(a);c.fillStyle=`rgb(${g},255,0)`;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.45,-w,l,0);c.quadraticCurveTo(l*.45,w,0,0);c.fill();c.globalCompositeOperation='multiply';c.strokeStyle='rgba(0,255,0,.18)';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(l*.9,0);c.stroke();c.restore()};
  for(let i=0;i<34;i++){const a=R()*TAU,d=Math.sqrt(R())*78;leaf(0,0,128+Math.cos(a)*d,128+Math.sin(a)*d,a+(R()-.5)*1.6,38+R()*16,17+R()*6,110+R()*145|0)}
  for(let i=0;i<17;i++){const a=R()*TAU,d=Math.sqrt(R())*84,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,o=R()*6,g=150+R()*105|0;for(let k=0;k<5;k++)leaf(1,0,x,y,o+k*TAU/5,30+R()*4,15,g)}
  for(let i=0;i<60;i++){const a=R()*TAU,d=R()*22;leaf(0,1,128+Math.cos(a)*d,128+Math.sin(a)*d,a+(R()-.5)*.5,70+R()*34,5,100+R()*150|0)}
  for(let i=0;i<20;i++){const a=R()*TAU,d=R()*52;leaf(1,1,128+Math.cos(a)*d,120+Math.sin(a)*d,Math.PI/2+(R()-.5)*2.4,62+R()*36,10+R()*4,110+R()*145|0)}
  return cv}
/* 清晰度階梯：載具跑不動時只降像素密度，畫面內容不變 */
const DPR=[2,1.6,1.3,1,.8];
W3.resize=()=>{const cv=W3.cv,p=cv.parentElement,w=p.clientWidth,h=p.clientHeight;if(!w||!h)return;const d=Math.min(window.devicePixelRatio||1,DPR[W3.q]);W3.w=w;W3.h=h;W3.dpr=d;cv.width=Math.round(w*d);cv.height=Math.round(h*d)};
/* 準備工作切成小段，每段約 24 毫秒就讓出一次，開場畫面與按鈕才不會卡住 */
let TK=0;const MC=new MessageChannel(),MQ=[];MC.port1.onmessage=()=>MQ.shift()();
/* 答題中（HOLD）整個停住；真正花在準備的時間超過 LIMIT 就放棄（改用平面地圖） */
const LIMIT=20000,HOLD={on:false,t0:performance.now(),at:0,sum:0,q:[]};
const spent=()=>performance.now()-HOLD.t0-HOLD.sum-(HOLD.on?performance.now()-HOLD.at:0);
const hold=v=>{if(v===HOLD.on)return;HOLD.on=v;if(v)HOLD.at=performance.now();else{HOLD.sum+=performance.now()-HOLD.at;HOLD.q.splice(0).forEach(f=>f())}};
const tick=()=>{if(HOLD.on)return new Promise(f=>HOLD.q.push(()=>{TK=performance.now();f()}));if(performance.now()-TK<24)return null;if(!W3.ready&&spent()>LIMIT)throw new Error('3D 準備超過 20 秒');
  return new Promise(f=>{MQ.push(()=>{TK=performance.now();f()});MC.port2.postMessage(0)})};
async function initGL(cv,prog_=()=>{}){const gl=cv.getContext('webgl2',{antialias:true,alpha:false,stencil:true,powerPreference:'high-performance'});if(!gl)return false;W3.gl=gl;W3.tm=[];const mark=(n,p)=>{W3.tm.push([n,Math.round(performance.now())]);if(p)prog_(p)};TK=performance.now();mark('起');
  /* 著色器先全部送出去讓載具在背景編譯，要用的時候才驗收 */const PX=gl.getExtension('KHR_parallel_shader_compile');
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},SV={};
  const prog=(v,f)=>{const p=gl.createProgram(),a=SV[v]=SV[v]||sh(gl.VERTEX_SHADER,v),b=SV[f]=SV[f]||sh(gl.FRAGMENT_SHADER,f);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);return{p,a,b}};
  const fin_=o=>{const p=o.p;if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error([gl.getProgramInfoLog(p),gl.getShaderInfoLog(o.a),gl.getShaderInfoLog(o.b)].join());o.u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const m=gl.getActiveUniform(p,i).name;o.u[m]=gl.getUniformLocation(p,m)}};
  const P={prop:prog(VSP,FSP),ps:prog(VSP,FSS),flat:prog(VSP,FSD),ter:prog(VST,FST),ts:prog(VST,FSS),wat:prog(VSW,FSW),sky:prog(VSK,FSK),cloud:prog(VSC,FSC)};
  /* 花瓣與夜燈光暈等地圖出現後再補，不拖慢第一眼 */W3.late=async()=>{const Q={glow:prog(VSG,FSG),fall:prog(VSF,FSF),spot:prog(VSB,FSB)};if(PX)await ready_(Q);for(const k in Q)fin_(Q[k]);Object.assign(P,Q);if(W3.owe){W3.owe=0;repaint()}};const ready_=async Q=>{for(let n=0;n<400&&Object.values(Q).some(o=>!gl.getProgramParameter(o.p,PX.COMPLETION_STATUS_KHR));n++)await new Promise(f=>setTimeout(f,8))};
  mark('著色器',.05);await tick();const vbo=a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return b},att=(i,n,st,of,dv)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,st,of);if(dv)gl.vertexAttribDivisor(i,1)};
  const geoA=()=>{att(0,3,48,0);att(1,3,48,12);att(2,3,48,24);att(3,3,48,36)},insA=(ib,o=0)=>{gl.bindBuffer(gl.ARRAY_BUFFER,ib);for(let i=0;i<3;i++)att(4+i,4,48,o+i*16,1)};
  /* 同一份幾何再配一組實例資料（畫面內的、陰影內的、一座島的草…） */const twin=(m,ib,o)=>{const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);geoA();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.eb);insA(ib,o);return va},dynB=n=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,n,gl.DYNAMIC_DRAW);return b};
  let tris=0;const mesh=(k,arr,dyn,lo,sib)=>{const g=new Geo();g.lo=lo;PR[k](g);const va=gl.createVertexArray();gl.bindVertexArray(va);const vb=vbo(g.f.subarray(0,g.c*12));geoA();const eb=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(g.ix),gl.STATIC_DRAW);
    const f=sib?sib.f:arr.length&&arr[0].length?new Float32Array(arr.flat()):new Float32Array(arr);/* 之後 update() 直接改這份 */let ib=sib&&sib.ib;if(!ib){ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,f,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)}insA(ib);const c=f.length/12;tris+=g.n/3*c;return{k,va,vb,eb,n:g.n,c,ib,f}};
  /* 只挑看得到的實例 */const cull=(m,v,see)=>{const a=m.f;v.c=0;for(let i=0;i<a.length;i+=12)if(a[i+4]&&see(a[i],a[i+1],a[i+2],Math.max(a[i+4],a[i+5],a[i+6])*2.8+.3)){v.f.set(a.subarray(i,i+12),v.c*12);v.c++}gl.bindBuffer(gl.ARRAY_BUFFER,v.ib);if(v.c)gl.bufferSubData(gl.ARRAY_BUFFER,0,v.f,0,v.c*12)};
  const MESH={};W3.mesh=MESH;const PETS=['panda','bunny','cat','shiba'],LEAFY=['sakura','broad','pine','bamboo','ajisai','bush','flower'],stat=[],pets=[];
  for(const k of Object.keys(INST).filter(k=>!PETS.includes(k)).sort((a,b)=>LEAFY.includes(a)-LEAFY.includes(b))){const m=mesh(k,INST[k]);m.leaf=LEAFY.includes(k);if(m.c>6)for(const w of['vis','cast']){const ib=dynB(m.f.byteLength);m[w]={n:m.n,c:0,f:new Float32Array(m.f.length),ib,va:twin(m,ib)}}stat.push(m);MESH[k]=m;await tick()}
  for(const k of PETS)if(INST[k])pets.push(mesh(k,INST[k]));mark('景物',.3);await tick();
  const fk=[...new Set(FLOAT.map(f=>f[0]))],flo=fk.map(k=>mesh(k,FLOAT.filter(f=>f[0]===k).map(()=>new Array(12).fill(0)),true));
  const owl=mesh('owl',[[0,0,0,0,1,1,1,1,1,1,1,1]],true);await tick();
  const life=[];for(const k of new Set(ACT.map(a=>a.k))){const A=ACT.filter(a=>a.k===k),m=mesh(k,new Float32Array(A.length*12),true,.8),t1=tris;await tick();m.far=mesh(k,null,true,.5,m);tris=t1;m.acts=A;m.sh=A.filter(a=>!a.noSh).length;m.lamp=!A[0].kid&&['lady','man','scholar','farmer','porter','smith','grandpa','miko','vendor'].includes(k);life.push(m);await tick()}W3.life=life;mark('居民',.5);
  /* 先走 24 秒讓大家散開；還沒上畫面，不算踩地高度 */WARM=true;for(let i=0;i<(RD?120:60);i++){lifeStep(.4,i*.4,0);await tick()}WARM=false;mark('熱身',.58);
  const fuji=mesh('fuji',[[-62,-6,-265,0,120,95,120,0,1,1,1,1]]);
  /* 草：只在靠近時畫；每座島一段，看不到的島不畫（內圈寫成一般函式，載具才會幫它加速） */const gr=[],tuf=[],R66=rnd(66);
  const grassOf=(I,n)=>{const R=R66,c=I.grass;for(let i=0;i<n;i++){const a=R()*TAU,d=Math.sqrt(R())*I.R*.97,x=I.x+Math.cos(a)*d,z=I.z+Math.sin(a)*d,y=onPathFast(x,z)?0:hAt(x,z);if(y<.55)continue;const e=.12;if(Math.abs(hAt(x+e,z)-y)>.07||Math.abs(hAt(x,z+e)-y)>.07)continue;const k=.8+R()*.4;gr.push(x,y,z,R()*TAU,1,.75+R()*.6,1,0,c[0]*k/C.green[0]*.8,c[1]*k/C.green[1],c[2]*k/C.green[2]*.8,1)}};
  for(const I of ISL){const g0=gr.length;grassOf(I,Math.floor(I.R*I.R*(I.kind==='mt'?14:30)));if(gr.length>g0)tuf.push({I,o:g0/12,c:(gr.length-g0)/12});await tick()}
  const grass=mesh('tuft',gr);tris-=grass.n/3*grass.c;tuf.forEach(t=>{t.n=grass.n;t.va=twin(grass,grass.ib,t.o*48)});
  mark('草',.68);await tick();/* 地形網格：先隔點算一遍；四周都是深海的點用內插就好，其餘照實算 */
  const st=.2,nx=Math.round(BND[2]/st),nz=Math.round(BND[3]/st),W=nx+1,H=new Float32Array(W*(nz+1)),who=new Uint8Array(W*(nz+1)),o={I:null},ex=(i,j)=>{const k=j*W+i;H[k]=hAt(BND[0]+i*st,BND[1]+j*st,o);who[k]=o.I?o.I.i:0},DP=-1.3;
  const row0=j=>{for(let i=0;i<=nx;i+=2)ex(i,j)},row1=j=>{const c=(j&1?j-1:j)*W,d=(j&1?j+1:j)*W;for(let i=j&1?0:1;i<=nx;i+=j&1?1:2){const a=i&1?i-1:i,b=i&1?i+1:i,p=H[c+a],q=H[c+b],r=H[d+a],s=H[d+b];if(p<DP&&q<DP&&r<DP&&s<DP)H[j*W+i]=(p+q+r+s)/4;else ex(i,j)}};
  for(let j=0;j<=nz;j+=2){row0(j);await tick()}for(let j=0;j<=nz;j++){row1(j);await tick()}
  const id=new Int32Array(W*(nz+1)).fill(-1);let tv=new Float32Array(12*32768),tn=0,ti=new Uint32Array(196608),tc=0;
  const add=(i,j)=>{const k=j*W+i;if(id[k]>=0)return id[k];const a=H[i?k-1:k]-H[i<nx?k+1:k],b=2*st,c=H[j?k-W:k]-H[j<nz?k+W:k],l=Math.sqrt(a*a+b*b+c*c),I=ISL[who[k]],g=I.grass,r=I.rock,q=tn*12;if(q===tv.length){const t=new Float32Array(q*2);t.set(tv);tv=t}
    tv[q]=BND[0]+i*st;tv[q+1]=H[k];tv[q+2]=BND[1]+j*st;tv[q+3]=a/l;tv[q+4]=b/l;tv[q+5]=c/l;for(let n=0;n<3;n++){tv[q+6+n]=g[n];tv[q+9+n]=r[n]}return id[k]=tn++};
  const rowT=j=>{for(let i=0;i<nx;i++){const k=j*W+i;if(H[k]<-.45&&H[k+1]<-.45&&H[k+W]<-.45&&H[k+W+1]<-.45)continue;const a=add(i,j),b=add(i+1,j),c=add(i+1,j+1),d=add(i,j+1);if(tc+6>ti.length){const t=new Uint32Array(tc*2);t.set(ti);ti=t}const f=Math.abs(H[k]-H[k+W+1])<Math.abs(H[k+1]-H[k+W]);ti[tc++]=a;ti[tc++]=b;ti[tc++]=f?c:d;ti[tc++]=f?a:b;ti[tc++]=c;ti[tc++]=d}};
  for(let j=0;j<nz;j++){rowT(j);await tick()}
  const ter={va:gl.createVertexArray(),n:tc};gl.bindVertexArray(ter.va);vbo(tv.subarray(0,tn*12));geoA();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ti.subarray(0,tc),gl.STATIC_DRAW);tris+=tc/3;W3.tris=Math.round(tris);W3.by=[...stat,...pets].map(m=>[m.k,m.c,Math.round(m.n/3*m.c/1000)]).sort((a,b)=>b[2]-a[2]).slice(0,14);
  mark('地形',.85);await tick();const wat={va:gl.createVertexArray()};gl.bindVertexArray(wat.va);{const s=700,q=[[-s,-s],[s,-s],[s,s],[-s,-s],[s,s],[-s,s]].flatMap(p=>[p[0],0,p[1]]);vbo(new Float32Array(q));att(0,3,12,0)}
  const pts=a=>{const v={va:gl.createVertexArray(),n:a.length};gl.bindVertexArray(v.va);vbo(new Float32Array(a.flat()));att(0,4,16,0);return v};
  const lampG=()=>{const L=lampsNow();return new Float32Array(L.flatMap(l=>[l[0],l[1],l[2],l[3]*1.5]))},glow={va:gl.createVertexArray(),b:gl.createBuffer(),n:0},putGlow=()=>{const a=lampG();glow.n=a.length/4;gl.bindBuffer(gl.ARRAY_BUFFER,glow.b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW)};gl.bindVertexArray(glow.va);putGlow();att(0,4,16,0);gl.bindVertexArray(null);
  const cl=[];{const R=rnd(21);for(const[x,z,s]of[[-46,-22,1.1],[-47,27,1.25],[46,28,1.2],[48,-6,1],[12,-31,1.1],[-12,-33,1.15],[-49,2,.9],[3,33,.8],[36,-33,1.2],[-34,-34,1.2],[60,14,1.2],[-62,14,1.3]])for(let i=0;i<7;i++)cl.push([x+(R()-.5)*11*s,3.6+R()*2,z+(R()-.5)*3.4*s,(5+R()*5)*s]);cl.sort((a,b)=>a[2]-b[2])}const clouds=pts(cl);const empty=gl.createVertexArray();
  /* 貼圖 */const tex=(u,w,h,int,fmt,dat,o={})=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(dat&&dat.getContext)gl.texImage2D(gl.TEXTURE_2D,0,int,fmt,gl.UNSIGNED_BYTE,dat);else gl.texImage2D(gl.TEXTURE_2D,0,int,w,h,0,fmt,o.ty||gl.UNSIGNED_BYTE,dat);const wr=o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);return t};
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);tex(1,256,256,gl.RGBA,gl.RGBA,makeNoise(),{rep:1,mip:1});await tick();tex(2,512,512,gl.RG8,gl.RG,makeLeaf(),{mip:1});
  await tick();/* 小徑（紅）、接地陰影（綠）、水田（藍）疊在同一張畫布，濾色模式互不影響 */
  {const px=22,w=BND[2]*px,h=BND[3]*px,c=canvas(w,h),x=c.getContext('2d',{alpha:false});x.fillStyle='#000';x.fillRect(0,0,w,h);x.setTransform(px,0,0,px,-BND[0]*px,-BND[1]*px);
    x.strokeStyle='#f00';x.lineCap=x.lineJoin='round';for(const[lw,al]of[[.62,.3],[.44,.55],[.3,1]]){x.globalAlpha=al;x.lineWidth=lw;PATHS.forEach(p=>{x.beginPath();x.moveTo(p[0][0],p[0][1]);if(p.length===2)x.lineTo(p[1][0],p[1][1]);else{for(let i=1;i<p.length-1;i++){const e=i===p.length-2?p[i+1]:[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2];x.quadraticCurveTo(p[i][0],p[i][1],e[0],e[1])}}x.stroke()})}x.globalAlpha=.8;x.beginPath();x.fillStyle='#f00';x.ellipse(.1,3.7,2.1,.95,0,0,TAU);x.fill();
    x.globalAlpha=1;x.globalCompositeOperation='screen';DISCS.forEach(d=>{const g=x.createRadialGradient(d[0],d[1],d[2]*.35,d[0],d[1],d[2]*1.35);g.addColorStop(0,'rgba(0,255,0,.85)');g.addColorStop(1,'rgba(0,255,0,0)');x.fillStyle=g;x.fillRect(d[0]-d[2]*1.4,d[1]-d[2]*1.4,d[2]*2.8,d[2]*2.8)});
    x.fillStyle='#00f';ISL.filter(I=>I.kind==='terrace').forEach(I=>{x.beginPath();x.arc(I.x,I.z,I.R*.72,0,TAU);x.fill()});W3.t3=[tex(3,w,h,gl.RGBA,gl.RGBA,c,{mip:1}),w,h];W3.baked=1}await tick();
  {const w=nx+1,h=nz+1,d=new Uint8Array(w*h);for(let i=0;i<w*h;i++)d[i]=clamp((H[i]+2.3)/2.8,0,1)*255;tex(4,w,h,gl.R8,gl.RED,d)}
  {const w=736,h=480,c=canvas(w,h),x=c.getContext('2d',{alpha:false});x.fillStyle='#000';x.fillRect(0,0,w,h);x.globalCompositeOperation='lighter';x.setTransform(8,0,0,8,-BND[0]*8,-BND[1]*8);lampsNow().forEach(l=>{const r=1.15+l[3]*1.05,g=x.createRadialGradient(l[0],l[2],0,l[0],l[2],r);g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(.4,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(l[0]-r,l[2]-r,r*2,r*2)});W3.t5=[tex(5,w,h,gl.RGBA,gl.RGBA,c),w,h];putGlow()}
  /* 進度變了：夜燈照地的光整張重畫、新長出來的櫻花補上接地陰影，都由顯示晶片直接畫進貼圖（只要幾毫秒） */
  const spotFb=gl.createFramebuffer(),spotV={va:gl.createVertexArray(),b:gl.createBuffer()};gl.bindVertexArray(spotV.va);gl.bindBuffer(gl.ARRAY_BUFFER,spotV.b);gl.bufferData(gl.ARRAY_BUFFER,16,gl.DYNAMIC_DRAW);att(0,4,16,0);gl.bindVertexArray(null);
  const spots=(T,list,kind)=>{const[t,w,h]=T,p=P.spot;gl.bindFramebuffer(gl.FRAMEBUFFER,spotFb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);if(!kind){gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)}
    gl.enable(gl.BLEND);kind?gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR):gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(p.p);gl.uniform4f(p.u.uBnd,BND[0],BND[1],1/BND[2],1/BND[3]);gl.uniform1f(p.u.uPx,w/BND[2]);gl.uniform1f(p.u.uKind,kind);gl.bindVertexArray(spotV.va);gl.bindBuffer(gl.ARRAY_BUFFER,spotV.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list.flat()),gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,list.length);
    gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindVertexArray(null)};
  const aoQ=[],repaint=()=>{if(!P.spot){W3.owe=1;return}spots(W3.t5,lampsNow().map(l=>[l[0],l[2],1.15+l[3]*1.05,0]),0);if(aoQ.length){spots(W3.t3,aoQ.splice(0).map(d=>[d[0],d[1],d[2]*1.35,0]),1);gl.activeTexture(gl.TEXTURE3);gl.generateMipmap(gl.TEXTURE_2D)}};
  W3.applyGL=ch=>{const by={};let lamp=false;for(const d of ch){(by[d.key]=by[d.key]||[]).push(d);if(d.kind==='lamp'||d.kind==='shrine')lamp=true;if(d.ao&&d.vis){aoQ.push(d.ao);d.ao=null}}
    for(const k in by){const m=MESH[k];if(!m)continue;let a=1e9,b=0;for(const d of by[k]){m.f.set(d.row,d.i*12);a=Math.min(a,d.i);b=Math.max(b,d.i+1)}gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferSubData(gl.ARRAY_BUFFER,a*48,m.f,a*12,(b-a)*12)}
    if(lamp)putGlow();if(lamp||aoQ.length)repaint();W3.lvp=null;W3.shDirty=true}
  mark('貼圖',.93);await tick();
  if(PX)await ready_(P);for(const k in P){fin_(P[k]);await tick()}mark('驗收',.97);const SM=2048;const smt=tex(6,SM,SM,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,null,{ty:gl.UNSIGNED_INT});gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,smt,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  let LVP=null,shKey='',SHC=null,cur={};
  const drawI=(m)=>{if(!m.c)return;gl.bindVertexArray(m.va);gl.drawElementsInstanced(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0,m.c)};
  /* 光線方向與色票平滑過渡 */
  const tgt=()=>{const a=TIME[W3.time],s=SEASON[W3.season];return{sun:a.sun,dir:a.dir,sky:a.sky,gnd:a.gnd,s0:a.s0,s1:a.s1,deep:a.deep,shal:a.shal,fog:a.fog,night:[a.night],exp:[a.exp],b0:s.bloom[0],b1:s.bloom[1],lf:s.leaf,gr:s.gr}};
  W3.snap=()=>{cur={};const g=tgt();for(const k in g)cur[k]=g[k].slice();W3.shDirty=true};W3.snap();
  function shadowPass(e){const D=cur.dir,l=Math.hypot(...D),d=D.map(v=>v/l);let rad=clamp(CAM.r*.62,7,48);const sn=rad*2/SM*8;const cx=Math.round(clamp(CAM.tx,-30,30)*(rad>44?0:1)/sn)*sn,cz=Math.round(CAM.tz*(rad>44?0:1)/sn)*sn;const key=[cx,cz,rad.toFixed(1),d.map(v=>v.toFixed(3))].join();W3.dirN=d;
    if(key===shKey&&!W3.shDirty)return;
    /* 鏡頭還在動：舊的一張蓋得住畫面就先沿用，停下來再畫精準的 */const mv=key!==W3.shLast;W3.shLast=key;if(!W3.shDirty&&SHC&&mv){const q=rad/SHC[2];if(q<1.02&&q>.6&&Math.max(Math.abs(cx-SHC[0]),Math.abs(cz-SHC[1]))<SHC[2]-rad*.84)return;if(W3.fr-SHC[3]<5)return}
    shKey=key;W3.shDirty=false;SHC=[cx,cz,rad,W3.fr];
    const L=lookM([cx+d[0]*90,d[1]*90,cz+d[2]*90],[cx,0,cz]),O=new Float32Array([1/rad,0,0,0,0,1/rad,0,0,0,0,-2/160,0,0,0,-(170+10)/160,1]);LVP=mul(O,L.m);const inL=(x,y,z,R)=>{const k=1+R/rad;return Math.abs(LVP[0]*x+LVP[4]*y+LVP[8]*z+LVP[12])<k&&Math.abs(LVP[1]*x+LVP[5]*y+LVP[9]*z+LVP[13])<k};
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);gl.useProgram(P.ps.p);const u=P.ps.u;gl.uniformMatrix4fv(u.uVP,false,LVP);gl.uniform3fv(u.uR,L.r);gl.uniform3fv(u.uU,L.u);gl.uniform1f(u.uT,0);gl.uniform1f(u.uWind,0);gl.uniform1f(u.uBob,0);gl.uniform1i(u.uLeaf,2);
    stat.forEach(m=>{if(['flower','track'].includes(m.k)&&rad>20)return;if(m.cast&&rad<44){cull(m,m.cast,inL);drawI(m.cast)}else drawI(m)});pets.forEach(drawI);if(NEXT||W3.guide)drawI(owl);
    gl.useProgram(P.ts.p);gl.uniformMatrix4fv(P.ts.u.uVP,false,LVP);gl.uniform1i(P.ts.u.uLeaf,2);gl.bindVertexArray(ter.va);gl.drawElements(gl.TRIANGLES,ter.n,gl.UNSIGNED_INT,0);gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  const setC=(u,e)=>{const c=cur;gl.uniform3fv(u.uSun,c.sun);gl.uniform3fv(u.uDir,W3.dirN);gl.uniform3fv(u.uSkyC,c.sky);gl.uniform3fv(u.uGnd,c.gnd);gl.uniform3fv(u.uFog,c.fog);gl.uniform3fv(u.uCam,e);gl.uniform1f(u.uNight,c.night[0]);gl.uniform1f(u.uExp,c.exp[0]);gl.uniform1f(u.uT,W3.t);gl.uniform1f(u.uFogK,Math.min(.0065,.42/CAM.r));gl.uniform1f(u.uFogS,Math.max(34,CAM.r*.95));gl.uniform1f(u.uSnow,SEASON[W3.season].snow);gl.uniform1i(u.uSh,6);gl.uniform1i(u.uNoi,1);gl.uniform1i(u.uLmp,5);gl.uniformMatrix4fv(u.uLVP,false,LVP);gl.uniform1f(u.uTexel,1/SM);gl.uniform4f(u.uBnd,BND[0],BND[1],1/BND[2],1/BND[3])};
  W3.eye=()=>{const c=Math.cos(CAM.el);return[CAM.tx+Math.sin(CAM.az)*c*CAM.r,CAM.ty+Math.sin(CAM.el)*CAM.r,CAM.tz+Math.cos(CAM.az)*c*CAM.r]};
  W3.fr=0;const lg={va:gl.createVertexArray(),b:gl.createBuffer(),n:0};gl.bindVertexArray(lg.va);gl.bindBuffer(gl.ARRAY_BUFFER,lg.b);gl.bufferData(gl.ARRAY_BUFFER,6400,gl.DYNAMIC_DRAW);att(0,4,16,0);
  W3.draw=dt=>{W3.fr++;const T=W3.t,e=W3.eye(),V=lookM(e,[CAM.tx,CAM.ty,CAM.tz]),asp=W3.w/W3.h,VP=mul(persp(FOV,asp,.4,900,W3.ox,W3.oy),V.m);W3.VP=VP;W3.V=V;
    const g=tgt(),k=RD?1:1-Math.exp(-dt*3);let mv=0;for(const q in g)for(let i=0;i<g[q].length;i++){const d=g[q][i]-cur[q][i];if(q==='dir')mv+=Math.abs(d);cur[q][i]+=Math.abs(d)<.002?d:d*k}if(mv>.01&&W3.fr%3===0)W3.shDirty=true;
    const kx=1/(Math.tan(FOV/2)*asp),ky=1/Math.tan(FOV/2),see=(x,y,z,R)=>{const w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];return w>-R&&Math.abs(VP[0]*x+VP[4]*y+VP[8]*z+VP[12])<w+R*(kx+1)&&Math.abs(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])<w+R*(ky+1)};
    {let d=!W3.lvp;if(!d)for(let i=0;i<16;i++)if(Math.abs(VP[i]-W3.lvp[i])>1e-6){d=true;break}if(d){W3.lvp=VP;stat.forEach(m=>{if(m.vis)cull(m,m.vis,see)})}}
    shadowPass(e);gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);
    /* 零件 */gl.useProgram(P.prop.p);let u=P.prop.u;gl.uniformMatrix4fv(u.uVP,false,VP);setC(u,e);gl.uniform1i(u.uLeaf,2);gl.uniform3fv(u.uR,V.r);gl.uniform3fv(u.uU,V.u);gl.uniform3fv(u.uB0,cur.b0);gl.uniform3fv(u.uB1,cur.b1);gl.uniform3fv(u.uLf,cur.lf);gl.uniform1f(u.uWind,RD?0:1);gl.uniform1f(u.uBob,0);const far=CAM.r>52,sta=lf=>stat.forEach(m=>{if(m.leaf===lf&&!(far&&(m.k==='flower'||m.k==='chest'||m.k==='track')))drawI(m.vis||m)}),up=u;sta(false);
    /* 地形 */gl.useProgram(P.ter.p);u=P.ter.u;gl.uniformMatrix4fv(u.uVP,false,VP);setC(u,e);gl.uniform1i(u.uSpl,3);gl.uniform3fv(u.uGr,cur.gr);gl.bindVertexArray(ter.va);gl.drawElements(gl.TRIANGLES,ter.n,gl.UNSIGNED_INT,0);
    /* 葉片與草 */gl.useProgram(P.prop.p);u=up;sta(true);if(CAM.r<46)tuf.forEach(t=>{if(see(t.I.x,1,t.I.z,t.I.R*1.2+1))drawI(t)});gl.uniform1f(u.uBob,RD?0:1);pets.forEach(drawI);
    if(NEXT||W3.guide){const n=W3.guide||NEXT.p;owl.f.set([n.x,n.y+.12,n.z+.02,Math.sin(T*.8)*.25,...[0,0,0].map(()=>.66*clamp(CAM.r/30,1,2.9)),.4]);gl.bindBuffer(gl.ARRAY_BUFFER,owl.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,owl.f);drawI(owl)}
    gl.uniform1f(u.uBob,0);flo.forEach(m=>{let i=0;FLOAT.forEach(f=>{if(f[0]!==m.k)return;m.f.set([...floatPos(f,i,T),f[7],f[7],f[7],0,1,1,1,1],i*12);i++});gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.f);drawI(m)});
    {/* 居民與動物 */lifeStep(RD?0:dt,T,cur.night[0]);const L=lifeFill(life,cur.night[0],CAM.r,see);lg.n=L.length/4;if(lg.n){gl.bindBuffer(gl.ARRAY_BUFFER,lg.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(L))}
      const nr=m=>m.k!=='butter'||CAM.r<34;/* 拉遠時換成面數少的版本；影子一律用少的 */const fr=CAM.r>24;life.forEach(m=>{if(nr(m)){gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);if(m.c)gl.bufferSubData(gl.ARRAY_BUFFER,0,m.f,0,m.c*12)}});
      const F=P.flat,f=F.u;gl.useProgram(F.p);gl.uniformMatrix4fv(f.uVP,false,VP);gl.uniform1f(f.uLife,1);gl.uniform1f(f.uFlat,1);gl.uniform1f(f.uT,T);gl.uniform1f(f.uNt,cur.night[0]);gl.uniform3fv(f.uDir,W3.dirN);gl.uniform3fv(f.uCam,e);const k=mix(.5,.74,cur.night[0]);gl.uniform3f(f.uShc,k,k*1.03,Math.min(1,k*1.16));
      gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);gl.depthMask(false);gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.EQUAL,0,255);gl.stencilOp(gl.KEEP,gl.KEEP,gl.INCR);life.forEach(m=>{if(m.sh){gl.bindVertexArray(m.far.va);gl.drawElementsInstanced(gl.TRIANGLES,m.far.n,gl.UNSIGNED_SHORT,0,m.sh)}});gl.disable(gl.STENCIL_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
      gl.useProgram(P.prop.p);gl.uniform1f(u.uLife,1);gl.uniform1f(u.uNt,cur.night[0]);life.forEach(m=>{if(nr(m))drawI(fr?m.far:m)});gl.uniform1f(u.uLife,0)}
    gl.uniform1f(u.uFogK,.0021);drawI(fuji);
    /* 海、天空 */gl.useProgram(P.wat.p);u=P.wat.u;gl.uniformMatrix4fv(u.uVP,false,VP);setC(u,e);gl.uniform1i(u.uHgt,4);gl.uniform3fv(u.uDeep,cur.deep);gl.uniform3fv(u.uShal,cur.shal);gl.uniform3fv(u.uS0,cur.s0);gl.uniform3fv(u.uS1,cur.s1);gl.bindVertexArray(wat.va);gl.drawArrays(gl.TRIANGLES,0,6);
    gl.useProgram(P.sky.p);u=P.sky.u;setC(u,e);gl.uniform3fv(u.uS0,cur.s0);gl.uniform3fv(u.uS1,cur.s1);{const h=Math.tan(FOV/2),a=h*asp;gl.uniform3f(u.uF,...[0,1,2].map(i=>V.f[i]+V.r[i]*W3.ox*a+V.u[i]*W3.oy*h))}gl.uniform3fv(u.uR,V.r);gl.uniform3fv(u.uU,V.u);const th=Math.tan(FOV/2);gl.uniform2f(u.uTan,th*asp,th);gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);gl.depthMask(false);const px=cv.height/(2*th);
    if(P.glow&&cur.night[0]>.05){gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(P.glow.p);u=P.glow.u;gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uPx,px);gl.uniform1f(u.uT,T);gl.uniform1f(u.uK,cur.night[0]*.6);gl.bindVertexArray(glow.va);gl.drawArrays(gl.POINTS,0,glow.n);if(lg.n){gl.bindVertexArray(lg.va);gl.drawArrays(gl.POINTS,0,lg.n)}}
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);if(!RD&&P.fall){const fx=SEASON[W3.season].fx,b=clamp(CAM.r*.9,14,64),n=Math.round((fx===1?70:170)*(W3.q>2?.6:1));if(fx!==1||cur.night[0]>.3){gl.useProgram(P.fall.p);u=P.fall.u;gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uT,T);gl.uniform1f(u.uPx,px*(CAM.r>50?1.9:1));gl.uniform1f(u.uFx,fx);gl.uniform1f(u.uNight,cur.night[0]);gl.uniform1f(u.uL,mix(1,.55,cur.night[0]));gl.uniform3f(u.uC,CAM.tx,0,CAM.tz);gl.uniform3f(u.uBox,b*1.7,b*.3+4,b*1.2);gl.bindVertexArray(empty);gl.drawArrays(gl.POINTS,0,n)}}
    gl.useProgram(P.cloud.p);u=P.cloud.u;gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uPx,px);gl.uniform1f(u.uT,RD?0:T);gl.uniform1f(u.uNear,55);gl.uniform1i(u.uNoi,1);gl.uniform3fv(u.uSkyC,cur.sky);gl.uniform3fv(u.uSun,cur.sun);gl.uniform1f(u.uExp,cur.exp[0]);gl.bindVertexArray(clouds.va);gl.drawArrays(gl.POINTS,0,clouds.n);
    gl.disable(gl.BLEND);gl.depthMask(true)};
  W3.proj=(x,y,z)=>{const m=W3.VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.2)return null;return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*W3.w,(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*W3.h,w]};
  /* 畫面座標 → 地面座標（y＝h 平面） */
  W3.pick=(sx,sy,h=.8)=>{const th=Math.tan(FOV/2),a=W3.w/W3.h,x=(sx/W3.w*2-1+W3.ox)*th*a,y=(1-sy/W3.h*2+W3.oy)*th,V=W3.V,d=[0,1,2].map(i=>V.f[i]+V.r[i]*x+V.u[i]*y),e=W3.eye(),t=(h-e[1])/d[1];return t>0?[e[0]+d[0]*t,e[2]+d[2]*t]:null};
  W3.ok=true;mark('備妥',1);return true}
const PGRID={};pathPts.forEach(p=>{PGRID[Math.round(p[0]/.3)+','+Math.round(p[1]/.3)]=1});
const onPathFast=(x,z)=>{const i=Math.round(x/.3),j=Math.round(z/.3);return PGRID[i+','+j]||PGRID[(i+1)+','+j]||PGRID[i+','+(j+1)]||PGRID[(i-1)+','+j]||PGRID[i+','+(j-1)]};
