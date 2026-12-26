import {start} from './planner.js?v=vespers26';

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

async function openLog(key) {
  let error = 'Check the key file and your connection.';
  try {
    const response = await fetch('schedule.bin?v=336cc65', {cache:'no-store'});
    if (!response.ok) throw Error();
    const config = await decrypt(key, new Uint8Array(await response.arrayBuffer()));
    error = 'Saved progress could not be opened. Your data was left intact.';
    let saved = localStorage.getItem(localId);
    const state = saved ? await decrypt(key, decode(saved), encoder.encode(localId)) : {
      ticks: readLegacy('ticks', {}), paths: readLegacy('paths', {}), sound: readLegacy('snd', true),
      crewCode: readLegacy('ck', null), added: [], extended: {}, started: {}
    };
    let crew = await decryptCrew(config.crew, fragment || state.crewCode).catch(() => null);
    if (crew && fragment) state.crewCode = fragment;
    if (!crew && fragment) crew = await decryptCrew(config.crew, state.crewCode).catch(() => null);
    const save = () => {
      const snapshot = JSON.stringify(state);
      const write = async () => {
        const value = await encryptState(key, snapshot);
        if (localStorage.getItem(localId) !== saved) throw Error('conflict');
        localStorage.setItem(localId, value);
        saved = value;
      };
      const operation = pending.then(() => navigator.locks ? navigator.locks.request(localId, write) : write());
      pending = operation.catch(() => {
        byId('feedback').textContent = 'Could not save. Check storage or reopen the latest version.';
      });
      return operation;
    };
    await save();
    for (const name of ['ticks','paths','ck','open','calm','snd']) localStorage.removeItem('quest-9113f8-' + name);
    start(config, state, crew, save);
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

const input = byId('keyfile');
const notice = byId('notice');
const pad = byId('pad');
const buttons = ['1','2','3','4','5','6','7','8','9','Clear','0','Delete'];
const letters = ['', '', 'ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'];
let digits = '';
let busy = false;
let pairing;
let candidate;
let failures = 0;
let cooldown = 0;

// Only the owner-supplied encrypted envelope is persisted. The PIN stays in memory.
const pairingId = localId + '-pair';
function loadPairing() {
  try {
    const value = localStorage.getItem(pairingId);
    return value ? decode(value) : null;
  } catch {
    return null;
  }
}
pairing = loadPairing();
function dots() {
  Array.from(byId('dots').children).forEach((dot,i) => dot.classList.toggle('lit',i < digits.length));
}
function promptPin() {
  byId('prompt').textContent = candidate || pairing ? 'Enter PIN' : 'Pair this device';
}
promptPin();
async function readPair(envelope, pin) {
  const material = await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveKey']);
  const wrapping = await crypto.subtle.deriveKey({
    name:'PBKDF2', hash:'SHA-256', salt:envelope.slice(0,16), iterations:600000
  },material,{name:'AES-GCM',length:256},false,['decrypt']);
  const raw = await crypto.subtle.decrypt({name:'AES-GCM',iv:envelope.slice(16,28)},wrapping,envelope.slice(28));
  return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
}
function chooseFile() {
  if (busy || unlocked) return;
  notice.textContent = 'Choose AfterHours.pair or your original key file.';
  input.click();
}
byId('unlock').onclick = chooseFile;
input.onchange = async () => {
  const file = input.files[0];
  input.value = '';
  if (!file || busy) return;
  busy = true;
  digits = '';
  dots();
  try {
    if (file.size === 76) {
      candidate = new Uint8Array(await file.arrayBuffer());
      notice.textContent = '';
      promptPin();
    } else {
      if (file.size > 100) throw Error();
      const key = await crypto.subtle.importKey('raw',decode((await file.text()).trim()),'AES-GCM',false,['encrypt','decrypt']);
      await openLog(key);
    }
  } catch {
    notice.textContent = 'Choose your private pairing or key file.';
  } finally {
    busy = false;
  }
};
async function press(value) {
  if (busy || unlocked) return;
  if (value === 'Clear') {
    digits = '';
    dots();
    return;
  }
  if (value === 'Delete') {
    digits = digits.slice(0,-1);
    dots();
    return;
  }
  if (Date.now() < cooldown) return;
  notice.textContent = '';
  digits += value;
  dots();
  if (digits.length !== 4) return;
  if (!candidate && !pairing) {
    digits = '';
    dots();
    return chooseFile();
  }
  busy = true;
  try {
    const key = await readPair(candidate || pairing,digits);
    if (await openLog(key)) {
      if (candidate) {
        try {
          localStorage.setItem(pairingId,btoa(String.fromCharCode(...candidate)));
        } catch {
          byId('feedback').textContent = 'Pairing could not be saved on this device.';
        }
      }
    }
  } catch {
    failures++;
    notice.textContent = 'Check your PIN or pairing file.';
    if (failures % 5 === 0) {
      cooldown = Date.now()+30000;
      notice.textContent = 'Try again in 30 seconds.';
      setTimeout(() => { if (!unlocked) notice.textContent = ''; },30000);
    }
  } finally {
    busy = false;
    digits = '';
    dots();
  }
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
