#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uT0;uniform vec2 uPx;out vec4 o;
void main(){vec4 s=texture(uT0,vU)*4.;s+=texture(uT0,vU+uPx*vec2(1.,1.));s+=texture(uT0,vU+uPx*vec2(-1.,1.));s+=texture(uT0,vU+uPx*vec2(1.,-1.));s+=texture(uT0,vU+uPx*vec2(-1.,-1.));o=s/8.;}
