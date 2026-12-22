'use strict';
// Headings are relative to the leveled equirectangular master, in degrees.
// A title denotes synchronized audio. Separate artist previews never claim the live song.
const makeSong=(file,yaw,pitch,audio,title,preview)=>({file:file+'.mp4',yaw,pitch,audio:audio+'.mp3',title,preview});
const sets=[
 ['tjay','Tjay The Joker','#ffca73','#51230b',[
  makeSong('01_tjay_live360',1,13,'tjay1','Memories'),
  makeSong('west2',7,17,'west2','Wild West'),
  makeSong('black3',-5,15,'black3','Blackout')]],
 ['flows','Untitled Flows','#7fe6ff','#161f51',[
  makeSong('02_untitled_live360',-9,13,'flows1','TEMP'),
  makeSong('first2',22,12,'first2','First time'),
  makeSong('flows3',-4,15,'flows3','Same')]],
 ['qori','Qori.','#ffda39','#530006',[
  makeSong('03_qori_surge_live360',23,17,'03_qori_boyfriend',null,'HOW2SCREAM'),
  makeSong('drop',52,13,'preview02',null,'TORTURED LOVE'),
  makeSong('song03',5,17,'matched03','im in love with her violence')]],
 ['vamp','Vampvxy','#c4a8ff','#301451',[
  makeSong('04_vampvxy_live360',-6,16,'04_vampvxy_bad_bitches_pt2',null,'bad bitches Pt. 2'),
  makeSong('clique2',8,19,'clique2','bad bitches Pt. 2')]],
 ['mawr','Mawrprexy','#c6ff1b','#2b4201',[
  makeSong('05_mawrprexy_live360',-6,15,'05_mawrprexy_solo_run',null,'Mawrprexy'),
  makeSong('mawr2',15,15,'05_mawrprexy_solo_run',null,'Mawrprexy'),
  makeSong('vamp2',24,18,'vamp2','bad bitches Pt. 2')]],
 ['cati','CATICVNT','#ff67a6','#5b0028',[
  makeSong('06_caticvnt_live360',3,16,'06_caticvnt_finale',null,'CATICVNT')]]
].map(([id,artist,accent,tint,songs],i)=>({id,artist,accent,tint,num:'0'+(i+1),key:i===2?'':'0'+(i+1),songs:songs.map((c,j)=>({...c,name:'Song '+String(j+1).padStart(2,'0')}))}));

const hiddenSet={id:'embers',num:'07',key:'07',artist:'Embers',accent:'#ffac68',tint:'#0d393b',songs:[
 {name:'Fire',file:'fire.mp4',flat:true,stamp:'10:43 PM',yaw:0,pitch:0},
 {name:'Setup',file:'soundcheck.mp4',stamp:'11:13 PM',yaw:0,pitch:13},
 {name:'Crowd',file:'between.mp4',stamp:'12:57 AM',yaw:27,pitch:12},
 {name:'Echo',file:'echo.mp4',stamp:'1:14 AM',yaw:4,pitch:15}
]};
const worlds=[...sets,hiddenSet];
const params=new URLSearchParams(location.hash.slice(1));
const legacy={'untitled-flows':'flows',vampvxy:'vamp',mawrprexy:'mawr',caticvnt:'cati'};
const requested=params.get('view')||location.hash.slice(1);
let world=worlds.find(s=>s.id===(legacy[requested]||requested))||sets[0],clips=world.songs;
