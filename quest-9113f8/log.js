import {start,alarms} from './planner.js?v=room29';
import * as vault from './vault.js?v=room29';

const byId = id => document.getElementById(id);
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit'
});
function showTime() {
  const [time, period] = clock.format(new Date()).split(' ');
  byId('clock').innerHTML = time + ' <small>' + period + '</small>';
}
showTime();
setInterval(showTime, 10000);

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const localId = 'quest-9113f8-private-v1';
const decode = value => Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
function readLegacy(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem('quest-9113f8-' + name)) ?? fallback;
  } catch {
    return fallback;
  }
}
async function decrypt(key, bytes, context = new Uint8Array()) {
  const data = await crypto.subtle.decrypt({
    name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: context
  }, key, bytes.slice(12));
  return JSON.parse(decoder.decode(data));
}
async function encryptState(key, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({
    name: 'AES-GCM', iv, additionalData: encoder.encode(localId)
  }, key, encoder.encode(data));
  return btoa(String.fromCharCode(...iv) + Array.from(new Uint8Array(encrypted), b => String.fromCharCode(b)).join(''));
}
async function decryptCrew(crew, code) {
  if (!code) return null;
  const key = await crypto.subtle.importKey('raw', decode(code), 'AES-GCM', false, ['decrypt']);
  const data = await crypto.subtle.decrypt({name:'AES-GCM', iv:decode(crew.iv)}, key, decode(crew.ct));
  return JSON.parse(decoder.decode(data));
}

// The legacy crew key stays separate from the schedule key. Strip it from the URL immediately.
const fragment = new URLSearchParams(location.hash.slice(1)).get('k');
if (fragment) history.replaceState(null, '', location.pathname);
let unlocked = false;
let pending = Promise.resolve();
let lastAction = Date.now();
async function lock() {
  if (!unlocked) return;
  unlocked = false;
  byId('brief').hidden = true;
  byId('view').replaceChildren();
  await pending;
  await vault.lockSession().catch(()=>{});
  location.reload();
}
byId('lock').onclick = lock;
for (const event of ['pointerdown','keydown','touchstart']) {
  document.addEventListener(event, () => { lastAction = Date.now(); }, {passive:true});
}
setInterval(() => {
  if (unlocked && Date.now() - lastAction > 5 * 60000) lock();
}, 5000);
window.addEventListener('pagehide', () => {
  byId('brief').hidden = true;
  byId('view').replaceChildren();
});
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });

async function openLog(key,remote) {
  let error = 'Unable to load schedule. Check your connection.';
  try {
    const response = await fetch('schedule.bin?v=336cc65', {cache:'no-store'});
    if (!response.ok) throw Error();
    const config = await decrypt(key, new Uint8Array(await response.arrayBuffer()));
    error = 'Saved progress could not be opened. Your data was left intact.';
    let saved = localStorage.getItem(localId);
    const legacy = saved ? await decrypt(key,decode(saved),encoder.encode(localId)) : {
      ticks: readLegacy('ticks', {}), paths: readLegacy('paths', {}), sound: readLegacy('snd', true),
      crewCode: readLegacy('ck', null), added: [], extended: {}, started: {}
    };
    const state = remote ? await decrypt(key,decode(remote),encoder.encode(localId)) : legacy;
    let writeInitial=!remote;
    const migrated=localId+'-migrated';
    if(remote&&!localStorage.getItem(migrated)){
      const ids=new Set(state.added.map(x=>x.id));
      for(const q of legacy.added) if(!ids.has(q.id)){state.added.push(q);writeInitial=true}
      for(const prop of ['ticks','paths','started','extended']){
        for(const [k,v] of Object.entries(legacy[prop]||{})){
          if(!Object.hasOwn(state[prop],k)){state[prop][k]=v;writeInitial=true}
        }
      }
    }
    if(!state.crewCode&&legacy.crewCode) state.crewCode=legacy.crewCode;
    const originalCode=state.crewCode;
    let crew = await decryptCrew(config.crew, fragment || state.crewCode).catch(() => null);
    if (crew && fragment) state.crewCode = fragment;
    if (!crew && fragment) crew = await decryptCrew(config.crew, state.crewCode).catch(() => null);
    let failed=false,writing=0,generation=0;
    const save = () => {
      writing++;generation++;
      const reminders=alarms(config,state);
      const snapshot = JSON.stringify(state);
      const write = async () => {
        if(failed)throw Error();
        const value = await encryptState(key, snapshot);
        if (localStorage.getItem(localId) !== saved) throw Error('conflict');
        await vault.store(value,reminders);
        localStorage.setItem(localId, value);
        saved = value;
      };
      const operation = pending.then(() => navigator.locks ? navigator.locks.request(localId, write) : write());
      pending = operation.finally(()=>writing--).catch(() => {
        failed=true;
        byId('feedback').textContent = 'Not synced. Reload and unlock to see the latest version before retrying.';
      });
      return operation;
    };
    error='Sync unavailable. Reopen and try again. Your previous data was kept.';
    if(writeInitial||originalCode!==state.crewCode)await save();
    else {localStorage.setItem(localId,remote);saved=remote}
    localStorage.setItem(migrated,'yes');
    localStorage.removeItem(localId+'-pair');
    vault.notifications(byId('push'),byId('feedback'),decode);
    let checking=false;
    async function refresh(){
      if(!unlocked||checking||writing||failed||document.hidden||(byId('add')||document.querySelector('#view dialog[open]')))return;
      const previous=generation;
      checking=true;
      try{
        const update=await vault.latest();
        if(!update)return;
        const next=await decrypt(key,decode(update.blob),encoder.encode(localId));
        if(!unlocked||previous!==generation||(byId('add')||document.querySelector('#view dialog[open]'))||!vault.accept(update))return;
        Object.assign(state,next);
        saved=update.blob;
        localStorage.setItem(localId,saved);
        redraw();
        byId('feedback').textContent='Updated from another device.';
      }catch(e){
        if(e.code===401){await lock();return}
        byId('feedback').textContent='Cannot check for updates. Check your connection or unlock again.';
      }finally{checking=false}
    }
    setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    for (const name of ['ticks','paths','ck','open','calm','snd']) localStorage.removeItem('quest-9113f8-' + name);
    const redraw=start(config, state, crew, save);
    unlocked = true;
    lastAction = Date.now();
    byId('locked').hidden = true;
    byId('brief').hidden = false;
    byId('notice').textContent = '';
    return true;
  } catch {
    byId('notice').textContent = error;
    byId('view').replaceChildren();
    return false;
  }
}

const notice=byId('notice'),pad=byId('pad'),signin=byId('signin');
const buttons=['1','2','3','4','5','6','7','8','9','Clear','0','Delete'];
const letters=['','','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'];
let digits='',busy=false;
function dots(){
  Array.from(byId('dots').children).forEach((el,i)=>el.classList.toggle('lit',i<digits.length));
}
function showLogin(){
  const ready=vault.trusted();
  pad.hidden=byId('dots').hidden=!ready;
  signin.hidden=ready;
  byId('handoff').hidden=ready||!localStorage.getItem('after-hours-proof');
  byId('prompt').textContent=ready?'Enter PIN':'Verify this browser';
  byId('unlock').textContent=ready?'FORGET':'LOGIN';
}
byId('unlock').onclick=async()=>{
  if(!vault.trusted())return signin.elements.email.focus();
  if(confirm('Forget this browser and stop its leave alerts?')){
    try{await vault.forget();location.reload()}catch{notice.textContent='Could not forget this browser. Try again.'}
  }
};
signin.onsubmit=async e=>{
  e.preventDefault();
  if(busy)return;
  busy=true;
  notice.textContent='Requesting link…';
  try{
    await vault.requestLink(signin.elements.email.value.trim());
    notice.textContent='Check your email. Open the link in this browser.';
    signin.reset();showLogin();
  }catch{notice.textContent='Unable to request a sign-in link. Check your email address and try again later.'}
  finally{busy=false}
};
async function verify(value){
  if(busy)return;
  busy=true;
  try{
    const link=new URL(value);
    if(link.origin!==location.origin||link.pathname!==location.pathname)throw Error();
    await vault.verify(link.searchParams.get('code'));
    notice.textContent='Browser verified.';
  }catch{notice.textContent='Use the browser that requested the link. If needed, copy the redirected address back there or request another link.'}
  finally{busy=false;showLogin()}
}
byId('finish').onclick=()=>{verify(byId('magic').value.trim());byId('magic').value=''};
showLogin();
if(new URLSearchParams(location.search).has('code')&&localStorage.getItem('after-hours-proof')){
  const link=location.href;
  history.replaceState(null,'',location.pathname);
  verify(link);
}else if(location.search){
  notice.textContent='If you requested this on another device, copy this address into the original browser’s verification form.';
}
async function press(value){
  if(busy||unlocked||!vault.trusted())return;
  if(value==='Clear')digits='';
  else if(value==='Delete')digits=digits.slice(0,-1);
  else digits+=value;
  dots();
  if(digits.length!==4)return;
  busy=true;
  notice.textContent='Unlocking…';
  try{
    const r=await vault.unlock(digits);
    const key=await crypto.subtle.importKey('raw',decode(r.key),'AES-GCM',false,['encrypt','decrypt']);
    await openLog(key,r.blob);
  }catch(e){
    if(e.code===401){localStorage.removeItem('after-hours-device');showLogin()}
    notice.textContent=e.code===403?'Check your PIN.':e.code===429?'Too many attempts. Wait before retrying.':e.code===401?'Verify this browser again.':'Cannot reach private sync. Try again.';
  }finally{busy=false;digits='';dots()}
}
for (const value of buttons) {
  const button = document.createElement('button');
  button.textContent = value;
  if (value.length > 1) button.className = 'utility';
  if (letters[value]) {
    const subtitle = document.createElement('small');
    subtitle.textContent = letters[value];
    button.append(subtitle);
  }
  button.onclick = () => press(value);
  pad.append(button);
}
document.addEventListener('keydown',event => {
  if (unlocked || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (/^[0-9]$/.test(event.key)) press(event.key);
  if (event.key === 'Backspace') press('Delete');
});
const stage = document.querySelector('.stage');
const pager = document.querySelector('.pager');
stage.onpointermove = event => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rect = stage.getBoundingClientRect();
  pager.style.setProperty('--yaw', ((event.clientX-rect.left)/rect.width-.5)*22+'deg');
  pager.style.setProperty('--pitch', (.5-(event.clientY-rect.top)/rect.height)*20+'deg');
};
stage.onpointerleave = () => pager.removeAttribute('style');
