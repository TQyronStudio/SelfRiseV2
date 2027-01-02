/* eslint-disable -- build.py pastes this file into page.html, its names meet there */
// The crystal: static geometry per chapter, everything that moves is a uniform.
const W=400,H=300,CX=200,GROUND=240,GAP0=15,GAP1=27,T0=4.4;
const SCALE=GEO.map(g=>Math.min(.97,112/(g.top-g.bot))),HALF=[25,29,34,35,47,48];   // every chapter fits between the ground and the arc, even when thrown up
const LOW=-14,HIGH=330;                       // where the edge between ice and gold rests, in pt above the ground
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
const at=(s,x)=>{if(typeof s==='string')return lin(s);let i=0;while(i<s.length-2&&x>s[i+1][0])i++;const a=s[i],b=s[i+1]||a,t=b===a?0:Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));const u=lin(a[1]),v=lin(b[1]);return u.map((c,k)=>c+(v[k]-c)*t)};
const mixv=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const sunAt=day=>{const a=Math.PI*(1-day),v=[Math.cos(a),Math.sin(a)*.85+.22,.62],l=Math.hypot(...v);return v.map(x=>x/l)};
// columns = images of x, y, z(up) in view space
const rot=(a,t)=>{const c=Math.cos(a),n=Math.sin(a),o=Math.cos(t),i=Math.sin(t);return[c,n*i,-n*o,-n,c*i,-c*o,0,o,i]};
const TILT=.13;
/*STYLES*/
function Crystal(cv,GEO,dpr){
 cv.width=W*dpr;cv.height=H*dpr;
 const gl=cv.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:!!window.__draw||/rec=|t=/.test(location.hash)||/bench/.test(location.pathname)});if(!gl)return null;
 const half=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
 const errs=[];const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))errs.push(gl.getShaderInfoLog(x));return x};
 const ATT=[['p',3],['n',3],['c',3],['d',3],['e',4],['f',4],['g',3]],STRIDE=ATT.reduce((s,a)=>s+a[1],0);
 const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));ATT.forEach(([a],i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))errs.push(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k.replace('[0]','')]=gl.getUniformLocation(p,k)}return{p,u}};
 const def=(s,d)=>s.replace('//DEFINES',d);const K=Object.entries(TUNE).map(([k,v])=>`#define ${k} ${v.toFixed(4)}\n`).join('');
 const P={main:prog(SRC.crystal_vert,def(SRC.crystal_frag,K)),emit:prog(SRC.crystal_vert,def(SRC.crystal_frag,K+'#define EMIT')),down:prog(SRC.quad_vert,SRC.down_frag),up:prog(SRC.quad_vert,SRC.up_frag),comp:prog(SRC.quad_vert,SRC.compose_frag)};
 const par=(f,w)=>{for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,w],[gl.TEXTURE_WRAP_T,w]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
 const tex=(w,h,hf,f)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,hf?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,hf?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);par(f,gl.CLAMP_TO_EDGE);return t};
 const target=(w,h,hf,depth,f=gl.LINEAR)=>{const t=tex(w,h,hf,f),b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(depth){const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r)}return{t,b,w,h}};
 const FW=W*dpr,FH=H*dpr;const scene=target(FW,FH,false,false),emit=target(W,H,half,true);
 const ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,ms);{const n=Math.min(4,gl.getParameter(gl.MAX_SAMPLES));for(const[a,f]of[[gl.COLOR_ATTACHMENT0,gl.RGBA8],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24]]){const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,f,FW,FH);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,r)}}
 const D=[2,4,8,16].map(k=>target(Math.ceil(W/k),Math.ceil(H/k),half,false)),Up=[2,4,8].map(k=>target(Math.ceil(W/k),Math.ceil(H/k),half,false));
 // one buffer per chapter: every face is a fan around its centre; the walls of every shard sit in a small texture
 const VAO=GEO.map(g=>{const b=[],pl=[];for(const f of g.f)(pl[f.h]=pl[f.h]||[]).push([...f.n,f.n[0]*f.c[0]+f.n[1]*f.c[1]+f.n[2]*f.c[2]]);
  for(const f of g.f){const c=f.c,k=f.k+(f.b?8:0),m=f.v.length,mid=f.v.reduce((s,v)=>s+v[3],0)/m;for(let i=0;i<m;i++){const A=f.v[i],B=f.v[(i+1)%m],ex=[0,1,2].map(j=>B[j]-A[j]),l=Math.hypot(...ex)||1,ac=c.map((x,j)=>x-A[j]);const cr=[ac[1]*ex[2]-ac[2]*ex[1],ac[2]*ex[0]-ac[0]*ex[2],ac[0]*ex[1]-ac[1]*ex[0]],h=Math.hypot(...cr)/l;
   for(const[Q,e,z]of[[c,h,mid],[A,0,A[3]],[B,0,B[3]]])b.push(Q[0],Q[1],Q[2],...f.n,...c,...f.d,e,k,f.s,z,f.h,pl[f.h].length,f.r,f.q,...f.o)}}
  const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(b),gl.STATIC_DRAW);let off=0;ATT.forEach(([,n],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,STRIDE*4,off*4);off+=n});
  const pw=Math.max(...pl.map(x=>x.length)),pd=new Float32Array(pw*pl.length*4);pl.forEach((r,y)=>r.forEach((q,x)=>pd.set(q,(y*pw+x)*4)));const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,pw,pl.length,0,gl.RGBA,gl.FLOAT,pd);par(gl.NEAREST,gl.CLAMP_TO_EDGE);return{v,t,n:b.length/STRIDE}});
 const none=gl.createVertexArray();gl.cullFace(gl.BACK);gl.clearColor(0,0,0,0);
 const set=(p,o)=>{for(const k in o){const l=p.u[k];if(!l)continue;const v=o[k];if(typeof v==='number')gl.uniform1f(l,v);else if(Array.isArray(v[0]))gl.uniform3fv(l,v.flat());else if(v.length===9)gl.uniformMatrix3fv(l,false,v);else if(v.length===2)gl.uniform2f(l,...v);else gl.uniform3f(l,...v)}};
 const bind=(p,list)=>list.forEach(([n,t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u[n],i)});
 const quad=(p,to,o,tx)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,to?to.b:null);gl.viewport(0,0,to?to.w:FW,to?to.h:FH);gl.useProgram(p.p);set(p,o);bind(p,tx);gl.drawArrays(gl.TRIANGLES,0,3)};
 const ramp=(a,x)=>a[0]+(a[1]-a[0])*x;
 // s.list = chapters on the stage: normally one, two while one is turning into the other
 return{errs,half,draw(s){
  const light=s.mode==='light'?1:0,Y=STY[s.style][s.mode],X=Y.gold,day=Math.max(0,Math.min(1,s.day)),list=s.list||[{st:s.st,grow:1}],gy=s.goldY??LOW;
  const tip=GROUND-s.gap,fA=at(Y.fa,day),GA=lin(X.fa);
  const U={uM:rot(s.ang,TILT+(s.sway||0)),uM2:rot(-s.ang*.55,TILT),uDay:day,uLight:light,uPhase:s.phase,uTime:s.time,uWave:s.wave||0,uWaveA:s.waveA||0,uClose:s.close,uWarm:Y.warm,uGoldY:gy,uGoldA:s.goldA||0,uGlint:s.glint??1,
   uSun:sunAt(day),uFA:[mixv(fA,at(Y.fb,day),.55),mixv(GA,lin(X.fb),.35)].map(c=>c.map(x=>x*(light?.5:.9))),
   uB:[...Y.b,...X.b].map(lin),uK:(Y.k||[...Y.b,...ACCENTS[s.mode]]).map(lin),uX:Y.x||[0,0,0],uG:[at(Y.g0,day),at(Y.g1,day),at(Y.g2,day),...X.g.map(lin)]};
  const own=l=>{const g=GEO[l.st],S=SCALE[l.st],R=REACH[l.st];return{uS:S,uC:[CX,tip+g.bot*S],uTop:g.top,uBot:g.bot,uGrow:l.grow,uPx:1/(S*dpr),uI:[ramp(Y.pow,Math.pow(day,light?.62:.95))+(s.boost||0),ramp(Y.reach,Math.pow(day,light?.70:.9))*R,ramp(Y.amb,day)],uJ:[X.pow+(s.boost||0),X.reach,X.amb]}};
  const geo=(p,to,w,h)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,to);gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p.p);set(p,U);for(const l of list){if(l.grow<=0)continue;set(p,own(l));bind(p,[['uPl',VAO[l.st].t]]);gl.bindVertexArray(VAO[l.st].v);gl.drawArrays(gl.TRIANGLES,0,VAO[l.st].n)}};
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
  geo(P.main,ms,FW,FH);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene.b);gl.blitFramebuffer(0,0,FW,FH,0,0,FW,FH,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  geo(P.emit,emit.b,W,H);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindVertexArray(none);
  let src=emit;for(const d of D){quad(P.down,d,{uPx:[1/src.w,1/src.h]},[['uT0',src.t]]);src=d}
  quad(P.up,Up[2],{uPx:[1/D[3].w,1/D[3].h],uK0:.55,uK1:.45},[['uT0',D[3].t],['uT1',D[2].t]]);
  quad(P.up,Up[1],{uPx:[1/Up[2].w,1/Up[2].h],uK0:.62,uK1:.38},[['uT0',Up[2].t],['uT1',D[1].t]]);
  quad(P.up,Up[0],{uPx:[1/Up[1].w,1/Up[1].h],uK0:.45,uK1:.55},[['uT0',D[1].t],['uT1',D[0].t]]);
  const hf=list.reduce((m,l)=>m+HALF[l.st]*l.grow,0)/Math.max(.001,list.reduce((m,l)=>m+l.grow,0))||HALF[s.st],breath=1+.16*Math.cos(s.phase-.5),bz=s.blaze||0;
  quad(P.comp,null,{uTip:tip,uGround:GROUND,uHalf:hf,uClose:s.close,uThread:.62,uTime:s.time,uLight:light,uX:CX,uHaloK:Y.haloK*(.26+.84*day)*breath*(1+.55*bz),uAir:Y.air*(.45+.75*day),uBloomK:Y.bloomK*(1+1.5*bz),uFieldK:Y.fieldK*(.84+.26*day)*(1+(s.surge||0)*.35),uHot:s.hot||0,uShot:s.shot||0,uGoldY:gy,uGoldA:s.goldA||0,
   uHalo:[at(Y.halo,day),lin(X.halo)],uFA:[fA,GA],uFB:[at(Y.fb,day),lin(X.fb)],uFH:[at(Y.fh,day),lin(X.fh)]},[['uScene',scene.t],['uBloom',Up[1].t],['uTight',Up[0].t]]);
 }}}
// Which faces catch the sun right now: the same sum as in the shader, for the small stars at their tips
const hvOf=(day,i)=>{const s=sunAt(day),v=[i<1?s[0]:-.35-.45*s[0],i<1?s[1]:.26,s[2]+1],l=Math.hypot(...v);return[Math.atan2(v[0],v[2]),Math.asin(v[1]/l)]};
function sparks(g,S,ang,sway,day,gap){const M=rot(ang,TILT+sway),H2=[hvOf(day,0),hvOf(day,1)],out=[],cy=GROUND-gap+g.bot*S;const mul=v=>[0,1,2].map(i=>M[i]*v[0]+M[i+3]*v[1]+M[i+6]*v[2]);
 for(const f of g.f){if(f.b||f.r*S<3.2)continue;const n=mul(f.n);if(n[2]<.2)continue;let t=f.v[0];for(const v of f.v)if(v[3]>t[3])t=v;if(t[3]<.9)continue;   // only faces that reach the tip of their shard
  const q=mul(t),c=mul(f.c),na=Math.atan2(n[0],n[2])+((q[0]-c[0])*.8+(q[1]-c[1])*.6)*S*.0042,ne=Math.asin(n[1]);let k=0;for(const[ha,he]of H2){const a=(na-ha)/TUNE.GAZ,e=(ne-he)/TUNE.GEL;k=Math.max(k,Math.exp(-a*a-e*e))}if(k<.12)continue;
  out.push({q,x:CX+q[0]*S,y:cy-q[1]*S,k:k*Math.min(1,f.r*S/6)})}
 const res=[];for(const o of out.sort((a,b)=>b.k-a.k)){if(!hidden(g,mul,o.q))res.push(o);if(res.length==2)break}return res}
// does another face stand in front of this point?
function hidden(g,mul,q){for(const f of g.f){if(f.b)continue;const n=mul(f.n);if(n[2]<.02)continue;const P=f.v.map(mul);let sg=0,inn=true;
  for(let j=0;j<P.length&&inn;j++){const A=P[j],B=P[(j+1)%P.length],c=(B[0]-A[0])*(q[1]-A[1])-(B[1]-A[1])*(q[0]-A[0]);if(Math.abs(c)<1e-6)continue;if(!sg)sg=Math.sign(c);else if(Math.sign(c)!==sg)inn=false}
  if(inn&&P[0][2]-((q[0]-P[0][0])*n[0]+(q[1]-P[0][1])*n[1])/n[2]>q[2]+1)return true}return false}
