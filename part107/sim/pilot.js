'use strict';
const $=id=>document.getElementById(id),storeKey='otp-3d-v1',world=buildRenderer($('view'));
let memory={day:0,saves:{},best:{}},canSave=true;
try{Object.assign(memory,JSON.parse(localStorage.getItem(storeKey)||'{}'))}catch{canSave=false}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(memory))}catch{canSave=false}}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),keys=new Set(),axes=[0,0,0,0];
let day,m,path,land,wall,p,phase,fpv=false,miss,frame,last,hold=0,checkpoint;
const sin=Math.sin,cos=Math.cos,hyp=Math.hypot;
const btn=(t,a,c='')=>'<button data-action="'+a+'" class="'+c+'">'+t+'</button>';
const controls='<p><b>Left stick</b> • up and down change height. Left and right turn your nose. Keyboard W/S and A/D.</p><p><b>Right stick</b> • move forward, back and sideways relative to your nose. Keyboard arrow keys.</p><p>Release to brake. Match the target height, then move closer. Hover inside each green ring until it fills. The radar dot shows the goal relative to your nose. Use Face target (F) to straighten up or Cockpit (C) for first person. Escape pauses.</p>';
function resetInput(){
 keys.clear();axes.fill(0);
 for(const id of ['left','right']){$(id).firstElementChild.style.transform='';$(id).pid=null}
}
function ceiling(){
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
 world.render(p,g,fpv,t,p.step>=path.length);radar(side,front,dist);
 $('height').textContent=Math.round(p.y)+' ft';$('limit').textContent=ceiling()+' ft';
 $('gate').textContent=p.step===path.length?'LAND':(p.step+1)+' / '+path.length;
 const hint=phase==='fly'?(hold>0?'Hold steady • '+Math.min(100,Math.round(hold*125))+'%':
  p.step===path.length&&dist<18?'Over pad • Descend to land':
  (Math.abs(dy)<12?'Level':dy>0?'↑ '+Math.ceil(dy)+' ft':'↓ '+Math.ceil(-dy)+' ft')+' • '+(dist<15?'Hold position':front<-12?'Behind you • Face target':Math.abs(side)>14?(side>0?'Right ':'Left ')+Math.round(Math.abs(side))+' ft':'Ahead')+' • '+Math.round(dist)+' ft away')
 :phase==='win'?'Flight complete':phase==='fail'?'Flight stopped':phase==='pause'?'Paused':m[1];
 if($('hint').textContent!==hint)$('hint').textContent=hint;
}
function screen(next,markup=''){
 cancelAnimationFrame(frame);resetInput();phase=next;
 document.body.classList.toggle('air',next==='fly');$('sticks').hidden=next!=='fly';
 $('pause').disabled=!['fly','pause'].includes(next);$('pause').textContent=next==='pause'?'Resume':'Pause';
 $('panel').innerHTML='<div class="k">DAY '+String(day+1).padStart(2,'0')+' / '+m[0]+'</div>'+markup;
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
 day=n;memory.day=n;m=missions[n];path=m[6];wall=({8:100,9:100,13:100})[n]||0;
 land=[7,9,13].includes(n)?[0,0,0]:[path.at(-1)[0],0,path.at(-1)[2]+65];
 if(restart)delete memory.saves[n];save();
 $('day').innerHTML=missions.map((item,j)=>'<option value="'+j+'">'+String(j+1).padStart(2,'0')+' · '+item[0]+(memory.best[j]?' ★'+memory.best[j]:'')+'</option>').join('');$('day').value=n;
 $('back').href='../?day='+(n+1);
 if(!world){$('panel').innerHTML='3D graphics are unavailable here. <a href="../fly/">Open the side-view missions</a>.';return}
 world.city(n,land,wall);fpv=false;$('cam').textContent='Cockpit';hold=0;
 const resume=memory.saves[n];
 checkpoint=resume?.checkpoint||{x:0,y:12,z:0,a:0,vx:0,vy:0,vz:0,turn:0,pitch:0,roll:0,step:0,answered:false};
 p={...checkpoint};miss=resume?.miss||0;
 history.replaceState(null,'','?day='+(n+1));
 if(resume)screen('saved','<h1>Resume at '+(p.step<path.length?'ring '+(p.step+1):'landing')+'?</h1><p>'+m[5]+'</p>'+btn('Resume','run','primary')+btn('Start over','reset'));
 else question(false);
}
function fly(){
 if(p.step===2&&!p.answered)return question(true);
 hold=0;screen('fly');last=performance.now();frame=requestAnimationFrame(loop);
}
function pause(){
 if(phase==='pause')return fly();
 if(phase==='fly')screen('pause','<h1>Paused</h1>'+btn('Resume flight','run','primary')+btn('Restart','reset')+controls);
}
function fail(why){
 miss++;if(memory.saves[day]){memory.saves[day].miss=miss;save()}
 screen('fail','<h1>'+why+'</h1><p>'+(why.startsWith('Ground')?'At landing, align with the center of H before descending. Keep at least 3 ft above the ground until all rings are complete.':m[5])+'</p>'+btn('Retry from checkpoint','retry','primary')+btn('Restart','reset'));
}
function win(){
 const stars=Math.max(1,3-miss);memory.best[day]=Math.max(stars,memory.best[day]||0);delete memory.saves[day];save();
 $('day').selectedOptions[0].textContent=String(day+1).padStart(2,'0')+' · '+m[0]+' ★'+memory.best[day];
 screen('win','<h1>'+('★'.repeat(stars))+' • Landed</h1><p>'+m[12]+'</p><p>'+Object.keys(memory.best).length+' of 14 flights complete.'+(canSave?' Best score saved in this browser.':' Storage unavailable.')+'</p>'+btn('Back to lesson','study','primary')+btn('Replay','reset')+(day<13?btn('Next flight','next'):''));
}
function advance(dt){
 const input=(idx,pos,neg)=>clamp(axes[idx]+Number(keys.has(pos))-Number(keys.has(neg)),-1,1);
 const yaw=input(0,'d','a'),up=input(1,'w','s'),across=input(2,'arrowright','arrowleft'),ahead=input(3,'arrowup','arrowdown');
 const blend=1-Math.exp(-8*dt);
 p.turn+=(yaw*1.5-p.turn)*blend;p.a+=p.turn*dt;
 const len=Math.max(1,hyp(across,ahead)),s=sin(p.a),c=cos(p.a);
 const wind=[6,7,13].includes(day),moving=hyp(across,ahead)>0;
 let vx=(c*across+s*ahead)*53/len,vz=(c*ahead-s*across)*53/len;
 if(wind&&moving){if(day===6)vx+=11;else vz+=12}
 p.vx+=(vx-p.vx)*blend;p.vz+=(vz-p.vz)*blend;p.vy+=(up*48-p.vy)*blend;
 p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.pitch+=(-ahead*.16-p.pitch)*blend;p.roll+=(across*.16-p.roll)*blend;
 if(p.y>ceiling())return fail('Above the '+ceiling()+' ft limit. Brake sooner.');
 if(wall&&p.x>=wall)return fail(day===8?'You entered the approach corridor.':'You crossed the audience line.');
 if(day===2&&p.z>=465)return fail('Class C starts at the surface here.');
 if([1,3,11].includes(day)&&hyp(p.x-150,p.z-(day===1?390:240))<22&&p.y<(day===1?154:144))return fail('Too close to the structure.');
 if(Math.abs(p.x)>200||p.z< -80||p.z>800)return fail('Outside the practice field. Stay near the route.');
 if(p.y<=2){
  if(p.step===path.length&&hyp(p.x-land[0],p.z-land[2])<18)return win();
  return fail('Ground contact. Collect the rings before landing on H.');
 }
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
 if(a.startsWith('pick')){
  const mid=phase==='decision',ok=mid?m[11]:m[4],why=mid?m[12]:m[5];
  if(+a.slice(-1)!==ok){miss++;$('feedback').textContent=why+' Choose again.';if(mid)snapshot();return}
  if(mid)p.answered=true;snapshot();
  screen('ready','<h1>'+(mid?'Route updated':'Ready to fly')+'</h1><p>'+why+'</p>'+btn(mid?'Continue flight':'Launch at 12 ft','run','primary')+(mid?'':'<p>Hover in each mint ring, then descend onto H. Left stick turns and climbs. Right stick moves. Use WASD and arrows on a keyboard.</p><details><summary>Full controls</summary>'+controls+'</details>'));
 }else if(a==='run')fly();else if(a==='reset')select(day,true);
 else if(a==='retry'){p={...checkpoint};fly()}
 else if(a==='study')location.href=$('back').href;
 else if(a==='next')select(day+1);
};
$('day').onchange=e=>{e.target.blur();select(+e.target.value)};
$('pause').onclick=pause;$('help').onclick=pause;
$('cam').onclick=()=>{fpv=!fpv;$('cam').textContent=fpv?'Chase':'Cockpit'};
$('face').onclick=()=>{const g=path[p.step]||land;p.a=Math.atan2(g[0]-p.x,g[2]-p.z);p.turn=0};
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(k==='escape'&&!e.repeat)return pause();
 if(phase!=='fly'||e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return;
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k)}
 if(!e.repeat&&k==='f')$('face').click();
 if(!e.repeat&&k==='c')$('cam').click();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
for(const [id,i] of [['left',0],['right',2]]){
 const stick=$(id);
 function move(e){
  if(stick.pid!==e.pointerId)return;
  const r=stick.getBoundingClientRect(),range=r.width*.33,x=(e.clientX-r.x-r.width/2)/range,y=(e.clientY-r.y-r.height/2)/range,n=Math.max(1,hyp(x,y));
  axes[i]=Math.abs(x/n)<.12?0:x/n;axes[i+1]=Math.abs(y/n)<.12?0:-y/n;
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
