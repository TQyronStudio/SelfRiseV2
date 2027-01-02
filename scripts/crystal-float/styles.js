/* eslint-disable -- build.py pastes this file into page.html, its names meet there */
const TUNE={INNER:.58,EDGE:.10,GAZ:.024,GEL:.12};
// how far the light gets inside the ice, by chapter: the wide ones need more
const REACH=[1,1.04,1.15,1.10,1.50,1.45];
// The second and the third kind of shards (violet, rose): the same in both styles. The deep ones are the ice itself.
const ACCENTS={dark:['#1E185C','#4A3CB8','#7E6CF0','#BAAEFF','#F0ECFF','#381258','#8436B0','#C464E2','#ECA8FA','#FFE8FF'],
 light:['#2C1E7A','#4E3EBC','#7464E0','#A496F6','#E0DAFF','#621C76','#9E42B8','#CE70DE','#ECAAF4','#FFE6FF']};
// Two worlds that never mix: ice while the day is open, gold once it is done.
const STY=[
 {name:'Ledová záře',
  dark:{b:['#071F44','#0D5092','#1F9FDC','#7CDFFA','#EAFDFF'],g0:[[0,'#1F86CC'],[.5,'#2FBFF5'],[1,'#3FC4FF']],g1:[[0,'#63CBF5'],[.5,'#98F0FF'],[1,'#B4F2FF']],g2:[[0,'#D9F6FF'],[1,'#FFFFFF']],
   halo:[[0,'#1F86C8'],[.5,'#35C4F5'],[1,'#46CCFF']],fa:[[0,'#3FB4F2'],[.5,'#52D6FF'],[1,'#62DAFF']],fb:[[0,'#2F63E8'],[1,'#3D74FF']],fh:'#CDF0FF',
   amb:[.60,.98],reach:[.20,1.0],pow:[.15,1.12],warm:0,haloK:.70,air:.11,bloomK:.55,fieldK:.62,
   gold:{b:['#742C04','#C8620A','#FA9C20','#FFC84E','#FFEDB4'],g:['#FF8C14','#FFB732','#FFE694'],halo:'#FF9A34',fa:'#FFB24A',fb:'#FF7A3C',fh:'#FFF0D2',pow:.84,reach:2.0,amb:.96}},
  light:{b:['#0F55A2','#2090D8','#58C4F0','#A6E4FA','#DDF4FF'],g0:[[0,'#2FA2E4'],[1,'#32BEF6']],g1:[[0,'#86D8F8'],[1,'#A2E6FF']],g2:[[0,'#D2F0FF'],[1,'#D6F2FF']],
   halo:[[0,'#58B8F0'],[.5,'#30BEF2'],[1,'#22B8F6']],fa:[[0,'#38AEF0'],[.5,'#1FB8F4'],[1,'#14B4F8']],fb:[[0,'#5B86F2'],[1,'#4C7AF8']],fh:'#12B0F8',
   amb:[.92,1.12],reach:[.26,1.1],pow:[.24,1.30],warm:0,haloK:.95,air:.22,bloomK:.34,fieldK:.90,
   gold:{b:['#A84A04','#E87E0E','#FFA828','#FFCC5C','#FFEEC0'],g:['#FA8E10','#FFB83A','#FFE2A0'],halo:'#FF9A1E',fa:'#FFA028',fb:'#FF8A3A',fh:'#FFB02E',pow:.84,reach:2.0,amb:1.0}}},
 {name:'Žhavé srdce',
  dark:{b:['#07204A','#10509A','#2592DC','#6CCBF8','#D4F3FF'],g0:[[0,'#E0602E'],[1,'#FF7A2E']],g1:[[0,'#FFA050'],[1,'#FFBE4E']],g2:'#FFF1CE',
   halo:[[0,'#2F74E0'],[.5,'#3C8CF5'],[1,'#4A9CFF']],fa:[[0,'#4A9CF5'],[1,'#5CB4FF']],fb:[[0,'#2F63E8'],[1,'#4470FF']],fh:'#DCEBFF',
   amb:[.60,.94],reach:[.22,.66],pow:[.24,1.10],warm:1,haloK:.60,air:.10,bloomK:.55,fieldK:.62,
   gold:{b:['#742C04','#C8620A','#FA9C20','#FFC84E','#FFEDB4'],g:['#FF8C14','#FFB732','#FFE694'],halo:'#FF9A34',fa:'#FFB24A',fb:'#FF7A3C',fh:'#FFF0D2',pow:.84,reach:2.0,amb:.96}},
  light:{b:['#1B5AA6','#2D86D0','#55AEEA','#98D8F6','#D8F1FF'],g0:[[0,'#F0823A'],[1,'#F47A2E']],g1:[[0,'#FFB45C'],[1,'#FFC24E']],g2:'#FFF2D2',
   halo:[[0,'#5CA4F4'],[1,'#3C94F6']],fa:[[0,'#4A9EF2'],[1,'#2C94F6']],fb:[[0,'#5B86F2'],[1,'#4C7AF8']],fh:'#2C9CF8',
   amb:[.88,1.02],reach:[.22,.66],pow:[.26,1.10],warm:1,haloK:.85,air:.20,bloomK:.34,fieldK:.90,
   gold:{b:['#A84A04','#E87E0E','#FFA828','#FFCC5C','#FFEEC0'],g:['#FA8E10','#FFB83A','#FFE2A0'],halo:'#FF9A1E',fa:'#FFA028',fb:'#FF8A3A',fh:'#FFB02E',pow:.84,reach:2.0,amb:1.0}}}
];
