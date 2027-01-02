import fs from 'node:fs';import path from 'node:path';import { createRequire, registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
const HERE=path.dirname(fileURLToPath(import.meta.url)),ROOT=path.join(HERE,'..','..','..');
// Sketch, see README.md. node draw.mjs OUT_DIR TALL stone:own|color:stars[:unlit] ...

registerHooks({resolve:(w,c,n)=>n(/^\.\.?\//.test(w)&&!/\.\w+$/.test(w)&&c.parentURL?.endsWith('.ts')?`${w}.ts`:w,c)});
const app=n=>import(path.join(ROOT,'src/components/crystal',n));
const {CRYSTAL_CHAPTERS,CRYSTAL_SKSL,CRYSTAL_TABLE_CELLS,CRYSTAL_PALETTE}=await app('crystalData.ts');
const {CRYSTAL_PALETTES}=await app('crystalHue.ts');
const {SHAPE_UNIFORMS,dayColours,shapeUniforms,unlitMatrix}=await app('crystalUniforms.ts');
const {createMotion,step,STAGE_HEIGHT,STAGE_WIDTH}=await app('crystalMotion.ts');
const bin=path.join(ROOT,'node_modules/canvaskit-wasm/bin/full');
const CK=await createRequire(path.join(ROOT,'package.json'))(path.join(bin,'canvaskit.js'))({locateFile:f=>path.join(bin,f)});
const STONES=JSON.parse(fs.readFileSync(HERE+'/stones.json','utf8')),HAB=JSON.parse(fs.readFileSync(HERE+'/habits.json','utf8'));
const lin=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2),rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)+'.').join(',');
const ANG=[2.3,1.6,1.6,3.0,2.3,1.6],ST=[0,1,2,5,4];
const [OUT,tallS,...jobs]=process.argv.slice(2);const tall=+tallS,wide=Math.round(tall*4/3);
for(const job of jobs){const [name,kind,starS,look='lit']=job.split(':');const star=+starS,stage=ST[star-1],S=STONES[name];
 const ch=kind==='own'?HAB[name][stage]:CRYSTAL_CHAPTERS[stage];
 let sk=CRYSTAL_SKSL.main,pal=CRYSTAL_PALETTES.amethyst.dark;
 if(S){const ramp=a=>a.map(h=>`C(${rgb(h)})`).join(',');let n=0;
  sk=sk.replace(/if\(kd>2\.5\)return uLight[^\n]*/,()=>{n++;return `if(kd>2.5)return rmp(t,${ramp(S.b2)});`}).replace(/if\(kd>1\.5\)return uLight[^\n]*/,()=>{n++;return `if(kd>1.5)return rmp(t,${ramp(S.b1)});`});
  if(S.b0)sk=sk.replace('if(kd>1.5)return rmp',()=>`if(kd>.5&&kd<1.5)return rmp(t,${ramp(S.b0)});\n if(kd>1.5)return rmp`);
  if(n!==2)throw Error('shader text changed');
  const one=h=>[[0,...lin(h)]];pal={...pal,body:S.body.flatMap(lin),g0:one(S.g[0]),g1:one(S.g[1]),g2:one(S.g[2]),fa:one(S.g[0]),fb:one(S.g[0]),halo:one(S.g[0]),fh:one(S.g[1])};}
 const effect=CK.RuntimeEffect.Make(sk,e=>console.error(e));
 const day=look==='lit'?.9:.62,scale=tall/((ch.top-ch.bot)*ch.scale)*.985,mo=createMotion({stage,size:1,day,gold:false,still:true,grown:1});mo.angle=ANG[stage];
 const pose={...step(mo,0),glint:1},u=new Array(SHAPE_UNIFORMS).fill(0),box={};
 shapeUniforms(u,pose,ch,1,1,pal,dayColours(pal,day,false),false,1/scale,box);
 const table=CK.MakeImage({width:CRYSTAL_TABLE_CELLS,height:ch.rows,colorType:CK.ColorType.RGBA_F16,alphaType:CK.AlphaType.Premul,colorSpace:CK.ColorSpace.SRGB},new Uint8Array(Buffer.from(ch.table,'base64')),CRYSTAL_TABLE_CELLS*8);
 const w=Math.ceil(STAGE_WIDTH*scale),h=Math.ceil(STAGE_HEIGHT*scale),sf=CK.MakeSurface(w,h),c=sf.getCanvas(),p=new CK.Paint();
 p.setShader(effect.makeShaderWithChildren(u,[table.makeShaderOptions(CK.TileMode.Clamp,CK.TileMode.Clamp,CK.FilterMode.Nearest,CK.MipmapMode.None)]));
 c.clear(CK.TRANSPARENT);c.scale(scale,scale);c.drawRect(CK.XYWHRect(box.left,box.top,box.right-box.left,box.bottom-box.top),p);sf.flush();
 const all=sf.makeImageSnapshot(),px=all.readPixels(0,0,{width:w,height:h,colorType:CK.ColorType.RGBA_8888,alphaType:CK.AlphaType.Unpremul,colorSpace:CK.ColorSpace.SRGB});
 let[l,t,r,b]=[w,h,0,0];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(px[(y*w+x)*4+3]>8){l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1)}
 const save=(f,m)=>{const o=CK.MakeSurface(wide,tall),q=new CK.Paint();o.getCanvas().clear(CK.TRANSPARENT);if(m)q.setColorFilter(CK.ColorFilter.MakeMatrix(m));o.getCanvas().drawImage(all,Math.round((wide-l-r)/2),Math.round((tall-t-b)/2),q);o.flush();fs.writeFileSync(f,Buffer.from(o.makeImageSnapshot().encodeToBytes(CK.ImageFormat.PNG,100)));o.delete()};
 const f=`${OUT}/${tall}-${name}-${kind}-${star}`;if(look==='lit')save(f+'.png');else{save(f+'-ud.png',unlitMatrix(false,1));save(f+'-ul.png',unlitMatrix(true,1))}
 sf.delete();console.log(job,r-l,b-t);}
