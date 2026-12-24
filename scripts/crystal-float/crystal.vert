#version 300 es
in vec3 p,n,c,d;in vec4 e,f;in vec3 g;
uniform mat3 uM,uM2;uniform float uS,uGrow;uniform vec2 uC;
centroid out vec3 vQ,vR,vP,vN,vF,vD;centroid out vec4 vE;out vec4 vS;centroid out float vG;
void main(){
 // Q,R = the crystal's own space (z up); P,N,F = view space: x right, y up, z towards the viewer
 float ring=step(7.5,e.y);mat3 M=ring>.5?uM2:uM;
 // every shard can grow from its root, the largest first
 float a=clamp(uGrow*1.9-f.w*.9,0.,1.)-1.;float s=uGrow>=1.?1.:max(0.,1.+2.3*a*a*a+1.3*a*a);vec3 q=g+(p-g)*s;
 vQ=p;vR=n;vP=M*q;vN=M*n;vF=M*(g+(c-g)*s);vD=d;vE=vec4(e.x*s,mod(e.y,8.),e.z,e.w);vS=vec4(f.xyz,ring);
 vec2 w=uC+vec2(vP.x,-vP.y)*uS;vG=240.-w.y;gl_Position=vec4(w.x/200.-1.,1.-w.y/150.,-vP.z/240.,1.);
}
