'use strict';
let run=null,spare,projection,fromLink=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const body=document.body,stage=$('stage'),view=$('view'),photo=$('photo');
let scene='cover',selected=0,mode='live',muted=true,started=false,frozen=false,directed=true,gyro=false,opening=false;
let yaw=0,pitch=0,fov=78,serial=0,mesh,frames=0,level,master,audioCtx,filter,studioGain,ambGain,gyroBase;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rad=Math.PI/180,pointers=new Map(),dim=()=>innerHeight<=530?[44,68]:[61,112];
function video(src){
 const v=document.createElement('video');v.playsInline=true;v.preload='auto';v.loop=true;v.muted=true;
 // Use the decoded picture's timestamp rather than the often-ahead audio clock.
 if(v.requestVideoFrameCallback){
   const step=(_,info)=>{v.presented=info.mediaTime;v.requestVideoFrameCallback(step)};
   v.requestVideoFrameCallback(step);
 }
 if(src)v.src=media(src);return v
}
const room=video(''),studio=new Audio();
room.preload='none';room.src=media(clips[0].file);
if(clips[0].audio)studio.src=media(clips[0].audio);studio.loop=true;studio.preload='metadata';
const start=el=>el.play().catch(e=>{if(e.name!=='AbortError')notice('Tap to resume playback')});
function startAmbience(){if(!started&&!reduce&&!document.hidden)room.play().catch(()=>{})}
function notice(text){$('status').textContent=text;clearTimeout(notice.timer);notice.timer=setTimeout(()=>$('status').textContent='',3000)}
function gainAt(a,val,time=.035){a.cancelScheduledValues(audioCtx.currentTime);a.setTargetAtTime(val,audioCtx.currentTime,time)}
function setup(silent=false){
 if(started){audioCtx?.resume();return}
 started=true;muted=silent;
 audioCtx=new AudioContext();if(!silent)audioCtx.resume();master=audioCtx.createGain();level=audioCtx.createAnalyser();level.fftSize=512;
 master.connect(audioCtx.destination);level.connect(master);
 filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;filter.connect(level);
 function add(el,out){let g=audioCtx.createGain();g.gain.value=0;audioCtx.createMediaElementSource(el).connect(g);g.connect(out);el.muted=false;return g}
 studioGain=add(studio,level);ambGain=add(room,filter);
 function makeDeck(){const el=video('');const gain=add(el,filter);el.onended=()=>{if(el===projection.el&&run&&scene==='play')jump(1)};return {el,gain}}
 projection=makeDeck();spare=makeDeck();
 bindDeck();
 mix()
}
function mix(){
 if(!started)return;
 const active=scene==='play'&&!frozen&&!opening&&!document.hidden;
 const amb=scene!=='play'&&!document.hidden&&$('finish').hidden&&!fromLink;
 gainAt(master.gain,muted?0:.89,.012);
 gainAt(filter.frequency,amb?390:19500,amb?.14:.056);
 if(amb&&room.paused)start(room);else if(!amb)room.pause();
 gainAt(ambGain.gain,amb?.48:0);
 const track=clips[selected];
 if(active&&track.el.paused)start(track.el);else if(!active)track.el.pause();
 gainAt(track.gain.gain,active&&mode==='live'?1:0,.008);
 if(active&&mode==='studio'){
   if(track.title&&studio.paused)studio.currentTime=track.el.currentTime;
   if(studio.paused)start(studio)
 }else studio.pause();
 gainAt(studioGain.gain,active&&mode==='studio'?.56:0,.008);
 $('modes').hidden=!track.audio;
 $('director').hidden=!!track.flat;
 $('gyro').style.display=track.flat?'none':'';
 body.classList.toggle('audible',!muted);body.classList.toggle('studio',mode==='studio');
 $('sound').textContent=muted?'SOUND OFF':'SOUND ON';$('audio').textContent=muted?'UNMUTE':'MUTE';
 $('pause').textContent=frozen?'PLAY':'FREEZE';
 for(let key of ['live','studio'])$(key).setAttribute('aria-pressed',String(key===mode));
 $('title').textContent=mode==='live'?(track.caption||track.stamp||track.title||'TUNNEL AUDIO'):
   (track.title||'PREVIEW / '+track.preview);
 $('studio').title=track.title||'Artist preview, separate from the live recording';
}
function contact(key){
 if(!started||muted)return;
 const ac=audioCtx;
 const shapes={latch:[[0,.045,1750,.38],[.075,.07,660,.32]],page:[[0,.18,3100,.09],[.12,.09,1400,.09]],disc:[[0,.035,1300,.36],[.072,.27,380,.18],[.28,.025,2000,.2]],key:[[0,.03,1950,.27]]};
 for(let [sec,len,hz,vol] of shapes[key]){
 const t=ac.currentTime+sec,b=ac.createBuffer(1,Math.ceil(ac.sampleRate*len),ac.sampleRate),data=b.getChannelData(0);
 for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='bandpass';f.Q.value=key==='page'?.6:3;
 f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(hz*(key==='disc'?2:.6),t+len);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+(key==='page'?.028:.002));g.gain.exponentialRampToValueAtTime(.0001,t+len);
 s.connect(f).connect(g).connect(master);s.start(t)}
}
const gl=gpu(view,'attribute vec2 a; varying vec2 uv; void main(){uv=a;gl_Position=vec4(a,0.,1.);}',[
 'precision highp float; varying vec2 uv; uniform float aspect; uniform vec3 cam; uniform vec3 turn; uniform sampler2D frame;',
 'void main(){vec3 d=normalize(vec3(uv*vec2(aspect,1.)*tan(cam.z*.5),1.));',
 'd.yz=mat2(cos(cam.y),sin(cam.y),-sin(cam.y),cos(cam.y))*d.yz;',
 'd.xz=mat2(cos(cam.x),-sin(cam.x),sin(cam.x),cos(cam.x))*d.xz;',
 // Axis-angle rotation on the sphere, after the viewer's own pan and tilt.
 'float a=length(turn);vec3 k=turn/max(a,0.000001);',
 'd=d*cos(a)+cross(k,d)*sin(a)+k*dot(k,d)*(1.0-cos(a));',
 'gl_FragColor=texture2D(frame,vec2(fract(.5+atan(d.x,d.z)/6.2831853),clamp(.5-asin(clamp(d.y,-1.,1.))/3.14159265,.001,.999)));}'].join('\n'));
if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.attr('a',2,0,0);gl.tex()}
const flat=gl?null:view.getContext('2d');
let lastV,lastT=-1,lastIndex=-1,canFrame=typeof VideoFrame==='function';
function upload(v,track){
 const t=v.currentTime;
 if(lastV===v&&t===lastT&&v.paused)return;
 let frame=null,stamp=v.presented;
 // Keep correction and texture together even when the device drops frames.
 if(canFrame){
   try{
     frame=new VideoFrame(v);
     stamp=frame.timestamp/1e6;
   }catch{canFrame=false}
 }
 if(stamp==null||Math.abs(stamp-t)>.15)stamp=t;
 const i=clamp(Math.floor((stamp-track.start)*track.fps+.001),0,track.angles.length-1);
 try{
   if(lastV!==v||lastIndex!==i){
     try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,frame||v)}
     catch{canFrame=false;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v)}
     gl.u('turn',...track.angles[i]);lastIndex=i;lastV=v
   }
   lastT=t
 }finally{frame?.close()}
}
function draw(v){
 if(!v||v.readyState<2||v.seeking)return;
 const isWide=v===room?!!clips[0].flat:!!clips[selected].flat;
 view.hidden=isWide;$('wide').hidden=!isWide;
 if(isWide){
  const wide=$('wide');
  if(wide.width!==v.videoWidth||wide.height!==v.videoHeight){wide.width=v.videoWidth;wide.height=v.videoHeight}
  if(lastV!==v||lastT!==v.currentTime){wide.getContext('2d').drawImage(v,0,0);lastV=v;lastT=v.currentTime;lastIndex=-1}
  if(scene==='paper')stage.style.visibility='visible';return
 }
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 if(scene==='paper'&&stage.style.visibility==='visible'&&lastV===v&&lastIndex===0&&draw.size===w+':'+h)return;
 draw.size=w+':'+h;
 if(gl){
 gl.fit(w,h);
 upload(v,rotations[clips[v===room?0:selected].file]);
 gl.u('cam',yaw*rad,pitch*rad,fov*rad);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
 }else{
 view.width=w;view.height=h;const unit=180*h/fov,x=w/2-(yaw/180+1)*unit,y=h/2-(.5+pitch/180)*unit;
 flat.fillRect(0,0,w,h);for(let j=-2;j<=2;j++)flat.drawImage(v,x+2*unit*j,y,unit*2,unit)
 }
 if(scene==='paper')stage.style.visibility='visible';frames++
}
const wave=$('wave'),wc=wave.getContext('2d'),samples=new Uint8Array(512);let peaks=[];
function soundbar(){
 level.getByteTimeDomainData(samples);let peak=0;for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(128-samples[i])/128);
 const w=wave.clientWidth,h=wave.clientHeight;
 if(wave.width!==w||wave.height!==h){wave.width=w;wave.height=h}
 if(!frozen){peaks.push(peak);if(peaks.length>400)peaks.shift()}
 const src=mode==='live'?clips[selected].el:studio;
 $('time').textContent=Math.floor(src.currentTime).toString().padStart(2,'0').slice(-2)+' / '+(clips[selected].flat?'05':mode==='live'||clips[selected].title?'06':'15');
 const col=mode==='live'?world.accent:'#fff0d6';wc.clearRect(0,0,w,h);wc.fillStyle=col;
 for(let j=0;j<w/4;j++){let l=(peaks[peaks.length-1-j]||0)*h*.94+1;wc.fillRect(w-2-j*4,(h-l)/2,2,l)}
 $('deck').style.borderColor=col;$('deck').style.boxShadow=mode==='studio'?'inset 0 4px 24px rgba(232,38,17,'+(.1+peak*.55)+')':'none'
}
function target(){
 const c=clips[selected];
 const u=(run||c.opener)&&directed&&!opening?Math.min(1,c.el.currentTime/6):0;
 const drift=reduce?0:u*u*(3-2*u);
 const [dx,dy,dz]=c.move||(run?run.list[run.i].move:[0,0,0]);
 return [c.yaw+dx*drift,c.pitch+(innerWidth<innerHeight?5:0)+dy*drift,(innerWidth>innerHeight?69:c.opener?102:92)+dz*drift]
}
function camera(auto){directed=auto;$('director').textContent=auto?'STEADY':'RECENTER';$('director').setAttribute('aria-pressed',String(auto))}
function render(now){
 if(!document.hidden){
 if(scene==='cover'||scene==='open'){
 yaw=clips[0].yaw;pitch=clips[0].pitch;fov=74;draw(room)
 mesh?.(now)
 }else{
 const v=clips[selected].el;
 if(directed&&scene==='play'&&!opening&&!frozen){
 const [x,y,z]=target(v.currentTime),k=reduce?1:.105;
 yaw+=(((x-yaw)%360+540)%360-180)*k;pitch+=(y-pitch)*k;fov+=(z-fov)*k
 }
 draw(v);if(scene==='play')soundbar()
 }
 }
 requestAnimationFrame(render)
}
function layout(){
 draw.size=null;
 stage.removeAttribute('style');const paper=scene==='paper';
 view.tabIndex=scene==='play'?0:-1;if(paper&&directed)[yaw,pitch,fov]=target(0);
 if(paper){
 const [t,b]=dim(),ratio=clips[selected].flat?16/9:innerWidth/(innerHeight-t-b),p=photo.parentElement,vertical=ratio<1;
 let h=Math.min(innerHeight*.48,(innerWidth*.83)/ratio),w=h*ratio;
 if(vertical&&w<innerWidth*.48){h=Math.min(innerHeight*.56,innerWidth*.67/ratio);w=h*ratio}
 p.style.width=Math.max(w+32,Math.min(306,innerWidth*.94))+'px';p.style.padding='0 12px';
 photo.style.width=w+'px';photo.style.height=h+'px';photo.style.margin='auto';
 let r=photo.getBoundingClientRect();
 Object.assign(stage.style,{inset:'auto',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',zIndex:'4',maskImage:'none',filter:'contrast(1.09) saturate(.8)',visibility:clips[selected].el.readyState>=2?'visible':'hidden'})
 }
}
function setScene(s,reason){
 if(run)stopCut();
 if(scene==='play'&&reason!=='link'&&location.hash.startsWith('#view='))syncArtistAddress()
 fromLink=false;
 scene=body.dataset.scene=s;opening=false;serial++;pointers.clear();tiltX=tiltY=0;flipCase=false;
 $('touchcase').setAttribute('aria-label',s==='open'?'Pull booklet':'Open the case');$('prev').textContent=s==='open'?'← COVER':'← CASE';
 $('skip').textContent=s==='paper'?'PLAY 360° ↗':'SKIP TO 360° ↗';
 if(s!=='play')disableGyro();layout();mix()
}
function enter(){setup();contact('latch');setScene('open');markWorld()}
function cover(){if(scene==='cover'&&!started)return;contact('latch');setScene('cover');markWorld()}
function choose(i){
 if(opening){serial++;opening=false}
 const changed=i!==selected;
 selected=i;const c=clips[i];frozen=false;
 if(changed){
   mode='live';setAudio(c);peaks=[];mix()
 }
 camera(true);[yaw,pitch,fov]=target(0);if(c.el.dataset.file!==c.file){
   lastV=null;lastIndex=-1;c.el.presented=null;c.el.dataset.file=c.file;c.el.src=media(c.file)
 }c.el.pause();if(c.el.currentTime!==0)c.el.currentTime=0;
 $('watch').textContent=c.flat?'PLAY FILM ↗':'PLAY 360° ↗';
 $('photo').setAttribute('aria-label',c.flat?'Watch the bonfire':'Enter this 360 degree photograph');
 $('trackCredit').textContent=c.opener?c.caption+'   /   LIVE 360°':c.stamp?(c.stamp+(c.flat?'   /   LUNA':'   /   360°')):c.title==='bad bitches Pt. 2'?'bad bitches Pt. 2 • Vampvxy ft. Mawrprexy & xspector':c.title||'';
 $('caption').firstChild.textContent=c.opener?'Opener':c.name;$('now').textContent=world.artist.toUpperCase()+'  /  '+c.name.toUpperCase();
 [...$('photos').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
 if(scene==='paper'){layout();stage.style.visibility='hidden';draw(c.el)}
}
function booklet(){setup();contact('page');setScene('paper');markWorld();choose(selected);if(!reduce)$('paper').animate([{opacity:.2},{opacity:1}],{duration:200,easing:'ease-out'})}
async function watch(link=null){
 if(link instanceof Event)link=null;
 if(opening||scene==='play')return;
 setup(!!link);const from=scene==='paper',r=stage.getBoundingClientRect();if(!link)contact('disc');if(!from)choose(selected);const c=clips[selected];const tick=++serial;opening=true;
 if(scene==='open'){spinAt=performance.now();if(!reduce)await new Promise(r=>setTimeout(r,540));if(serial!==tick)return}
 try{
   await mediaReady(c.el);
   if(serial!==tick)return;
   if(link){
    frozen=true;mode=link.audio==='studio'&&c.audio?'studio':'live';
    if(mode==='studio'&&!c.title)studio.currentTime=link.preview;
    if(link.time>0){c.el.currentTime=Math.min(link.time,Math.max(0,c.el.duration-.012));await mediaReady(c.el)}
    if(serial!==tick)return
   }
 }catch{
   if(serial!==tick)return;opening=false;if(run)stopCut();notice('Could not load this clip. Tap to retry.');c.el.load();return
 }
 scene=body.dataset.scene='play';layout();[yaw,pitch,fov]=target();
 if(link){camera(false);yaw=link.yaw;pitch=link.pitch;fov=link.fov}
 mix();draw(c.el);
 if(from&&!reduce){
 const d=stage.getBoundingClientRect();
 await stage.animate([{transformOrigin:'0 0',transform:'translate('+(r.x-d.x)+'px,'+(r.y-d.y)+'px) scale('+(r.width/d.width)+','+(r.height/d.height)+')',filter:'contrast(1.09) saturate(.8)'},{transformOrigin:'0 0',transform:'none',filter:'none'}],{duration:650,easing:'cubic-bezier(.28,.1,.14,1)'}).finished.catch(()=>{})
 }
 if(tick!==serial)return;opening=false;mix();if(run)preloadCut();if(link){$('pause').focus();notice('Shared frame · Press PLAY to listen')}else view.focus({preventScroll:true})
}
function markWorld(){
 previewCase();
 body.dataset.artist=world.id;
 $('artists').hidden=world===hiddenSet;
 $('book').innerHTML=world===hiddenSet?'FIELD NOTES <b>↗</b>':'PULL BOOKLET <b>↗</b>';
 $('photos').setAttribute('aria-label',world===hiddenSet?'Choose a chapter':'Choose a song');
 $('found').hidden=!flipCase;
 $('cut').hidden=flipCase;
 $('flip').textContent=flipCase?'FRONT COVER':'FLIP CASE';
 body.style.setProperty('--y',scene==='cover'?'#ffda39':world.accent);
 body.style.setProperty('--tint',world.tint);
 document.querySelector('.printTop strong').textContent=world.artist.toUpperCase();
 document.querySelector('.printTop span').textContent=world.num+' / ATX';
 $('prev').textContent=scene==='open'?'← COVER':'← ARTISTS';
 $('skip').textContent=scene==='cover'?'PLAY '+world.artist.toUpperCase()+' ↗':(clips.length===2?'1 SONG':(clips.length-1)+' SONGS');
 $('skip').hidden=scene!=='cover';
 $('note').textContent=scene==='open'?(clips.length===2?'1 SONG':(clips.length-1)+' SONGS')+'   /   '+world.artist.toUpperCase():'360° VIDEO   /   FLASHING LIGHTS';
 if(world===hiddenSet&&scene==='open'){$('prev').textContent='← ARTISTS';$('note').textContent='04 CHAPTERS   /   LOCATION SOUND'}
 for(const btn of $('artists').children)btn.setAttribute('aria-pressed',String(btn.dataset.id===world.id));
}
function rebuildSongs(){
 $('photos').replaceChildren();
 clips.forEach((c,i)=>{
   const btn=document.createElement('button');btn.textContent=c.name.toUpperCase();btn.onclick=()=>{contact('page');choose(i)};
   $('photos').append(btn)
 })
}
function syncArtistAddress(){
 if(location.hash!=='#'+world.id)try{history.replaceState(null,'','#'+world.id)}catch{}
}
function switchWorld(next){
 if(next===world||scene!=='open')return;
 ++serial;opening=false;contact('disc');spinAt=performance.now();
 const old=clips[selected].el;old.pause();old.removeAttribute('src');old.load();delete old.dataset.file;old.presented=null;
 world=next;clips=world.songs;selected=0;mode='live';frozen=false;peaks=[];lastV=null;lastIndex=-1;
 room.pause();room.presented=null;room.dataset.file=clips[0].file;room.src=media(clips[0].file);
 setAudio(clips[0]);
 rebuildSongs();markWorld();mix();
 syncArtistAddress()
}
for(const set of sets){
 const btn=document.createElement('button');
 btn.style.setProperty('--ink',set.accent);btn.dataset.id=set.id;
 const no=document.createElement('small');no.textContent=set.num;
 btn.append(no,document.createTextNode(set.artist));btn.onclick=()=>switchWorld(set);
 $('artists').append(btn)
}
rebuildSongs();markWorld();
$('enter').onclick=enter;$('home').onclick=cover;$('touchcase').onclick=()=>scene==='open'?booklet():enter();
$('flip').onclick=()=>{flipCase=!flipCase;contact('key');markWorld()};
$('book').onclick=$('exit').onclick=booklet;
$('prev').onclick=()=>scene==='open'?(world===hiddenSet?switchWorld(sets[0]):cover()):enter();
for(let id of ['watch','photo'])$(id).onclick=watch;
for(let id of ['disc','spin','skip'])$(id).onclick=()=>{
 if(opening)return;
 setup();selected=0;mode='live';setAudio(clips[0]);peaks=[];watch()
};
$('audio').onclick=$('sound').onclick=()=>{if(!started)setup();else{audioCtx.resume();fromLink=false;muted=!muted}mix()};
for(let id of ['live','studio'])$(id).onclick=()=>{mode=id;peaks=[];contact('key');mix()};
$('pause').onclick=()=>{if(opening)return;audioCtx.resume();if(fromLink&&frozen){fromLink=false;muted=false}frozen=!frozen;contact('key');mix()};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('Fullscreen unavailable in this browser')}};
$('director').onclick=()=>{disableGyro();camera(true);if(frozen)[yaw,pitch,fov]=target(clips[selected].el.currentTime)};
function disableGyro(){gyro=false;gyroBase=null;$('gyro').setAttribute('aria-pressed','false')}
function free(){disableGyro();camera(false)}
if(window.DeviceOrientationEvent&&matchMedia('(pointer:coarse)').matches&&isSecureContext){
 $('gyro').hidden=false;$('gyro').onclick=async()=>{
 if(gyro)return disableGyro();
 try{if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return notice('Motion permission declined');
 camera(false);gyro=true;gyroBase=null;$('gyro').setAttribute('aria-pressed','true');
 setTimeout(()=>{if(gyro&&!gyroBase){disableGyro();notice('No motion data. Drag to look around.')}},2000)
 }catch{notice('Drag to look around')}}
 window.addEventListener('deviceorientation',e=>{if(!gyro||e.alpha==null)return;
 const vert=screen.orientation?.angle===90?-e.gamma:screen.orientation?.angle===270?e.gamma:e.beta;
 if(!gyroBase)gyroBase=[e.alpha,vert,yaw,pitch];
 yaw=gyroBase[2]+gyroBase[0]-e.alpha;pitch=clamp(gyroBase[3]+gyroBase[1]-vert,-82,82)})
}
function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
view.onpointerdown=e=>{if(opening)return;free();view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
view.onpointermove=e=>{
 const a=pointers.get(e.pointerId);if(!a)return;
 const k=fov/view.clientHeight,old=pointers.size===2?distance():0;pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(old)fov=clamp(fov*old/Math.max(1,distance()),38,108);
 else{yaw-=(e.clientX-a[0])*k;pitch=clamp(pitch-(e.clientY-a[1])*k,-82,82)}
};
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>pointers.delete(e.pointerId);
view.onwheel=e=>{e.preventDefault();free();fov=clamp(fov+e.deltaY*.05,38,108)};
window.addEventListener('pointermove',e=>{if(reduce||e.pointerType==='touch')return;tiltX=e.clientX/innerWidth*2-1;tiltY=2*e.clientY/innerHeight-1});
window.onresize=layout;
window.onkeydown=e=>{
 if(!document.querySelector('dialog[open]')&&scene==='open'&&world!==hiddenSet&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();switchWorld(sets[(sets.indexOf(world)+(e.key==='ArrowLeft'?5:1))%6]);return
 }
 if(e.key==='Escape'){if(!$('copyBox').hidden&&$('copyBox').open)return;if(!$('finish').hidden){$('backCase').click();return}if(scene==='play')booklet();else if(scene==='paper')enter();else cover();return}
 if(scene!=='play'||clips[selected].flat||$('copyBox').open)return;
 if(e.key===' '&&e.target===view){e.preventDefault();$('pause').click()}
 if(e.key.startsWith('Arrow')){free();yaw+=e.key==='ArrowRight'?6:e.key==='ArrowLeft'?-6:0;pitch=clamp(pitch+(e.key==='ArrowUp'?-6:e.key==='ArrowDown'?6:0),-82,82)}
};
document.onvisibilitychange=()=>{if(started)mix();else if(document.hidden)room.pause();else if(!reduce)start(room)};
sheet.addEventListener('error',previewCase);
buildCase().then(drawCase=>{
 if(!drawCase)return;
 mesh=now=>{drawCase(now);$('caseStill').hidden=true};
}).catch(previewCase).finally(startAmbience);
requestAnimationFrame(render);
