/* 옆 카드의 따라 할 자세: 드리미나로 만든 그림과 영상(검은 바탕)을 밝기로 투명하게 만들어 유리 카드 위에 얹는다.
   검은 곳은 투명, 밝은 몸은 빛처럼 보임. 그림은 천천히 숨쉬듯 커졌다 작아지고, 영상은 앞뒤로 도는 8초 반복.
   PoseMedia.init(canvas, {id: {src, video}}), .resize(w,h,dpr), .show(id), .render(now, good) */
(()=>{
const VS=`#version 300 es
in vec2 p;out vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FS=`#version 300 es
precision mediump float;
in vec2 uv;out vec4 o;
uniform sampler2D t;uniform float uA,uGood,uZoom;uniform vec2 uShift,uAsp;
void main(){
  // 카드 비율에 맞춰 가운데를 채움(넘치는 쪽은 잘림) + 숨쉬기 확대
  vec2 q=(uv-.5)/uAsp/uZoom+.5+uShift;
  if(q.x<0.||q.x>1.||q.y<0.||q.y>1.){o=vec4(0.);return;}
  vec3 c=texture(t,q).rgb;
  float l=dot(c,vec3(.2126,.7152,.0722));
  float k=smoothstep(.012,.05,l);          // 압축 찌꺼기는 투명하게
  c*=k*(1.+.16*uGood);
  float fade=smoothstep(1.,.86,uv.y);      // 카드 아래로 갈수록 흐리게
  float a=max(max(c.r,c.g),c.b);
  a=clamp(max(a,l*1.35),0.,1.);
  o=vec4(c,a)*fade*uA;
}`;
const PM={ok:false,cur:null,next:null,mix:1,good:0,last:0,items:{}};
let gl,prog,U={},tex;
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
PM.init=function(canvas,items){
  try{
    gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
    if(!gl)return false;
    prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));
    gl.bindAttribLocation(prog,0,'p');gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
    for(const n of['uA','uGood','uZoom','uShift','uAsp','t'])U[n]=gl.getUniformLocation(prog,n);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    // 자료 미리 불러오기(영상은 소리 없이 제자리 재생, 반복)
    for(const id in items){const it=items[id];
      if(it.video){const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.preload='auto';v.crossOrigin='anonymous';v.src=it.src;v.load();PM.items[id]={el:v,video:true}}
      else{const im=new Image();im.decoding='async';im.src=it.src;PM.items[id]={el:im,video:false}}}
    PM.canvas=canvas;PM.ok=true;return true;
  }catch(e){console.warn('PoseMedia',e);PM.ok=false;return false}
};
PM.has=id=>!!PM.items[id];
PM.resize=function(w,h,dpr){if(!PM.ok)return;const c=PM.canvas,W=Math.round(w*dpr),H=Math.round(h*dpr);if(c.width!==W||c.height!==H){c.width=W;c.height=H}};
// 자세를 바꿀 때: 지금 것을 0.3초 흐리게 뺀 뒤 새 것을 0.4초 동안 띄움
PM.show=function(id){
  if(!PM.ok||!PM.items[id]||PM.want===id)return;PM.want=id;
  for(const k in PM.items){const it=PM.items[k];if(it.video&&k!==id)try{it.el.pause()}catch(e){}}
  const it=PM.items[id];if(it.video){try{it.el.currentTime=0}catch(e){}const p=it.el.play();if(p&&p.catch)p.catch(()=>{})}
  PM.next=id;PM.t0=performance.now();
};
// 체험 화면을 떠나면 영상을 멈추고 비움(다시 들어오면 처음부터 서서히 나타남)
PM.stop=function(){for(const k in PM.items){const it=PM.items[k];if(it.video)try{it.el.pause()}catch(e){}}PM.want=null;PM.cur=null;PM.next=null;PM.t1=0};
PM.ready=function(id){const it=PM.items[id];if(!it)return false;return it.video?it.el.readyState>=2:(it.el.complete&&it.el.naturalWidth>0)};
PM.render=function(now,good){
  if(!PM.ok)return;
  const dt=PM.last?Math.min(.1,(now-PM.last)/1000):0;PM.last=now;
  PM.good+=((good?1:0)-PM.good)*Math.min(1,dt*6);
  // 바꾸는 중: 앞 0.3초는 지금 것 흐리게, 그다음 새 것 밝게
  let A=1;
  if(PM.next){const u=(now-PM.t0)/1000;
    if(PM.cur&&PM.cur!==PM.next&&u<.3)A=1-u/.3;
    else if(PM.ready(PM.next)){PM.cur=PM.next;PM.next=null;PM.t1=now}else A=0}
  if(PM.cur&&PM.t1&&!PM.next){A=Math.min(1,(now-PM.t1)/400)}
  const c=PM.canvas;gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  const it=PM.cur&&PM.items[PM.cur];if(!it||!PM.ready(PM.cur)||A<=0)return;
  const el=it.el,iw=it.video?el.videoWidth:el.naturalWidth,ih=it.video?el.videoHeight:el.naturalHeight;if(!iw||!ih)return;
  gl.useProgram(prog);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
  try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el)}catch(e){return}
  // 카드와 자료 비율: 세로를 맞추고 가로는 넘치면 잘림(q=(uv-.5)/uAsp+.5 이므로 uAsp=(자료비/카드비, 1))
  const ca=c.width/c.height,ia=iw/ih;
  const s=now/1000,z=it.video?1:1+.018*(.5-.5*Math.cos(2*Math.PI*s/5.2));   // 그림만 천천히 숨쉬기
  gl.uniform1i(U.t,0);gl.uniform1f(U.uA,A);gl.uniform1f(U.uGood,PM.good);gl.uniform1f(U.uZoom,z);
  gl.uniform2f(U.uShift,0,it.video?0:-.006*Math.sin(2*Math.PI*s/5.2));gl.uniform2f(U.uAsp,ia/ca,1);
  gl.drawArrays(gl.TRIANGLES,0,3);
};
window.PoseMedia=PM;
})();
