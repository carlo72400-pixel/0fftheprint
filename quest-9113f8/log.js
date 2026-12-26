import {start} from './planner.js?v=61c0a21';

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

const fileInput = byId('keyfile');
byId('unlock').onclick = () => {
  byId('notice').textContent = 'Choose your private QuestLog.key file.';
  fileInput.click();
};
fileInput.onchange = async () => {
  const file = fileInput.files[0];
  fileInput.value = '';
  if (!file) return;
  const button = byId('unlock');
  button.disabled = true;
  let error = 'This key did not open the log. Choose QuestLog.key.';
  try {
    if (file.size > 100 || !crypto.subtle) throw Error();
    const key = await crypto.subtle.importKey('raw', decode((await file.text()).trim()), 'AES-GCM', false, ['encrypt','decrypt']);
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
  } catch {
    byId('notice').textContent = error;
    byId('view').replaceChildren();
  } finally {
    button.disabled = false;
  }
};
