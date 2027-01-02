"""Proof that the crystal needs no new native library: the same crystal drawn by Skia, which the app already has.

  python3 scripts/crystal-float/skia_proof.py OUT_DIR
  python3 -m http.server -d OUT_DIR 8124      then open http://127.0.0.1:8124/#st=1

Left: the demo (WebGL). Right: Skia (canvaskit-wasm from node_modules, the same shading language as on the phone).
Hash: st=0..5 chapter, day=0..1, mode=dark|light, g=0|1 style, a=angle, p=phase, sc=points to pixels of the crystal's own surface.
In the console: await time(60) -> milliseconds per frame of both.

How it works: there are no triangles and no depth buffer. A shard is a set of planes; every pixel cuts its ray with the
planes of the shards around it, takes the nearest one and shades it with the code of crystal.frag. The planes travel in a
small half-float picture. Edges are smoothed from the exact distance to the outline.

Measured 2026-12-24 (Mac M1, 800 x 600 px): the pictures differ by less than 1 of 255 on average; 2.6 ms a frame for
chapter 2, 5.1 ms for chapter 6 (WebGL 1.4 and 1.8 ms). Not measured on a phone yet.
All steps run with the phone's precision (8 bits a channel). The app draws with the same strings: export_app.py.
"""
import json, os, re, shutil, sys

sys.dont_write_bytecode = True  # no __pycache__ in the project
import shapes

HERE = os.path.dirname(os.path.abspath(__file__))
CANVASKIT = os.path.join(HERE, '..', '..', 'node_modules', 'canvaskit-wasm', 'bin', 'full')


def read(name):
    with open(os.path.join(HERE, name), encoding='utf8') as f:
        return f.read()


s = read('crystal.frag')
T = dict(re.findall(r'(\w+):([.\d]+)', re.search(r'TUNE=\{(.*?)\}', read('styles.js')).group(1)))
head=s[s.index('vec3 L(vec3 c)'):s.index('void main(){')];main=s[s.index('void main(){')+len('void main(){'):s.rindex('}')]
def variant(emit):
    def pick(t):
        def f(m): a,b=(m.group(1).split('#else')+[''])[:2]; return a if emit else b
        return re.sub(r'#ifdef EMIT\n(.*?)#endif\n',f,t,flags=re.S)
    h,m=pick(head),pick(main)
    h=re.sub(r'#define C\(r,g,b\).*','vec3 C(float r,float g,float b){return L(vec3(r,g,b)/255.);}',h).replace('#define IOR 1.42','const float IOR=1.42;')
    h=re.sub(r'\nfloat au;.*','',h);h=re.sub(r'\nfloat kd;.*','',h)
    h=h.replace('vec3 body(float t)','vec3 body(float au,float kd,float t)').replace('vec3 glow(float x)','vec3 glow(float au,float x)').replace('vec3 lamp(float x,float own)','vec3 lamp(float au,float kd,float x,float own)').replace('mix(a*.08,body(.13),own)','mix(a*.08,body(au,kd,.13),own)').replace('mix(a*.45,body(.40),own)','mix(a*.45,body(au,kd,.40),own)')
    h=h.replace('void walls(vec3 p,','void walls(vec2 sh,vec3 p,').replace('int row=int(vS.x+.5),cnt=int(vS.y+.5);','')
    h=h.replace('for(int i=0;i<cnt;i++){vec4 w=texelFetch(uPl,ivec2(i,row),0);','for(int i=0;i<17;i++){if(float(i)>=sh.y)break;vec4 w=uPl.eval(vec2(float(i)+.5,sh.x*3.+.5));')
    h=h.replace('vec2 pass(mat3 M,','vec2 pass(vec2 sh,mat3 M,').replace('walls(p,q,a,b,s)','walls(sh,p,q,a,b,s)')
    m=re.sub(r'(?<![\w])body\(','body(au,kd,',m);m=re.sub(r'(?<![\w])glow\(','glow(au,',m);m=re.sub(r'(?<![\w])lamp\(','lamp(au,kd,',m)
    m=m.replace('walls(vQ,','walls(vS.xy,vQ,').replace('pass(M,','pass(vS.xy,M,').replace('au=step(0.,front)','float au=step(0.,front)').replace('\n kd=','\n float kd=')
    m=m.replace('max(fwidth(vE.x),.02)','max(uPx,.02)').replace('for(int i=0;i<2;i++){vec3 hv=normalize(vec3(i<1?','for(int i=0;i<2;i++){vec3 hv=normalize(vec3(i<1?')
    m=re.sub(r'o=vec4\((.*?)\);\s*$',lambda k:'return vec4('+k.group(1)+');',m.strip(),flags=re.S) if emit else m.replace('o=vec4(pow(','return vec4(pow(')
    m=re.sub(r'return vec4\(E,1\.\);','return vec4(sqrt(clamp(E/3.,0.,1.)),1.);',m.replace('o=vec4(E,1.);','return vec4(E,1.);'))
    const='\n'.join(f'const float {k}={float(v):.4f};' for k,v in T.items())
    return f'''uniform shader uPl;
uniform mat3 uM;uniform mat3 uM2;uniform mat3 uT;uniform mat3 uT2;
uniform float uDay;uniform float uLight;uniform float uPhase;uniform float uTop;uniform float uBot;uniform float uWave;uniform float uWaveA;uniform float uClose;uniform float uWarm;uniform float uS;uniform float uGoldY;uniform float uGoldA;uniform float uGlint;uniform float uPx;uniform float uN;
uniform vec2 uC;uniform vec3 uI;uniform vec3 uJ;uniform vec3 uSun;uniform vec3 uFA[2];uniform vec3 uB[10];uniform vec3 uG[6];
uniform vec4 uBox[31];uniform vec4 uRoot[31];uniform vec3 uK[15];uniform vec3 uX;
{const}
{h}
// everything about the face that was hit; the same names as the vertex shader used to pass on
vec4 shade(float kk,float cnt,float face,vec3 vQ,vec3 n,float eg,vec2 xy,float ring,vec4 info,float gs){{
 vec4 ce=uPl.eval(vec2(face+.5,kk*3.+1.5)),di=uPl.eval(vec2(face+.5,kk*3.+2.5));vec3 g=info.xyz;mat3 MM=ring>.5?uM2:uM;
 vec4 ax=uPl.eval(vec2(18.5,kk*3.+.5));
 vec3 vR=n,vP=MM*(g+(vQ-g)*gs),vN=MM*n,vF=MM*(g+(ce.xyz-g)*gs),vD=di.xyz;float vG=240.-xy.y;
 vec4 vE=vec4(eg,ax.w,di.w,max(0.,dot(vQ-g,ax.xyz))),vS=vec4(kk,cnt,ce.w,ring);
 {m}
}}
vec4 main(vec2 xy){{
 vec2 P=vec2(xy.x-uC.x,uC.y-xy.y)/uS;vec3 oA=uT*vec3(P,0.),rA=uT*vec3(0.,0.,-1.),oB=uT2*vec3(P,0.),rB=uT2*vec3(0.,0.,-1.);
 // the two nearest shards under this pixel
 float z1=1e5,z2=1e5,c1=0.,c2=0.;vec4 h1=vec4(0.),h2=vec4(0.);vec3 q1=vec3(0.),q2=vec3(0.),n1=vec3(0.,0.,1.),n2=vec3(0.,0.,1.);vec2 g1=vec2(0.),g2=vec2(0.);
 for(int j=0;j<31;j++){{ if(float(j)>=uN)break;vec4 b=uBox[j];vec2 q=xy-b.xy;if(dot(q,q)>b.z)continue;
  vec4 R=uRoot[j];float ring=b.w>=32.?1.:0.,cnt=b.w-ring*32.,row=float(j)*3.+.5;vec3 o=ring>.5?oB:oA,r=ring>.5?rB:rA;o=R.xyz+(o-R.xyz)/R.w;
  float tn=-1e5,ts=-1e5,tf=1e5,f=0.;vec3 a=vec3(0.),s=vec3(0.),e=vec3(0.);float aw=0.,ew=0.;bool miss=false;
  for(int i=0;i<17;i++){{ if(float(i)>=cnt)break;vec4 w=uPl.eval(vec2(float(i)+.5,row));float d=dot(w.xyz,r),h=w.w-dot(w.xyz,o);
   if(abs(d)<1e-5){{if(h<0.){{miss=true;break;}}continue;}}float t=h/d;
   if(d<0.){{if(t>tn){{ts=tn;s=a;tn=t;a=w.xyz;aw=w.w;f=float(i);}}else if(t>ts){{ts=t;s=w.xyz;}}}}else if(t<tf){{tf=t;e=w.xyz;ew=w.w;}}}}
  if(miss)continue;
  mat3 MM=ring>.5?uM2:uM;vec3 A=MM*a,E=MM*e,S=MM*s;vec2 ga=A.xy/A.z,ge=E.xy/E.z,gs=S.xy/max(S.z,1e-4);
  float out1=(tf-tn)/max(length(ge-ga),1e-4)*R.w,cov=clamp(out1/uPx+.5,0.,1.);if(cov<=0.)continue;     // distance to the outline, in model units
  // just outside: the nearest point of that edge has to lie on the shard, or the edge ended long ago (lone dots beside the tips)
  if(tf<tn){{vec2 k=ge-ga;vec3 v=vec3(k*(tn-tf)/max(dot(k,k),1e-8),0.),u=o+(ring>.5?uT2*v:uT*v);bool af=abs(A.z)>abs(E.z);vec3 m=af?a:e;u+=r*((af?aw:ew)-dot(m,u))/dot(m,r);
   for(int i=0;i<17;i++){{ if(float(i)>=cnt)break;vec4 w=uPl.eval(vec2(float(i)+.5,row));if(dot(w.xyz,u)-w.w>.5*uPx){{miss=true;break;}}}}if(miss)continue;}}
  float in1=ts<-9e4?1e3:(tn-ts)/max(length(gs-ga),1e-4)*R.w;float z=tn*R.w+dot(R.xyz,r)*(1.-R.w);
  vec4 H=vec4(float(j),f,min(out1,in1),ring);vec3 Q=o+r*tn;
  if(z<z1){{z2=z1;c2=c1;h2=h1;q2=q1;n2=n1;g2=g1;z1=z;c1=cov;h1=H;q1=Q;n1=a;g1=ga;}}else if(z<z2){{z2=z;c2=cov;h2=H;q2=Q;n2=a;g2=ga;}}}}
 if(c1<=0.)return vec4(0.);
 {'c1=c1>.5?1.:0.;if(c1<=0.)return vec4(0.);' if emit else 'if(c2>0.)c1=min(c1,clamp((z2-z1)/max(length(g2-g1),1e-4)/uPx+.5,0.,1.));     // where two shards cut through each other the seam is smoothed too'}

 float s1=1.,s2=1.;vec3 r1=vec3(0.),r2=vec3(0.);float k1=0.,k2=0.;
 for(int j=0;j<31;j++){{ if(float(j)>=uN)break;if(float(j)==h1.x){{r1=uRoot[j].xyz;s1=uRoot[j].w;k1=uBox[j].w;}}if(float(j)==h2.x){{r2=uRoot[j].xyz;s2=uRoot[j].w;k2=uBox[j].w;}}}}
 vec4 col=shade(h1.x,k1-h1.w*32.,h1.y,q1,n1,max(0.,h1.z),xy,h1.w,vec4(r1,0.),s1);
 if(c1<.996){{ if(c2>0.){{vec4 u=shade(h2.x,k2-h2.w*32.,h2.y,q2,n2,max(0.,h2.z),xy,h2.w,vec4(r2,0.),s2);float al=c1+(1.-c1)*c2;return vec4(col.rgb*c1+u.rgb*(1.-c1)*c2,al);}}return vec4(col.rgb*c1,c1);}}
 return col;
}}'''

# ---- the glow. The phone only has surfaces of 8 bits a channel, so light is stored as a square root (GAIN = the most it can
# hold) and coverage too; every step is a pass of our own, so nothing is allocated while it runs.
#   emit 200 x 150 -> down 100 x 75 -> tight 100 x 75 (5.75 pt) and wide 50 x 38 (17.6 pt)
GAIN = 3.
# uUn = 1: the system hands our own surface back as "not premultiplied" (Android), so what we read was multiplied once more
STORE = '''uniform float uUn;
float gr(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 un(vec4 v){if(uUn>.5)v.rgb/=max(v.a,1e-4);return v;}
vec4 dec(vec4 v){v=un(v);float a=max(0.,(v.a-.02)/.98);return vec4(v.rgb*v.rgb*3.,a*a);}
vec4 enc(vec4 l,vec2 p){float n=(gr(floor(p))-.5)/255.;return vec4(sqrt(clamp(l.rgb/3.,0.,1.))+n,.02+.98*sqrt(clamp(l.a,0.,1.))+n);}
'''
DOWN = 'uniform shader uT;' + STORE + '''vec4 e(vec2 q){vec4 v=un(uT.eval(q));return vec4(v.rgb*v.rgb*3.,v.a);}
vec4 main(vec2 p){vec2 q=p*2.;return enc((e(q+vec2(.5,.5))+e(q+vec2(-.5,.5))+e(q+vec2(.5,-.5))+e(q+vec2(-.5,-.5)))*.25,p);}'''


def gauss(scale, step, count, *parts):
    """One pass over the small picture: (2 count + 1)^2 looks, `step` of its pixels apart; every look averages 2 x 2 when it
    lands on a corner. `parts` = (share, sigma in its pixels)."""
    n = 2 * count + 1
    k = '+'.join(f'{a / sg / sg:.6f}*exp(-q/{2 * sg * sg:.4f})' for a, sg in parts)
    return ('uniform shader uT;' + STORE + f'''vec4 main(vec2 p){{vec4 s=vec4(0.);float w=0.;
 for(int j=0;j<{n};j++){{for(int i=0;i<{n};i++){{vec2 d=vec2(float(i-{count}),float(j-{count}))*{step:.1f};float q=dot(d,d),k={k};s+=dec(uT.eval(p*{scale:.1f}+d))*k;w+=k;}}}}
 return enc(s/w,p);}}''')


# Fitted to the demo's chain of blurs (tight 1.2 + 6 pt, bloom 2.5 + 11 + 22 pt); the smooth enlargement in compose adds its own part.
TIGHT = gauss(1., 1., 4, (1., 1.35))
WIDE = gauss(2., 2., 8, (.249, 2.50), (.394, 5.38))


def cubic(name, picture, size, read):
    """Smooth enlargement (cubic B-spline out of four looks): no visible squares, even 24 screen pixels to one of ours."""
    return f'''vec4 {name}(vec2 p){{vec2 u=p*{size}-.5,i=floor(u),f=u-i,g=1.-f;vec2 a=g*g*g/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(4.-6.*g*g+3.*g*g*g)/6.,d=f*f*f/6.;
 vec2 s=a+b,t=c+d,x=i-.5+b/s,y=i+1.5+d/t;return R(E.eval(vec2(x.x,x.y)))*s.x*s.y+R(E.eval(vec2(y.x,x.y)))*t.x*s.y+R(E.eval(vec2(x.x,y.y)))*s.x*t.y+R(E.eval(vec2(y.x,y.y)))*t.x*t.y;}}
'''.replace('E.eval', picture + '.eval').replace('R(', read + '(')


def compose():
    c=read('compose.frag');c=c[c.index('float hs(vec2 p)'):]
    c=c.replace('void main(){\n vec2 p=vec2(vU.x*400.,(1.-vU.y)*300.);vec4 s=texture(uScene,vU),bl=texture(uBloom,vU),t=texture(uTight,vU);',
     'vec4 main(vec2 p){\n vec4 s=un(uScene.eval(p*uSc)),e0=ce(p),d0=cd(p),t0=ct(p),w0=cw(p);vec4 bl=.345*d0+.675*w0,t=.452*e0+.520*t0;vec4 o;')
    c=c.replace('gl_FragCoord.xy','floor(p*uDpr)')
    c=c[:c.rindex('}')]+' return o;\n}'
    u=''.join(f'uniform float {n};' for n in 'uTip,uGround,uHalf,uClose,uTime,uLight,uX,uHaloK,uBloomK,uFieldK,uAir,uThread,uHot,uShot,uGoldY,uGoldA,uDpr,uSc'.split(','))
    c=c.replace('vec2 q1=vec2(1./400.,0.),q2=vec2(0.,1./300.);','vec2 q1=vec2(1.,0.),q2=vec2(0.,1.);');c=re.sub(r'texture\(uScene,vU([+-])(q\d)\)',r'uScene.eval((p\1\2)*uSc)',c)
    lit='vec4 lit(vec4 v){v=un(v);return vec4(v.rgb*v.rgb*3.,v.a);}\n'
    return 'uniform shader uScene;uniform shader uEmit;uniform shader uDown;uniform shader uTight;uniform shader uWide;\n'+STORE+u+'\nuniform vec3 uHalo[2];uniform vec3 uFA[2];uniform vec3 uFB[2];uniform vec3 uFH[2];\n'+lit+cubic('ce','uEmit','.5','lit')+cubic('cd','uDown','.25','dec')+cubic('ct','uTight','.25','dec')+cubic('cw','uWide','.125','dec')+c


def sksl():
    return {'main': variant(False), 'emit': variant(True), 'down': DOWN, 'tight': TIGHT, 'wide': WIDE, 'compose': compose()}


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    os.makedirs(sys.argv[1], exist_ok=True)
    html='''<!doctype html><meta charset=utf8><title>sk</title><style>body{margin:0;background:#141a2c}canvas{width:400px;height:300px;position:absolute;top:0}#a{left:0}#b{left:400px}</style><canvas id=a></canvas><canvas id=b></canvas><script src=canvaskit.js></script><script>
const SRC=%s;const GEO=%s;const SK=%s;
%s
const DPR=window.devicePixelRatio;window.R={};
(async()=>{try{
const CK=await CanvasKitInit({locateFile:f=>f});const cv=document.getElementById('b');cv.width=W*DPR;cv.height=H*DPR;
const E=Crystal(document.getElementById('a'),GEO,DPR);R.glErr=E.errs;
const surf=CK.MakeWebGLCanvasSurface(cv,CK.ColorSpace.SRGB);R.gpu=!!surf&&surf.reportBackendTypeIsGPU?.();
const FX={};for(const k of ['main','emit','down','tight','wide','compose']){FX[k]=CK.RuntimeEffect.Make(SK[k],e=>{R['err_'+k]=String(e).slice(0,1500)});R['ok_'+k]=!!FX[k]}
if(Object.values(FX).some(x=>!x)){document.title='bad';return}
// geometry as a small table: planes, centres, dice; one shard = three rows
const F1=new Float32Array(1),I1=new Uint32Array(F1.buffer),toHalf=v=>{F1[0]=v;const x=I1[0],sg=(x>>>16)&0x8000,e=((x>>>23)&255)-112;let m=x&0x7fffff;if(e<=0){if(e<-10)return sg;m|=0x800000;const sft=14-e;return sg|((m>>sft)+((m>>(sft-1))&1))}return sg|((e<<10)+(m>>13)+((m>>12)&1))};
const TAB=GEO.map(g=>{const sh=[];for(const f of g.f)(sh[f.h]=sh[f.h]||[]).push(f);const w=19,h=sh.length*3,d=new Float32Array(w*h*4),info=[];
 sh.forEach((F,k)=>{F.forEach((f,i)=>{const p=(r,c,v)=>d.set(v,((k*3+r)*w+c)*4);p(0,i,[...f.n,f.n[0]*f.c[0]+f.n[1]*f.c[1]+f.n[2]*f.c[2]]);p(1,i,[...f.c,f.r]);p(2,i,[...f.d,f.s])});
  const V=F.flatMap(f=>f.v),o=F[0].o;// the axis: least squares of (P-o).a = v[3]
  const A=[[0,0,0],[0,0,0],[0,0,0]],b=[0,0,0];for(const v of V){if(v[3]<=0.001)continue;const q=[v[0]-o[0],v[1]-o[1],v[2]-o[2]];for(let i=0;i<3;i++){b[i]+=q[i]*v[3];for(let j=0;j<3;j++)A[i][j]+=q[i]*q[j]}}
  const det=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);const D=det(A)||1,ax=[0,1,2].map(c=>det(A.map((r,i)=>r.map((x,j)=>j===c?b[i]:x)))/D);
  d.set([...ax,F[0].k],((k*3)*w+18)*4);
  const c=[0,1,2].map(i=>(Math.min(...V.map(v=>v[i]))+Math.max(...V.map(v=>v[i])))/2),rad=Math.max(...V.map(v=>Math.hypot(v[0]-c[0],v[1]-c[1],v[2]-c[2])));info.push({c,rad,n:F.length,ring:F[0].b,o,q:F[0].q})});
 const hf=new Uint16Array(d.length);d.forEach((v,i)=>{hf[i]=toHalf(v)});const img=CK.MakeImage({width:w,height:h,colorType:CK.ColorType.RGBA_F16,alphaType:CK.AlphaType.Premul,colorSpace:CK.ColorSpace.SRGB},new Uint8Array(hf.buffer),w*8);
 return{sh:img&&img.makeShaderOptions(CK.TileMode.Clamp,CK.TileMode.Clamp,CK.FilterMode.Nearest,CK.MipmapMode.None),info,ok:!!img}});
R.table=TAB.map(t=>t.ok);
const tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]],mul=(m,v)=>[0,1,2].map(i=>m[i]*v[0]+m[i+3]*v[1]+m[i+6]*v[2]);
const mk=(w,h)=>surf.makeSurface({width:w,height:h,colorType:CK.ColorType.RGBA_8888,alphaType:CK.AlphaType.Premul,colorSpace:CK.ColorSpace.SRGB});
const SC=+(new URLSearchParams(location.hash.slice(1)).get('sc')||DPR),sMain=mk(W*SC,H*SC),sEmit=mk(200,150),sDown=mk(100,75),sTight=mk(100,75),sWide=mk(50,38);R.surf=[!!sMain,!!sEmit];
const ramp=(a,x)=>a[0]+(a[1]-a[0])*x;
window.drawSk=function(s){
 const light=s.mode==='light'?1:0,Y=STY[s.style][s.mode],X=Y.gold,day=s.day,gy=s.goldY??LOW,tip=GROUND-s.gap,fA=at(Y.fa,day),GA=lin(X.fa),g=GEO[s.st],S=SCALE[s.st],Rr=REACH[s.st],T=TAB[s.st];
 const M=rot(s.ang,TILT+(s.sway||0)),M2=rot(-s.ang*.55,TILT),cy=tip+g.bot*S,box=[],root=[],gr=s.grow??1;
 for(let k=0;k<31;k++){const I=T.info[k];if(!I){box.push(0,0,-1,0);root.push(0,0,0,1);continue}const a=Math.max(0,Math.min(1,gr*1.9-I.q*.9))-1,sc=gr>=1?1:Math.max(0,1+2.3*a*a*a+1.3*a*a),c=I.c.map((x,i)=>I.o[i]+(x-I.o[i])*sc),v=mul(I.ring?M2:M,c);box.push(CX+v[0]*S,cy-v[1]*S,sc<=.001?-1:Math.pow(I.rad*sc*S+1.5,2),I.n+(I.ring?32:0));root.push(...I.o,sc||1)}
 const um=px=>new Float32Array([...M,...M2,...tr(M),...tr(M2),day,light,s.phase,g.top,g.bot,s.wave||0,s.waveA||0,s.close,Y.warm,S,gy,s.goldA||0,s.glint??1,px,T.info.length,CX,cy,ramp(Y.pow,Math.pow(day,light?.62:.95))+(s.boost||0),ramp(Y.reach,Math.pow(day,light?.70:.9))*Rr,ramp(Y.amb,day),X.pow+(s.boost||0),X.reach,X.amb,...sunAt(day),...[mixv(fA,at(Y.fb,day),.55),mixv(GA,lin(X.fb),.35)].flat().map(x=>x*(light?.5:.9)),...[...Y.b,...X.b].flatMap(lin),...at(Y.g0,day),...at(Y.g1,day),...at(Y.g2,day),...X.g.flatMap(lin),...box,...root,...(Y.k||[...Y.b,...ACCENTS[s.mode]]).flatMap(lin),...(Y.x||[0,0,0])]);
 const pass=(sf,fx,u,ch,scale,w,h2)=>{const c=sf.getCanvas(),p=new CK.Paint(),sh=fx.makeShaderWithChildren(u,ch);p.setShader(sh);p.setBlendMode(CK.BlendMode.Src);c.save();c.clear(CK.TRANSPARENT);c.scale(scale,scale);c.drawRect(CK.LTRBRect(0,0,w,h2),p);c.restore();p.delete();sh.delete()};
 const junk=[],im=(sf,f)=>{const i=sf.makeImageSnapshot(),x=i.makeShaderOptions(CK.TileMode.Clamp,CK.TileMode.Clamp,f||CK.FilterMode.Linear,CK.MipmapMode.None);junk.push(i,x);return x};
 pass(sMain,FX.main,um(1/(S*SC)),[T.sh],SC,W,H);if(window.PART==1){surf.flush();return}
 pass(sEmit,FX.emit,um(2/S),[T.sh],.5,W,H);if(window.PART==2){surf.flush();return}
 const UN=new Float32Array([0]);const em=im(sEmit);pass(sDown,FX.down,UN,[em],1,100,75);const dn=im(sDown);pass(sTight,FX.tight,UN,[dn],1,100,75);pass(sWide,FX.wide,UN,[dn],1,50,38);
 const breath=1+.16*Math.cos(s.phase-.5),bz=s.blaze||0;
 pass(surf,FX.compose,new Float32Array([0,tip,GROUND,HALF[s.st],s.close,s.time||0,light,CX,Y.haloK*(.26+.84*day)*breath*(1+.55*bz),Y.bloomK*(1+1.5*bz),Y.fieldK*(.84+.26*day)*(1+(s.surge||0)*.35),Y.air*(.45+.75*day),.62,s.hot||0,s.shot||0,gy,s.goldA||0,DPR,SC,...at(Y.halo,day),...lin(X.halo),...fA,...GA,...at(Y.fb,day),...lin(X.fb),...at(Y.fh,day),...lin(X.fh)]),[im(sMain,SC===DPR?CK.FilterMode.Nearest:0),em,dn,im(sTight),im(sWide)],DPR,W,H);
 surf.flush();junk.forEach(x=>x.delete())};
const h=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));const st=+(h.st??1),mode=h.mode||'dark',day=+(h.day??.5),ph=+(h.p??.6),gap=27-12*Math.pow(.5+.5*Math.cos(ph),1.6);
document.body.style.background=mode=='dark'?'linear-gradient(#1A1E27,#13213A) 0 0/800px 300px':'linear-gradient(#FFFFFF,#F6EFE4) 0 0/800px 300px';
const base={st,mode,style:+(h.g??0),day,ang:+(h.a??.6),time:0,phase:ph,gap,close:Math.max(0,Math.min(1,1-(gap-15)/12)),goldY:day>=1?330:(h.gy?+h.gy:undefined),goldA:+(h.ga??0),grow:h.grow?+h.grow:1};
window.both=o=>{const s={...base,...o};E.draw({...s,list:[{st:s.st,grow:s.grow}]});drawSk(s)};both({});
// time: many frames, then wait for the GPU
window.PART=0;window.time=async(n)=>{const g1=document.getElementById('a').getContext('webgl2'),g2=cv.getContext('webgl2')||cv.getContext('webgl'),px=new Uint8Array(4),out={};const run=(f,g)=>{g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);const t0=performance.now();for(let i=0;i<n;i++)f({...base,ang:base.ang+i*.02});g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);return +((performance.now()-t0)/n).toFixed(2)};
 run(s=>drawSk(s),g2);out.skia=run(s=>drawSk(s),g2);run(s=>E.draw({...s,list:[{st:s.st,grow:1}]}),g1);for(const k of [1,2]){window.PART=k;run(s=>drawSk(s),g2);out['to'+k]=run(s=>drawSk(s),g2)}window.PART=0;out.webgl=run(s=>E.draw({...s,list:[{st:s.st,grow:1}]}),g1);return out};
document.title='ok'}catch(e){R.exc=String(e&&e.stack||e).slice(0,900);document.title='exc'}})();
</script>''' % (json.dumps({n.replace('.', '_'): read(n) for n in ('crystal.vert', 'crystal.frag', 'quad.vert', 'down.frag', 'up.frag', 'compose.frag')}),
        json.dumps(shapes.build(), separators=(',', ':')), json.dumps(sksl()),
        read('engine.js').replace('/*STYLES*/', read('styles.js')))
    with open(os.path.join(sys.argv[1], 'index.html'), 'w', encoding='utf8') as f:
        f.write(html)
    for name in ('canvaskit.js', 'canvaskit.wasm'):
        shutil.copy(os.path.join(CANVASKIT, name), sys.argv[1])
    print(sys.argv[1], 'ready')
