'use strict';
const ctx=document.querySelector('canvas').getContext('2d');
const X=x=>40+x*.68, Y=h=>540-h*scale;
const orange='#ffb259',green='#86ffdc',ink='#0b1627',cream='#fff6df';
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
function path(points,c,w=3,dash=[]){
 ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=c;ctx.lineWidth=w;
 points.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);
}
function label(t,x,y,c=cream,s=25){
 ctx.font='bold '+s+'px mono,monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 const w=ctx.measureText(t).width+22;
 x=Math.max(w/2+3,Math.min(1097-w/2,x));
 rect(x-w/2,y-s*.73,w,s*1.46,'#0a1528ec');ctx.fillStyle=c;ctx.fillText(t,x,y);
}
function craft(x,y,v,time){
 ctx.save();ctx.translate(x,y);ctx.rotate(v*.00077);
 path([[-50,-4],[-22,4],[22,4],[50,-4]],ink,11);
 path([[-50,-6],[-22,2],[22,2],[50,-6]],'#c2d4db',5);
 for(let i of [-1,1]){
  rect(47*i-7,-14,14,15,ink);rect(47*i-6,-5,12,5,i===1?green:'#ff7460');
  ctx.fillStyle='#eefbff9c';ctx.beginPath();ctx.ellipse(i*47,-16,22+7*Math.sin(time*.05),3,0,0,7);ctx.fill();
 }
 rect(-26,-13,52,26,ink);rect(-24,-12,48,14,cream);rect(-18,-16,36,5,'#bed3ed');
 rect(-16,3,32,15,'#526a87');circle(0,12,11,ink);circle(0,12,6,'#507298');circle(2,10,3,green);ctx.restore();
}
function draw(time){
 const night=level===4,cloud=level===2;
 const g=ctx.createLinearGradient(0,0,0,550);
 const colors=[['#172954','#a65c76','#ffc171'],['#122f58','#407eab','#ffd593'],['#21324b','#647b97','#bdd1cc'],['#212a52','#835393','#ff926c'],['#090f29','#1e3060','#895599']][level];
 colors.forEach((v,j)=>g.addColorStop(j*.5,v));rect(0,0,1100,600,g);
 for(let j=0;j<76;j++)circle(j*113%1100,j*j*19%346,j%3*.68,'#fff9e28c');
 if(!cloud){
  circle(860,night?94:241,night?44:83,'#ffe1a322');circle(860,night?94:241,night?32:68,night?'#ffeeda':'#ffdd97');
 }else{
  for(let j=0;j<21;j++)circle(j*56,-6,49+j*29%31,'#9dadc3');
  label('CLOUD BASE 800 FT',550,37);
 }
 for(let layer=0;layer<2;layer++){
  const step=layer?49:35;
  for(let j=0;j<35;j++){
   const x=j*step-(p.x*.02*(layer+1))%step,h=36+(j*47+level*17)%90+layer*7;
   rect(x,540-h,step-2,h,layer?'#1a263f':'#38405a');
   if(layer)for(let k=0;k<h-19;k+=15)for(let a=0;a<3;a++)rect(x+6+a*13,550-h+k,7,6,(j+k+a)%4===0?'#ffbd72aa':'#657aa04d');
  }
 }
 if(level!==1){
  rect(963,337,12,158,'#22283b');rect(934,328,70,16,'#22283b');rect(940,324,58,6,'#ffd483');
  rect(967,282,4,47,ink);circle(969,281,4,'#ff7f65');
 }
 rect(0,540,1100,60,ink);rect(0,540,1100,4,'#6b8397');
 const cap=limitAt(p.x),low=Y(level===1?400:cap);
 if(level===1){
  const left=X(350),right=X(1150),top=Y(600),base=Y(200);
  rect(0,0,left,low,'#ef553823');rect(left,0,right-left,top,'#ef553823');rect(right,0,1100-right,low,'#ef553823');
  path([[0,low],[left,low],[left,top],[right,top],[right,low],[1100,low]],orange,5,[16,8]);
  label('600 FT',550,top-25,orange);label('400',90,low-25,orange);label('400',1000,low-25,orange);
  for(let dx of [-30,30])path([[550+dx,base],[550+dx*1.6,540]],ink,10);
  rect(504,base,92,540-base,'#ff6a5366');
  for(let j=0;j<3;j++){
   let y=base+42+j*35;
   path([[510,y],[590,y+34],[590,y],[510,y+34],[510,y]],'#fcb77c',4);
  }
  rect(504,base,92,43,orange);label('200 FT',550,base+24,orange,27);
 }else{
  rect(0,0,1100,low,'#ff6b5024');path([[0,low],[1100,low]],orange,5,[16,8]);
  label(cap+' FT LIMIT',145,low-28,orange);
 }
 if(night){
  const x=X(1140);rect(x,0,1100-x,540,'#fa45643c');path([[x,0],[x,540]],'#ff8690',6,[12,6]);
  for(let j=0;j<23;j++){let a=x+10+j*12,y=481+(j*23)%43;circle(a,y,9,ink);rect(a-9,y+7,18,540-y,ink)}
  label('CROWD',974,447,'#ff9aaa');
 }
 for(let x of new Set([100,mission.pad])){
  rect(X(x)-61,534,122,9,green);label(x===mission.pad?'LAND':'HOME',X(x),572,green,30);
 }
 const goal=mission.points[p.step];
 mission.points.forEach(([x,y],j)=>{
  const active=p.step===j,done=j<p.step;
  let a=X(x),b=Y(y);
  ctx.save();ctx.globalAlpha=active?1:done?.55:.4;
  circle(a,b,42,ink+'88');ctx.strokeStyle=active?green:cream;ctx.lineWidth=5;ctx.beginPath();ctx.arc(a,b,42,0,7);ctx.stroke();
  if(active&&p.hold>0){ctx.strokeStyle=orange;ctx.lineWidth=10;ctx.beginPath();ctx.arc(a,b,47,-Math.PI/2,Math.PI*2*p.hold/.6-Math.PI/2);ctx.stroke()}
  label(done?'✓':String(j+1),a,b,active?green:cream,34);ctx.restore();
 });
 const x=X(p.x),y=Y(p.y);
 if(goal)path([[x,y],[X(goal[0]),Y(goal[1])]],'#afffe08c',3,[6,13]);
 else path([[x,y],[X(mission.pad),531]],green,3,[6,13]);
 rect(x-26,536,52,4,orange);
 craft(x,Math.min(518,y),p.v,time);
}
