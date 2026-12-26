const {url,anonKey}=window.OTP_SUPABASE;
const endpoint=url+'/functions/v1/quest-vault';
const deviceKey='after-hours-device', verifierKey='after-hours-proof';
const base64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const error=code=>Object.assign(Error(),{code});
let session='', rev=0, publicKey='', push=false;
export const trusted=()=>!!localStorage.getItem(deviceKey);
async function send(path,body,headers={}){
  const r=await fetch(path,{method:'POST',headers:{apikey:anonKey,'Content-Type':'application/json',...headers},body:JSON.stringify(body),cache:'no-store',referrerPolicy:'no-referrer'});
  if(!r.ok)throw error(r.status);
  return r.json();
}
const call=(op,body={})=>send(endpoint,{op,...body},{'x-device':localStorage.getItem(deviceKey)||'','x-session':session});
export async function requestLink(email){
  const proof=base64(crypto.getRandomValues(new Uint8Array(48)));
  const challenge=base64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(proof)));
  await send(url+'/auth/v1/otp?redirect_to='+encodeURIComponent(location.origin+location.pathname),{email,create_user:false,code_challenge:challenge,code_challenge_method:'s256'});
  localStorage.setItem(verifierKey,proof);
}
export async function verify(code){
  const proof=localStorage.getItem(verifierKey);
  if(!proof||!code)throw error(400);
  const auth=await send(url+'/auth/v1/token?grant_type=pkce',{auth_code:code,code_verifier:proof});
  const headers={Authorization:'Bearer '+auth.access_token};
  try{
    const result=await send(endpoint,{op:'verify'},headers);
    localStorage.setItem(deviceKey,result.device);
    localStorage.removeItem(verifierKey);
  }finally{
    await fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:anonKey,...headers}}).catch(()=>{});
  }
}
export async function unlock(pin){
  const r=await call('unlock',{pin});
  ({session,rev,publicKey,push}=r);
  return r;
}
export async function store(blob,alarms){
  const r=await call('save',{blob,alarms,rev});
  rev=r.rev;
}
export async function latest(){
  const update=await call('read');
  return update.rev>rev?update:null;
}
export function accept(update){
  if(update.rev<=rev)return false;
  rev=update.rev;
  return true;
}
export const lockSession=()=>call('lock');
export async function forget(){
  await call('forget');
  localStorage.removeItem(deviceKey);
}
export function notifications(button,feedback,decode){
  const show=()=>button.textContent=push?'Alerts on':'Enable alerts';
  show();
  button.onclick=async()=>{
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
      feedback.textContent='On iPhone, add this page to your Home Screen and open it there. Other browsers need web push support.';
      return;
    }
    button.disabled=true;
    try{
      if(!push && await Notification.requestPermission()!=='granted')throw error(0);
      await navigator.serviceWorker.register('./alerts.js',{scope:'./'});
      const reg=await navigator.serviceWorker.ready;
      let sub=await reg.pushManager.getSubscription();
      if(!push&&!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(publicKey)});
      await call('push',{sub:push?null:sub});
      if(push&&sub)await sub.unsubscribe();
      push=!push;
      show();
      feedback.textContent=push?'Leave alerts enabled here. Set minutes before departure on your events.':'Leave alerts disabled here.';
    }catch{feedback.textContent='Could not update alerts. Check browser permissions or unlock again.'}
    finally{button.disabled=false}
  };
}
