'use strict';
// DJI RC 2 on the dedicated bulk interface. Only the stick-state request is supported.
// Packet layout reference: https://github.com/rusty407/dji-rc2-linux-joystick
function rc2Input(connected,disconnected){
 const button=document.getElementById('usbLink'),status=document.getElementById('usbState');
 const devicePad={id:'DJI RC 2 · USB',index:-2,connected:true,axes:[0,0,0,0,0,0],buttons:[]};
 let session=null,sequence=0;
 function checksum(bytes,n,init,poly){
  let c=init;
  for(let j=0;j<n;j++){
   c^=bytes[j];
   for(let b=0;b<8;b++)c=(c>>>1)^((c&1)?poly:0);
  }
  return c;
 }
 function stickRequest(){
  const q=new Uint8Array(13),v=new DataView(q.buffer);
  q.set([85,13,4]);q[3]=checksum(q,3,119,140);
  q[4]=10;q[5]=6;v.setUint16(6,++sequence,true);
  q.set([64,6,1],8);v.setUint16(11,checksum(q,11,0x3692,0x8408),true);
  return q;
 }
 function decode(data){
  for(let i=0;i+32<=data.byteLength;i++){
   if(data.getUint8(i)!==85||data.getUint8(i+1)!==32)continue;
   const b=new Uint8Array(data.buffer,data.byteOffset+i,32);
   if(b[9]!==6||b[10]!==1||b[11]!==0||checksum(b,30,0x3692,0x8408)!==data.getUint16(i+30,true))continue;
   const channels=Array.from({length:6},(_,k)=>data.getUint16(i+12+3*k,true));
   if(channels.some(v=>v<200||v>1850))continue;
   const [roll,pitch,throttle,yaw,left,right]=channels.map(v=>Math.min(1,Math.max(-1,(v-1024)/660)));
   devicePad.axes=[yaw,-throttle,roll,-pitch,left,right];
   return true;
  }
  return false;
 }
 async function stop(reason){
  const s=session;if(!s)return;
  session=null;clearInterval(s.guard);button.disabled=true;
  status.textContent=reason;
  if(s.ready)disconnected();
  try{if(s.dev.opened)await s.dev.close()}catch{}
  button.disabled=false;button.textContent='Connect DJI RC 2';
 }
 async function stream(s){
  const d=s.dev;
  await d.open();
  const f=d.configuration?.interfaces.find(i=>i.interfaceNumber===0)?.alternate;
  if(!f||f.interfaceClass!==255||f.interfaceSubclass!==67||f.interfaceProtocol!==1||
    !['in','out'].every(dir=>f.endpoints.some(e=>e.direction===dir&&e.type==='bulk'&&e.endpointNumber===1)))throw Error('Wrong USB interface');
  await d.claimInterface(0);
  if(session!==s){await d.close();return}
  s.last=performance.now();
  s.guard=setInterval(()=>{if(performance.now()-s.last>(s.ready?650:2500))stop('No fresh stick data. Reconnect to try again.')},200);
  while(session===s){
   const out=await d.transferOut(1,stickRequest());
   if(session!==s)return;
   if(out.status!=='ok'||out.bytesWritten!==13)throw Error('USB request failed');
   const r=await d.transferIn(1,4096);
   if(session!==s)return;
   if(r.status!=='ok')throw Error('USB input failed');
   if(r.data&&decode(r.data)){
    s.last=performance.now();
    if(!s.ready){
     s.ready=true;button.disabled=false;button.textContent='Disconnect RC 2';
     status.textContent='RC 2 live • Center the sticks and both wheels before flying.';
     connected(devicePad);
    }
   }
   await new Promise(resolve=>setTimeout(resolve,11));
  }
 }
 if(!navigator.usb){
  button.disabled=true;
  status.textContent='Direct USB needs a desktop browser with WebUSB. Open this page in Chrome or Edge on your Mac.';
 }else{
  button.onclick=async()=>{
   if(session)return stop('RC 2 disconnected.');
   button.disabled=true;status.textContent='Choose your RC 2 in the USB picker.';
   let d;
   try{d=await navigator.usb.requestDevice({filters:[{vendorId:0x2ca3,productId:0x1021}]})}
   catch(e){button.disabled=false;status.textContent=e.name==='NotFoundError'?'No RC 2 selected.':'USB access unavailable. Open in a full browser window.';return}
   if(!document.getElementById('setup').open){button.disabled=false;return}
   const s={dev:d,ready:false};session=s;status.textContent='Checking for stick input…';
   try{await stream(s)}catch{if(session===s)stop('Could not read RC 2. Close other USB tools, reconnect and try again.')}
  };
  navigator.usb.addEventListener('disconnect',e=>{if(session?.dev===e.device)stop('RC 2 unplugged.')});
  window.addEventListener('pagehide',()=>stop('RC 2 disconnected.'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('USB released while hidden. Reconnect to resume.')});
 }
 return ()=>session?.ready&&performance.now()-session.last<450?devicePad:null;
}
