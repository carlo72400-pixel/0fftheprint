// Original instructional diagrams. Coordinates are illustrative, never navigational.
let variant=0;
const mint='#8ff3d1',gold='#ffb259',white='#fff9eb',ink='#111c2c';
function scene(d,i){
 const text=(x,y,t,c=white,s=20)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+s+'" font-family="mono,monospace" text-anchor="middle">'+t+'</text>';
 const box=(x,y,w,h,c,r=4)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
 const line=(x,y,a,b,c=white)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+c+'" stroke-width="2" stroke-dasharray="6 5"/>';
 const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
 const chip=(x,y,t,c=mint)=>box(x-t.length*6-13,y-23,t.length*12+26,34,c,5)+text(x,y,t,ink,18);
 const drone=(x,y,s)=>'<g transform="translate('+x+' '+y+') scale('+s+') rotate(-7)"><path d="M-94 -10L-38 12H38L94 -10M-54 -31L-24 -3H24L54 -31" stroke="#52647a" stroke-width="13"/><path d="M-94 -13L-38 7H38L94 -13" fill="none" stroke="#c7d5da" stroke-width="5"/>'+[-94,-54,54,94].map(n=>{let v=Math.abs(n)>70?-18:-36;return box(n-9,v,18,16,'#243343')+box(n-8,v,16,5,white)+'<ellipse cx="'+n+'" cy="'+(v-3)+'" rx="48" ry="4" fill="#e0f9ff77" stroke="#e6ffff99"/>'+dot(n,v+13,3,n<0?'#ff8557':mint)}).join('')+'<path d="M-49 -12L-26 -30H27L49 -12L36 19H-36Z" fill="#becdd2"/><path d="M-49 -12L-26 -30H27L49 -12L17 -5H-17Z" fill="#eff6f3"/><path d="M-43 -8L-14 -2L-23 10H-36ZM43 -8L14 -2L23 10H36Z" fill="#141e28"/>'+box(-21,7,42,33,'#36414d',9)+dot(0,24,15,'#091425')+dot(0,24,10,'#425e7c')+dot(0,24,7,'#141e28')+dot(-3,21,3,mint)+'</g>';
 let city='';
 for(let j=0;j<25;j++){
  let h=20+(j*47)%65,x=j*27;
  city+=box(x,314-h,26,h+10,'#172034',0);
  for(let k=0;k<h-15;k+=13)city+=box(x+5,321-h+k,4,5,k%3?'#ffbf7788':'#698596')+box(x+15,321-h+k,4,5,'#72849577');
 }
 const skyline='<rect width="640" height="320" fill="url(#sunset)"/>'+dot(471,169,71,'#ffe4a3')+'<path d="M0 248Q130 210 330 247T670 221V320H0Z" fill="#674b61"/><path d="M496 265L500 182H493L483 166V157H499L502 112L506 157H522V166L512 182H505L510 265" fill="#172034"/>'+box(483,160,39,3,gold)+city;
 let art='',buttons=[],label='';
 if(d===0){
  const pairs=[['Venue promo','Personal fun'],['Fun only','Client scout'],['Director','Pilot'],['On site','Phone call'],['Recreation','Part 107'],['Venue OK','ATC OK'],['Remote ID','Clearance'],['Passed test','Certificate']];
  buttons=pairs[i];
  const tags=[['BUSINESS FLIGHT','RECREATION*'],['RECREATION*','BUSINESS FLIGHT'],['REQUESTS SHOT','FINAL CALL'],['TAKE OVER NOW','TOO FAR AWAY'],['FUN ONLY','WORK + FUN'],['PROPERTY','AIRSPACE'],['BROADCAST','AUTHORIZATION'],['APPLY NEXT','CHECK CURRENCY']];
  const hints=[['$0 fee • Part 107','Only for fun. Meet all recreational rules.'],['Meet all recreational rules.','Scouting supports a business.'],['The director can request another pass.','The pilot can stop the shoot.'],['Direct supervision and immediate control required.','A call alone cannot provide immediate control.'],['Cannot switch this registration to Part 107.','Register each drone under Part 107 for work.'],['A venue can approve property access.','Class C requires prior airspace authorization.'],['Remote ID broadcasts flight information.','Remote ID cannot authorize a flight.'],['Apply in IACRA and wait for issuance.','Check recency and all flight requirements.']];
  label=hints[i][variant];
  art=skyline+line(240,166,345,267,gold)+line(240,166,430,267,gold)+'<path d="M240 166L345 267H430Z" fill="#ffdf892e"/>'+drone(232,137,1.25)+box(340,253,96,67,ink)+box(347,259,81,27,variant?mint:gold)+text(387,279,i<2&&variant===i?'VENUE':'SAT',ink,17)+chip(154,48,tags[i][variant],variant?mint:gold);
 }else if(d===1){
  if(i<2){
   buttons=['Open ground','By tower'];let high=variant;
   art=skyline+box(0,0,640,320,'#101d3399')+box(444,220,65,90,ink)+line(36,high?50:140,605,high?50:140,mint)+drone(high?365:200,high?86:174,.55)+chip(175,high?45:135,high?'600 FT AGL':'400 FT AGL')+chip(470,218,'200 FT',gold);
   label=high?'Within 400 ft horizontally of this tower on level ground.':'Standard limit away from structures. Other limits may apply.';
  }else if(i===2)art=drone(177,158,.9)+text(449,155,'87 KT',mint,58)+text(449,201,'100 MPH')+line(63,236,573,236,gold);
  else if(i===3)art=skyline+box(0,0,640,320,'#13253e88')+drone(505,125,.66)+line(70,202,544,202)+chip(304,193,'3 STATUTE MILES');
  else art=dot(155,87,46,white)+dot(215,91,65,white)+dot(270,101,43,white)+box(109,100,202,50,white,24)+line(218,150,218,261)+line(313,113,548,113)+chip(431,101,'2,000 FT')+chip(218,219,'500 FT')+drone(538,255,.55);
 }else if(d===2){
  const names=['B / C / D','AIRPORT E','CLASS G','BELOW SHELF','CHECK THE CLASS'];
  if(i===3)art=box(40,34,560,88,'#703e68')+text(320,87,'SHELF BEGINS AT 2,000 FT MSL')+line(42,124,599,124)+drone(180,205,.71)+chip(423,208,'1,600 FT MSL');
  else art=chip(320,64,names[i],gold)+drone(320,153,.92)+line(66,212,574,212)+text(320,265,['PRIOR ATC AUTHORIZATION','DESIGNATED SURFACE AREA','CHECK OTHER RESTRICTIONS','CHECK BELOW','RADIUS ALONE IS NOT ENOUGH'][i],mint,21);
 }else if(d===3||d===4){
  if(d===3&&i<2){
   art=skyline+box(0,0,640,320,'#13253eb0')+box(150,95,61,170,ink)+line(182,94,520,94)+line(185,264,538,264)+chip(390,83,i?'900 MSL':'1,549 MSL')+chip(390,187,i?'180 AGL':'(349) AGL',gold)+text(389,298,i?'GROUND 720':'GROUND 1,200')+drone(172,65,.43);
  }else if(d===4){
   for(let a=0;a<3;a++)for(let b=0;b<2;b++){let n=[200,100,0,300,100,0][a+b*3];art+=box(42+a*186,27+b*105,180,99,n?'#255865':'#77483e')+text(132+a*186,90+b*105,n,white,35)}
   art+=text(320,284,'SAMPLE GRID / NOT A CLEARANCE',gold);
  }else if(d===3&&i===4)art='<circle cx="320" cy="156" r="120" stroke="#7dc7ff" stroke-width="6" fill="none" stroke-dasharray="18 12"/>'+text(320,169,'CLASS D',white,32);
  else art=box(50,38,540,105,'#693d64')+box(236,132,168,150,'#693d64')+line(35,284,605,284)+text(320,100,'CLASS C',white,30)+text(318,182,'SFC')+text(135,83,'40')+line(109,91,160,91)+text(135,119,'15')+text(125,185,'1,500 MSL',gold)+drone(122,235,.52)+text(493,260,'GROUND');
  label=label||'Illustration only. Use a current chart for real flights.';
 }else if(d===5){
  const tokens=['KSAT','121753Z','15012G22KT','6SM','BKN025'];
  art=text(320,62,'METAR  /  SAN ANTONIO',white,21)+text(320,163,tokens[i],mint,52)+chip(320,246,['OBSERVATION','12TH • 17:53 UTC','12 KT / GUST 22','6 STATUTE MILES','BROKEN • 2,500 FT'][i],gold);
 }else if(d===6||d===7){
  art=skyline+box(0,0,640,320,'#142843aa')+drone(326,157,.92);
  if(d===7&&(i===3||i===4))art+=chip(320,55,i===3?'SWOLLEN = STOP':'UNDER 55 LB',gold);
  else for(let j=0;j<3;j++)art+='<path d="M35 '+(54+j*27)+'h130l-14 -10m14 10l-14 10" fill="none" stroke="#afffea" stroke-width="4"/>';
  art+=chip(320,280,(d===6?['HOT • LESS DENSE','LEE SIDE EDDIES','GUST FRONT','FOG RISK','TRAPPED HAZE']:['BALANCE','SECURE PAYLOAD','SAVE RETURN POWER','DO NOT FLY','INCLUDE PAYLOAD'])[i]);
 }else if(d===8&&(i===0||i===3||i===4)){
  if(i===0)art=drone(163,219,.62)+line(180,116,554,116,gold)+chip(445,94,'HELICOPTER',gold)+text(426,241,'YIELD / STAY CLEAR',mint);
  if(i===3)art=dot(320,140,110,'#26485b')+dot(320,140,80,'#19283c')+text(320,155,'CTAF',mint,42)+text(320,281,'SHARE TRAFFIC POSITIONS');
  if(i===4)art=box(156,208,330,54,'#48586c')+line(173,235,468,235)+text(320,298,'LANDING →')+text(320,67,'← DOWNWIND',gold,26)+'<path d="M540 92H88V186" fill="none" stroke="#ffb259" stroke-width="4"/>';
 }else if(d===8){
  art='<g transform="rotate(40 320 160)">'+box(116,119,408,82,'#495267')+line(192,160,448,160)+text(160,170,'13',white,29)+text(480,170,'31',white,29)+'</g>'+text(120,228,'130° ↘',mint,28)+text(514,116,'↖ 310°',gold,28);
 }else if(d===9){
  art=skyline+box(0,0,640,320,'#0b1737c9')+dot(195,115,95,'#8ff3d126')+dot(195,115,66,'#8ff3d133')+drone(195,115,.72)+chip(465,104,i<2?'3 SM LIGHT':'AVOID OVERFLIGHT');
  for(let j=0;j<10;j++)art+=dot(317+j*30,254+j%3*9,12,ink)+box(306+j*30,275,24,55,ink,9);
 }else{
  art=drone(320,87,.76)+line(320,126,320,194,gold)+chip(320,218,['BRIEF EVERYONE','IMMEDIATE ACTION','10 CALENDAR DAYS','OVER $500*','STAND DOWN','VISUAL CONTACT','VERIFY LINK'][i],gold)+text(320,280,['BEFORE TAKEOFF','ONLY AS NECESSARY','FAA REPORT','OTHER PROPERTY','IF IMPAIRED','SCREEN ALONE ≠ VLOS','BEFORE TAKEOFF'][i]);
 }
 return '<figure><svg viewBox="0 0 640 320" aria-hidden="true"><defs><linearGradient id="sunset" x2="0" y2="1"><stop stop-color="#192d55"/><stop offset=".47" stop-color="#b36872"/><stop offset=".8" stop-color="#ffb15e"/></linearGradient><pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" stroke="#314154" fill="none"/></pattern></defs><rect width="640" height="320" fill="#19283c"/><rect width="640" height="320" fill="url(#grid)"/>'+art+'</svg>'+(buttons.length?'<div class="switch">'+buttons.map((v,n)=>'<button aria-pressed="'+(n===variant)+'" data-act="view'+n+'">'+v+'</button>').join('')+'</div>':'')+(label?'<figcaption>'+label+'</figcaption>':'')+'</figure>';
}
