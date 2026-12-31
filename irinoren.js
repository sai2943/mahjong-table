// ==== 店の入口の暖簾 ====
// その日の最初に開いた時の入口の絵（index.html の IRI）で、支度を待つ間に暖簾が開き、奥の卓灯が見える
//   描くのは全部、裏の計算（Worker）の側。店の支度と順番待ちにならないので、待つ時間は延びない
//   開ききる前に支度ができたら、そのまま中へ入る。触れば今までどおり、すぐ消える
//   絵が届かない時、裏で描けない時は、今までの入口のまま
if (typeof document !== 'undefined') window.IRINOREN = (() => {
  const W = 504, H = 480, X = 448, Y = 304, IW = 1536, IH = 1024, moto = document.currentScript && document.currentScript.src;
  let sou = null, ura = null;
  const owari = () => { if (ura) { ura.terminate(); ura = null; } };
  function noseru(box, img) {
    if (sou || ura || !moto || !window.Worker || !HTMLCanvasElement.prototype.transferControlToOffscreen) return;
    try {
      const s = Math.max(innerWidth / IW, innerHeight / IH), [px, py] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100), x = (innerWidth - IW * s) * px + X * s, y = (innerHeight - IH * s) * py + Y * s;
      sou = document.createElement('div'); sou.className = 'irinoren'; Object.assign(sou.style, { left: x + 'px', top: y + 'px', width: W * s + 'px', height: H * s + 'px' });
      const ita = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; sou.append(c); return c.transferControlToOffscreen(); });
      ura = new Worker(moto); ura.onerror = (e) => { e.preventDefault(); owari(); };
      
      new MutationObserver((_, o) => { if (!box.isConnected) { o.disconnect(); owari(); } }).observe(document.body, { childList: true });   // 入口が消えたら、裏の計算も終える
      box.append(sou); ura.postMessage({ ita, e: [img.src, new URL('robi_uketsuke.webp', img.src).href] }, ita);
    } catch (e) { owari(); }
  }
  // 中へ入る動き（入口の絵の拡大）に、暖簾も同じ動きで付いていく。ox・oy は画面の中の中心
  const hairu = (ox, oy, ugoki) => { if (sou) { sou.style.transformOrigin = `${ox - parseFloat(sou.style.left)}px ${oy - parseFloat(sou.style.top)}px`; sou.style.transform = ugoki; } };
  const b = document.getElementById('iriguchi'), i = b && b.querySelector('img'); if (i && !b.matches('.hairu, .nuku')) noseru(b, i);
  return { hairu };
})();
else onmessage = async (ev) => {
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v)), ease=x=>(x=clamp(x),x*x*(3-2*x)), pi=Math.PI, W=504,H=480,X=448,Y=304,IW=1536,IH=1024;
  const [he, face] = ev.data.ita, pressure = { p: 0 };
  const [landing, desk] = await Promise.all(ev.data.e.map(async (u) => { const r = await fetch(u); if (!r.ok) throw Error(u); return createImageBitmap(await r.blob()); }));
 function room(){
   const c=element('room').getContext('2d');
   c.translate(-X,-Y);
   c.imageSmoothingQuality='high';
   c.drawImage(landing,0,0);
   c.fillStyle='#0c0808'; c.fillRect(451,304,500,475);
   const s=.371, left=727.9-784.5*s, top=560-548*s;
   c.save(); c.beginPath(); c.rect(539,304,340,474); c.clip();
   c.drawImage(desk,0,0,IW,756,left,top,IW*s,756*s+.4);
   c.drawImage(desk,0,756,IW,268,left,top+756*s,IW*s,781-top-756*s);
   const haze=c.createLinearGradient(0,304,0,540);
   haze.addColorStop(0,'#0c0808');haze.addColorStop(.24,'#100a08');haze.addColorStop(.64,'#23100769');haze.addColorStop(1,'#35160200');
   c.fillStyle=haze; c.fillRect(539,304,340,236);
   let warmth=c.createRadialGradient(728,561,22,728,561,145);
   warmth.addColorStop(0,'#ff8b200e'); warmth.addColorStop(.32,'#ed71110e'); warmth.addColorStop(1,'#ffa24800');
   c.fillStyle=warmth; c.fillRect(539,306,340,472);
   let shade=c.createLinearGradient(539,0,879,0);
   for(const [u,tone] of [[0,'#0a0707c9'],[.31,'#110a0616'],[.57,'#240f0000'],[.86,'#1d0e020c'],[1,'#0c0706a3']])shade.addColorStop(u,tone);
   c.fillStyle=shade;c.fillRect(539,304,340,474); c.restore();
   for(const [x,w] of [[450,89],[879,74]]){
     c.drawImage(landing,x,782,w,86,x,555,w,224);
   }
   let rim=c.createLinearGradient(0,585,0,782);
   rim.addColorStop(0,'#0e0808f0');rim.addColorStop(1,'#0e080805');
   c.fillStyle=rim; c.fillRect(450,585,89,193); c.fillRect(879,585,74,193);
   const match=new OffscreenCanvas(W,145);
   const m=match.getContext('2d');
   m.translate(0,145);m.scale(1,-1);
   m.drawImage(landing,448,778,W,12,0,0,W,145);
   const fade=m.createLinearGradient(0,0,0,145);
   for(const [at,alpha] of [[0,1],[.16,.95],[.48,.53],[.85,.05],[1,0]])
     fade.addColorStop(at,'rgba(0,0,0,'+alpha+')');
   m.globalCompositeOperation='destination-in';
   m.fillStyle=fade;m.fillRect(0,0,W,145);
   c.drawImage(match,448,633);
   c.drawImage(landing,448,778,W,6,448,778,W,6);
 }
 const seams=[
   [719.5,719,718,717,715.7,714.5,713,711.6,710.2,708.6,707,705.4,703.6,701.9,700,698,696,694,692,690,687.8,685.7,683.5,681.4,679,676.7,674.4,672,669.7,667.2,664.8,662.4,660,657.3,654.9,652.4,649.7,647,644.4,641.7,639,636.3,633.6,631,628,625.4,622.8],
   [719.5,720,720.5,721.5,722,723,724,725,726.4,727.6,728.8,730.1,731.6,732.9,734,735.4,736.9,738.5,740.1,741.6,743,744.7,746.3,748,749.6,751.3,753.1,754.8,756.6,758.5,760.4,762.2,764.2,766.2,768,770.2,772,774,776,778,780.1,782,784,786.1,788.2,790.2,792]
 ];
 const C=40,R=46,STRIDE=8,half=(C+1)*(R+1), verts=new Float32Array(half*2*STRIDE);
 const indices=[];

 function geometry(){
   for(let k=0;k<2;k++) for(let j=0;j<=R;j++) for(let i=0;i<=C;i++){
     const u=i/C,v=j/R,idx=k*half+j*(C+1)+i,n=idx*STRIDE;
     let outer=k?951+1.8*v:450.5-1.8*v;
     const hem=769.2+6.35*Math.sin(u*2.08)+(k ? .65:0);
     const x=outer+(seams[k][j]-outer)*u;
     verts[n+3]=x; verts[n+4]=Y+(hem-Y)*v;
     if(i<C&&j<R) indices.push(idx,idx+1,idx+C+1,idx+1,idx+C+2,idx+C+1);
   }
 }
 const pinchMap=new Float32Array(half*2);
 function bend(k,edge,lag,wave){
   const dir=k?1:-1, start=k*half*STRIDE;
   for(let j=0;j<=R;j++){
     const v=j/R,arc=v*v*(2.92-1.92*v),tail=v*v*(1.36-.36*v);
     for(let i=0;i<=C;i++){
       const u=i/C,n=start+(j*(C+1)+i)*STRIDE;
       const x=verts[n+3],y=verts[n+4];
       const amount=lag+(edge-lag)*(.18+.82*u)*(.15+.85*v);
       const tug=amount*arc,reach=(k?952.8:448.7);
       const rise=(k?133:94)*tail*amount*(.58+.42*amount)*u*(.81+.19*u);
       const gather=(reach-x)*(k ? .498:.348*(.72+.28*v))*tug;
       const motion=(edge-lag)*wave*6.5;
       const phase=(u*2.8+(.16+.47*u)*v + (k ? .05:.28))*2*pi;
       const pinch=phase+1.7*Math.sin(2.5*v)*u + motion;
       const crest=Math.sin(pinch)+.29*Math.sin(2.15*pinch-.54);
       const turn=Math.sin(pi*u);
       const fold=turn*amount*Math.sin(v*2.42);
       const gripDepth=pressure.p*pinchMap[n/STRIDE];
       const z=24*gripDepth+amount*u*(k?178:139)*tail+fold*(15.8*crest+14);
       const ripple=fold*(1.74*crest+2.4*Math.cos(phase*.6+motion));
       const slack=(edge-lag)*v*v*turn;
       verts[n  ]=x+gather+dir*(ripple+slack*10+gripDepth*3.5);
       verts[n+1]=y-rise+fold*crest*2.8+slack*9-gripDepth*9.5;
       verts[n+2]=z;
     }
   }
   for(let j=0;j<=R;j++)for(let i=0;i<=C;i++){
     const n=start+(j*(C+1)+i)*STRIDE;
     const a=n-(i?STRIDE:0), b=n+(i<C?STRIDE:0);
     const d=n-(j?(C+1)*STRIDE:0), f=n+(j<R?(C+1)*STRIDE:0);
     const ax=verts[b]-verts[a],ay=verts[b+1]-verts[a+1],az=verts[b+2]-verts[a+2],
           bx=verts[f]-verts[d],by=verts[f+1]-verts[d+1],bz=verts[f+2]-verts[d+2];
     let nx=ay*bz-az*by, ny=az*bx-ax*bz,nz=ax*by-ay*bx;
     const norm=-dir/Math.max(1,Math.sqrt(nx*nx+ny*ny+nz*nz));
     nx*=norm;ny*=norm;nz*=norm;
     const t=j/R,u=i/C;
     const light=1+(k ? .87:.49)*clamp(.30*nz+.39*nx*dir-.24*ny-.30,-.48,.54);
     const ridge=clamp(.35+.65*nz+nx*dir*.52,0,1.24);
     const rim=ease((u-.89)*9.1)+.84*ease((t-.935)*15.4);
     const heat=lag*t*(.22+u*.78);
     verts[n+5]=light;
     verts[n+6]=heat*(.66+.34*ridge)*(.024+.136*rim+.026*Math.max(0,nx*dir));
     verts[n+7]=lag*Math.max(0,.32+.68*nz)*t*(.25+Math.max(0,-nx*dir))*.07;
     
   }
 }
 function webgl(gl){
   function compile(type,source){
     const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error('shader');
     return sh;
   }
   const p=gl.createProgram();
   gl.attachShader(p,compile(gl.VERTEX_SHADER,`
     attribute vec3 point,lit;
     attribute vec2 tex;
     varying vec2 uv;
     varying vec3 shade;
     void main(){
       float w=1.-point.z/2440.;
       vec2 offset=(point.xy-vec2(706.,490.))/w+vec2(6.,-54.);
       gl_Position=vec4(offset*vec2(.003968254,-.004166667)*w,-point.z*.003,w);
       uv=tex/vec2(1536.,1024.); shade=lit;
     }`));
   gl.attachShader(p,compile(gl.FRAGMENT_SHADER,`
     #ifdef GL_FRAGMENT_PRECISION_HIGH
     precision highp float;
     #else
     precision mediump float;
     #endif
     varying vec2 uv;
     varying vec3 shade;
     uniform sampler2D fabric;
     void main(){
       vec3 c=texture2D(fabric,uv).rgb;
       vec3 bounce=shade.y*vec3(1.,.57,.22)+shade.z*vec3(.34,.61,1.);
       float ink=smoothstep(.20,.47,c.r);
       gl_FragColor=vec4(c*mix(shade.x,1.,.66*ink)+bounce*(1.-.68*ink),1.);
     }`));
   gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('program');
   gl.useProgram(p);gl.viewport(0,0,W,H);
   const original=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,original);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,landing);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ARRAY_BUFFER,verts.byteLength,gl.DYNAMIC_DRAW);
   for(const [name,size,off] of [['point',3,0],['tex',2,3],['lit',3,5]]){
     const a=gl.getAttribLocation(p,name);gl.enableVertexAttribArray(a);
     gl.vertexAttribPointer(a,size,gl.FLOAT,false,STRIDE*4,off*4);
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
   return ()=>{
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     gl.bufferSubData(gl.ARRAY_BUFFER,0,verts);
     gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
   };
 }
  const oku = new OffscreenCanvas(W, H), element = () => oku; room(); geometry(); const gl = face.getContext('webgl', { alpha: true, antialias: true, depth: true, powerPreference: 'low-power' }); if (!gl) throw Error('webgl'); const project = webgl(gl);
  const hem = [{ p: 0, v: 0 }, { p: 0, v: 0 }], drape = [{ p: 0, v: 0 }, { p: 0, v: 0 }], saki = [.72, .95], follow = (b, target, k, d, t) => { b.v += (k * (target - b.p) - d * b.v) * t; b.p = clamp(b.p + t * b.v, 0, 1.035); };
  let t0 = 0, mae = 0; const tsugi = self.requestAnimationFrame ? (f) => requestAnimationFrame(f) : (f) => setTimeout(() => f(performance.now()), 16);
  const koma = (now) => {
    t0 = t0 || now; let dt = mae ? Math.min(.09, (now - mae) / 1000) : .016; mae = now; const age = (now - t0) / 1000;
    do { const t = Math.min(dt, .008); for (let k = 0; k < 2; k++) { follow(hem[k], saki[k] * ease((age - (k ? 0 : .06)) / .42), 380, 34, t); follow(drape[k], hem[k].p, 190, 21, t); } dt -= t; } while (dt > 0);
    bend(0, hem[0].p, drape[0].p, .91); bend(1, hem[1].p, drape[1].p, 1.21); project();
    if (age < 1.6) tsugi(koma);
  };
  // 先に、下りたままの布（入口の絵と同じ見え方）を出し、少し後に奥の部屋を下へ置く。逆だと、布の無い部屋が一瞬見える
  bend(0, 0, 0, .91); bend(1, 0, 0, 1.21); project(); tsugi(() => { project(); setTimeout(() => { he.getContext('2d').drawImage(oku, 0, 0); tsugi(koma); }, 90); });
};
