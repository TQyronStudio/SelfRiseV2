/* eslint-disable -- read by export_stones.py; its names meet there */
// A stone as a style of the crystal (styles.js): its colours on a dark and on a light ground. The rest is the ice's own.
const MIX=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function stoneStyle(s,ice){
 // on paper a dark crystal is a hole: every step moves towards the next one. The pale stones keep their shades, there they are the outline.
 const paper=r=>s.pale?[r[0],MIX(r[0],r[1],.8),MIX(r[1],r[2],.75),MIX(r[2],r[3],.7),r[4]]:[MIX(r[0],r[1],.55),MIX(r[1],r[2],.40),MIX(r[2],r[3],.28),MIX(r[3],r[4],.30),MIX(r[4],r[3],.08)];
 const b0=s.b0||s.body,all=[...b0,...s.b1,...s.b2],[g0,g1,g2]=s.g,one=(m,f)=>({...ice[m],b:f(s.body),k:[...f(b0),...f(s.b1),...f(s.b2)],x:s.x||[0,0,0],g0,g1,g2,halo:g0,fa:MIX(g0,g1,.35),fb:g0,fh:g2});
 const light=one('light',paper);if(s.pale){light.fa=light.halo=light.fb=s.paper}
 return{name:'',dark:one('dark',r=>r),light};
}
// the same stone two years on: its kinds of shards change places, so the large ones in front have another shade
const otherStone=s=>({...s,b0:s.b1,b1:s.b2,b2:s.b0||s.body});
