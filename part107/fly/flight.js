'use strict';
const missions=[
 {name:'Venue opener',rule:'12',points:[[430,145],[1030,305]],pad:1400,
 ask:'A free promo for a venue. Who can supervise your flight before you’re certified?',
 options:['A certified pilot on a video call','A qualified pilot in command who can immediately take control'],ok:1,
 why:'The promo serves a business. Under Part 107, a qualified remote pilot in command must directly supervise you and be able to take direct control immediately.',
 task:'Your pilot is beside you. Frame both rings below 400 ft, then land on the right.'},
 {name:'Tower reveal',rule:'51',points:[[225,280],[700,515],[1280,300]],pad:1400,
 ask:'A 200 ft tower on flat ground. How high can you go within 400 ft horizontally under §107.51 alone?',
 options:['600 ft above ground','800 ft above ground'],ok:0,
 why:'The exception allows up to 400 ft above the structure within a 400 ft horizontal radius. Outside it, return to 400 ft or below.',
 task:'Climb inside the raised orange boundary. Descend before you leave it. Avoid the tower.'},
 {name:'Cloud cover',rule:'51',points:[[365,230],[780,110],[1190,225]],pad:1400,
 ask:'A continuous cloud deck starts at 800 ft above ground. What’s your max height here?',
 options:['400 ft','300 ft'],ok:1,
 why:'Leave at least 500 ft below clouds. Also keep 2,000 ft horizontally from clouds at flight level and at least 3 statute miles flight visibility. This exercise assumes those conditions.',
 task:'Keep the drone below the orange line as you follow the three shots.'},
 {name:'Airport corridor',rule:'41',points:[[350,75],[760,145],[1210,80]],pad:1400,
 ask:'Class C airspace. The owner said yes. Can you launch now?',
 options:['Yes, if I stay low','Only with prior airspace authorization'],ok:1,
 why:'Property access does not authorize Class C flight. This simulation gives you a fictional authorization up to 200 ft for the whole course.',
 task:'Stay within the simulated 200 ft approval, even though the usual ceiling is higher.'},
 {name:'After dark',rule:'39',points:[[485,265],[940,135],[380,115]],pad:100,
 ask:'Night lighting and training are covered. No approval or eligible category for flight over this audience. How do you get the shot?',
 options:['Frame from the side and return','Cross directly over the audience'],ok:0,
 why:'Do not fly over these spectators. A venue ticket or lights alone cannot make this flight eligible. Night operations have separate requirements under §107.29.',
 task:'Stop short of the red zone. Turn back for shot 3 and land at the starting pad.'}
];
const el=id=>document.getElementById(id), key='otp-flight-game-1';
let data={stars:{},level:0,stops:{}},persistent=true;
try{Object.assign(data,JSON.parse(localStorage.getItem(key)||'{}'))}catch{persistent=false}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{persistent=false}}
let p,level,mission,scale,stage,checkpoint,mistakes,last=0,frame=0;
const keys=new Set(), touches=new Map();
function release(){keys.clear();touches.clear();document.querySelectorAll('[data-key]').forEach(b=>b.classList.remove('on'))}
function limitAt(x){return level===1&&Math.abs(x-750)<=400?600:[400,400,300,200,400][level]}
function hud(){
 el('alt').textContent=Math.round(p.y)+' FT';
 el('limit').textContent=limitAt(p.x)+' FT';
 el('shots').textContent=p.step+'/'+mission.points.length;
}
function cue(t){if(el('cue').textContent!==t)el('cue').textContent=t}
function action(t,a){return '<button class="primary" data-do="'+a+'">'+t+'</button>'}
function screen(mode,title,html){
 cancelAnimationFrame(frame);release();stage=mode;
 document.body.classList.toggle('play',stage==='fly');
 el('controls').hidden=stage!=='fly';
 el('pause').disabled=!['fly','pause'].includes(stage);
 el('pause').textContent=stage==='pause'?'Resume':'Pause';
 el('panel').innerHTML=html||title?'<div class="kicker">'+title+'</div>'+html:'';
 hud();draw(0);
}
function scores(){
 el('select').innerHTML=missions.map((m,n)=>'<option value="'+n+'">0'+(n+1)+' · '+m.name+(data.stars[n]?' ✓':'')+'</option>').join('');
 el('select').value=level;
 el('medals').textContent='★ '+Object.values(data.stars).reduce((a,b)=>a+b,0)+' / 15';
}
function loadMission(n){
 level=n;data.level=n;save();scores();mission=missions[n];scale=level===1?.76:1.02;
 p={x:100,y:0,v:0,u:0,step:0,hold:0};checkpoint={...p};mistakes=0;
 el('source').href='https://www.law.cornell.edu/cfr/text/14/107.'+mission.rule;
 if(data.stops[n]){
  const stop=data.stops[n];p={...stop.point};checkpoint={...p};mistakes=stop.mistakes;
  cue('Saved after shot '+p.step+' of '+mission.points.length);
  screen('saved','Welcome back','<p>'+mission.task+'</p>'+action('Resume flight','run')+' <button data-do="reset">Start over</button>');
  return;
 }
 cue('Preflight • Pick a plan before launch.');
 screen('brief','Mission 0'+(n+1)+' / 05','<h1>'+mission.ask+'</h1><div class="choices">'+mission.options.map((x,i)=>'<button data-do="pick'+i+'">'+x+'</button>').join('')+'</div><div id="feedback" role="status"></div>');
}
function run(){
 screen('fly','','');last=performance.now();frame=requestAnimationFrame(loop);
 el('cockpit').scrollIntoView({block:'nearest'});
 if(el('controls').getBoundingClientRect().bottom>innerHeight)el('controls').scrollIntoView({block:'end'});
}
function pause(){
 if(stage==='pause')return run();
 if(stage!=='fly')return;
 cue('Hover paused • Take your time.');
 screen('pause','Paused','<p>'+mission.task+'</p>'+action('Resume flight','resume')+' <button data-do="reset">Restart</button>');
}
function fail(why){
 mistakes++;if(data.stops[level]){data.stops[level].mistakes=mistakes;save()}cue('Flight frozen • '+why);
 screen('fail','Try that section again','<p>'+(why.startsWith('400')||why.startsWith('Above the 400')?'The standard ceiling here is 400 ft above ground. Release the climb button early to stop below the line.':why.startsWith('Off')||why.startsWith('Tower')?mission.task:mission.why)+'</p>'+action('Retry from checkpoint','retry')+' <button data-do="reset">Start over</button>');
}
function win(){
 delete data.stops[level];
 const earned=3-Math.min(mistakes,2);
 data.stars[level]=Math.max(earned,data.stars[level]||0);save();scores();
 cue('Landed • All shots captured.');
 screen('win','Mission complete • '+earned+' / 3 stars','<h1>'+mission.name+'</h1><p>'+mission.why+'</p><p>'+(mistakes?'Replay without a miss for three stars.':'Clean run. All three stars earned.')+(persistent?' Best score saved here.':' Storage unavailable.')+'</p>'+action(level<4?'Next mission →':'Back to study',level<4?'next':'study')+' <button data-do="reset">Replay</button>');
}
function pressed(k){return keys.has(k)||[...touches.values()].includes(k)}
function step(dt){
 const h=Number(pressed('right'))-Number(pressed('left')),v=Number(pressed('up'))-Number(pressed('down'));
 const damp=1-Math.exp(-dt*12);
 p.v+=(h*240-p.v)*damp;p.u+=(v*145-p.u)*damp;
 p.x=Math.min(1480,Math.max(20,p.x+p.v*dt));p.y=Math.max(0,p.y+p.u*dt);
 if(p.y>limitAt(p.x))return fail(['400 ft exceeded. Descend sooner.','Outside the allowed height envelope.','Too close to the cloud base.','Above the 200 ft authorization.','Above the 400 ft limit.'][level]);
 if(level===1&&Math.abs(p.x-750)<67&&p.y<213)return fail('Tower contact. Climb before crossing.');
 if(level===4&&p.x>=1140)return fail('Over the audience. Turn around earlier.');
 const target=mission.points[p.step],overPad=Math.abs(p.x-mission.pad)<88;
 if(p.y<=0){
  if(!target&&overPad)return win();
  if(Math.abs(p.x-100)>88||p.step>0)return fail('Off the pad. Stay airborne until the shots are complete.');
  p.u=0;
 }
 if(target){
  let dx=X(target[0])-X(p.x),dy=Y(target[1])-Y(p.y),inside=Math.hypot(dx,dy)<44;
  p.hold=inside?p.hold+dt:0;
  if(p.hold>=.6){
   p.step++;p.hold=0;checkpoint={...p,v:0,u:0};data.stops[level]={point:checkpoint,mistakes};save();
  }
  cue(inside?'Hold still to capture…':p.y<5?'Hold ↑ to lift off first.':'Shot '+(p.step+1)+' • '+target[1]+' ft  '+(Math.abs(dx)>30?(dx>0?'→ Right':'← Left'):'')+'  '+(Math.abs(dy)>26?(dy<0?'↑ Climb':'↓ Lower'):'')+'  • Release to hover');
 }else cue(overPad?'On pad • Hold ↓ to land.':(p.x>mission.pad?'← Fly left':'Fly right →')+' to LAND. Then descend.');
}
function loop(now){
 if(stage!=='fly')return;
 const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
 step(dt);hud();draw(now);
 if(stage==='fly')frame=requestAnimationFrame(loop);
}
el('panel').onclick=e=>{
 const a=e.target.closest('button')?.dataset.do;if(!a)return;
 if(a.startsWith('pick')){
  if(+a.slice(4)!==mission.ok){mistakes++;el('feedback').textContent=mission.why+' Try again.';return}
  cue('Hold ↑ to lift off. Release to hover.');
  screen('ready','Cleared for practice','<p>'+mission.why+'</p><p>'+mission.task+'</p><p>Use arrow keys, WASD or the touch controls. Hover in each numbered ring for a moment. Orange is the limit. Green marks the landing pad.</p>'+action('Fly now ↑','run'));
 }else if(a==='reset'){delete data.stops[level];loadMission(level)}
 else if(a==='retry'){p={...checkpoint};run()}
 else if(a==='run'||a==='resume')run();
 else if(a==='next')loadMission(level+1);
 else if(a==='study')location.href='../';
};
el('select').onchange=e=>loadMission(+e.target.value);
el('pause').onclick=pause;
const bindings={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
function light(){document.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('on',pressed(b.dataset.key)))}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.repeat)return pause();
 if(stage!=='fly'||e.target.tagName==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=bindings[e.key]||bindings[e.key.toLowerCase()];if(k){e.preventDefault();keys.add(k);light()}
});
window.addEventListener('keyup',e=>{keys.delete(bindings[e.key]||bindings[e.key.toLowerCase()]);light()});
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.key);light()};
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=e=>{touches.delete(e.pointerId);light()};
 b.oncontextmenu=e=>e.preventDefault();
}
window.addEventListener('blur',()=>{if(stage==='fly')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&stage==='fly')pause()});
loadMission(Math.min(4,Math.max(0,data.level||0)));
