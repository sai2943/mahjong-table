// ==== 仕草 ====
// 画面へ入った時に一度だけ動く。ミオの席＝ミオが手のひらを差し出す（1.5秒）、設定＝ココが顔を上げる（1.6秒）
//   静止画の上に同じ絵の板を1枚重ね、終わったら外す。押す所には触らず、動いている間も全部押せる
//   動きを減らす設定、演出「なし」「表情だけ」、描けない時は、静止画のまま
window.SHIGUSA = (() => {
  const shizuka = matchMedia('(prefers-reduced-motion: reduce)');
  const yoi = () => !shizuka.matches && !document.hidden && (typeof EN === 'undefined' || EN.mode() === 2);
  let ima = null;
  const tomeru = () => { if (!ima) return; const x = ima; ima = null; cancelAnimationFrame(x.raf); x.ban.remove(); x.img.style.visibility = ''; };
  // 静止画と同じ場所・同じ切り抜きで板を重ねる
  const kasaneru = (img, ban) => {
    const c = getComputedStyle(img);
    Object.assign(ban.style, { position: 'absolute', left: img.offsetLeft + 'px', top: img.offsetTop + 'px', right: 'auto', bottom: 'auto', width: img.offsetWidth + 'px', height: img.offsetHeight + 'px', maxHeight: 'none', transform: c.transform, zIndex: c.zIndex, filter: c.filter, maskImage: c.maskImage, webkitMaskImage: c.webkitMaskImage, objectFit: c.objectFit, objectPosition: c.objectPosition, pointerEvents: 'none' });
    ban.setAttribute('aria-hidden', 'true'); img.after(ban); img.style.visibility = 'hidden';
  };
  const ugokasu = (img, nagasa, egaku, ban) => {
    egaku(0); kasaneru(img, ban); let hajime = 0; const x = ima = { img, ban, raf: 0 };
    const koma = (now) => {
      if (ima !== x) return;
      hajime = hajime || now; const t = now - hajime;
      if (t >= nagasa || !img.isConnected || !yoi()) { tomeru(); return; }
      try { egaku(t); x.raf = requestAnimationFrame(koma); } catch (e) { tomeru(); }
    };
    x.raf = requestAnimationFrame(koma);
  };
  const machi = (img, f) => { tomeru(); if (!img || !yoi()) return; const go = () => { if (img.isConnected && img.offsetWidth && yoi() && !ima) try { f(); } catch (e) { tomeru(); } }; if (img.complete && img.naturalWidth) requestAnimationFrame(go); else if (img.decode) img.decode().then(go, () => {}); };
  ['resize', 'pagehide'].forEach((t) => addEventListener(t, tomeru)); document.addEventListener('visibilitychange', tomeru);

  const MIO = (() => {
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const step=(a,b,x)=>ease((x-a)/(b-a))
const pulse=(t,a,b,c,d)=>step(a,b,t)*(1-step(c,d,t))
const soft=(a,b,t)=>{const v=Math.max(0,Math.min(1,(t-a)/(b-a)));return v*v*v*(10+v*(6*v-15))}
const arc=(a,b,c,d,t)=>soft(a,b,t)*(1-soft(c,d,t))
function eyes(gl,art){
 const left=339,top=205,W=202,H=91;
 const patch=document.createElement('canvas');patch.width=W;patch.height=H;
 const c=patch.getContext('2d',{willReadFrequently:true});
 c.drawImage(art,left,top,W,H,0,0,W,H);
 const ref=c.getImageData(0,0,W,H),base=ref.data,dst=c.getImageData(0,0,W,H),d=dst.data;
 const ids=[],weights=[];
 for(let j of [0,1]){
  let cx=j?494:389,cy=j?238:273;
  for(let y=cy-21;y<=cy+22;y++)for(let x=cx-28;x<cx+27;x++){
   const u=.949*(x-cx)-.316*(y-cy),v=.316*(x-cx)+.949*(y-cy);
   const roof=j?-12.9+.009*(u-2)**2:-12.15+.012*(u+8)**2;
   const floor=j?15+.21*u:12.1-.09*u;
   let f=step(-1,4,Math.min(v-roof,floor-v))*pulse(u,-27,-18,13,22);
   if(f>0&&y<top+H-1){ids.push(((y-top)*W+x-left)*4);weights.push(f)}
  }
 }
 function aim(q){
  if(!q){c.putImageData(ref,0,0);return}
  for(let i=0;i<ids.length;i++){
   const p=ids[i],m=weights[i]*q,dx=-m*4.65,dy=-m*2.5,px=Math.floor(dx),py=Math.floor(dy),
     tx=dx-px,ty=dy-py,source=p+4*(py*W+px);
   for(let k=0;k<3;k++){
    let u=source+k,z=u+4*W;
    d[p+k]=(base[u]*(1-tx)+base[u+4]*tx)*(1-ty)+(base[z]*(1-tx)+base[z+4]*tx)*ty;
   }
  }
  c.putImageData(dst,0,0)
 }
 c.translate(-left,-top);
 function ink(color,path){c.fillStyle=color;c.fill(new Path2D(path))}
 function skin(a,b){
  let g=c.createLinearGradient(0,a,0,b);g.addColorStop(0,'#fbe1d6');g.addColorStop(.62,'#ffe9dc');g.addColorStop(1,'#fad5cb');return g
 }
 const L=skin(251,288),R=skin(213,256);
 const eyeMasks=[
  new Path2D('M347.5 276 Q350 271 350 267 L345 266 L352 262.5 L352.8 254 Q370 248 391 250 Q404 254 410.6 265 L405 267 Q409 276 408 280 C389 290 371 294 356 282Z'),
  new Path2D('M458 245 Q460 231 469 225 C478 216 491 215 502.5 206.5 L501.5 210 L522 209.9 Q523.6 220 522.8 233 L517.5 239 C502 261.6 471 258 461 254Z')
 ];
 function sweep(i,t){
  const lerp=(a,b)=>a+(b-a)*t;
  const stroke=i?[459,244,472,216,505,205,523,217,523,228,504,214,475,225,459,244]
                :[345,277,357,254,390,239,408,264,408,264,386,250,363,265,357,279];
  const final=i?[460,244,476,251,505,244,521,232,521,232,511,249,479,258,460,244]
               :[347,276,363,284,385,287,406,274,406,274,391,288,366,294,347,276];
  const p=stroke.map((n,k)=>lerp(n,final[k]));
  const [a,b,x,y,z,w,h,j,l,m,o,r,d,f,u,v]=p;
  const line='M'+a+' '+b+'C'+x+' '+y+' '+z+' '+w+' '+h+' '+j;
  const shade=i?R:L;
  c.save();
  c.clip(eyeMasks[i]);
  ink(shade,line+'L'+(h+7)+' '+j+' V204 H337 V'+b+'Z');
  c.globalAlpha=step(.62,.96,t);
  ink(shade,'M340 204H532V293H340Z');
  c.restore();
  if(i){
   ink('#633434',`M${h-9} ${j+1} Q${h} ${j} 524 ${225+5*t} L521 235 L516 ${239-2*t}Z`);
  }else{
   ink('#562930',`M346 277 Q355 273 358 ${266+12*t} Q357 ${275+4*t} 365 284 Q352 278 346 277`)
  }
  ink(i?'#271723':'#241425',line+'L'+l+' '+m+' C'+o+' '+r+' '+d+' '+f+' '+u+' '+v+'Z');
  if(i){
   ink('#291525',`M505 ${214+27*t} Q516 ${215+23*t} 524 ${210+17*t} Q521 ${218+20*t} 513 ${220+21*t}Z`);
   ink('#301926',`M511 ${217+22*t} Q519 ${220+16*t} 529 ${218+12*t} Q522 ${224+15*t} 513 ${226+15*t}Z`);
  }else{
   ink('#251525',`M362 ${259+22*t} Q354 ${264+17*t} 346 ${266+6*t} Q351 ${269+13*t} 359 ${266+17*t}Z`);
  }
 }
 function close(t){
  c.save();
  c.globalAlpha=step(.018,.235,t);
  sweep(0,t);sweep(1,t);
  c.globalAlpha=.46*step(.22,.8,t);
  ink('#aa6a64','M360 254 Q377 246 398 256 Q376 249 360 254M464 231 Q474 214 497 215 Q475 216 464 231');
  c.globalAlpha=.56*step(.38,.9,t);
  ink('#ac99a8','M460 244 Q502 226 519 238 Q502 228 460 245M356 279 Q381 257 407 267 Q377 259 356 279');
  c.globalAlpha=.60*step(.4,.9,t);
  ink('#fffdf7','M463 244 Q500 228 516 237 Q499 230 463 245M359 277 Q384 257 406 267 Q384 259 359 278');
  c.restore()
 }
 let last=0,old=0;
 return (t,g)=>{
  if(t===last&&g===old)return;
  last=t;old=g;aim(g);
  if(t>.018)close(t);
  gl.texSubImage2D(gl.TEXTURE_2D,0,left,top,gl.RGBA,gl.UNSIGNED_BYTE,patch)
 }
}
function skeleton(){
 const attributes=[],indices=[],K=96,N=104
 for(let j=0;j<=N;j++)for(let i=0;i<=K;i++){
  const x=925*i/K,y=1024*j/N,k=j*(K+1)+i
  const shoulder=1-step(452,902,y)
  const head=step(187,257,x)*(1-step(589,721,x))*(1-step(326,459,y))
  const face=1-step(.4,1.18,Math.hypot((x-443)/188,(y-242)/191))
  const chest=pulse(x,211,320,557,720)*pulse(y,357,461,561,830)
  const leftEdge=606+.12*(y-572)
  const foreL=step(leftEdge,730+.12*(y-572),x)*pulse(y,369,473,687,888)
  const handL=step(661,730,x)*pulse(y,401,479,604,686)
  const foreR=(1-step(218,261,x))*pulse(y,134,221,594,825)
  const handR=(1-step(221,259,x))*pulse(y,175,231,514,591)
  const depth=24*shoulder+57*face+31*chest+foreL*step(819,596,y)*147+foreR*step(766,510,y)*118
  const far=(1-step(218,273,x))*pulse(y,650,763,903,999)
  const near=step(632,749,x)*pulse(y,679,807,924,999)
  const fringe=step(220,265,x)*(1-step(293,346,x))*pulse(y,236,316,387,550)
  const strand=pulse(x,501,532,545,590)*pulse(y,348,453,522,578)
  const flock=step(594,684,x)*pulse(y,226,356,401,510)
  attributes.push(x,y,depth,shoulder,head,chest,foreL,handL,foreR,handR,
    near+far*.73,fringe*.53+strand*.91+flock)
  if(i&&j)indices.push(k-K-2,k-K-1,k-1,k-1,k-K-1,k)
 }
 return [new Float32Array(attributes),new Uint16Array(indices)]
}
function renderer(art,screen){
 const gl=screen.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,premultipliedAlpha:true,powerPreference:'low-power'})
 if(!gl)return null
 const p=gl.createProgram()
 function shader(type,src){
  const s=gl.createShader(type)
  gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(p,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec4 spine,neck,leftSide;
 uniform vec4 posture,arms;
 uniform vec2 spring;
 varying highp vec2 uv;
 vec3 joint(vec3 v,vec3 anchor,vec3 angle){
  vec3 q=v-anchor,s=sin(angle),c=cos(angle);
  q.yz=mat2(c.x,s.x,-s.x,c.x)*q.yz;
  q.xz=mat2(c.y,-s.y,s.y,c.y)*q.xz;
  q.xy=mat2(c.z,s.z,-s.z,c.z)*q.xy;
  return anchor+q;
 }
 void main(){
  vec3 v=spine.xyz;
  uv=v.xy/vec2(925.,1024.);
  vec3 q=v;
  vec3 offer=joint(v,vec3(735.,603.,165.),vec3(-.006,0.,.202)*arms.y);
  offer=mix(v,offer,neck.w);
  offer=joint(offer,vec3(630.,810.,0.),vec3(-.158,.006,-.075)*arms.x);
  offer.xy+=vec2(-6.,3.)*arms.x;
  q+=neck.z*(offer-v);
  vec3 grip=joint(v,vec3(186.,522.,140.),vec3(0.,0.,.126)*arms.w);
  grip=mix(v,grip,leftSide.y);
  grip=joint(grip,vec3(232.,790.,0.),vec3(-.131,0.,.022)*arms.z);
  q+=leftSide.x*(grip-v);
  q=mix(q,joint(q,vec3(451.,396.,-17.),vec3(posture.w*.021,posture.z*.061,posture.z*.077)),neck.x);
  q=mix(q,joint(q,vec3(430.,855.,-26.),vec3(-.015,0.,-.017)*posture.x),spine.w);
  q.y+=5.2*posture.x*spine.w+.75*posture.x*neck.x;
  q.x+=.007*(q.x-450.)*neck.y*posture.y;
  q.y-=4.7*neck.y*posture.y;
  q.x+=spring.x*leftSide.z+spring.y*leftSide.w;
  q.y+=.16*spring.y*leftSide.w;
  vec2 xy=vec2(453.,470.)+(q.xy-vec2(453.,470.))*(1.+.000225*(q.z-v.z));
  gl_Position=vec4(xy*vec2(2./925.,-2./1024.)+vec2(-1.,1.),0.,1.);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying highp vec2 uv;
 uniform sampler2D imageTex;
 uniform vec2 pixel;
 void main(){
  vec2 d=vec2(pixel.x,-pixel.y);
  gl_FragColor=.25*(texture2D(imageTex,uv-pixel)+texture2D(imageTex,uv+pixel)+texture2D(imageTex,uv-d)+texture2D(imageTex,uv+d));
 }
 `)
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 gl.useProgram(p)
 const [vertices,indices]=skeleton()
 const buf=gl.createBuffer(),idx=gl.createBuffer(),tex=gl.createTexture()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
 ;['spine','neck','leftSide'].forEach((k,i)=>{
   const loc=gl.getAttribLocation(p,k);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,48,16*i)
 })
 const [po,ar,sp]=['posture','arms','spring'].map(k=>gl.getUniformLocation(p,k))
 gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art)
 const lids=eyes(gl,art)
 const pixel=gl.getUniformLocation(p,'pixel')
 let density=-1
 return (t,ratio)=>{
  if(density!==ratio){
   density=ratio
   let h=Math.min(1024,Math.max(440,Math.round(1024*ratio*1.38)))
   screen.width=Math.round(h*925/1024);screen.height=h
   gl.viewport(0,0,screen.width,screen.height)
   const tap=Math.max(0,Math.min(1.1,.286/ratio-.213))
   gl.uniform2f(pixel,tap/925,tap/1024)
  }
  if(gl.isContextLost())throw Error('context lost')
  const weight=1-soft(60,955,t)-.08*arc(715,980,1004,1360,t)
  const inhale=arc(75,405,437,1120,t)
  const look=arc(45,215,537,820,t)
  const turn=1-soft(280,1120,t)+.23*arc(25,245,333,754,t)-.04*arc(986,1135,1150,1400,t)
  const forearm=1-soft(145,804,t)-.07*arc(638,827,859,1125,t)
  const wrist=1-soft(226,917,t)-.095*arc(715,964,990,1240,t)
  const raise=1-soft(383,1120,t)-.064*arc(1000,1150,1160,1340,t)
  const tip=1-soft(474,1154,t)-.11*arc(941,1168,1190,1410,t)
  const blink=pulse(t,603,683,707,835)
  gl.uniform4f(po,weight,inhale,turn,look)
  gl.uniform4f(ar,forearm,wrist,raise,tip)
  gl.uniform2f(sp,-6.4*arc(155,669,694,1170,t)+1.6*arc(1060,1244,1260,1490,t),-4.5*arc(186,701,721,1160,t)+1.15*arc(1040,1225,1250,1465,t))
  lids(blink,look)
  gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
 }
}
    let ban = null, egaku = null;
    return (img) => {
      if (img.naturalWidth !== 925 || img.naturalHeight !== 1024) return;
      if (!ban) { ban = document.createElement('canvas'); ban.width = 925; ban.height = 1024; ban.addEventListener('webglcontextlost', (e) => { e.preventDefault(); egaku = null; tomeru(); }); }
      if (!egaku) egaku = renderer(img, ban); if (!egaku) return;
      const k = Math.min(1, (window.devicePixelRatio || 1) * img.offsetHeight / 1024);
      ugokasu(img, 1500, (t) => egaku(t, k), ban);
    };
  })();

  const KOKO = (() => {
const W=1024,H=1536,B=664,step=8,cols=W/step+1,rows=B/step+1, rad=Math.PI/180;
const C=Math.cos(20*rad), S=Math.sin(20*rad);
const ease=(n,a=0,b=1)=>{n=Math.min(1,Math.max(0,(n-a)/(b-a)));return n*n*(3-2*n)};
const mix=(a,b,f)=>a+(b-a)*f;
 function time(t,faceOnly){
  const bow=1-ease(t,390,1060)-.058*Math.sin(Math.PI*ease(t,840,1300));
  const follow=1-ease(t,505,1190)-.065*Math.sin(Math.PI*ease(t,995,1500));
  return {nod:faceOnly?0:bow,delay:faceOnly?0:follow,
   look:1-ease(t,368,544),shut:ease(t,310,400)*(1-ease(t,454,600)),smile:ease(t,656,1080),
   scan:ease(t,40,272)};
 }
 function layer(w,h,read=false){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return el.getContext('2d',{willReadFrequently:read,alpha:true})
 }
 function features(ctx,img,p,thin=false){
  const c=ctx;
  const path=(d,paint)=>{c.fillStyle=paint;c.fill(new Path2D(d))};
  const outline=(d,paint,w)=>{c.strokeStyle=paint;c.lineWidth=w;c.stroke(new Path2D(d))};
  const grad=(a,b,stops)=>{const g=c.createLinearGradient(...a,...b);for(let [f,v] of stops)g.addColorStop(f,v);return g};
  const sample=(x,y,sx=1,sy=1,u=0,v=0)=>{
   c.save();c.translate(u+x,v+y);c.scale(sx,sy);c.translate(-u,-v);
   c.translate(820,300);c.rotate(20*rad);c.scale(5,5);c.drawImage(img,-524,-392);c.restore();
  };
  c.save();c.translate(524,392);c.rotate(-20*rad);c.scale(.2,.2);c.translate(-820,-300);
  c.lineCap='round';c.lineJoin='round';
  function eye(right){
   const q=p.shut,l=p.look;
   const close=1-(1-q)*(1-.434*l);
   if(close<=.0001)return;
   c.save();
   c.globalAlpha=ease(close,0,.15);
   if(right){c.translate(1550,-5);c.scale(-1,1)}
   const skin=grad([330,97],[338,441],[[0,'#fee6d9'],[.34,'#ffe3d7'],[.72,'#ffe1d4'],[1,'#ffd0c3']]);
   const eyeBox=right?'M145 152 Q207 161 250 130 Q329 121 450 110 C558 121 630 169 645 260 Q601 446 412 433 Q232 441 180 362 Z':
     'M108 179 Q170 121 250 128 Q333 103 418 127 Q544 155 597 261 Q594 427 388 425 Q189 434 133 335 Z';
   c.save();c.clip(new Path2D(eyeBox));c.fillStyle=skin;c.fillRect(65,95,607,350);
   const shade=grad([398,154],[398,377],[[0,'#aa54411a'],[.62,'#fbaf9740'],[1,'#fff1dd00']]);
   c.fillStyle=shade;c.fillRect(80,100,580,289);
   c.restore();
   const fringe=right?'M175 138 Q159 228 190 374 L74 311 L60 245 L127 171Z':
     'M123 156 Q121 241 160 362 L81 336 L39 232 L82 192Z';
   c.save();c.clip(new Path2D(fringe));
   const dye=grad([69,251],[right?183:136,246],[[0,right?'#da5765':'#bd384c'],[.65,right?'#d64658':'#c43b47'],[.95,right?'#aa3748':'#9f313b'],[1,'#681f28']]);
   c.fillStyle=dye;c.fillRect(35,120,180,260);
   const feather=grad([91,121],[82,374],[[0,'#be405000'],[.4,'#9743504a'],[.69,'#ba454551'],[1,'#be405000']]);
   c.fillStyle=feather;c.fillRect(35,120,180,260);c.restore();
   outline(right?'M176 172 Q163 235 183 332':'M125 168 Q119 217 154 338','#70232cd5',7);
   outline(right?'M578 187 Q454 98 285 135':'M154 139 Q324 88 445 141','#ae5d4a4c',5);
   const f=close;
   const outerY=mix(240,325,f), innerY=mix(263,318,f);
   const y1=mix(134,387,f),y2=mix(154,382,f);
   const k1=mix(236,218,f),k2=mix(454,424,f);
   const eyetop='M173 '+outerY+' C'+k1+' '+y1+' '+k2+' '+y2+' 557 '+innerY;
   const eyebase=' C460 '+mix(443,382,f)+' 256 '+mix(458,387,f)+' 173 '+outerY;
   if(f<.994){
    c.save();c.clip(new Path2D(eyetop+eyebase+'Z'));
    const whites=grad([368,223+f*100],[387,407],[[0,'#c9b6b9'],[.45,'#faf1f0'],[.8,'#fffdfb'],[1,'#f3e5e2']]);
    c.fillStyle=whites;c.fillRect(95,115,514,350);
    const dx=(thin?-13:22)+p.scan*13;
    const gx=(right?-dx:dx)*l;
    const gy=72*l;
    c.save();c.translate(gx,gy);
    c.clip(new Path2D(right?'M281 279 C279 129 515 124 521 266 Q516 416 402 421 Q289 414 281 279Z':'M305 260 C319 113 528 143 531 284 Q523 411 426 409 Q305 403 305 260Z'));
    if(right){c.scale(-1,1);c.translate(-1550,5)}
    sample(0,0);
    c.restore();
    const lidshadow=grad([370,172+f*184],[370,278+f*112],[[0,'#35121cb0'],[1,'#56293100']]);
    c.fillStyle=lidshadow;c.fillRect(89,128,512,303);
    c.restore();
   }
   const b=mix(52,23,f);
   const lash=grad([129,254],[550,253],[[0,'#662125'],[.18,'#38161a'],[.45,'#160c12'],[.8,'#291013'],[1,'#883631']]);
   const a=outerY;
   const lid=eyetop+' Q518 '+(innerY-b*.91)+' 485 '+(innerY-b*1.22-24+f*56)+' C410 '+(y2-b-6)+' 251 '+(y1-b)+' 173 '+(a-b*.61)+' Q136 '+(a-b*.35)+' 88 '+(a-b*.12)+' Q137 '+(a+9)+' 213 '+(a+mix(86,19,f))+' Q188 '+(a+30)+' 173 '+a+'Z';
   path(lid,lash);
   outline('M180 '+(a-b*.21)+' C245 '+(y1-b*.25)+' 417 '+(y2-b*.25)+' 541 '+(innerY-b*.21),'#240e14a6',5);
   path('M127 '+(a-5)+' Q168 '+(a-19)+' 205 '+(a-37)+' L204 '+(a-5)+'Z','#52191e');
   path('M189 '+(a-13)+' Q182 '+(a-11)+' 132 '+(a-47)+' Q199 '+(a-24)+' 245 '+(a-35)+'Z','#49171b');
   const line=close*121;
   outline('M221 '+(127+line)+' Q359 '+(62+line)+' 506 '+(162+line),'#b65c4d61',5);
   if(f<.95)outline('M306 '+(397-32*f)+' Q395 '+(410-33*f)+' 489 '+(387-40*f),'#6c313144',5);
   c.restore();
  }
  eye(false);eye(true);
  if(p.smile<.999){
   const a=p.smile;
   c.save();
   c.globalAlpha=1-ease(a,.82,1);
   const lip=c.createRadialGradient(775,780,92,775,780,224);
   lip.addColorStop(0,'#fce1d4');lip.addColorStop(.74,'#fde0d2');lip.addColorStop(1,'#fde0d200');
   c.fillStyle=lip;c.fillRect(542,582,461,392);
   const x=mix(665,611,a),z=mix(879,941,a),y=mix(767,735,a);
   const upper='M'+x+' '+y+' Q772 '+mix(800,676,a)+' '+z+' '+(y+3);
   const bottom=' C'+mix(823,920,a)+' '+mix(793,892,a)+' '+mix(723,644,a)+' '+mix(788,890,a)+' '+x+' '+y+'Z';
   if(a>.035){
    const mouth=grad([772,713],[772,855],[[0,'#78262b'],[.43,'#e77f83'],[1,'#f5b1aa']]);
    path(upper+bottom,mouth);c.save();c.clip(new Path2D(upper+bottom));
    sample(0,y-733,.63+.37*a,.35+.65*a,775,735);
    c.restore();
   }
   outline(upper,'#732d2c',mix(7,5,a));
   outline('M739 '+(814+57*a)+' Q771 '+(825+56*a)+' 787 '+(818+56*a),'#f7af9948',8);
   c.restore();
  }
  c.restore()
 }
 function build(img,haba,taka){
  const dpr=Math.min(window.devicePixelRatio||1,3),wide=Math.max(1,Math.round(haba*dpr)),high=Math.max(1,Math.round(taka*dpr));
  const stride=wide<=435?2:1,w=W/stride,h=B/stride;
  const skin=layer(w,h,true),output=layer(wide,high);
  const ratio=Math.min(wide/W,high/H),fits=Math.abs(wide*1.5-high)<=2;
  const ow=fits?wide:Math.round(ratio*W),oh=fits?high:Math.round(ratio*H);
  const left=Math.round((wide-ow)/2),ny=Math.ceil(oh*B/H);
  const x0=new Float32Array(ow),cells=new Uint16Array(ow),frac=new Float32Array(ow);
  for(let x=0;x<ow;x++){
   const q=(x+.5)*W/ow-.5,g=Math.max(0,q/step);
   x0[x]=(q+.5)/stride-.5;cells[x]=(g|0)*2;frac[x]=g-(g|0);
  }
  skin.scale(1/stride,1/stride);skin.imageSmoothingQuality='medium';
  skin.drawImage(img,0,0);
  const tex=skin.getImageData(0,0,w,h),out=output.createImageData(ow,ny);
  const uv=new Float32Array(cols*rows*2),d=tex.data,o=out.data;
  const skull=new Float32Array(cols*rows*6);
  for(let j=0,m=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=i*step-524,y=j*step-545,u=x*C-y*S,v=x*S+y*C;
   const relief=195*Math.exp(-((u-25)**2/71000+(v+175)**2/141000));
   const skullZ=relief+32-42*ease(Math.abs(x),205,400);
   const joint=1-ease(j*step,510,653),tail=ease(Math.abs(x),181,310)*ease(j*step,183,434);
   skull[m++]=u;skull[m++]=v;skull[m++]=skullZ;skull[m++]=joint;skull[m++]=tail;skull[m++]=Math.sign(x);
  }
  function pose(p){
   const a=p.nod*10.25*rad,b=p.nod*1.75*rad,h=p.nod*3.1*rad;
   const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),ch=Math.cos(h),sh=Math.sin(h);
   let k=0;
   for(let m=0;m<skull.length;m+=6){
    const u=skull[m],v=skull[m+1],z=skull[m+2],joint=skull[m+3],tail=skull[m+4],side=skull[m+5];
    const py=ca*v+sa*z,pz=ca*z-sa*v,px=cb*u+sb*pz;
    const scale=1+(cb*pz-sb*u-z)*.00024;
    const du=(px*ch-py*sh)*scale-u, dv=(px*sh+py*ch)*scale-v;
    const x=(du*C+dv*S)*(1-.6*tail)+tail*(p.delay-p.nod)*(12+2*side);
    const y=(-du*S+dv*C)*(1-.53*tail)+tail*(p.delay-p.nod)*5*side;
    uv[k++]=x*joint;uv[k++]=y*joint;
   }
   for(let j=0,m=0;j<rows;j++)for(let i=0;i<cols;i++,m+=2){
    const sx=Math.max(0,Math.min(cols-1.0001,i-uv[m]/step)),sy=Math.max(0,Math.min(rows-1.0001,j-uv[m+1]/step));
    const ix=sx|0,iy=sy|0,fx=sx-ix,fy=sy-iy,idx=(iy*cols+ix)*2;
    for(let a=0;a<2;a++){
     const base=idx+a;
     const t=mix(uv[base],uv[base+2],fx),w=mix(uv[base+cols*2],uv[base+cols*2+2],fx);
     inverse[m+a]=mix(t,w,fy)/stride;
    }
   }
  }
  const inverse=new Float32Array(uv.length);
  const band=new Float32Array(cols*2);
  function project(){
   let pos=0;
   for(let y=0;y<ny;y++){
    const z=(y+.5)*H/oh-.5,g=Math.min(rows-1.0001,Math.max(0,z/step)),iy=g|0;
    const fy=g-iy,base=iy*cols*2,y0=(z+.5)/stride-.5;
    for(let i=0;i<cols*2;i++)band[i]=mix(inverse[base+i],inverse[base+i+cols*2],fy);
    for(let x=0;x<ow;x++,pos+=4){
     const i=cells[x],f=frac[x];
     const u=x0[x]-mix(band[i],band[i+2],f),v=y0-mix(band[i+1],band[i+3],f);
     if(u<0||u>=w-1||v<0||v>=h-1){o[pos+3]=0;continue}
     const col=u|0,row=v|0,off=(row*w+col)*4;
     if(!(d[off+3]|d[off+7]|d[off+w*4+3]|d[off+w*4+7])){o[pos+3]=0;continue}
     const fx=u-col,dy=v-row,l=(1-fx)*(1-dy),r=fx*(1-dy),bl=(1-fx)*dy,br=fx*dy;
     for(let c=0;c<4;c++){
      const k=off+c;
      o[pos+c]=d[k]*l+d[k+4]*r+d[k+w*4]*bl+d[k+w*4+4]*br;
     }
    }
   }
  }
  function draw(t,thin=false,faceOnly=false){
   const p=time(t,faceOnly);
   skin.clearRect(334,258,344,272);skin.drawImage(img,334,258,344,272,334,258,344,272);
   features(skin,img,p,thin);
   const X=334/stride,Y=258/stride,A=344/stride,M=272/stride,L=4*A;
   const patch=skin.getImageData(X,Y,A,M).data;
   for(let y=0;y<M;y++)d.set(patch.subarray(y*L,(y+1)*L),((y+Y)*w+X)*4);
   pose(p);project();output.putImageData(out,left,0)
  }
  return {el:output.canvas,draw}
 }
    return (img) => {
      if (Math.abs(img.naturalWidth * 1.5 - img.naturalHeight) > 2) return;
      const oo = document.createElement('canvas'); oo.width = W; oo.height = H; const o = oo.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(img, 0, 0, W, H);   // 描き方は原画の大きさ（1024×1536）で決まっている
      const e = build(oo, img.offsetWidth, img.offsetHeight), hako = document.createElement('div'), shita = img.cloneNode();
      // 上は動く板、襟から下は静止画のまま
      const kiri = Math.floor(img.offsetHeight * (B - 5) / H), sen = 100 * kiri / img.offsetHeight + '%';
      shita.removeAttribute('class'); shita.removeAttribute('style'); [e.el, shita].forEach((x) => Object.assign(x.style, { position: 'absolute', inset: '0', left: '0', bottom: 'auto', transform: 'none', width: '100%', height: '100%' }));
      e.el.style.clipPath = `inset(0 0 calc(100% - ${sen}) 0)`; shita.style.clipPath = `inset(${sen} 0 0 0)`; hako.append(shita, e.el);
      ugokasu(img, 1580, (t) => e.draw(t), hako);
    };
  })();
  // 何度も開く場所なので、前に動いてから10分は静止画のまま
  const tama = (na, img, f) => { const k = 'tsuki.shigusa.' + na; let m = 0; try { m = +sessionStorage.getItem(k) || 0; } catch (e) { /* 覚えられない時は毎回 */ } if (Date.now() - m < 6e5) { tomeru(); return; } machi(img, () => { f(img); if (ima) try { sessionStorage.setItem(k, Date.now()); } catch (e) { /* 同上 */ } }); };
  return { mio: (img) => tama('mio', img, MIO), koko: (img) => tama('koko', img, KOKO), tomeru, ugoiteru: () => !!ima };
})();
