#version 300 es
//DEFINES
precision highp float;precision highp int;precision highp sampler2D;
centroid in vec3 vQ,vR,vP,vN,vF,vD;centroid in vec4 vE;in vec4 vS;centroid in float vG;
uniform mat3 uM,uM2;
uniform float uDay,uLight,uPhase,uTime,uTop,uBot,uWave,uWaveA,uClose,uWarm,uS,uGoldY,uGoldA,uGlint,uPx;
uniform vec3 uI,uJ;                 // ice, gold: power, reach, ambient
uniform vec3 uSun,uFA[2];uniform vec3 uB[10],uG[6];
uniform vec3 uK[15],uX;                // the deep, the second and the third kind of shards; what the stone does with light: play of colour, fire, sheen
uniform sampler2D uPl;
out vec4 o;
vec3 L(vec3 c){return pow(c,vec3(2.2));}
#define C(r,g,b) L(vec3(r,g,b)/255.)
vec3 rmp(float t,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e){t=clamp(t,0.,1.);return t<.25?mix(a,b,t/.25):t<.5?mix(b,c,(t-.25)/.25):t<.76?mix(c,d,(t-.5)/.26):mix(d,e,(t-.76)/.24);}
float au;                           // 1 = this pixel is gold, 0 = ice. Never both: cyan and amber mixed are grey
float kd;                           // kind of the shard: 0 ice, 1 deep ice, 2 violet, 3 rose; with the ember inside only ice, three hues at once are a toy
vec3 body(float t){
 if(au>.5&&kd>1.5&&kd<2.5)return uLight>.5?rmp(t,C(150.,52.,84.),C(214.,92.,120.),C(246.,146.,158.),C(255.,200.,200.),C(255.,242.,240.)):rmp(t,C(98.,28.,62.),C(184.,68.,106.),C(244.,130.,146.),C(255.,190.,188.),C(255.,238.,234.));   // rose gold
 if(au>.5)return rmp(kd>.5&&kd<1.5?t*.93-.02:t,uB[5],uB[6],uB[7],uB[8],uB[9]);
 if(kd>2.5)return rmp(t,uK[10],uK[11],uK[12],uK[13],uK[14]);
 if(kd>1.5)return rmp(t,uK[5],uK[6],uK[7],uK[8],uK[9]);
 if(kd>.5)return rmp(t*.94-.03,uK[0],uK[1],uK[2],uK[3],uK[4]);
 return rmp(t,uB[0],uB[1],uB[2],uB[3],uB[4]);}
// the light by its strength: coloured where it is faint, white where it is hot
vec3 glow(float x){vec3 a=au>.5?uG[3]:uG[0],b=au>.5?uG[4]:uG[1],c=au>.5?uG[5]:uG[2];return x<.45?mix(a,b,x/.45):mix(b,c,min(1.,(x-.45)/.55));}
// A face lit from inside: faint light keeps the deep colour of the ice itself, then the colour of the lamp, then white
vec3 lamp(float x,float own){x=clamp(x,0.,1.);vec3 a=au>.5?uG[3]:uG[0],b=au>.5?uG[4]:uG[1],c=au>.5?uG[5]:uG[2],z=mix(a*.08,body(.13),own),y=mix(a*.45,body(.40),own);
 return x<.20?mix(z,y,x/.20):x<.40?mix(y,a,(x-.20)/.20):x<.70?mix(a,b,(x-.40)/.30):mix(b,c*1.04,(x-.70)/.30);}
// what stands around the ice: dark below, sky above, the sun and a few soft lamps
float studio(vec3 r){float a=.02+.52*smoothstep(-.35,.85,r.y);a+=.85*smoothstep(.62,.90,dot(r,uSun));
 a+=.55*smoothstep(.72,.92,dot(r,normalize(vec3(-.82,.22,-.52))));a+=.50*smoothstep(.76,.94,dot(r,normalize(vec3(.70,.30,-.64))));
 a+=.40*smoothstep(.80,.97,dot(r,normalize(vec3(-.82,.30,.48))));a+=.30*smoothstep(.84,.98,dot(r,normalize(vec3(.72,-.18,.67))));return a;}
// The walls a ray can meet inside its own shard: the nearest two and how much the nearest one counts.
// A plane face sees flat pieces of the inside; at their borders the two RESULTS are blended over about two pixels.
// (Blending the directions instead swept the ray across every lamp within one pixel: dotted noise.)
void walls(vec3 p,vec3 r,out vec4 a,out vec4 b,out float s){float t1=1e5,t2=1e5,k1=1.,k2=1.;vec3 n1=-r,n2=-r;int row=int(vS.x+.5),cnt=int(vS.y+.5);
 for(int i=0;i<cnt;i++){vec4 w=texelFetch(uPl,ivec2(i,row),0);float k=dot(w.xyz,r);if(k<1e-3)continue;float t=max(0.,(w.w-dot(w.xyz,p))/k);if(t<t1){t2=t1;n2=n1;k2=k1;t1=t;n1=w.xyz;k1=k;}else if(t<t2){t2=t;n2=w.xyz;k2=k;}}
 if(t1>9e4)t1=1.;a=vec4(n1,t1);b=vec4(n2,min(t2,t1+40.));s=.5+.5*smoothstep(0.,uPx*(1./k1+1./k2),t2-t1);}
float img(vec3 p,vec3 r,float len,float sz){vec3 q=vec3(0.,0.,uTop*.13)-p;float b=clamp(dot(q,r),0.,len);q-=r*b;return exp(-dot(q,q)/(sz*uTop*uTop));}
#define IOR 1.42
// how much of the ray gets out through the wall, and where it goes
float leave(vec3 r,vec3 n,out vec3 o){float c=dot(r,n),k=1.-IOR*IOR*(1.-c*c);o=normalize(IOR*r+(sqrt(max(k,0.))-IOR*c)*n);return smoothstep(0.,.30,k);}
float last(mat3 M,vec3 r,vec3 n){vec3 o;float T=leave(r,n,o);return T*studio(M*o)+(1.-T)*studio(M*reflect(r,n));}
vec2 pass(mat3 M,vec3 p,vec3 r,vec4 w,float hs){vec3 o,q=reflect(r,w.xyz);float T=leave(r,w.xyz,o),h=img(p,r,w.w,hs);
#ifdef EMIT
 return vec2(T*studio(M*o)+(1.-T)*studio(M*q),h);
#else
 vec4 a,b;float s;p+=r*w.w;walls(p,q,a,b,s);float v=last(M,q,a.xyz);if(s<1.)v=mix(last(M,q,b.xyz),v,s);
 return vec2(T*studio(M*o)+(1.-T)*v,h+(1.-T)*.7*img(p,q,a.w,hs));
#endif
}
void main(){
 vec3 N=normalize(vN),Q=normalize(vR);mat3 M=vS.w>.5?uM2:uM;float H=uTop,ht=clamp((vQ.z-uBot)/(uTop-uBot),0.,1.);
 // The edge between ice and gold runs face by face: on every one it leans its own way and comes at its own moment, as if metal grew through the stone
 float front=uGoldY-vG+(vD.y-.5)*15.+dot(vP.xy-vF.xy,(vD.xz-.5)*vec2(1.3,.6));au=step(0.,front);
 float hotE=uGoldA*exp(-front*front/2.6),hotN=uGoldA*exp(-abs(front)/(au>.5?15.:6.));   // the white-hot edge, and the light it throws into its own side
 kd=uWarm>.5&&au<.5?min(vE.y,1.):vE.y;vec3 J=au>.5?uJ:uI;float dayL=au>.5?1.:uDay;
 vec3 rel=vP-vec3(0.,H*.13,0.);float r=length(rel*vec3(.92,1.,.30))/H;
 vec3 V=vec3(0.,0.,-1.)*M;                    // into the crystal's own space (transpose)
 vec3 r1=refract(V,Q,1./IOR);float hs=.012+.016*dayL,ws;vec4 wa,wb;walls(vQ,r1,wa,wb,ws);
 vec2 see=pass(M,vQ,r1,wa,hs);if(ws<1.)see=mix(pass(M,vQ,r1,wb,hs),see,ws);float inner=see.x,im=see.y;
 float outer=studio(reflect(vec3(0.,0.,-1.),N)),d=dot(N,uSun);
 float big=smoothstep(1.2,3.2,vS.z*uS*min(1.,N.z*1.6));   // a face only a few pixels wide shows no refraction: it would only flicker
 vec3 gv=vD-.5+uSun*.55;float grad=clamp(dot(vP-vF,gv)*.016,-.25,.25);
 float base=d*.62+.12+(vD.x-.5)*.44+(vP.y/H-.2)*.16+vE.z+grad;
 float flow=.5+.5*cos(uPhase-.25-.60*ht);             // the light rises from the tip up, a moment after the poles meet
 float tone=(mix(base,inner,INNER*big)-.44)*1.62+.40+(flow-.5)*.13+smoothstep(.60,1.,vE.w)*(.10+.22*clamp(d,0.,1.));tone=clamp(tone,0.,1.);
 // the light inside
 float fall=exp(-pow(r/J.y,1.6)*1.7);
 float through=exp(-pow(length(rel.xy)/H/(.46*J.y),2.));          // the heart shines through whatever stands in front of it
 float I=J.x*(through*(mix(.40,.20,dayL)+.32*vD.z+.30*(inner-.3)*big)+fall*(.34+.42*vD.z+.60*(inner-.30)*big+.22*(d-.3))+im*.55);
 // some faces are windows, others keep the light back: without dark faces next to bright ones it is fog, not ice
 I*=mix(.50,1.22,smoothstep(.12,.88,tone*.70+(vD.z-.5)*.62+.10));
 I*=mix(.62,mix(1.30,1.02,au),flow);I+=uWaveA*exp(-pow((ht-uWave)*4.2,2.))*(.6+.5*vD.z);I=max(I+hotN*.95,0.);
 float low=max(vQ.z-uBot,0.),under=(.25+.75*uClose)*(exp(-low/13.)+.42*exp(-low/40.))*clamp(.42-.85*N.y,0.,1.);vec3 ul=au>.5?uFA[1]:uFA[0];   // the field lights the faces that look down
 float fr=.04+.50*pow(1.-max(N.z,0.),4.)*smoothstep(0.,.2,N.z);
 // a whole face flashes when it turns into the sun
 // two lights can do it: the sun, and a low lamp on the other side that reaches the steeper faces
 // it travels over the face as a band: a large face switched on as a whole looks like cut paper
 float band=dot(vP.xy-vF.xy,vec2(.8,.6))*uS*.0042,n1=atan(N.x,N.z),n2=asin(clamp(N.y,-1.,1.)),fl=0.;for(int i=0;i<2;i++){vec3 hv=normalize(vec3(i<1?uSun.x:-.35-.45*uSun.x,i<1?uSun.y:.26,uSun.z+1.));fl=max(fl,exp(-pow((n1-atan(hv.x,hv.z)+band)/GAZ,2.)-pow((n2-asin(hv.y))/GEL,2.)));}
 fl*=uGlint*smoothstep(1.8,3.6,vS.z*uS);
#ifdef EMIT
 float hot=smoothstep(.86,1.25,outer)*(.25+fr);
 vec3 E=glow(min(I,1.))*min(I,1.35)+ul*under*.9+glow(.45)*hot*.35+fl*vec3(1.1)+hotE*glow(1.)*2.6+hotN*glow(.6)*.5;o=vec4(E,1.);
#else
 vec3 col=body(tone*J.z);
 float w0=au>.5?0.:uWarm;float k=smoothstep(mix(.10,.24,w0),mix(.66,.46,w0),I);
 vec3 lit=lamp(I*mix(1.10,.80,dayL)+(tone-.5)*.62+.04,1.-w0);
 if(kd>1.5)lit=mix(lit,body(clamp(.42+I*.45+(tone-.45)*.7,0.,1.))*1.08,.72);
 col=mix(col,lit,k)+body(.36)*I*.32*(1.-k)*(1.-max(w0,au))+ul*under*1.1;
 col+=(body(.70)*(fr-.04)+body(.45)*.022)*outer*(uLight>.5?.5:.85);col=mix(col,body(min(1.,tone*J.z+.34)),smoothstep(.92,1.40,outer)*.42*(1.-k));
 // what only some stones do: a hue that wanders over the face as the crystal turns
 if(au<.5&&uX.x+uX.y+uX.z>0.){float hue=dot(N,vec3(1.1,.8,.5))*1.3+vD.y*1.7+dot(vP.xy-vF.xy,vec2(.6,.8))*.030;vec3 sp=.5+.5*cos(6.2832*(hue+vec3(0.,.33,.67)));sp*=sp;
  float pat=smoothstep(.30,.90,.5+.5*cos(6.2832*(hue*.7+vD.z*2.+inner*.6)));col=mix(col,col*.45+sp*.62,uX.x*pat);
  float fire=smoothstep(.34,.60,inner)*(1.-smoothstep(.80,1.15,inner))*big;col=mix(col,mix(sp,vec3(1.),.12),uX.y*fire*smoothstep(.15,.55,vD.x));
  vec2 sq=N.xy*.75+rel.xy/H*.9-vec2(.22,.16);col=mix(col,col*.38+C(104.,158.,255.)*.80,uX.z*.9*exp(-dot(sq,sq)*7.));}
 // edges carry the light
 float w=max(fwidth(vE.x),.02);float edge=1.-smoothstep(EDGE,EDGE+w*1.1,vE.x);float s=clamp(d*1.15+.18+(vD.z-.5)*.7,0.,1.);
 float lead=clamp(I*1.1+.55*s*s+.5*smoothstep(.7,1.,vE.w)*s,0.,1.);vec3 rim=mix(body(.58),mix(body(.86),glow(min(1.,I+.35)),clamp(I*1.6,0.,1.)),lead)*(.60+.65*lead);
 col=mix(col,max(col,rim),edge*(.10+.58*lead)*smoothstep(.03,.24,N.z));
 if(fl>.02)col=max(col,mix(body(min(1.,.30+.80*fl)),vec3(1.),mix(.55,.14,uLight)*fl*fl)*smoothstep(0.,.40,fl));col=mix(col,mix(glow(1.),vec3(1.),.6),clamp(hotE*1.15,0.,1.));
 float mx=max(col.r,max(col.g,col.b));col*=mix(1.,(1.-exp(-(mx-.66)/.34)*.34)/max(mx,1e-3),step(.66,mx)*(1.-.75*au));                    // dimmed yellow turns khaki, so the gold keeps its full light
 o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
#endif
}
