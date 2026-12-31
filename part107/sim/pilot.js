'use strict';
const $=id=>document.getElementById(id),storeKey='otp-3d-v1',world=buildRenderer($('view'));
let memory={day:0,saves:{},best:{}},canSave=true;
try{Object.assign(memory,JSON.parse(localStorage.getItem(storeKey)||'{}'))}catch{canSave=false}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(memory))}catch{canSave=false}}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),keys=new Set(),axes=[0,0,0,0];
let day,m,path,land,wall,p,phase,fpv=false,miss,frame,last,hold=0,checkpoint;
const sin=Math.sin,cos=Math.cos,hyp=Math.hypot;
const btn=(t,a,c='')=>'<button data-action="'+a+'" class="'+c+'">'+t+'</button>';
// Horizontal and vertical speed limits in m/s. Normal/Cine response is an approximation.
// Ground positions remain in feet so the Part 107 lesson limits stay unchanged.
const modes=[
 {name:'Cine',speed:5,vertical:3,yaw:45,accel:3,brake:3.5},
 {name:'Normal',speed:12,vertical:6,yaw:90,accel:5,brake:5.5},
 {name:'Sport',speed:21,vertical:10,yaw:150,accel:9,brake:7}
];
const ft=1/.3048,rad=Math.PI/180;
let free=false,mode=1,zoom=1,tilt=0,wheel=0,braking=false,holding=false,heldAt=0,noticeUntil=0,returning=false;
let track=[],deck=inputDeck();
const slew=(a,b,s)=>a+clamp(b-a,-s,s);
function say(txt,ms=1900){$('message').textContent=txt;noticeUntil=performance.now()+ms}
function setMode(i){mode=i;$('mode').selectedIndex=i;say(modes[i].name+(i===2?' • Allow more stopping room':''))}
function toggleLens(){zoom=zoom===1?3:1;$('lens').textContent=zoom+'×';if(!fpv)$('cam').click()}
function adjust(v){
 tilt=clamp(v,-90,60);$('tilt').value=tilt;
 $('tiltToggle').textContent=Math.round(tilt)+'°';
}
function centerCamera(){adjust(Math.abs(tilt)<1?-90:0);if(!fpv)$('cam').click()}
function flightBrake(){
 returning=false;braking=true;hold=0;say('Braking to hover');
}
function startReturn(){
 if(!free&&day===10&&p.answered){say('Home blocked • use alternate pad');return}
 if(!track.length||hyp(track[0].x,track[0].z)>3){say('No complete home path from this save');return}
 returning=true;braking=false;holding=false;
 say('Simulated return • tap Brake to cancel',3000);
}
function pressBrake(){
 if(phase!=='fly'||holding)return;
 const cancel=returning;flightBrake();
 if(!cancel){holding=true;heldAt=performance.now()}
}
function releaseBrake(){holding=false}
$('brake').onpointerdown=e=>{e.preventDefault();$('brake').setPointerCapture(e.pointerId);pressBrake()};
$('brake').onpointerup=$('brake').onpointercancel=$('brake').onlostpointercapture=releaseBrake;
$('brake').oncontextmenu=e=>e.preventDefault();
$('brake').onclick=e=>{if(!e.detail&&phase==='fly')flightBrake()};
$('mode').onchange=e=>{setMode(e.target.selectedIndex);e.target.blur()};
$('tiltToggle').onclick=()=>{$('tiltPanel').hidden=!$('tiltPanel').hidden};
$('tilt').oninput=e=>{adjust(+e.target.value);if(!fpv)$('cam').click()};
$('center').onclick=centerCamera;$('lens').onclick=toggleLens;
$('field').addEventListener('wheel',e=>{
 if(phase!=='fly'||e.ctrlKey)return;
 e.preventDefault();adjust(tilt-e.deltaY*.10);if(!fpv)$('cam').click();
},{passive:false});
function cockpit(){
 const dir=(Math.round(p.a/rad)%360+360)%360;
 $('dir').textContent=String(dir).padStart(3,'0')+'° '+modes[mode].name;
 $('speed').textContent='H '+(hyp(p.vx,p.vz)/ft).toFixed(1)+' m/s';
 $('climb').textContent='V '+(p.vy/ft).toFixed(1)+' m/s';
 $('home').textContent='Home '+Math.round(hyp(p.x,p.z))+' ft';
 if(performance.now()>noticeUntil)$('message').textContent=returning?'Returning • Brake cancels':'';
}
function handleMotion(dt){
 const game=deck.read();if(phase!=='fly')return;
 if(game?.waiting)say('Center controls',300);
 if(holding&&performance.now()-heldAt>1250){holding=false;startReturn()}
 const input=(i,pos,neg)=>clamp((game?.a[i]||0)+axes[i]+Number(keys.has(pos))-Number(keys.has(neg)),-1,1);
 let yaw=input(0,'d','a'),up=input(1,'w','s'),across=input(2,'arrowright','arrowleft'),ahead=input(3,'arrowup','arrowdown');
 const mix=[yaw,up,across,ahead];
 for(const [i,id] of [[0,'left'],[2,'right']]){
  const b=$(id);if(b.pid==null)b.firstElementChild.style.transform='translate('+mix[i]*85+'%,'+(-mix[i+1]*85)+'%)';
 }
 const tiltRate=Number(keys.has('r'))-Number(keys.has('v'))+(game?.tilt||0);
 wheel+=(clamp(tiltRate,-1,1)*45-wheel)*(1-Math.exp(-10*dt));
 if(Math.abs(wheel)>.1)adjust(tilt+wheel*dt);
 const profile=modes[mode];
 if(braking){
  if(!holding&&!game?.brake&&mix.every(n=>Math.abs(n)<.04)&&hyp(p.vx,p.vz,p.vy)<.5)braking=false;
  yaw=up=across=ahead=0;
 }
 if(returning)yaw=up=across=ahead=0;
 p.turn+=(yaw*profile.yaw*rad-p.turn)*(1-Math.exp(-6*dt));p.a+=p.turn*dt;
 const len=Math.max(1,hyp(across,ahead)),s=sin(p.a),c=cos(p.a);
 const wind=!free&&[6,7,13].includes(day),moving=hyp(across,ahead);
 let vx=(c*across+s*ahead)*profile.speed*ft/len,vz=(c*ahead-s*across)*profile.speed*ft/len;
 if(wind&&moving){if(day===6)vx+=Math.min(11,profile.speed*ft*.3)*moving;else vz+=Math.min(12,profile.speed*ft*.3)*moving}
 let vy=up*profile.vertical*ft;
 if(p.y<18&&vy<0)vy=Math.max(vy,-Math.max(2.5,p.y*.85));
 if(returning){
  const g=track.at(-1),dx=g.x-p.x,dz=g.z-p.z,dy=g.y-p.y;
  if(hyp(dx,dy,dz)<4){
   if(track.length>1)track.pop();else{flightBrake();say('Home hover • resume or restart');return}
  }
  const k=Math.min(3.5,19/Math.max(1,hyp(dx,dy,dz)));
  vx=dx*k;vz=dz*k;vy=dy*k;
 }
 const diff=hyp(vx-p.vx,vz-p.vz);
 const rate=returning?7:(moving?profile.accel:profile.brake);
 const f=Math.min(1,rate*ft*dt/Math.max(.001,diff),1-Math.exp(-10*dt));
 const ax=(vx-p.vx)*f,az=(vz-p.vz)*f;
 p.vx+=ax;p.vz+=az;
 p.vy=slew(p.vy,vy,(returning?7:mode===2?5:4)*ft*dt);
 p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
 const blend=1-Math.exp(-5*dt);
 p.pitch+=(-Math.atan2(ax*s+az*c,32.17*dt)-p.pitch)*blend;
 p.roll+=(Math.atan2(ax*c-az*s,32.17*dt)-p.roll)*blend;
 if(!returning){
  const g=track.at(-1);
  if(!g||hyp(g.x-p.x,g.y-p.y,g.z-p.z)>7)track.push({x:p.x,y:p.y,z:p.z});
  if(track.length>2000)track.shift();
 }
}

const controls='<p>Mode 2 • Cine is slow, Normal is balanced, Sport needs extra stopping room. The camera stays where you aim it. No auto obstacle avoidance.</p><p><b>Left stick</b> • up and down change height. Left and right turn your nose. Keyboard W/S and A/D.</p><p><b>Right stick</b> • move forward, back and sideways relative to your nose. Keyboard arrow keys.</p><p>Release to brake. Match the target height, then move closer. Hover inside each green ring until it fills. The radar dot shows the goal relative to your nose. Use Aim assist (F) for a one-time turn toward the ring. C swaps camera and chase. Escape pauses.</p><p>1 / 2 / 3 select Cine, Normal or Sport. R / V or the scroll wheel tilt the camera. G switches level and straight down. Z toggles wide and tele.</p><p>Tap Space or Brake to stop. Hold 1.25 seconds for a simulated retrace toward home. Tap again to cancel. This training aid only follows this session’s recorded track. It does not model DJI Advanced RTH or detect obstacles.</p>';
function resetInput(){
 keys.clear();axes.fill(0);deck.disarm();wheel=0;holding=false;braking=false;returning=false;noticeUntil=0;$('tiltPanel').hidden=true;
 for(const id of ['left','right']){$(id).firstElementChild.style.transform='';$(id).pid=null}
}
function ceiling(){
 if(free)return 400;
 if(day===1&&hyp(p.x-150,p.z-390)<=400)return 550;
 if(day===4&&p.z>=210)return 100;
 return m[7];
}
function radar(dx,dz,dist){
 const c=$('radar').getContext('2d'),dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
 c.clearRect(0,0,220,220);dot(110,110,106,'#0a172adc');c.strokeStyle='#7791a3';c.lineWidth=2;
 c.beginPath();c.arc(110,110,67,0,Math.PI*2);c.moveTo(11,110);c.lineTo(209,110);c.moveTo(110,12);c.lineTo(110,208);c.stroke();
 const scale=91/Math.max(80,dist);dot(110+dx*scale,110-dz*scale,13,'#87ffce');
 c.fillStyle='#ffb259';c.beginPath();c.moveTo(110,90);c.lineTo(99,122);c.lineTo(121,122);c.fill();
}
function render(t=0){
 if(!world)return;
 const g=path[p.step]||land,dx=g[0]-p.x,dz=g[2]-p.z,dy=g[1]-p.y,dist=hyp(dx,dz);
 const side=dx*cos(p.a)-dz*sin(p.a),front=dx*sin(p.a)+dz*cos(p.a);
 cockpit();world.render(p,g,fpv,t,p.step>=path.length,tilt,zoom);radar(side,front,dist);
 $('height').textContent=Math.round(p.y)+' ft';$('limit').textContent=ceiling()+' ft';
 $('gate').textContent=free?'FREE':p.step===path.length?'LAND':(p.step+1)+' / '+path.length;
 const hint=phase==='fly'?(hold>0?'Hold steady • '+Math.min(100,Math.round(hold*125))+'%':
  p.step===path.length&&dist<18?'Over pad • Descend to land':
  (Math.abs(dy)<12?'Level':dy>0?'↑ '+Math.ceil(dy)+' ft':'↓ '+Math.ceil(-dy)+' ft')+' • '+(dist<15?'Hold position':front<-12?'Behind • Aim assist':Math.abs(side)>14?(side>0?'Right ':'Left ')+Math.round(Math.abs(side))+' ft':'Ahead')+' • '+Math.round(dist)+' ft away')
 :phase==='win'?'Flight complete':phase==='fail'?'Flight stopped':phase==='pause'?'Paused':m[1];
 const prompt=free?(phase==='fly'?(dist<18?'Home pad • Descend to land':'Practice field • Mint dot marks home'):'Free flight'):hint;
 if($('hint').textContent!==prompt)$('hint').textContent=prompt;
}
function screen(next,markup=''){
 cancelAnimationFrame(frame);resetInput();phase=next;
 document.body.classList.toggle('air',next==='fly');$('sticks').hidden=next!=='fly';
 $('pause').disabled=!['fly','pause'].includes(next);$('pause').textContent=next==='pause'?'Resume':'Pause';
 $('panel').innerHTML='<div class="k">DAY '+String(day+1).padStart(2,'0')+' / '+(free?'Free flight':m[0])+'</div>'+markup;
 render();window.scrollTo(0,0);
}
function question(mid){
 const i=mid?8:2,options=mid?[m[9],m[10]]:m[3];
 screen(mid?'decision':'brief','<h1>'+m[i]+'</h1><div class="row">'+options.map((q,j)=>btn(q,'pick'+j)).join('')+'</div><p id="feedback" role="status"></p>');
}
function snapshot(){
 checkpoint={...p,vx:0,vy:0,vz:0,turn:0,pitch:0,roll:0};
 memory.saves[day]={checkpoint,miss};save();
}
function select(n,restart=false){
 free=false;$('practice').hidden=false;day=n;memory.day=n;m=missions[n];path=m[6];wall=({8:100,9:100,13:100})[n]||0;
 land=[7,9,13].includes(n)?[0,0,0]:[path.at(-1)[0],0,path.at(-1)[2]+65];
 if(restart)delete memory.saves[n];save();
 $('day').innerHTML=missions.map((item,j)=>'<option value="'+j+'">'+String(j+1).padStart(2,'0')+' · '+item[0]+(memory.best[j]?' ★'+memory.best[j]:'')+'</option>').join('');$('day').value=n;
 $('back').href='../?day='+(n+1);
 if(!world){$('practice').hidden=true;$('panel').innerHTML='3D graphics are unavailable here. <a href="../fly/">Open the side-view missions</a>.';return}
 world.city(n,land,wall);fpv=true;$('cam').textContent='Chase';hold=0;zoom=1;$('lens').textContent='1×';adjust(0);setMode(1);
 const resume=memory.saves[n];
 checkpoint=resume?.checkpoint||{x:0,y:12,z:0,a:0,vx:0,vy:0,vz:0,turn:0,pitch:0,roll:0,step:0,answered:false};
 p={...checkpoint};track=[{x:p.x,y:p.y,z:p.z}];miss=resume?.miss||0;
 history.replaceState(null,'','?day='+(n+1));
 if(resume)screen('saved','<h1>Resume at '+(p.step<path.length?'ring '+(p.step+1):'landing')+'?</h1><p>'+m[5]+'</p>'+btn('Resume','run','primary')+btn('Start over','reset'));
 else question(false);
}
function freeFlight(){
 free=true;$('practice').hidden=true;
 path=[];land=[0,0,0];wall=0;world.city(0,land,0);
 p={x:0,y:4,z:0,a:0,vx:0,vy:0,vz:0,turn:0,pitch:0,roll:0,step:0,answered:false};
 track=[{x:0,y:4,z:0}];fpv=true;$('cam').textContent='Chase';zoom=1;$('lens').textContent='1×';adjust(0);setMode(0);fly();
}
$('practice').onclick=freeFlight;
function fly(){
 if(p.step===2&&!p.answered)return question(true);
 hold=0;screen('fly');last=performance.now();frame=requestAnimationFrame(loop);
}
function pause(){
 if(phase==='pause')return fly();
 if(phase==='fly')screen('pause','<h1>Paused</h1>'+btn('Resume flight','run','primary')+btn('Restart','reset')+controls);
}
function fail(why){
 if(free)return screen('fail','<h1>'+why+'</h1><p>Stay in the practice field. Land gently over H.</p>'+btn('Fly again','free','primary')+btn('Mission','mission'));
 miss++;if(memory.saves[day]){memory.saves[day].miss=miss;save()}
 screen('fail','<h1>'+why+'</h1><p>'+(why.startsWith('Ground')?'At landing, align with the center of H before descending. Keep at least 3 ft above the ground until all rings are complete.':m[5])+'</p>'+btn('Retry from checkpoint','retry','primary')+btn('Restart','reset'));
}
function win(){
 if(free)return screen('win','<h1>Back on the pad</h1><p>Try a slow orbit next. Move sideways with the right stick while turning toward the center with the left.</p>'+btn('Fly again','free','primary')+btn('Mission','mission'));
 const stars=Math.max(1,3-miss);memory.best[day]=Math.max(stars,memory.best[day]||0);delete memory.saves[day];save();
 $('day').selectedOptions[0].textContent=String(day+1).padStart(2,'0')+' · '+m[0]+' ★'+memory.best[day];
 screen('win','<h1>'+('★'.repeat(stars))+' • Landed</h1><p>'+m[12]+'</p><p>'+Object.keys(memory.best).length+' of 14 flights complete.'+(canSave?' Best score saved in this browser.':' Storage unavailable.')+'</p>'+btn('Back to lesson','study','primary')+btn('Replay','reset')+(day<13?btn('Next flight','next'):''));
}
function advance(dt){
 handleMotion(dt);if(phase!=='fly')return;
 if(p.y>ceiling())return fail('Above the '+ceiling()+' ft limit. Brake sooner.');
 if(wall&&p.x>=wall)return fail(day===8?'You entered the approach corridor.':'You crossed the audience line.');
 if(!free&&day===2&&p.z>=465)return fail('Class C starts at the surface here.');
 if(!free&&[1,3,11].includes(day)&&hyp(p.x-150,p.z-(day===1?390:240))<22&&p.y<(day===1?154:144))return fail('Too close to the structure.');
 if(Math.abs(p.x)>200||p.z< -80||p.z>800)return fail('Outside the practice field. Stay near the route.');
 if(p.y<=2){
  if(p.step===path.length&&hyp(p.x-land[0],p.z-land[2])<18)return win();
  return fail('Ground contact. Collect the rings before landing on H.');
 }
 if(returning)return;
 const g=path[p.step];if(!g)return;
 const inside=hyp(g[0]-p.x,g[2]-p.z)<17&&Math.abs(g[1]-p.y)<14;
 hold=inside?hold+dt:0;
 if(hold>=.8){
  p.step++;hold=0;snapshot();
  if(p.step===2)return question(true);
 }
}
function loop(now){
 const dt=Math.max(0,Math.min(.064,(now-last)/1000));last=now;
 if(phase!=='fly')return;advance(dt);
 if(phase==='fly'){render(now);frame=requestAnimationFrame(loop)}
}
$('panel').onclick=e=>{
 const a=e.target.closest('[data-action]')?.dataset.action;if(!a)return;
 if(a==='free'||(free&&a==='reset'))return freeFlight();
 if(a==='mission')return select(day);
 if(a.startsWith('pick')){
  const mid=phase==='decision',ok=mid?m[11]:m[4],why=mid?m[12]:m[5];
  if(+a.slice(-1)!==ok){miss++;$('feedback').textContent=why+' Choose again.';if(mid)snapshot();return}
  if(mid)p.answered=true;snapshot();
  screen('ready','<h1>'+(mid?'Route updated':'Ready to fly')+'</h1><p>'+why+'</p>'+btn(mid?'Continue flight':'Launch at 12 ft','run','primary')+(mid?'':'<p>Hover in each mint ring, then descend onto H. Left stick turns and climbs. Right stick moves. Use WASD and arrows on a keyboard.</p><details><summary>Full controls</summary>'+controls+'</details>'));
 }else if(a==='run')fly();else if(a==='reset')select(day,true);
 else if(a==='retry'){p={...checkpoint};track=[{x:p.x,y:p.y,z:p.z}];fly()}
 else if(a==='study')location.href=$('back').href;
 else if(a==='next')select(day+1);
};
$('day').onchange=e=>{e.target.blur();select(+e.target.value)};
$('pause').onclick=pause;$('help').onclick=pause;
$('cam').onclick=()=>{fpv=!fpv;$('cam').textContent=fpv?'Chase':'Camera'};
$('face').onclick=()=>{const g=path[p.step]||land;p.a=Math.atan2(g[0]-p.x,g[2]-p.z);p.turn=0;adjust(Math.atan2(g[1]-p.y,hyp(g[0]-p.x,g[2]-p.z))/rad)};
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(k==='escape'&&!e.repeat)return pause();
 if(phase!=='fly'||e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return;
 if(k===' '){e.preventDefault();if(!e.repeat)pressBrake();return}
 if(!e.repeat&&['1','2','3'].includes(k))setMode(+k-1);
 if(!e.repeat&&k==='g')centerCamera();
 if(!e.repeat&&k==='z')toggleLens();
 if(['w','a','s','d','r','v','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k)}
 if(!e.repeat&&k==='f')$('face').click();
 if(!e.repeat&&k==='c')$('cam').click();
});
window.addEventListener('keyup',e=>{if(e.key===' ')releaseBrake();keys.delete(e.key.toLowerCase())});
for(const [id,i] of [['left',0],['right',2]]){
 const stick=$(id);
 function move(e){
  if(stick.pid!==e.pointerId)return;
  const r=stick.getBoundingClientRect(),range=r.width*.33,x=(e.clientX-r.x-r.width/2)/range,y=(e.clientY-r.y-r.height/2)/range,n=Math.max(1,hyp(x,y));
  axes[i]=Math.abs(x/n)<.05?0:(x/n)*(.68+.32*(x/n)**2);axes[i+1]=Math.abs(y/n)<.05?0:-(y/n)*(.68+.32*(y/n)**2);
  stick.firstElementChild.style.transform='translate('+axes[i]*range+'px,'+(-axes[i+1]*range)+'px)';
 }
 stick.onpointerdown=e=>{if(stick.pid!=null)return;e.preventDefault();stick.pid=e.pointerId;stick.setPointerCapture(e.pointerId);move(e)};
 stick.onpointermove=move;stick.oncontextmenu=e=>e.preventDefault();
 stick.onpointercancel=stick.onpointerup=stick.onlostpointercapture=e=>{if(stick.pid===e.pointerId){stick.pid=null;axes[i]=axes[i+1]=0;stick.firstElementChild.style.transform=''}};
}
window.addEventListener('blur',()=>{if(phase==='fly')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='fly')pause()});
window.addEventListener('pageshow',e=>{if(e.persisted&&phase==='fly')pause()});
window.addEventListener('resize',()=>{if(phase!=='fly')render()});
select(clamp((parseInt(new URLSearchParams(location.search).get('day'),10)||memory.day+1)-1,0,13));
