'use strict';
// Each row belongs to one set. The values are the gentle end offsets in degrees
// from the approved opening view. A gesture always takes the camera back.
const moves=[
 [[-5,-2,-4],[-3,-2,-8],[-4,0,-5]],
 [[5,1,-4],[-4,-1,-6],[5,0,-3]],
 [[-3,-1,-5],[4,1,-5],[-2,0,-4]],
 [[4,1,-3],[-3,-1,-4]],
 [[-5,0,-5],[-4,2,-5],[3,1,-3]],
 [[1,-2,-7]]
];
const cutSlots=[[0,2,3],[0,2,3],[0,2,3],[0,1],[0,2,3],[0]];
const programme=sets.flatMap((set,n)=>cutSlots[n].map(i=>({set,i,clip:set.songs[i],move:i===0?set.songs[i].move:moves[n][i-1]})));
function bindDeck(){
 for(const set of worlds)for(const c of set.songs){c.el=projection.el;c.gain=projection.gain}
 projection.el.loop=!run
}
function setAudio(c){
 studio.pause();
 if(c.audio){studio.src=media(c.audio);studio.currentTime=0}
 else{studio.removeAttribute('src');studio.load()}
}
function source(el,c){
 if(el.dataset.file!==c.file){
  el.pause();el.presented=null;el.dataset.file=c.file;el.src=media(c.file)
 }else if(el.currentTime)el.currentTime=0
}
function mediaReady(el){
 return new Promise((resolve,reject)=>{
  const timeout=setTimeout(fail,14000);
  function clean(){clearTimeout(timeout);for(const e of ['loadeddata','canplay','seeked','timeupdate'])el.removeEventListener(e,check);el.removeEventListener('error',fail)}
  function fail(){clean();reject(new Error('Clip unavailable'))}
  function check(){if(el.error)fail();else if(!el.seeking&&el.readyState>=2){clean();resolve()}}
  for(const e of ['loadeddata','canplay','seeked','timeupdate'])el.addEventListener(e,check);
  el.addEventListener('error',fail);check()
 })
}
function setGroup(set,i,syncAddress=false){
 const changed=world!==set;
 world=set;clips=set.songs;selected=i;
 if(changed)rebuildSongs();
 markWorld();
 if(syncAddress)syncArtistAddress();
}
function updateSequence(){
 $('sequence').hidden=!run;
 body.classList.toggle('running',!!run);
 $('exit').textContent=run?'← EXIT CUT':'← BOOKLET';
 if(!run)return;
 $('count').textContent=String(run.i+1).padStart(2,'0')+' / '+run.list.length;
 $('rewind').disabled=run.i===0;
 $('advance').setAttribute('aria-label',run.i===run.list.length-1?'Finish cut':'Next clip')
}
function preloadCut(){
 if(!run)return;
 updateSequence();
 const next=run.list[run.i+1];
 if(next){spare.el.loop=false;source(spare.el,next.clip)}
}
function stopCut(){
 if(!run)return;
 run=null;updateSequence();projection.el.loop=true;spare.el.pause();
 room.presented=null;
 if(room.dataset.file!==clips[0].file||room.src!==new URL(media(clips[0].file),location.href).href){
  room.dataset.file=clips[0].file;room.src=media(clips[0].file)
 }
 rebuildSongs()
}
function beginCut(){
 if(opening||run)return;
 $('finish').hidden=true;setup();setScene('cover');setGroup(sets[0],0,true);
 mode='live';frozen=false;camera(true);setAudio(clips[0]);peaks=[];
 run={i:0,list:programme};projection.el.loop=false;updateSequence();watch()
}
async function jump(direction){
 if(!run||scene!=='play'||opening)return;
 const i=run.i+direction;if(i<0)return;
 projection.el.pause();studio.pause();
 if(i>=run.list.length){
  stopCut();$('finish').hidden=false;setScene('cover');markWorld();$('bonus').focus();return
 }
 const tick=++serial;
 opening=true;const {set,clip,i:slot}=run.list[i];
 const waitMsg=setTimeout(()=>{if(opening&&serial===tick)notice('Loading '+set.artist)},600);
 try{
  source(spare.el,clip);
  await mediaReady(spare.el)
 }catch{
  if(tick===serial){opening=false;frozen=true;stopCut();mix();notice('Next clip unavailable. Open the booklet to retry.')}
  return
 }finally{clearTimeout(waitMsg)}
 if(tick!==serial||!run)return;
 gainAt(projection.gain.gain,0,.008);
 [projection,spare]=[spare,projection];bindDeck();
 run.i=i;setGroup(set,slot,true);if(!clip.audio)mode='live';setAudio(clip);peaks=[];
 lastIndex=-1;lastV=null;lastT=-1;
 $('now').textContent=set.artist.toUpperCase()+'  /  '+clip.name.toUpperCase();
 if(directed)[yaw,pitch,fov]=target();
 opening=false;frozen=false;draw(clip.el);mix();preloadCut()
}
function openEmbers(){
 $('finish').hidden=true;setup();enter();switchWorld(hiddenSet);
 $('book').focus({preventScroll:true})
}
$('cut').onclick=beginCut;
$('found').onclick=$('bonus').onclick=openEmbers;
$('backCase').onclick=()=>{$('finish').hidden=true;enter()};
$('replay').onclick=beginCut;
$('advance').onclick=()=>jump(1);
$('rewind').onclick=()=>jump(-1);
$('exit').onclick=()=>{if(run)enter();else booklet()};
function shareURL(){
 const c=clips[selected],v=c.el;
 const origin=location.protocol==='file:'?'https://0fftheprint.com/tunnels/':location.origin+location.pathname;
 const track=rotations[c.file];
 // Seek within the currently displayed frame, including masters with leading audio.
 const time=track&&lastV===v&&lastIndex>=0?track.start+(lastIndex+.15)/track.fps:v.currentTime;
 const hash=new URLSearchParams({view:world.id,song:String(selected+(world===hiddenSet?1:0)),t:time.toFixed(4),yaw:(((yaw+180)%360+360)%360-180).toFixed(3),pitch:pitch.toFixed(3),fov:fov.toFixed(3),audio:mode});
 if(c.opener){hash.delete('song');hash.set('moment','opener')}
 if(mode==='studio'&&!c.title)hash.set('preview',studio.currentTime.toFixed(3));
 return origin+'#'+hash
}
$('share').onclick=async()=>{
 if(opening)return;
 const url=shareURL();
 frozen=true;disableGyro();mix();
 try{await navigator.clipboard.writeText(url);notice('Link copied · Press PLAY to resume')}
 catch{
  $('urlBox').value=url;$('copyBox').showModal();$('urlBox').select()
 }
};
function sharedLink(p){
 const set=worlds.find(s=>s.id===p.get('view'));if(!set)return null;
 function value(k,min,max,fallback){
  const a=p.get(k),n=Number(a);
  return a&&Number.isFinite(n)?clamp(n,min,max):fallback
 }
 const i=set===hiddenSet?Math.trunc(value('song',1,set.songs.length,1))-1:
  p.get('moment')==='opener'?0:Math.trunc(value('song',1,set.songs.length-1,1));
 return {set,i,time:value('t',0,6,0),yaw:value('yaw',-180,180,set.songs[i].yaw),pitch:value('pitch',-82,82,set.songs[i].pitch),fov:value('fov',38,108,82),preview:value('preview',0,15,0),audio:p.get('audio')}
}
function land(){
 const p=new URLSearchParams(location.hash.slice(1)),link=sharedLink(p);
 if(!link)return;
 if(started){setScene('cover','link');room.pause();studio.pause();projection.el.pause()}
 $('finish').hidden=true;fromLink=true;setGroup(link.set,link.i);
 if(!started)setup(true);
 else muted=true;
 setAudio(clips[selected]);mode='live';room.pause();
 if(room.dataset.file!==clips[0].file){room.src=media(clips[0].file);room.dataset.file=clips[0].file}
 watch(link)
}
function route(event){
 if(['#portal','#magazine','#tape','#sets','#dispatch','#roll'].includes(location.hash)){
  location.replace('story.html'+location.hash);return
 }
 // Initial artist selection is handled by sets.js. Handle same-tab links here.
 const id=location.hash.slice(1);
 const next=id?worlds.find(s=>s.id===(legacy[id]||id)):sets[0];
 if(event&&next){
  $('finish').hidden=true;
  if($('copyBox').open)$('copyBox').close();
  if(!started){
   setGroup(next,0);
   room.pause();room.presented=null;room.dataset.file=clips[0].file;room.src=media(clips[0].file);
   startAmbience()
  }else{
   setScene('open','link');switchWorld(next);markWorld()
  }
  return
 }
 land()
}
window.addEventListener('hashchange',route);
room.dataset.file=clips[0].file;
route();
body.removeAttribute("inert");
