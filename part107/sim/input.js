'use strict';
// Standard browser gamepads and the dedicated six-channel RC 2 reader.
function inputDeck(){
 const el=id=>document.getElementById(id);
 const dialog=el('setup'),status=el('padStatus'),devices=el('devices');
 let selected=null,profile=null,profileKey='',mapping=null,neutral=false,prev=[],raf=0;
 const labels=['Left stick → right','Left stick ↑ up','Right stick → right','Right stick ↑ up'];
 let lensLatch=false;
 const usb=rc2Input(g=>{setProfile(g);detect()},()=>{
  if(selected===-2){selected=null;neutral=false;mapping=null;if(phase==='fly')pause()}
  if(dialog.open)detect();
 });
 const list=()=>{
  const data=usb(),entries=data?[data]:[];
  try{entries.push(...Array.from(navigator.getGamepads?.()||[]).filter(g=>g&&g.connected&&g.axes.length>=4))}catch{}
  return entries;
 };
 const pad=()=>list().find(g=>g.index===selected);
 function persist(){
  try{localStorage.setItem('flight-pad:'+profileKey,JSON.stringify(profile))}catch{}
 }
 function setProfile(g){
  selected=g.index;profileKey=g.id+'-'+g.axes.length;
  profile={axes:[0,1,2,3],sign:[1,-1,1,-1],center:Array(g.axes.length).fill(0),dead:.08,expo:.38};
  try{Object.assign(profile,JSON.parse(localStorage.getItem('flight-pad:'+profileKey)||'{}'))}catch{}
  neutral=false;mapping=null;prev=[];
  el('dead').value=profile.dead*100;el('expo').value=profile.expo*100;
 }
 function detect(){
  const pads=list();
  if(!pad()&&pads.length)setProfile(pads[0]);
  devices.replaceChildren(...pads.map(g=>new Option(g.id,g.index,false,g.index===selected)));
  devices.hidden=!pads.length;el('calibrate').disabled=!pads.length;
  el('dials').hidden=selected!==-2||!usb();
  if(!pads.length){status.textContent='Waiting for RC 2 or gamepad input.';return}
  status.textContent='Input found. Check the bars below. Reassign the sticks if they move in the wrong direction.';
 }
 function raw(g,i){return (g.axes[profile.axes[i]]-profile.center[profile.axes[i]])*profile.sign[i]||0}
 function sticks(g){
  return labels.map((_,i)=>{
   const v=raw(g,i),x=Math.min(1,Math.max(0,(Math.abs(v)-profile.dead)/(1-profile.dead)));
   return Math.sign(v)*x*(1-profile.expo+profile.expo*x*x);
  });
 }
 function calibrate(g){
  let change=g.axes.map((v,i)=>v-mapping.center[i]);
  if(mapping.wait){
   if(change.every(v=>Math.abs(v)<.18)){
    mapping.wait=false;
    if(mapping.axes.length===4){
     Object.assign(profile,{axes:mapping.axes,sign:mapping.sign,center:mapping.center});persist();
     mapping=null;status.textContent='Mapped. Check all four bars before flying.';return;
    }
   }else{status.textContent='Let both sticks return to center.';return}
  }
  status.textContent='Move only this axis • '+labels[mapping.axes.length];
  const axis=change.findIndex((v,i)=>Math.abs(v)>.65&&!mapping.axes.includes(i));
  if(axis>=0){mapping.axes.push(axis);mapping.sign.push(Math.sign(change[axis]));mapping.wait=true}
 }
 function monitor(){
  const g=pad();if(!g&&list().length)detect();
  if(g&&mapping)calibrate(g);
  if(g?.index===-2)el('dials').querySelectorAll('output').forEach((o,i)=>o.textContent=Math.round(g.axes[i+4]*100)+'%');
  const a=g?sticks(g):[0,0,0,0];
  a.forEach((x,i)=>{el('meter'+i).value=x;el('pct'+i).textContent=Math.round(100*x)+'%'});
  el('deadVal').textContent=el('dead').value+'%';el('expoVal').textContent=el('expo').value+'%';
  raf=requestAnimationFrame(monitor);
 }
 el('padButton').onclick=()=>{if(phase==='fly')pause();dialog.showModal();detect();monitor()};
 dialog.onclose=()=>{cancelAnimationFrame(raf);neutral=false;mapping=null};
 devices.onchange=()=>{const g=list().find(g=>g.index===+devices.value);if(g)setProfile(g);detect()};
 el('calibrate').onclick=()=>{
  const g=pad();if(!g)return;
  mapping={center:Array.from(g.axes),axes:[],sign:[],wait:false};
 };
 for(const k of ['dead','expo'])el(k).oninput=()=>{
  if(profile){profile[k]=Number(el(k).value)/100;persist()}
 };
 window.addEventListener('gamepadconnected',()=>{if(dialog.open)detect()});
 window.addEventListener('gamepaddisconnected',e=>{
  if(e.gamepad.index===selected){selected=null;neutral=false;if(phase==='fly')pause()}
  if(dialog.open)detect();
 });
 function read(){
  const g=pad();
  if(!g){
   if(selected!==null){selected=null;neutral=false;if(phase==='fly')pause()}
   return null;
  }
  const a=sticks(g);
  if(!neutral){
   neutral=a.every(v=>Math.abs(v)<.03)&&g.buttons.every(b=>!b.pressed)&&(g.index!==-2||g.axes.slice(4).every(x=>Math.abs(x)<.12));
   if(!neutral)return {a:[0,0,0,0],tilt:0,waiting:true};
  }
  if(g.index===-2){
   const [wheel,lens]=g.axes.slice(4);
   if(Math.abs(lens)<.22)lensLatch=false;
   if(!lensLatch&&Math.abs(lens)>.6){if((lens>0)!==(zoom===3))toggleLens();lensLatch=true}
   return {a,tilt:Math.abs(wheel)>.06?wheel:0,brake:false};
  }
  const b=g.buttons.map(x=>x.pressed),edge=i=>b[i]&&!prev[i];
  if(edge(0))pressBrake();
  if(prev[0]&&!b[0])releaseBrake();
  if(edge(1))toggleLens();
  if(edge(2))centerCamera();
  if(edge(3))setMode((mode+1)%3);
  if(edge(9))pause();
  prev=b;
  return {a,tilt:Number(!!b[5])-Number(!!b[4]),brake:!!b[0]};
 }
 return {read,disarm:()=>{neutral=false;prev=[]}};
}
