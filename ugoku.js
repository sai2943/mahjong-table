// ==== ロビーの動くレイ ====
// 静止画の上に、同じ絵を描く板（canvas）を1枚重ねて動かす。読めない・描けない・動きを減らす設定の時は、静止画のまま
//   器（UG）：読み込み、止める・動かす、毎秒30コマ。何を描くかは知らない
//   絵（UG_REI）：src＝絵、e＝描く人を作る（板, 絵）→ 描く（姿。描けたら true）、furumai＝姿を決める人を作る（）→（時）→ 姿
//     時：dt＝前のコマからの秒、yubi＝最後に触った所（絵の左上を 0,0、右下を 1,1 とした位置。まだなら null）、hima＝触られていない秒
//     姿：s＝髪の揺れの時計、iki＝息（−1〜1）、kami＝髪の揺れの大きさ、me＝まぶた（0 開く〜1 閉じる）
//   ふるまいを替える時は、UG_REI.furumai（と、足りなければ e）だけを差し替える
// まぶた：上のまつげが通る所だけを描く。瞳は元の絵のまま
function ugMabuta(c, art, t) {
 c.drawImage(art,352,224,288,160,0,0,288,160);
 c.save();c.translate(-152,-224);
 function fill(path,color){c.fillStyle=color;c.fill(new Path2D(path))}
 function skin(x,y,X,Y,a,b,d){
  const g=c.createLinearGradient(x,y,X,Y);
  g.addColorStop(0,a);g.addColorStop(.52,b);g.addColorStop(1,d);return g
 }
 const mix=(a,b)=>a+(b-a)*t;
 const left=skin(191,325,266,345,'#f6bdaa','#ffdfce','#ffe6d8');
 const right=skin(335,290,413,268,'#ffe6d8','#ffd7c4','#f6b49e');
 const ink=skin(183,350,264,336,'#501e1c','#170d16','#643128');
 const inkR=skin(326,295,414,267,'#8a3930','#170d16','#471716');
 const L='M188 349 C205 '+mix(322,362)+' 246 '+mix(315,356)+' 265 '+mix(338,339);
 const R='M327 305 C345 '+mix(269,305)+' 397 '+mix(262,299)+' 412 '+mix(269,278);
 function hair(path,dx,dy){
  c.save();c.clip(new Path2D(path));c.drawImage(art,352+dx,224+dy,288,160,152,224,288,160);c.restore();
 }
 hair('M165 347 Q178 342 184 335 L195 355 L165 351Z',6,10);
 hair('M407 257 L429 252 L414 273Z',4,18);
 c.shadowBlur=3;c.shadowColor='#ffd8c3';
 fill(L+' Q275 324 245 315 Q219 309 196 322 L185 330 L184 335 L191 349Z',skin(188,340,256,320,'#df9984','#ffdac6','#ffe6d8'));
 fill(R+' L413 269 L409 256 L399 251 Q363 252 341 269 Q329 283 324 299Z',right);
 fill('M183 334 Q190 348 199 360 L202 353 L196 335Z',skin(186,344,201,339,'#b66558','#efad98','#ffd4bf'));
 fill('M401 257 L409 256 L414 278 L399 290Z',skin(400,276,414,272,'#ffd2bf','#fac1ad','#cc7769'));
 c.shadowBlur=0;c.shadowColor='transparent';
 fill('M181 326 Q190 349 199 360 Q188 347 181 326','#56415c');
 fill('M407 247 Q413 265 415 289 Q414 265 407 247','#56415c');
 if(t>.88){
  c.shadowBlur=3;c.shadowColor="#ffd9c8";
  fill('M198 351 Q213 375 266 339 L264 334 Q227 339 198 351Z',left);
  fill('M326 305 Q344 313 393 295 L404 287 L406 276 Q360 278 326 305Z',right);
 }
 c.shadowBlur=0;c.shadowColor='transparent';
 c.globalAlpha=.32*t;
 fill('M195 339 Q223 311 257 326 Q224 314 195 339','#a04639');
 fill('M336 290 Q365 259 399 266 Q366 261 336 290','#a04639');
 c.globalAlpha=1;
 fill(L+' C249 '+mix(304,350)+' 207 '+mix(310,354)+' 185 '+mix(339,343)+' L'+mix(168,176)+' '+mix(348,345)+' Q181 351 202 '+mix(354,355)+'Z',ink);
 fill(R+' L'+mix(426,420)+' '+mix(256,271)+' Q415 '+mix(260,274)+' 401 '+mix(258,277)+' C371 '+mix(252,294)+' 340 '+mix(265,300)+' 327 305',inkR);
 fill('M208 '+mix(326,354)+' l-10 -5 17 5Z','#27141b');
 fill('M388 '+mix(260,290)+' l9 -8 -3 7Z','#25121c');
 c.restore();
}
function ugReiE(screen, art) {
 const gl=screen.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true});
 if(!gl)return null;
 const p=gl.createProgram();
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(p,s)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec2 xy;
 uniform float sec,breath,tsuyo;
 varying highp vec2 uv;
 void main(){
  vec2 pos=xy;
  float x=xy.x-200.,y=xy.y;
  float shoulders=smoothstep(445.,602.,y)*(1.-smoothstep(620.,1020.,y));
  float side=smoothstep(245.,440.,x);
  pos.y-=breath*shoulders*mix(3.6,6.5,side);
  pos.x+=breath*shoulders*2.8*smoothstep(230.,425.,x);
  float r=smoothstep(449.,514.,x)*smoothstep(165.,470.,y)*(1.-smoothstep(476.,551.,y));
  float l=(1.-smoothstep(179.,304.,x))*smoothstep(210.,527.,y)*(1.-smoothstep(528.,577.,y));
  l*=smoothstep(113.,159.,x)+0.52*(1.-smoothstep(360.,432.,y))*(1.-smoothstep(85.,116.,x));
  float wave=sec*1.65-y*.004+sin(sec*.84)*.38;
  pos.x+=tsuyo*(r*(6.8*sin(wave)+2.5*sin(wave*1.73+x*.023))+l*(5.9*sin(wave+.72)+2.2*sin(wave*1.52+x*.031)));
  pos.y+=tsuyo*(r*1.35*cos(wave)-l*1.6*cos(wave+.72));
  uv=xy/vec2(1024.,1536.);
  gl_Position=vec4(pos/vec2(512.,-768.)+vec2(-1.,1.),0.,1.);
 }`);
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 uniform sampler2D src;
 varying vec2 uv;
 void main(){gl_FragColor=texture2D(src,uv);}
 `);
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);
 const pts=[];
 for(let y=0;y<1536;){
  const end=y+(y<600?12:48);
  for(let x=0;x<=1024;x+=16)pts.push(x,y,x,end);
  pts.push(1024,end,0,end);y=end;
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(p,'xy');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const sec=gl.getUniformLocation(p,'sec'),breath=gl.getUniformLocation(p,'breath'),tsuyo=gl.getUniformLocation(p,'tsuyo');
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
 const patch=document.createElement('canvas');patch.width=288;patch.height=160;
 const c=patch.getContext('2d');
 let old=0;
 return ({ s, iki, kami, me: t }) => {
  const h = Math.min(1536, Math.round(screen.clientHeight * 2)); if (!h) return false;
  if(screen.height!==h||screen.width!==Math.round(h*2/3)){
   screen.height=h;screen.width=Math.round(h*2/3);gl.viewport(0,0,screen.width,h);
  }
  if(t!==old){
   c.clearRect(0,0,288,160);
   if(t>.045)ugMabuta(c,art,t);else c.drawImage(art,352,224,288,160,0,0,288,160);
   gl.texSubImage2D(gl.TEXTURE_2D,0,352,224,gl.RGBA,gl.UNSIGNED_BYTE,patch);old=t;
  }
  gl.uniform1f(sec,s);gl.uniform1f(breath,iki);gl.uniform1f(tsuyo,kami);
  gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,pts.length/2); return true;
 }
}
// ふだんのふるまい：息・髪・まばたき
function ugFudan() {
  let t = 0, next = 1.55, start = -2;
  const ease = (x) => x * x * (3 - 2 * x);
  return ({ dt }) => {
    t += dt;
    if (t >= next) { start = t; next = t + 3.1 + Math.random() * 3.5; }
    const a = (t - start) * 1000, p = t * 1.32 + .17 * Math.sin(t * .72), k = ease(Math.min(1, t / 1.6));   // k＝静止画から替わる時に跳ねないよう、はじめは小さく
    return { s: t, iki: k * (.87 * Math.sin(p) + .13 * Math.sin(p * 2)), kami: k, me: a < 78 ? ease(a / 78) : a < 108 ? 1 : a < 244 ? 1 - ease((a - 108) / 136) : 0 };
  };
}
const UG_REI = { src: 'rei_tebura.webp', e: ugReiE, furumai: ugFudan };
const UG = { oya: null, ban: null, art: null, kaku: null, sugata: null, mae: null, dame: false, yomi: false, kire: false, raf: 0, last: 0, n: 0, yubi: null, sawari: 0 };
// ロビーを描くたびに、レイのボタンを渡す（板は1枚を使い回す）
function ugNoseru(oya) {
  UG.oya = oya;
  if (UG.kaku) { oya.appendChild(UG.ban); if (UG.mae) ugEgaku(UG.mae); }   // 描けるまでは静止画
  ugMiru();
}
function ugEgaku(p) {
  UG.mae = p;
  try { if (UG.kaku(p)) UG.oya.classList.add('ugoku'); } catch (e) { UG.dame = true; ugSeishi(); console.warn('動くレイは静止画のまま', e); }
}
// 動かしてよいか：ロビーが出ていて、レイの上に別の画面が重なっていない
const ugOmote = () => !!UG.oya && UG.oya.isConnected && !document.hidden && document.getElementById('lobby').classList.contains('on') && !UG.oya.closest('.hai') && !ugShizuka.matches;   // .hai＝お茶を運ぶ絵が上に出ている
function ugMieru() {
  if (!ugOmote()) return false;
  const r = UG.oya.getBoundingClientRect(), a = UG.oya.parentElement.getBoundingClientRect();
  const x = Math.max(r.left, a.left, 0) + Math.min(r.right, a.right, innerWidth), y = Math.max(r.top, a.top, 0) + Math.min(r.bottom, a.bottom, innerHeight);
  const e = document.elementFromPoint(x / 2, y / 2);
  return !!e && !!e.closest('#lobby');
}
const ugShizuka = matchMedia('(prefers-reduced-motion: reduce)');
function ugTomaru() { cancelAnimationFrame(UG.raf); UG.raf = 0; UG.last = 0; }
function ugSeishi() { ugTomaru(); UG.kaku = null; if (UG.ban) UG.ban.remove(); if (UG.oya) UG.oya.classList.remove('ugoku'); }   // 静止画に戻す
function ugMiru() {
  if (UG.dame || UG.raf) return;
  if (ugShizuka.matches) { if (UG.kaku) ugSeishi(); return; }
  if (!ugMieru()) return;
  if (!UG.art) { ugYomu(); return; }
  if (!UG.kaku) {
    try {
      if (!UG.ban) {
        UG.ban = document.createElement('canvas'); UG.ban.setAttribute('aria-hidden', 'true');
        UG.ban.addEventListener('webglcontextlost', (e) => { e.preventDefault(); UG.kire = true; ugSeishi(); });
        UG.ban.addEventListener('webglcontextrestored', () => { UG.kire = false; ugMiru(); });
      }
      if (UG.kire) return;
      UG.kaku = UG_REI.e(UG.ban, UG.art);
      if (!UG.kaku) throw new Error('描く道具が無い');
      UG.sugata = UG_REI.furumai(); UG.oya.appendChild(UG.ban);
    } catch (e) { UG.dame = true; ugSeishi(); console.warn('動くレイは静止画のまま', e); return; }
  }
  UG.last = 0; UG.raf = requestAnimationFrame(ugKoma);
}
function ugYomu() {   // ロビーが出て落ち着いてから読む
  if (UG.yomi || document.readyState !== 'complete') return;
  UG.yomi = true;
  setTimeout(() => {
    if (!ugMieru()) { UG.yomi = false; return; }
    const m = new Image(); m.src = artSrc(UG_REI);   // 静止画と同じ絵
    m.decode().then(() => { UG.art = m; ugMiru(); }, () => { UG.dame = true; });
  }, 1200);
}
function ugKoma(now) {
  UG.raf = 0;
  if (!ugOmote() || (UG.n % 6 === 0 && !ugMieru())) { UG.n = 0; UG.last = 0; return; }
  UG.raf = requestAnimationFrame(ugKoma);
  if (UG.last && now - UG.last < 28) return;   // 毎秒30コマ（60・120 の画面でも同じ）
  const dt = UG.last ? Math.min(.055, (now - UG.last) / 1000) : 0; UG.last = now; UG.n++;
  ugEgaku(UG.sugata({ dt, yubi: UG.yubi, hima: (now - UG.sawari) / 1000 }));
}
document.addEventListener('pointerdown', (e) => {
  if (!UG.oya || !UG.kaku || !UG.oya.isConnected) return;
  const r = UG.oya.getBoundingClientRect(); UG.sawari = performance.now(); if (r.width) UG.yubi = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
}, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) ugTomaru(); else ugMiru(); });
addEventListener('pagehide', ugTomaru);
setInterval(ugMiru, 400);   // 重なりが取れたら動かし直す（止まっている間に見るのは、これだけ）
