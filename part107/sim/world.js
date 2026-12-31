'use strict';
// Original low-poly practice field. East, up and north are the three world axes.
function buildRenderer(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
 if(!gl)return null;
 const program=gl.createProgram();
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 pt,rgb;
 uniform vec3 eye,mist;
 uniform vec4 rot;
 uniform vec2 lens;
 varying vec3 shade;
 void main(){
  vec3 d=pt-eye;
  float f=dot(d.xz,rot.xy);
  float z=f*rot.z-d.y*rot.w;
  gl_Position=vec4((d.x*rot.y-d.z*rot.x)*lens.x,(d.y*rot.z+f*rot.w)*lens.y,1.0002*z-0.5,z);
  shade=mix(rgb,mist,smoothstep(180.,2350.,length(d))*.91);
 }`);
 shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 shade; void main(){gl_FragColor=vec4(shade,1.);}');
 gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const loc=k=>gl.getUniformLocation(program,k);
 const uniforms=['eye','mist','rot','lens'].map(loc);
 const attr=['pt','rgb'].map(k=>gl.getAttribLocation(program,k));
 const fixed=gl.createBuffer(),moving=gl.createBuffer();
 let verts=[],count=0,night,scale=1,seed=12;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const sin=Math.sin,cos=Math.cos,T=Math.PI*2;
 const colors=new Map();
 function col(c){
  if(!colors.has(c))colors.set(c,[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]);
  return colors.get(c);
 }
 function tri(a,b,c,color,k=1){
  const rgb=col(color),r=rgb[0]*k*scale,g=rgb[1]*k*scale,t=rgb[2]*k*scale;
  verts.push(...a,r,g,t,...b,r,g,t,...c,r,g,t);
 }
 function quad(a,b,c,d,k,s=1){tri(a,b,c,k,s);tri(a,c,d,k,s)}
 function box(x,y,z,w,h,l,c,turn=0){
  const sx=sin(turn),cz=cos(turn);
  const p=(a,b,v)=>[x+a*cz+v*sx,y+b,z+v*cz-a*sx];
  const [a,b,d,e]=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([u,v])=>p(u/2,0,v/2));
  const [A,B,D,E]=[a,b,d,e].map(([u,v,f])=>[u,v+h,f]);
  quad(a,b,B,A,c,.72);quad(b,d,D,B,c,.53);quad(d,e,E,D,c,.8);quad(e,a,A,E,c,.9);quad(A,B,D,E,c);quad(a,b,d,e,c,.4);
 }
 function disk(x,y,z,r,c,n=20){
  for(let j=0;j<n;j++)tri([x,y,z],[x+cos(j*T/n)*r,y,z+sin(j*T/n)*r],[x+cos((j+1)*T/n)*r,y,z+sin((j+1)*T/n)*r],c);
 }
 function cone(x,y,z,r,h,c,n=7){
  for(let j=0;j<n;j++)tri([x,y+h,z],[x+cos(j*T/n)*r,y,z+sin(j*T/n)*r],[x+cos((j+1)*T/n)*r,y,z+sin((j+1)*T/n)*r],c,.78+.18*sin(j*T/n));
 }
 function pad(x,z){
  disk(x,.24,z,23,0x1a2437);disk(x,.32,z,20,0x8dffda);disk(x,.41,z,17,0x15405a);
  for(const side of [-1,1])box(x+side*6,.45,z,3,.15,19,0xffffff);
  box(x,.46,z,12,.15,3,0xffffff);
 }
 function city(day,land,wall){
  verts=[];seed=511+day;night=[9,12,13].includes(day);scale=night?.39:1;
  const sand=[0xdd976d,0xc98b64,0x66a59b,0xdfb36d,0x699589,0x71959e,0xab876b][day%7];
  box(0,-4,250,5800,4,5800,sand);
  for(let j=0;j<68;j++){
   const a=T*j/68,r=1540+rand()*950;
   cone(cos(a)*r,0,250+sin(a)*r,390+rand()*420,110+rand()*215,0x916b80);
  }
  for(let j=0;j<165;j++){
   let x=rand()*2500-1250,z=rand()*2400-900;
   if(Math.abs(x)<450&&z<900&&z>-430)continue;
   const h=35+rand()**2*335,w=42+rand()*55;
   box(x,0,z,w,h,w,[0x64567a,0x425374,0x986480,0x535572][j%4]);
   box(x,h,z,w*.69,9,w*.69,0x283650);
   scale=1;
   for(let y=16;y<h-10;y+=24)box(x,y,z-w/2-.5,w*.8,4,1,night&&rand()>.4?0xf8a76f:0x344468);
   scale=night?.39:1;
  }
  // Observation tower and a river alongside the flight corridor.
  box(-327,0,245,20,300,20,0xddd2bf);box(-327,300,245,92,25,92,0x484264,.45);
  box(-327,325,245,77,9,77,0xfbce83,.45);box(-327,334,245,4,70,4,0xeee5dc);
  box(-395,.02,230,74,.04,1900,0x358899);
  for(let i=0;i<140;i++)box(-395+rand()*58,.09,rand()*1250-300,5+rand()*10,.1,1,0x7ccbc7);
  for(let s of [-1,1]){
   box(289*s,.06,250,58,.05,1800,0x4a4759);
   for(let i=-18;i<=52;i++)box(s*289,.12,i*20,1,.03,9,0xffd98c);
   for(let j=0;j<48;j++){
    let z=j*23-225,x=s*(229+rand()*21);
    box(x,0,z,2,12,2,0x563c42);cone(x,7,z,10,21,0x285959);cone(x,17,z,7,17,0x41816e);
   }
  }
  for(let x=-200;x<=200;x+=50)box(x,.03,330,.44,.05,1000,0xe0c9a0);
  for(let z=-150;z<850;z+=50)box(0,.03,z,405,.05,.44,0xe0c9a0);
  for(let j=0;j<32;j++){
   const x=(j%2?1:-1)*(335+rand()*50),z=j*32-120,h=15+rand()*38;
   box(x,0,z,40,h,45,0xa25c51);box(x,h,z,43,3,48,0xf5c389);
  }
  scale=1;pad(0,0);pad(land[0],land[2]);
  if(day===1||day===3||day===11){
   let z=day===1?390:240,h=day===1?150:140;
   for(let i=0;i<10;i++)box(150,i*h/10,z,12,h/10,12,i%2?0xff623d:0xffede1);
   box(150,h-16,z,28,12,28,0x283755);box(150,h-5,z,25,2,25,0xffb54d);
  }
  if(wall){
   for(let j=-5;j<23;j++){
    box(wall,0,j*33,2,13,2,0xff655d);box(wall,.21,j*33,3,.2,27,0xff4f56);
    if(night)for(let k=0;k<15;k++){
     let x=wall+16+rand()*74,z=j*33+rand()*32;
     box(x,0,z,2,5,2,[0xbd5186,0x66addb,0xf3a248][k%3]);box(x,5,z,2,2,2,0xffcb9e);
    }
   }
   if(night){
    box(190,0,270,42,54,145,0x171729);
    for(let j=0;j<11;j++)box(168,6,210+j*12,3,42,6,j%2?0xfe50a0:0x5bcdf6);
   }else{
    box(167,.3,290,62,.15,910,0x343954);
    for(let j=-5;j<32;j++)box(167,.5,25*j,2,.08,13,0xffffff);
   }
  }
  if(day===4)for(let j=-10;j<=10;j++)box(j*20,.3,210,13,.25,4,0xff9738);
  if(day===2)for(let j=-10;j<=10;j++)box(j*20,.3,465,13,.25,4,0xff9738);
  if(day===5||day===12)for(let j=0;j<56;j++)box(rand()*1800-900,day===5?700:650,rand()*1500-450,360,40+rand()*60,305,0x9fadb9);
  count=verts.length/6;gl.bindBuffer(gl.ARRAY_BUFFER,fixed);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  canvas.style.background=night?'linear-gradient(#090e2b,#533969 35%,#ce6684 55%)':day===5?'linear-gradient(#53769a,#bcc5c7 45%)':'linear-gradient(#426699,#ff9887 33%,#ffdb9e 55%)';
 }
 function batch(buf,n){
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);attr.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,i*12)});
  gl.drawArrays(gl.TRIANGLES,0,n);
 }
 function render(p,target,fpv,time,land,tilt,zoom){
  const dpi=Math.min(1.75,devicePixelRatio),w=Math.round(canvas.clientWidth*dpi),h=Math.round(canvas.clientHeight*dpi);
  if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const a=p.a,c=cos(a),s=sin(a),back=fpv?0:26;
  const dh=target[1]-p.y,distance=Math.hypot(target[0]-p.x,target[2]-p.z);
  const aim=Math.max(-.58,Math.min(.78,Math.atan2(-dh,Math.max(85,distance))));
  const pitch=fpv?-tilt*Math.PI/180:aim+.10;
  const lift=fpv?0:Math.max(1.5-p.y,Math.min(37,Math.tan(pitch+.16)*back));
  gl.uniform3f(uniforms[0],p.x-s*back,p.y+lift,p.z-c*back);
  gl.uniform3fv(uniforms[1],col(night?0xa35272:0xf8b69a));
  gl.uniform4f(uniforms[2],s,c,cos(pitch),sin(pitch));
  const lens=fpv?Math.sqrt(1+(w/h)**2)/Math.tan((zoom===1?84:35)*Math.PI/360):1.37;
  gl.uniform2f(uniforms[3],lens*h/w,lens);batch(fixed,count);verts=[];
  const [x,y,z]=target;
  const sunX=p.x+520,sunZ=p.z+1300,sunY=night?358:268;
  for(let j=0;j<36;j++){
   const pt=k=>[sunX+Math.cos(k*T/36)*65,sunY+Math.sin(k*T/36)*65,sunZ];
   tri([sunX,sunY,sunZ],pt(j),pt(j+1),night?0xd6e5ff:0xfff0ac,1.35);
  }
  if(!land){
   const ring=(t,r)=>[x+cos(t)*r*c,y+sin(t)*r,z-cos(t)*r*s];
   for(let j=0;j<56;j++){
    let t=T*j/56,v=T*(j+1)/56;
    quad(ring(t,20),ring(t,17),ring(v,17),ring(v,20),j%7===0?0xffffff:0x23ffbd);
    quad(ring(t,21),ring(t,20),ring(v,20),ring(v,21),0x103c4e);
   }
   for(let i=2;i<y-20;i+=10)box(x,i,z,1,5,1,0x92ffe3);
   disk(x,.24,z,6,0x2ffacb);
  }
  disk(p.x,.76,p.z,4,0x493d50);
  if(!fpv){
   const part=(i,k,j,w,h,l,color,angle=0)=>box(p.x+i*c+j*s,p.y+k-i*Math.sin(p.roll)+j*Math.sin(p.pitch),p.z+j*c-i*s,w,h,l,color,a+angle);
   part(0,-.6,0,4.2,1.4,5,0xd4e1ec);part(0,.72,0,3.5,.45,4.5,0xffffff);
   part(0,-.33,-2.6,2.8,.54,.25,0x152338);part(0,-.24,-2.77,1.9,.19,.15,0x48ffc2);
   for(let i of [-1,1])for(let j of [-1,1]){
    part(i*2.8,0,j*1.65,4.8,.42,.65,0x435574,-i*j*.48);
    part(i*4.8,.05,j*2.65,1.05,.85,1.05,0x25334d);
    part(i*4.8,-.1,j*2.65,.93,.3,1.12,j===1?0xff4635:0x3effcc);
    part(i*4.8,1,j*2.65,5.2,.1,.38,0x1d2739,time*.03*i*j);
   }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,moving);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);batch(moving,verts.length/6);
 }
 return {city,render};
}
