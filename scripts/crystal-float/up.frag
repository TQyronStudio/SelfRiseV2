#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uT0,uT1;uniform vec2 uPx;uniform float uK0,uK1;out vec4 o;
void main(){vec4 s=texture(uT0,vU+uPx*vec2(-2.,0.));s+=texture(uT0,vU+uPx*vec2(2.,0.));s+=texture(uT0,vU+uPx*vec2(0.,2.));s+=texture(uT0,vU+uPx*vec2(0.,-2.));
 s+=2.*texture(uT0,vU+uPx*vec2(-1.,1.));s+=2.*texture(uT0,vU+uPx*vec2(1.,1.));s+=2.*texture(uT0,vU+uPx*vec2(1.,-1.));s+=2.*texture(uT0,vU+uPx*vec2(-1.,-1.));o=s/12.*uK0+texture(uT1,vU)*uK1;}
