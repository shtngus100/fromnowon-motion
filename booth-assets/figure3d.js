/* from now on 부스: 따라 할 자세 3D 마네킹(WebGL2 레이마칭, 12/02)
   블렌더 모델 없이 브라우저에서 바로 그린다. 사용자가 준 레퍼런스 영상(반투명 마네킹)을 재서 그대로 맞춤:
   몸 비율(머리 높이 H 기준: 머리 폭 0.77H, 목 폭 0.42H, 어깨 1.89H, 허리 1.15H, 골반 1.63H, 가랑이는 머리 끝에서 4.39H),
   질감(안쪽 투명도 0.2, 가장자리로 갈수록 곧게 밝아져 끝은 0.84, 바깥 번짐 없음, 허리 아래로 점점 흐려짐),
   움직임(천천히 몸을 트는 정도의 잔잔한 움직임). 자세는 레퍼런스와 달리 똑바로 선 정자세.
   아기는 머리, 몸통, 굽힌 팔다리가 있는 신생아 모양. 관절은 자세 키프레임과 두 관절 IK로 JS에서 계산해 셰이더에 넘김 */
(function(){
'use strict';
const VS=`#version 300 es
in vec2 aP;void main(){gl_Position=vec4(aP,0.,1.);}`;
const FS=`#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;uniform vec3 uRo,uCR,uCU,uCF;uniform float uK;
uniform mat3 uBR;uniform vec3 uPel;uniform mat3 uHR;uniform vec3 uHC;
uniform vec3 uArm[6];uniform mat3 uHandL,uHandR;uniform vec2 uFist,uVee;
uniform vec3 uLeg[8];uniform vec3 uBabyC;uniform mat3 uBabyM;uniform float uBabyS;
uniform vec3 uBot[2];uniform float uBotS;uniform vec4 uBnd[5];uniform vec4 uTB;uniform vec2 uSh;
uniform float uStyle,uGood,uCell;

float smin(float a,float b,float k){k=max(k,1e-4);float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sdE(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdRC(vec3 p,vec3 a,vec3 b,float r1,float r2){
  vec3 ba=b-a;float l2=dot(ba,ba);float rr=r1-r2;float a2=l2-rr*rr;float il2=1./l2;
  vec3 pa=p-a;float y=dot(pa,ba);float z=y-l2;vec3 xv=pa*l2-ba*y;float x2=dot(xv,xv);float y2=y*y*l2;float z2=z*z*l2;
  float k=sign(rr)*rr*rr*x2;
  if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;
  if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;
  return (sqrt(x2*a2*il2)+y*rr)*il2-r1;
}
// 이차 베지어 곡선까지의 거리와 곡선 위 위치 t(iq)
float dot2(vec3 v){return dot(v,v);}
vec2 sdBez(vec3 pos,vec3 A,vec3 B,vec3 C){
  vec3 a=B-A,b=A-2.*B+C,c=a*2.,d=A-pos;
  float kk=1./max(dot(b,b),1e-8),kx=kk*dot(a,b),ky=kk*(2.*dot(a,a)+dot(d,b))/3.,kz=kk*dot(d,a);
  vec2 res;float p=ky-kx*kx,p3=p*p*p,q=kx*(2.*kx*kx-3.*ky)+kz,h=q*q+4.*p3;
  if(h>=0.){h=sqrt(h);vec2 x=(vec2(h,-h)-q)/2.;vec2 uv=sign(x)*pow(abs(x),vec2(1./3.));float t=clamp(uv.x+uv.y-kx,0.,1.);res=vec2(dot2(d+(c+b*t)*t),t);}
  else{float z=sqrt(-p),v=acos(clamp(q/(p*z*2.),-1.,1.))/3.,m=cos(v),n=sin(v)*1.732050808;vec3 t=clamp(vec3(m+m,-n-m,n-m)*z-kx,0.,1.);
    float dx=dot2(d+(c+b*t.x)*t.x),dy=dot2(d+(c+b*t.y)*t.y);res=dx<dy?vec2(dx,t.x):vec2(dy,t.y);}
  return vec2(sqrt(res.x),res.y);
}
// 몸통(몸 좌표: 골반 가운데가 원점, y 위, z 앞, x 마네킹의 왼쪽)
// 덩어리를 쌓지 않고, 높이마다 단면(가로 rx, 앞뒤 rz) 너비를 부드러운 곡선으로 이은 한 덩어리라 골반과 허리에 혹이 생기지 않음
const float TY0=-.31,TDY=.08;                                          // 높이 -0.23부터 0.08 간격 9점(레퍼런스 실루엣에서 잰 반폭)
const float RX[10]=float[10](.155,.165,.167,.152,.137,.121,.121,.124,.128,.12);
const float RZ[10]=float[10](.088,.094,.1,.097,.09,.083,.086,.092,.09,.078);
float cr(float a,float b,float c,float d,float t){return b+.5*t*(c-a+t*(2.*a-5.*b+4.*c-d+t*(3.*(b-c)+d-a)));}
vec2 prof(float y){float t=clamp((y-TY0)/TDY,0.,8.999);int i=int(floor(t));float f=t-float(i);
  int i0=max(i-1,0),i2=min(i+1,9),i3=min(i+2,9);
  return vec2(cr(RX[i0],RX[i],RX[i2],RX[i3],f),cr(RZ[i0],RZ[i],RZ[i2],RZ[i3],f));}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float torso(vec3 q){
  vec2 r=prof(q.y);vec2 xz=vec2(q.x,q.z+.012);
  float d=(length(xz/r)-1.)*min(r.x,r.y);
  d=smax(d,-.205-1.3*max(abs(q.x)-.015,0.)-q.y,.03);                    // 가랑이 가운데만 V자로 닫음(바깥은 넓적다리로 이어짐)
  d=smax(d,q.y-.42,.07);                                                  // 위를 둥글게 닫음
  d=smin(d,sdCap(q,vec3(0.,.42,-.03),vec3(uSh.x,.38,-.03),.043),.07);     // 어깨(목 옆에서 완만하게, 팔을 들면 안으로 들어감)
  d=smin(d,sdCap(q,vec3(0.,.42,-.03),vec3(-uSh.y,.38,-.03),.043),.07);
  d=smin(d,sdCap(q,vec3(0.,.4,-.03),vec3(0.,.53,-.008),.037),.05);       // 목(폭 0.37H)
  return d;
}
// 머리(머리 좌표): 매끈한 달걀형
float headF(vec3 h){
  float d=sdE(h-vec3(0.,0.,-.005),vec3(.076,.095,.088));
  return smin(d,sdE(h-vec3(0.,-.035,.01),vec3(.065,.08,.078)),.04);
}
// 손(손 좌표: x 엄지 쪽, y 손바닥 앞, z 손가락), f=1이면 주먹, v=1이면 브이(검지와 중지만 펴서 벌림)
float handF(vec3 p,vec3 w,mat3 R,float f,float v){
  vec3 h=transpose(R)*(p-w);
  float d=sdE(h-vec3(0.,.002*f,.046),vec3(.041,mix(.016,.025,f),.05));   // 손바닥
  for(int k=0;k<4;k++){float x=-.0285+.019*float(k);
    float L=k==0?.058:(k==1?.074:(k==2?.078:.07));
    float c=k>=2?f*(1.-v):f,sp=k==3?.026*v:(k==2?-.012*v:0.);
    vec3 a=vec3(x*.95,0.,.09);
    vec3 b=a+mix(vec3(x*.12+sp,0.,L),vec3(0.,.028,-.012),c);
    d=smin(d,sdCap(h,a,b,.0095),.012);}
  d=smin(d,sdCap(h,vec3(.032,.004,.03),mix(vec3(.06,.016,.07),vec3(.015,.032,.072),f),.0105),.012);   // 엄지
  return d;
}
float armF(vec3 p,vec3 S,vec3 E,vec3 W){
  vec2 r=sdBez(p,S,2.*E-.5*(S+W)+vec3(1e-4,0.,0.),W);              // t=0.5에서 팔꿈치를 지나는 곡선
  return r.x-(.038-.012*r.y-.002*r.y*r.y);                          // 어깨 0.038 → 팔꿈치 0.0315 → 손목 0.024
}
float legF(vec3 p,vec3 H,vec3 K,vec3 A,vec3 T){
  vec2 r=sdBez(p,H,2.*K-.5*(H+A)+vec3(1e-4,0.,0.),A);
  return r.x-(.079-.075*r.y+.025*r.y*r.y);                          // 넓적다리 0.079 → 무릎 0.048 → 발목 0.029
}
// 신생아: 큰 머리, 둥근 몸통, 가슴 쪽으로 모은 팔, 개구리처럼 굽힌 다리
float babyF(vec3 q){
  float d=sdE(q-vec3(.03,0.,0.),vec3(.085,.047,.06));                     // 몸통
  d=smin(d,sdE(q-vec3(.17,.006,0.),vec3(.058,.056,.054)),.025);           // 머리
  for(int k=0;k<2;k++){float s=k==0?1.:-1.;
    vec3 sh=vec3(.1,0.,.05*s),el=vec3(.055,.032,.072*s),ha=vec3(.115,.058,.03*s);
    d=smin(d,sdCap(q,sh,el,.017),.02);d=smin(d,sdCap(q,el,ha,.014),.012);d=smin(d,length(q-ha)-.017,.01);
    vec3 hp=vec3(-.035,0.,.034*s),kn=vec3(-.06,.068,.068*s),ft=vec3(-.128,.05,.045*s);
    d=smin(d,sdCap(q,hp,kn,.025),.025);d=smin(d,sdCap(q,kn,ft,.018),.016);d=smin(d,sdE(q-ft-vec3(-.008,.012,0.),vec3(.02,.016,.014)),.01);}
  return d;
}
bool nearB(vec3 p,vec4 b,float d){return length(p-b.xyz)-b.w<d+.07;}
vec2 map(vec3 p){
  float bd=min(length(p-uTB.xyz)-uTB.w,length(p-uHC)-.16);
  for(int i=0;i<5;i++)bd=min(bd,length(p-uBnd[i].xyz)-uBnd[i].w);
  if(uBotS>.01)bd=min(bd,length(p-uBot[0])-.24);
  if(bd>.04)return vec2(bd,0.);
  float d=torso(transpose(uBR)*(p-uPel));
  if(length(p-uHC)<d+.2)d=smin(d,headF(transpose(uHR)*(p-uHC)),.006);
  // 팔과 다리는 어깨와 골반 가까이에서만 몸과 매끈하게 잇고, 몸 앞을 지날 때는 따로 보이게 함
  float dA=1e3;
  if(nearB(p,uBnd[0],d)){float a=armF(p,uArm[0],uArm[1],uArm[2]);if(length(p-uArm[2])-.16<a)a=smin(a,handF(p,uArm[2],uHandL,uFist.x,uVee.x),.025);
    d=smin(d,a,.07*(1.-smoothstep(.03,.1,length(p-uArm[0]))));dA=min(dA,a);}
  if(nearB(p,uBnd[1],d)){float a=armF(p,uArm[3],uArm[4],uArm[5]);if(length(p-uArm[5])-.16<a)a=smin(a,handF(p,uArm[5],uHandR,uFist.y,uVee.y),.025);
    d=smin(d,a,.07*(1.-smoothstep(.03,.1,length(p-uArm[3]))));dA=min(dA,a);}
  if(nearB(p,uBnd[2],d))d=smin(d,legF(p,uLeg[0],uLeg[1],uLeg[2],uLeg[3]),.06*(1.-smoothstep(.12,.3,length(p-uLeg[0]))));
  if(nearB(p,uBnd[3],d))d=smin(d,legF(p,uLeg[4],uLeg[5],uLeg[6],uLeg[7]),.06*(1.-smoothstep(.12,.3,length(p-uLeg[4]))));
  vec2 r=vec2(d,dA<d+.003?3.:0.);
  if(uBabyS>.01&&nearB(p,uBnd[4],r.x)){float b=babyF(transpose(uBabyM)*(p-uBabyC)/mix(.85,1.,uBabyS))*mix(.85,1.,uBabyS);
    if(b<r.x)r=vec2(b,1.);}
  if(uBotS>.01){vec3 ax=normalize(uBot[1]-uBot[0]);                          // 젖병
    float b=smin(sdCap(p,uBot[0],uBot[1],.031),sdCap(p,uBot[1],uBot[1]+ax*.045,.012),.012);
    if(b<r.x)r=vec2(b,2.);}
  return r;
}
vec3 calcN(vec3 p){const vec2 e=vec2(.0014,-.0014);
  return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}

void main(){
  vec2 fc=gl_FragCoord.xy,loc=vec2(0.);
  if(uStyle>.5){                       // 점 모드: 엇갈린 격자 칸 가운데의 광선 하나로 칸 전체를 정함
    float cs=uCell,row=floor(fc.y/cs),off=mod(row,2.)*.5*cs;
    vec2 g=vec2(floor((fc.x-off)/cs),row);vec2 cc=vec2((g.x+.5)*cs+off,(g.y+.5)*cs);loc=(fc-cc)/cs;fc=cc;}
  vec2 sc=(fc-.5*uRes)/uRes.y;
  vec3 rd=normalize(uCR*sc.x*uK+uCU*sc.y*uK+uCF);
  vec3 bmin=vec3(-.72,.12,-.5),bmax=vec3(.72,2.4,.8),inv=1./rd;
  vec3 ta=(bmin-uRo)*inv,tb=(bmax-uRo)*inv,tmn=min(ta,tb),tmx=max(ta,tb);
  float tn=max(max(tmn.x,tmn.y),tmn.z),tf=min(min(tmx.x,tmx.y),tmx.z);
  if(tf<max(tn,0.)){o=vec4(0.);return;}
  vec4 acc=vec4(0.);float t=max(tn,0.),md=1e3,my=0.;int layers=0;bool ins=false;
  for(int i=0;i<220;i++){
    vec3 p=uRo+rd*t;vec2 m=map(p);
    if(!ins){
      if(m.x<md){md=m.x;my=p.y;}
      if(m.x<.0012){
        vec3 n=calcN(p);float edge=1.-abs(dot(n,rd));
        float lit=clamp(dot(n,normalize(vec3(-.2,.9,.4))),0.,1.);
        float yl=p.y-.95;                                                // 골반 기준 높이
        float fade=m.y>2.5?smoothstep(-.4,-.3,yl):smoothstep(-.35,-.2,yl);   // 넓적다리 중간에서 사라짐(팔과 손은 끝까지 보임)
        float inner=.2*mix(.6,1.,smoothstep(-.16,.14,yl));               // 안쪽은 골반 쪽으로 갈수록 어두워짐(레퍼런스 0.2에서 0.12)
        float a=min(.86,inner+.64*edge+lit*.03)*fade;                     // 레퍼런스: 안쪽 0.2, 가장자리 0.84
        vec3 c=vec3(1.);
        if(m.y>.5&&m.y<1.5){c=mix(vec3(1.,.8,.66),vec3(1.,.95,.9),edge);a=min(.9,.26+.64*edge)*max(fade,.85);}   // 아기는 옅은 살구빛
        if(m.y>1.5&&m.y<2.5){c=mix(vec3(.78,.86,.98),vec3(.96,.98,1.),edge);a=min(.92,.34+.6*edge);}   // 젖병은 옅은 하늘빛
        c+=vec3(1.,.6,.36)*edge*uGood*.45;                             // 자세를 맞추는 동안 살구빛
        acc.rgb+=(1.-acc.a)*c*a;acc.a+=(1.-acc.a)*a;
        if(++layers>=4||acc.a>.97)break;
        ins=true;t+=.006;continue;
      }
      t+=max(m.x*.9,.0015);
    }else{
      if(m.x>.0012){ins=false;t+=.004;continue;}
      t+=max(-m.x*.9,.004);
    }
    if(t>tf)break;
  }
  if(uStyle>.5){float I=clamp(acc.a*1.25,0.,1.),r=.5*sqrt(I)*.96,aa=1.2/uCell;
    float dt=(1.-smoothstep(r-aa,r+aa,length(loc)));acc=vec4(vec3(1.),1.)*dt*(.5+.5*I)+acc*.12;}
  o=acc;
}`;

/* ---------- 작은 벡터 도구 ---------- */
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>mul(a,1/(len(a)||1));
const crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
// 3x3 행렬 = 열 세 개 [X,Y,Z]
const app=(M,v)=>add(add(mul(M[0],v[0]),mul(M[1],v[1])),mul(M[2],v[2])),mm=(A,B)=>[app(A,B[0]),app(A,B[1]),app(A,B[2])];
const rX=a=>{const c=Math.cos(a),s=Math.sin(a);return[[1,0,0],[0,c,s],[0,-s,c]]};
const rY=a=>{const c=Math.cos(a),s=Math.sin(a);return[[c,0,-s],[0,1,0],[s,0,c]]};
const rZ=a=>{const c=Math.cos(a),s=Math.sin(a);return[[c,s,0],[-s,c,0],[0,0,1]]};
const flat=M=>[...M[0],...M[1],...M[2]];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const eio=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const bez=(a,c,b,t)=>add(add(mul(a,(1-t)*(1-t)),mul(c,2*(1-t)*t)),mul(b,t*t));
// 두 관절 IK: 어깨(엉덩이) S에서 목표 T까지, pole 쪽으로 팔꿈치(무릎)를 굽힘
function ik(S,T,pole,a,b){const d=sub(T,S);let L=len(d);const u=mul(d,1/(L||1));L=clamp(L,Math.abs(a-b)+1e-3,a+b-1e-3);
  const x=(a*a-b*b+L*L)/(2*L),h=Math.sqrt(Math.max(0,a*a-x*x));const v=nrm(sub(pole,mul(u,dot(pole,u))));
  return[add(S,add(mul(u,x),mul(v,h))),add(S,mul(u,L))]}
function handM(f,n,left){const Z=nrm(f),Y=nrm(sub(n,mul(Z,dot(n,Z))));return[left?crs(Y,Z):crs(Z,Y),Y,Z]}

/* ---------- 몸 치수(미터, 레퍼런스 비율)와 자세 ---------- */
const UA=.265,FA=.225,TH=.42,SH=.35,PEL=[0,.95,0],PIV=[0,.06,0];
const SHO=[[.155,.33,-.03],[-.155,.33,-.03]],HIP=[[.085,-.13,0],[-.085,-.13,0]],NECK=[0,.53,-.006],HEADOFF=[0,.095,.012];
const ANK=[[.1,.085,-.012],[-.1,.085,-.012]];
// 몸 좌표의 손목 목표(lw rw), 팔꿈치 방향(lp rp), 손가락 방향(lf rf), 손바닥 방향(ln rn), 머리 [숙임, 돌림, 기울임]
// 아기: c 몸통 가운데, a 발에서 머리 쪽, f 배가 향하는 쪽
const NEU={lw:[.225,-.135,.03],lp:[0,0,-1],lf:[.04,-1,.1],ln:[-.7,0,-.7],rw:[-.225,-.135,.03],rp:[0,0,-1],rf:[-.04,-1,.1],rn:[.7,0,-.7],head:[0,0,0],fist:[.22,.22],vee:[0,0]};   // 정자세, 팔은 거의 곧게
const CRADLE={lw:[-.01,.17,.25],lp:[1,-.8,-.2],lf:[-1,.1,.2],ln:[0,1,.15],rw:[.04,.13,.23],rp:[-1,-.9,-.2],rf:[1,.15,.15],rn:[0,1,.25],
  head:[.34,.2,.06],baby:{c:[.03,.245,.2],a:[1,.12,-.08],f:[0,.75,.66]}};
const POSE={
  cradle:CRADLE,
  rock:Object.assign({},CRADLE,{sway:1}),
  shoulder:{lw:[-.03,.17,.225],lp:[1,-1,-.1],lf:[-1,.2,.15],ln:[0,1,.1],rw:[.06,.37,.22],rp:[-1,-.8,-.2],rf:[.55,.7,-.1],rn:[0,0,-1],
    head:[.12,.24,.14],baby:{c:[.07,.31,.13],a:[.15,1,-.25],f:[0,-.1,-1]},pat:1},
  bottle:{lw:[-.02,.18,.245],lp:[1,-.8,-.2],lf:[-1,.15,.2],ln:[0,1,.15],rw:[.0,.49,.3],rp:[-.5,-1,-.15],rf:[.55,-.6,.05],rn:[.25,.3,-1],
    head:[.34,.18,.06],baby:{c:[.02,.255,.21],a:[1,.35,-.08],f:[-.2,.7,.68]},bottle:1},
  lift:{lw:[.085,.82,.135],lp:[1,0,-.4],lf:[0,1,.05],ln:[-1,0,0],rw:[-.085,.82,.135],rp:[-1,0,-.4],rf:[0,1,.05],rn:[1,0,0],
    head:[-.34,0,0],baby:{c:[0,.83,.14],a:[0,1,0],f:[0,-.25,-1]},lv:[.4,.38,.28],rv:[-.4,.38,.28],bob:1},
  fist:{lw:[.2,.6,.16],lp:[.3,-1,.4],lf:[0,1,.08],ln:[-.7,0,-.4],fist:[1,0],head:[0,-.1,0],pump:1},
  // 브이: 얼굴 옆에서 손바닥이 앞을 보게
  vsign:{lw:[.19,.55,.17],lp:[.35,-1,.3],lf:[.12,1,.04],ln:[-.12,0,1],fist:[1,0],vee:[1,0],head:[0,-.1,.08],pump:.45}
};
const sine=t=>-(Math.cos(Math.PI*t)-1)/2;

// 자세 하나의 관절 계산(t: 0 서 있기 → 1 자세, s: 초)
function solve(id,t,s){
  const Pz=POSE[id]||{},N=NEU,mt=ss(.8,1,t);
  const pick=(k)=>Pz[k]||N[k];
  const wrist=(side)=>{const k=side?'rw':'lw',a=N[k],b=pick(k);const via=Pz[side?'rv':'lv']||add(mul(add(a,b),.5),[(side?-1:1)*.03,0,.13]);return bez(a,via,b,t)};
  let lw=wrist(0),rw=wrist(1),dx=0,dy=0,roll=0;
  if(Pz.pat)rw=add(rw,[0,-Math.pow(Math.abs(Math.sin(Math.PI*s*1.6)),.6)*.022*mt,0]);
  if(Pz.sway){const w=2*Math.PI*s/1.8;roll=Math.sin(w)*.05*mt;dx=Math.sin(w-.5)*.032*mt}
  if(Pz.bob)dy=Math.sin(2*Math.PI*s/1.6)*.016*mt;
  if(Pz.pump)lw=add(lw,[0,Math.sin(2*Math.PI*s/1.1)*.016*Pz.pump*mt,0]);
  lw=add(lw,[dx,dy,0]);rw=add(rw,[dx,dy,0]);
  const BR=rZ(roll),pel=add(add(PIV,app(BR,sub(PEL,PIV))),[0,Math.sin(2*Math.PI*s/4.2)*.004,0]);   // 숨쉬기
  const W2=v=>add(pel,app(BR,v));
  const hd=lerp(N.head,pick('head'),t);const HR=mm(BR,mm(rY(hd[1]),mm(rX(hd[0]),rZ(hd[2]-roll*.6))));
  const HC=add(W2(NECK),app(HR,HEADOFF));
  const arms=[],hands=[];
  for(const side of[0,1]){const wl=side?rw:lw,up=clamp((wl[1]-SHO[side][1])/.45,0,1);
    const S=W2(add(SHO[side],[(side?1:-1)*.012*up,.028*up,0])),Tg=W2(wl);
    const pole=app(BR,nrm(lerp(side?N.rp:N.lp,pick(side?'rp':'lp'),t)));
    const [E,Wr]=ik(S,Tg,pole,UA,FA);arms.push(S,E,Wr);
    const f=app(BR,nrm(lerp(side?N.rf:N.lf,pick(side?'rf':'lf'),t))),n=app(BR,nrm(lerp(side?N.rn:N.ln,pick(side?'rn':'ln'),t)));
    hands.push(handM(f,n,side===0))}
  const legs=[];
  for(const side of[0,1]){const Hh=W2(HIP[side]),[K,A]=ik(Hh,ANK[side],[0,0,1],TH,SH);legs.push(Hh,K,A,add(A,[side?-.012:.012,-.055,.135]))}
  const fs=lerp(N.fist,pick('fist'),t),vs=lerp(N.vee,pick('vee'),t);
  // 아기: 몸통 가운데와 아기 좌표축(발에서 머리, 배 쪽, 옆)
  let babyS=0,bC=[0,-9,0],bM=[[1,0,0],[0,1,0],[0,0,1]];
  if(Pz.baby){babyS=ss(.55,.95,t);const X=nrm(app(BR,Pz.baby.a)),f0=app(BR,Pz.baby.f),Y=nrm(sub(f0,mul(X,dot(f0,X))));bM=[X,Y,crs(X,Y)];bC=W2(add(Pz.baby.c,[dx,dy,0]))}
  // 젖병: 오른손 바닥에서 아기 입 쪽으로
  let bot=[[0,0,0],[0,0,0]],botS=0;
  if(Pz.bottle){const Hm=hands[1],base=add(arms[5],add(mul(Hm[2],.06),mul(Hm[1],.03)));
    const mouth=add(bC,add(mul(bM[0],.16),mul(bM[1],.055))),v=sub(mouth,base),L=clamp(len(v)-.035,.08,.15);
    bot=[base,add(base,mul(nrm(v),L))];botS=ss(.6,.95,t)}
  const bnd=pts=>{const c=mul(pts.reduce((a,b)=>add(a,b),[0,0,0]),1/pts.length);return[...c,Math.max(...pts.map(p=>len(sub(p,c))))]};
  const tipL=add(arms[2],mul(hands[0][2],.1)),tipR=add(arms[5],mul(hands[1][2],.1));
  const B=[bnd([arms[0],arms[1],arms[2],tipL]),bnd([arms[3],arms[4],arms[5],tipR]),bnd(legs.slice(0,4)),bnd(legs.slice(4)),Pz.baby?[...add(bC,mul(bM[0],.02)),.2]:[0,-9,0,0]];
  B[0][3]+=.07;B[1][3]+=.07;B[2][3]+=.09;B[3][3]+=.09;B[4][3]+=.04;
  const TB=[...add(pel,app(BR,[0,.15,-.01])),.46];
  // 팔을 들수록 어깨 끝을 안으로(위로 든 팔 밑에 어깨 혹이 남지 않게)
  const raise=k=>clamp((arms[k+1][1]-arms[k][1])/UA,0,1),Sh=[.13-.05*raise(0),.13-.05*raise(3)];
  return{BR,pel,HR,HC,arms,hands,legs,fs,vs,babyS,bC,bM,bot,botS,B,TB,Sh};
}

const Fig={ok:false,canvas:null,style:0,clock:0,good:0,last:0,id:'cradle',fy:1.2,fs:1.3};
let gl=null,P=null,U={};
const NAMES=['uRes','uRo','uCR','uCU','uCF','uK','uBR','uPel','uHR','uHC','uArm','uHandL','uHandR','uFist','uVee','uLeg','uBabyC','uBabyM','uBabyS','uBot','uBotS','uBnd','uTB','uSh','uStyle','uGood','uCell'];
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
Fig.init=function(canvas,opt={}){
  try{
    gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:!!opt.keep});
    if(!gl)return false;
    P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));
    gl.bindAttribLocation(P,0,'aP');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(P));
    for(const n of NAMES)U[n]=gl.getUniformLocation(P,n);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    Fig.canvas=canvas;Fig.style=opt.style||0;Fig.ok=true;return true;
  }catch(e){console.warn('Fig3D',e);Fig.ok=false;return false}
};
Fig.resize=function(cssW,cssH,dpr){if(!Fig.ok)return;const c=Fig.canvas,w=Math.round(cssW*dpr),h=Math.round(cssH*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h}};
Fig.reset=function(){Fig.clock=0};

// 매 프레임: id 자세를 돌려 보여 줌. hold=true면 체험객이 자세를 맞추는 중이라 자세에 머묾
Fig.render=function(now,id,o={}){
  if(!Fig.ok)return;
  const dt=Fig.last?clamp((now-Fig.last)/1000,0,.1):0;Fig.last=now;
  if(id!==Fig.id){Fig.id=id;Fig.clock=0}
  const LOOP=5.4;let u=Fig.clock%LOOP;
  Fig.clock+=dt;if(o.hold&&u>3.8)Fig.clock-=1.6;          // 맞추는 동안은 자세 구간을 계속 돎
  u=Fig.clock%LOOP;
  const t=u<.6?0:u<1.8?sine((u-.6)/1.2):u<4.4?1:u<5.4?1-sine((u-4.4)/1):0;
  Fig.good+=((o.hold?1:0)-Fig.good)*Math.min(1,dt*6);
  const J=solve(id,t,now/1000);
  const c=Fig.canvas;gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(P);
  // 카메라: 살짝 위, 살짝 옆에서(입체가 보이게), 무릎 위부터 들어 올린 손까지 들어오게
  const tall=id==='lift',k=Math.min(1,dt*4);
  const ty=tall?1.3:1.12,ts=tall?1.62:1.37;
  if(!o.snap){Fig.fy+=(ty-Fig.fy)*(dt?k:1);Fig.fs+=(ts-Fig.fs)*(dt?k:1)}else{Fig.fy=ty;Fig.fs=ts}
  const tgt=[0,Fig.fy,0],yaw=(o.snap?-.1:-.1+.17*Math.sin(2*Math.PI*now/1000/8)),D=9,ro=[Math.sin(yaw)*D,tgt[1]+.12,Math.cos(yaw)*D];
  const F=nrm(sub(tgt,ro)),R=nrm(crs(F,[0,1,0])),Up=crs(R,F);
  gl.uniform2f(U.uRes,c.width,c.height);gl.uniform3fv(U.uRo,ro);gl.uniform3fv(U.uCR,R);gl.uniform3fv(U.uCU,Up);gl.uniform3fv(U.uCF,F);gl.uniform1f(U.uK,Fig.fs/D);
  gl.uniformMatrix3fv(U.uBR,false,flat(J.BR));gl.uniform3fv(U.uPel,J.pel);gl.uniformMatrix3fv(U.uHR,false,flat(J.HR));gl.uniform3fv(U.uHC,J.HC);
  gl.uniform3fv(U.uArm,J.arms.flat());gl.uniformMatrix3fv(U.uHandL,false,flat(J.hands[0]));gl.uniformMatrix3fv(U.uHandR,false,flat(J.hands[1]));gl.uniform2f(U.uFist,J.fs[0],J.fs[1]);gl.uniform2f(U.uVee,J.vs[0],J.vs[1]);
  gl.uniform3fv(U.uLeg,J.legs.flat());gl.uniform3fv(U.uBabyC,J.bC);gl.uniformMatrix3fv(U.uBabyM,false,flat(J.bM));gl.uniform1f(U.uBabyS,J.babyS);
  gl.uniform3fv(U.uBot,J.bot.flat());gl.uniform1f(U.uBotS,J.botS);gl.uniform4fv(U.uBnd,J.B.flat());gl.uniform4fv(U.uTB,J.TB);gl.uniform2f(U.uSh,J.Sh[0],J.Sh[1]);
  gl.uniform1f(U.uStyle,Fig.style);gl.uniform1f(U.uGood,Fig.good);gl.uniform1f(U.uCell,o.cell||Math.max(5,Math.round(c.height/150)));
  gl.drawArrays(gl.TRIANGLES,0,3);
};
// 시험용: 특정 자세의 특정 시각을 그대로 그림
Fig.pose=function(id,t,s){Fig.id=id;Fig.clock=t>=1?2.5:.5+t;Fig.last=0;Fig.render(s*1000,id,{snap:true})};
window.Fig3D=Fig;
})();
