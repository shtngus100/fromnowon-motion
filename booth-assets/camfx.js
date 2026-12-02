/* from now on 부스: 카메라 화면 고화질 합성(WebGL2, 12/02)
   카메라 원본을 화면 기기 화소 그대로 가득 채우고(좌우 반전), 사람 분리 마스크는 GPU에서 시간 평균과 가우스 흐림으로 다듬어
   사람 둘레에 계단 없는 뽀얀 흰 번짐을 올린다. 화면 전체에는 옅은 확산광(소프트 포커스)과 기존 살구빛 소프트라이트 26%.
   12/02: 기기마다 카메라 색과 밝기가 달라서(아이패드 앞카메라는 노랗고 어둡게 들어옴) 먼저 자동으로 맞춘 뒤 위 효과를 얹음.
   0.3초마다 32x18로 줄인 화면에서 무채색에 가까운 곳(벽, 천장, 흰 옷)의 평균 색을 재서, 맥 카메라 범위를 벗어난 색 기운만
   그 범위 끝까지 끌어오고(맥처럼 괜찮은 화면은 그대로), 밝은 곳(상위 10%)이 충분히 밝지 않을 때만 밝힘(어둡게는 안 함).
   보정은 선형 빛에서 곱하고, 밝아진 하이라이트는 부드럽게 눌러 날아가지 않게 함. 값은 천천히 따라가 깜빡이지 않음.
   맥과 아이패드 캡처의 흰 벽 비교(12/02, 화면 가장자리 갈색 덮개를 피한 자리): 맥 R/G 1.01~1.03 B/G 0.93~0.97, 아이패드 R/G 1.05~1.07 B/G 0.90~0.95.
   보정 전 카메라로 치면 맥은 거의 무채색이라 범위를 선형 빛 R/G 0.96~1.03, B/G 0.90~1.02로 잡음.
   사용: CamFX.init(canvas) → CamFX.resize(W,H,dpr) → 분리 결과마다 CamFX.setMask(f32,w,h) → 매 프레임 CamFX.render(video,W,H) */
(function(){
'use strict';
const VS=`#version 300 es
in vec2 aP;out vec2 uv;void main(){uv=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;
// 마스크 시간 평균(깜빡임 줄임)
const FS_EMA=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uCur,uPrev;uniform float uK;
void main(){float c=texture(uCur,uv).r;float p=texture(uPrev,uv).r;o=vec4(mix(p,c,uK),0.,0.,1.);}`;
// 4탭 내려 담기(앨리어싱 없이 크기 줄임)
const FS_DOWN=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;
void main(){o=.25*(texture(uT,uv+uPx*vec2(-1.,-1.))+texture(uT,uv+uPx*vec2(1.,-1.))+texture(uT,uv+uPx*vec2(-1.,1.))+texture(uT,uv+uPx*vec2(1.,1.)));}`;
// 가우스 흐림 한 방향(9탭을 선형 보간 5번으로)
const FS_BLUR=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D uT;uniform vec2 uD;
void main(){vec4 s=texture(uT,uv)*.2270270270;
s+=(texture(uT,uv+uD*1.3846153846)+texture(uT,uv-uD*1.3846153846))*.3162162162;
s+=(texture(uT,uv+uD*3.2307692308)+texture(uT,uv-uD*3.2307692308))*.0702702703;o=s;}`;
// 최종 합성(화면 화소마다)
const FS_FINAL=`#version 300 es
precision highp float;in vec2 uv;out vec4 o;
uniform sampler2D uV,uB,uM1,uM2,uM3;uniform vec4 uMap;
uniform float uHasM,uAura,uDiff,uTint,uLift,uRim,uGain;uniform vec3 uWB;
vec3 grade(vec3 c){vec3 l=pow(c,vec3(2.2))*uWB*uGain;vec3 s=.8+.2*(1.-exp(-(l-.8)/.2));l=mix(l,s,step(.8,l));return pow(clamp(l,0.,1.),vec3(1./2.2));}
vec3 softLight(vec3 d,vec3 s){vec3 D=mix(((16.*d-12.)*d+4.)*d,sqrt(d),step(.25,d));
  return mix(d-(1.-2.*s)*d*(1.-d),d+(2.*s-1.)*(D-d),step(.5,s));}
void main(){
  vec2 s=vec2(uv.x,1.-uv.y);vec2 v=uMap.xy+s*uMap.zw;
  vec3 c=texture(uV,v).rgb;vec3 b=texture(uB,v).rgb;
  c=grade(c);b=grade(b);                                  // 기기 카메라 색 기운과 밝기 맞춤
  c=1.-(1.-c)*(1.-b*uDiff);                              // 밝은 곳이 은은하게 번지는 확산광
  c=mix(c,softLight(c,vec3(1.,.659,.471)),uTint);         // 살구빛 소프트라이트
  c=c*(1.-uLift)+uLift;                                   // 어두운 곳을 살짝 띄워 뽀얗게
  if(uHasM>.5){
    float m1=texture(uM1,v).r,m2=texture(uM2,v).r,m3=texture(uM3,v).r;
    float outside=1.-smoothstep(.18,.82,m1);              // 몸 바깥(경계는 흐린 마스크라 계단이 없음)
    float halo=smoothstep(0.,.56,m2)*outside;             // 몸에 붙은 진한 흰빛
    float haze=smoothstep(0.,.62,m3)*outside;             // 넓게 퍼지는 옅은 안개
    float rim=(1.-outside)*(1.-smoothstep(.55,.97,m2));   // 몸 가장자리 안쪽으로 살짝 스미는 빛
    float a=clamp(halo*.8+haze*.34+rim*uRim,0.,.9)*uAura;
    c=mix(c,vec3(1.,.976,.957),a);
  }
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  o=vec4(c,1.);
}`;

const FX={ok:false,canvas:null,dpr:1,W:0,H:0,hasMask:false,
  params:{aura:1,diff:.26,tint:.26,lift:.03,rim:.16,ema:.5,awb:.85,target:.62}};
let gl=null,HF=false,P={},quad=null,T={},F={},maskW=0,maskH=0,chainW=0,chainH=0,vW=0,vH=0,emaFlip=0,emaInit=false,lastV=null;

function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
function prog(fs,names){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));
  gl.bindAttribLocation(p,0,'aP');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};for(const n of names)u[n]=gl.getUniformLocation(p,n);return{p,u}}
function tex(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(w)gl.texImage2D(gl.TEXTURE_2D,0,HF?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,HF?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);t.w=w;t.h=h;return t}
function fbo(t){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);f.t=t;return f}
function target(name,w,h){if(T[name]&&T[name].w===w&&T[name].h===h)return;
  if(T[name]){gl.deleteTexture(T[name]);gl.deleteFramebuffer(F[name])}T[name]=tex(w,h);F[name]=fbo(T[name])}
function bindT(unit,t){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)}
function pass(pr,fb,w,h,set){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.useProgram(pr.p);set(pr.u);gl.drawArrays(gl.TRIANGLES,0,3)}
// 흐림 한 번(가로+세로), spread는 탭 간격 배율
function blur(src,tmp,dst,spread){const w=T[dst].w,h=T[dst].h;
  pass(P.blur,F[tmp],w,h,u=>{bindT(0,T[src]);gl.uniform1i(u.uT,0);gl.uniform2f(u.uD,spread/w,0)});
  pass(P.blur,F[dst],w,h,u=>{bindT(0,T[tmp]);gl.uniform1i(u.uT,0);gl.uniform2f(u.uD,0,spread/h)})}
// 크기 줄이기: 받는 쪽 화소의 네 모서리에서 2x2씩 읽어 평균
function down(src,dst){const w=T[dst].w,h=T[dst].h;
  pass(P.down,F[dst],w,h,u=>{bindT(0,src);gl.uniform1i(u.uT,0);gl.uniform2f(u.uPx,.5/w,.5/h)})}

FX.init=function(canvas){
  try{
    gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
    if(!gl)return false;
    P.ema=prog(FS_EMA,['uCur','uPrev','uK']);P.down=prog(FS_DOWN,['uT','uPx']);P.blur=prog(FS_BLUR,['uT','uD']);
    P.fin=prog(FS_FINAL,['uV','uB','uM1','uM2','uM3','uMap','uHasM','uAura','uDiff','uTint','uLift','uRim','uWB','uGain']);
    quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    HF=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
    if(HF){const t=tex(8,8),f=fbo(t);HF=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.deleteFramebuffer(f);gl.deleteTexture(t)}
    FX.hf=HF;T.video=tex(0,0);T.maskRaw=tex(0,0);
    FX.canvas=canvas;FX.ok=true;return true;
  }catch(e){console.warn('CamFX',e);FX.ok=false;return false}
};
FX.resize=function(W,H,dpr){if(!FX.ok)return;FX.W=W;FX.H=H;FX.dpr=dpr;
  const c=FX.canvas,w=Math.round(W*dpr),h=Math.round(H*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h}};
// 마스크 처리용 크기(영상 비율 그대로, 가로 512)
function chain(vw,vh){const w=512,h=Math.max(64,Math.round(512*vh/vw));if(w===chainW&&h===chainH)return;chainW=w;chainH=h;
  target('emaA',w,h);target('emaB',w,h);target('m1',w,h);target('t1',w,h);
  target('h2',w>>1,h>>1);target('m2',w>>1,h>>1);target('t2',w>>1,h>>1);
  target('h3',w>>2,h>>2);target('m3',w>>2,h>>2);target('t3',w>>2,h>>2);
  target('b1',w,h);target('b2',w>>1,h>>1);target('bl',w>>1,h>>1);target('tb',w>>1,h>>1);emaInit=false}
// 분리 결과(0~1 확률, 영상 좌표)를 받아 바로 GPU로 올리고 다듬음
FX.setMask=function(arr,w,h){if(!FX.ok||!arr)return;
  const vw=lastV&&lastV.videoWidth||w,vh=lastV&&lastV.videoHeight||h;chain(vw,vh);
  gl.bindTexture(gl.TEXTURE_2D,T.maskRaw);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  if(maskW!==w||maskH!==h){maskW=w;maskH=h;gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,w,h,0,gl.RED,gl.FLOAT,arr)}
  else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RED,gl.FLOAT,arr);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  const src=emaFlip?'emaB':'emaA',dst=emaFlip?'emaA':'emaB';emaFlip^=1;
  pass(P.ema,F[dst],chainW,chainH,u=>{bindT(0,T.maskRaw);bindT(1,T[src]);gl.uniform1i(u.uCur,0);gl.uniform1i(u.uPrev,1);gl.uniform1f(u.uK,emaInit?FX.params.ema:1)});
  emaInit=true;FX.cur=dst;
  blur(dst,'t1','m1',1.5);                                   // 경계만 부드럽게(약 10px)
  down(T[dst],'h2',chainW,chainH);blur('h2','t2','m2',1.2);blur('m2','t2','m2',1.2);   // 몸에 붙은 빛
  down(T.m2,'h3',chainW>>1,chainH>>1);blur('h3','t3','m3',1.5);blur('m3','t3','m3',1.5); // 넓은 안개
  FX.hasMask=true;
};
FX.clearMask=function(){FX.hasMask=false;emaInit=false};
// 자동 색 맞춤(카메라마다 다른 화이트밸런스와 밝기)
// RG, BG: 맥 카메라 흰색 범위(선형 빛 비율). 이 안이면 그대로, 밖이면 범위 끝까지 awb 세기만큼 끌어옴
const AG={c:null,x:null,t:0,init:false,wb:[1,1,1],gain:1,RG:[.96,1.03],BG:[.9,1.02]};
const cl=(v,a,b)=>Math.min(b,Math.max(a,v));
function autoGrade(video,now){
  const p=FX.params;if(now-AG.t<300)return;AG.t=now;
  if(!AG.c){AG.c=document.createElement('canvas');AG.c.width=32;AG.c.height=18;AG.x=AG.c.getContext('2d',{willReadFrequently:true})}
  let d;try{AG.x.drawImage(video,0,0,32,18);d=AG.x.getImageData(0,0,32,18).data}catch(e){return}
  let sr=0,sg=0,sb=0,sw=0;const Y=[];
  for(let i=0;i<d.length;i+=4){const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);
    const R=r**2.2,G=g**2.2,B=b**2.2;Y.push(.2126*R+.7152*G+.0722*B);
    if(mx<.12||mn>.97)continue;const w=Math.max(0,1-((mx-mn)/mx)*2.5);   // 무채색에 가까울수록 무겁게(벽, 천장, 흰 옷)
    sr+=R*w;sg+=G*w;sb+=B*w;sw+=w}
  let wb=[1,1,1],gain=1;
  if(sw>12&&p.awb>0){const rg=sr/sg,bg=sb/sg,trg=cl(rg,AG.RG[0],AG.RG[1]),tbg=cl(bg,AG.BG[0],AG.BG[1]);
    let gR=1+(trg/rg-1)*p.awb,gB=1+(tbg/bg-1)*p.awb;const n=.2126*gR+.7152+.0722*gB;wb=[gR/n,1/n,gB/n]}
  if(p.target>0){Y.sort((a,b)=>a-b);const p90=Y[Math.floor(Y.length*.9)]||1;gain=cl(p.target/Math.max(p90,.05),1,1.6)}   // 밝은 곳이 목표보다 어두울 때만 밝힘
  const k=AG.init?.25:1;AG.init=true;for(let i=0;i<3;i++)AG.wb[i]+=(wb[i]-AG.wb[i])*k;AG.gain+=(gain-AG.gain)*k;
  FX.grade={wb:AG.wb.map(v=>+v.toFixed(3)),gain:+AG.gain.toFixed(3),rg:sw>12?+(sr/sg).toFixed(3):null,bg:sw>12?+(sb/sg).toFixed(3):null};
}
// 매 프레임: 카메라 올리기 → 확산광 재료 → 최종 합성
FX.render=function(video,W,H){if(!FX.ok||!video||video.readyState<2)return false;lastV=video;
  const vw=video.videoWidth,vh=video.videoHeight;if(!vw||!vh)return false;chain(vw,vh);
  gl.bindTexture(gl.TEXTURE_2D,T.video);
  if(vW!==vw||vH!==vh){vW=vw;vH=vh;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video)}
  else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,video);
  autoGrade(video,performance.now());
  down(T.video,'b1',vw,vh);down(T.b1,'b2',chainW,chainH);blur('b2','tb','bl',1.2);blur('bl','tb','bl',1.2);
  const k=Math.max(W/vw,H/vh),ox=(W-vw*k)/2,oy=(H-vh*k)/2;
  const c=FX.canvas,p=FX.params;
  pass(P.fin,null,c.width,c.height,u=>{
    bindT(0,T.video);bindT(1,T.bl);bindT(2,T.m1);bindT(3,T.m2);bindT(4,T.m3);
    gl.uniform1i(u.uV,0);gl.uniform1i(u.uB,1);gl.uniform1i(u.uM1,2);gl.uniform1i(u.uM2,3);gl.uniform1i(u.uM3,4);
    gl.uniform4f(u.uMap,(W-ox)/(vw*k),-oy/(vh*k),-W/(vw*k),H/(vh*k));
    gl.uniform1f(u.uHasM,FX.hasMask?1:0);gl.uniform1f(u.uAura,p.aura);gl.uniform1f(u.uDiff,p.diff);
    gl.uniform1f(u.uTint,p.tint);gl.uniform1f(u.uLift,p.lift);gl.uniform1f(u.uRim,p.rim);
    const wb=p.awb>0?AG.wb:[1,1,1];gl.uniform3f(u.uWB,wb[0],wb[1],wb[2]);gl.uniform1f(u.uGain,p.target>0?AG.gain:1)});
  return true;
};
window.CamFX=FX;
})();
