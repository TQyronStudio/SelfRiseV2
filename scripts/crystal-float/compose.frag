#version 300 es
precision highp float;in vec2 vU;out vec4 o;
uniform sampler2D uScene,uBloom,uTight;
uniform float uTip,uGround,uHalf,uClose,uTime,uLight,uX,uHaloK,uBloomK,uFieldK,uAir,uThread,uHot,uShot,uGoldY,uGoldA;
uniform vec3 uHalo[2],uFA[2],uFB[2],uFH[2];
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
float grain(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}   // even grain on whole pixels: no banding and no lattice in the glow
float lum(vec3 c){return dot(c,vec3(.3333));}
// Two equal poles, one at the crystal's tip, one in the ground. Their fields push each other away:
// far apart = a hanging drop and a low dome with a dark gap between them; close = both flattened, wide and hot where they meet.
void field(vec2 p,out float a,out float b,out float seam){
 float c=uClose,g=uGround-uTip,m=uTip+g*mix(.50,.56,c);float x=(p.x-uX)/uHalf,y=p.y-m,ax=abs(x);
 float wide=mix(.52,1.12,c),fre=mix(6.2,.2,smoothstep(0.,.85,c)),bend=g*mix(.34,.20,c),cv=(x/wide)*(x/wide);cv=cv/(1.+.22*cv);
 float dt=(-fre-bend*cv)-y,db=y-(fre+bend*.8*cv);
 float so=mix(1.9,1.5,c);
 a=dt>0.?exp(-dt/(g*.60)):exp(-dt*dt/(2.*so*so));b=db>0.?exp(-db/(g*.55)):exp(-db*db/(2.*so*so));
 float fx=exp(-pow(ax/wide,2.2)*1.5);
 b*=exp(-max(p.y-uGround,0.)/5.);
 a*=mix(fx,exp(-pow(ax/(wide*mix(.34,.42,c)),2.)*1.5),smoothstep(0.,g*.72,dt));b*=mix(fx,exp(-pow(ax/(wide*.95),2.)*1.4),smoothstep(0.,g*.6,db));
 // field lines of two like poles: constant flux = one line; light runs outwards along it
 vec2 q=vec2((p.x-uX)/(g*.62),y/(g*.5));float ra=length(q-vec2(0.,-1.12)),rb=length(q-vec2(0.,1.12));
 float flux=(q.y+1.12)/ra+(q.y-1.12)/rb,pot=1./(ra+.15)+1./(rb+.15);
 float ln=ns(vec2(flux*5.5+(q.x>0.?11.:0.),pot*1.4+uTime*.45))*.6+ns(vec2(flux*11.+(q.x>0.?37.:5.),pot*2.2+uTime*.7))*.4;
 float th=mix(1.,mix(.55,1.5,smoothstep(.28,.74,ln)),smoothstep(.05,.5,abs(q.x))*smoothstep(.15,.75,min(ra,rb))*uThread);
 a*=th*mix(.44,1.,c);b*=th*mix(.44,1.,c);
 float ys=y+x*x*g*.05;seam=(exp(-ys*ys/(2.*pow(mix(2.6,1.25,c),2.)))+.30*exp(-abs(ys)/5.5))*exp(-pow(ax/mix(.22,.72,c),2.)*1.7)*pow(c,1.9);}
void main(){
 vec2 p=vec2(vU.x*400.,(1.-vU.y)*300.);vec4 s=texture(uScene,vU),bl=texture(uBloom,vU),t=texture(uTight,vU);
 float up=uGround-p.y+abs(p.x-uX)*.30,gd=uGoldY-up;           // height above the ground; gold climbs from there, first in the middle
 float gH=smoothstep(-26.,26.,gd),ga=uGoldY-(uGround-p.y),gA=smoothstep(-9.,9.,ga),gB=smoothstep(-8.,0.,uGoldY);
 vec3 cH=mix(uHalo[0],uHalo[1],gH),cA=mix(uFA[0],uFA[1],gA),cB=mix(uFB[0],uFB[1],gB),cS=mix(uFH[0],uFH[1],gB);
 float a,b,seam;field(p,a,b,seam);a*=1.-.80*uGoldA*exp(-ga*ga/110.);float hot=1.+uHot*.75;
 float gy=(p.y-uGround-1.5),gx=(p.x-uX)/(uHalf*mix(.95,1.35,uClose));float pool=exp(-gx*gx*1.6)*exp(-gy*gy/(2.*(gy<0.?6.:14.)))*mix(.45,1.,uClose);
 vec3 light=(cA*a+cB*b)*uFieldK*hot+cS*seam*uFieldK*(1.05+uHot*1.3)+cB*pool*.50*uFieldK*hot;
 // the moment the field throws the crystal up: the squeezed light shoots out to both sides, close to the ground
 float sy=(p.y-uGround+2.5)/(1.5+2.2*uShot),sx=(p.x-uX)/(uHalf*(.75+1.25*uShot));light+=(cS*.75+cB*.45)*uFieldK*uHot*1.5*exp(-sy*sy)*exp(-sx*sx*1.5);
 float sil=t.a*.55+bl.a*.45;vec3 br=bl.rgb+t.rgb*.6;
 vec3 halo=cH*(pow(sil,mix(1.35,1.70,gH))*uHaloK*mix(1.,1.25,gH)+bl.a*uAir*mix(1.,.7,gH))+mix(br,cH*lum(br)/max(lum(cH),1e-3),.80)*uBloomK;
 halo*=1.-.72*uGoldA*exp(-gd*gd/420.);           // blue and amber never overlap: between them the glow goes through the dark, not through grey

 vec2 ac=vec2(p.x-uX,min(p.y-224.,0.));halo*=1.-smoothstep(106.,139.,length(ac));   // the glow ends inside the arc, it never tints it
 vec2 fc=gl_FragCoord.xy+floor(fract(uTime)*61.)*vec2(5.,3.);float n=(grain(fc)+grain(fc+vec2(47.,17.))-1.)/255.;
 float mh=max(halo.r,max(halo.g,halo.b));halo*=(1.-exp(-mh*1.15))/max(mh,1e-4);   // brighter must not mean greyer
 if(uLight<.5){
  vec3 F=1.-exp(-light*1.15);vec3 e=pow(F,vec3(.5))*(1.-s.a*.62),h=pow(halo,vec3(mix(.5,.60,gH)))*mix(1.,1.14,gH)*(1.-s.a*.90);
  float mm=max(h.r,max(h.g,h.b));float ah=mm*mix(.16,.95,gH)*(1.-s.a);                    // amber covers the violet sky a little instead of adding to it (that made mauve)
  vec3 l=e+h*(1.-e);o=vec4(s.rgb+l*(1.-s.rgb*s.a*.8)+n,s.a+ah);
 }else{
  float sh=exp(-pow((p.x-uX)/(uHalf*.72),2.)*1.8)*exp(-pow((p.y-uGround-2.)/3.0,2.))*mix(.16,.30,uClose);
  // on paper a bright face needs its own outline: one point of deeper colour just inside the silhouette, only where the ice is bright
  vec2 q1=vec2(1./400.,0.),q2=vec2(0.,1./300.);float mn=min(min(texture(uScene,vU+q1).a,texture(uScene,vU-q1).a),min(texture(uScene,vU+q2).a,texture(uScene,vU-q2).a));
  float og=step(s.b,s.r);   // the outline follows the stone itself: blue around ice, amber around gold
  s.rgb=mix(s.rgb,pow(mix(mix(uHalo[0],uHalo[1],og)*.60,mix(uFB[0],uFB[1],og)*.62,.45),vec3(1./2.2))*s.a,.62*max(s.a-mn,0.)*smoothstep(.50,.86,lum(s.rgb)/max(s.a,.01)));
  vec3 L=light*1.10+halo*1.05;float m=max(L.r,max(L.g,L.b));vec3 hue=L/max(m,1e-4);float al=.90*(1.-exp(-m*1.40));
  // on a light card light can only be told by its core going pale: one hair-thin line that runs out past the coloured flanks. Any wider and it is a white hole in a ring
  float cg=uGround-uTip,cx=(p.x-uX)/uHalf,cy=p.y-(uTip+cg*mix(.50,.56,uClose))+cx*cx*cg*.05;float white=.72*exp(-cy*cy/(2.*.62*.62))*exp(-cx*cx*.45)*pow(uClose,1.9);
  vec3 tint=mix(pow(hue,vec3(1./2.2)),mix(vec3(.88,.972,1.),vec3(1.,.955,.84),gB),white);vec4 g=vec4(tint*al,al);vec3 sc=pow(mix(vec3(.012,.026,.11),cB*.30,.75),vec3(1./2.2));g+=vec4(sc,1.)*sh*(1.-g.a);
  o=s+g*(1.-s.a);o+=vec4(n);
 }
}
