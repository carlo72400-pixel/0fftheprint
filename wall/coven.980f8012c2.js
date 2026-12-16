
(function(){
'use strict';
// the address they came in on (#e-<flyer>, #s-<page>, #cal), before the page tidies it away: Log in carries it to /join/ and back
const ENTRY_HASH = location.hash || '';
// ?b=<build>: the page asked the worker for a newer build than its saved copy (10/13). It has done its job once the page is here.
if (/[?&]b=/.test(location.search)) { try { const s = new URLSearchParams(location.search); s.delete('b'); history.replaceState(history.state, '', location.pathname + (s.toString() ? '?' + s.toString() : '') + location.hash); } catch(e){} }
const igLink = l => String(l[2] || '').startsWith('ig:') ? [l[0], l[1], 'https://www.instagram.com/p/' + l[2].slice(3) + '/'] : l;
/* THE PLACE TEST (10/28, checks.place_class in the build; his rule: a party's address stays off the public Crypt). A home, co-op
   house, backyard, frat or house show, or a place that comes later or by DM, never gets a map link or a street on the site. The
   build already did it for its own cards (pv); this catches a desk fix, a Run row from the calendar and anything else that reaches
   hydrate. A main event and a public room (Buck's Backyard) stay public. His copy shows everything whole. */
const PRIV_V = /\bco-?op\b|\bcoop\b|house of audre lorde|house of commons|new guild|arrakis|french house|helios|royal house|taos|halstead|cimarr[oó]n|rosewood|anormalidad|backyard|fraternity|fiji house|phi gamma|private park|\bresidence\b|\bhome\b|\babandoned\b/i;
const PRIV_N = /house show|house party|backyard|dm (us |me )?for (the )?(addy|address)|ask a punk/i;
const PRIV_NOTE = /dm (us |me )?for (the )?(addy|address|location)|(address|location) (is )?(in|on|by|via) (the |our )?dms?\b|ask a punk/i;
const PRIV_HOUSEY = /house show|house party|\bfrat\b|fraternity|\bapartments?\b|\bapt\b|backyard|eden house|house of eden|houseofeden/i;
const HELD_N = /dm (us |me )?for (the )?(addy|address)|ask a punk/i;      // in the name: never gives way to a room
const PRIV_HELD = /dm (us |me |the )?(promoter |host )?for (the )?(addy|address|exact location|location|loc|details|info)\b|rsvp (for|to get) (the )?(addy|address|location)|(address|location|addy) (is )?(in|on|by|via) (the |our )?dms?\b|(address|location|addy) (tba|tbd|coming soon|drops?|dropping|sent|given|revealed|announced|released)\b|location (to be|will be) (announced|revealed|sent)|secret location|ask a punk|private (location|address)|undisclosed|address only (in|on|via)|address (sent )?(on|with|via) (the )?tickets?|location via .{0,25}link in bio|address on the flyer|address not out yet/i;
const PUBLIC_ROOM = /\bbuck'?s backyard\b|^\s*rosewood (neighborhood )?park\b|\b108 blue star\b|\bsprings plaza\b/i;
const STREET_RX = /\b\d{2,6}\s+(?:[NSEW]\.?\s+|(?:north|south|east|west)\s+)?(?:(?:fm|rr|rm|us|sh|ih|i|loop|spur|hwy|highway|ranch\s+road|state\s+highway|interstate)\s*-?\s*\d{1,4}\b|(?:[A-Za-z0-9'.]+\s+){0,3}?(?:st|street|ave|avenue|rd|road|dr|drive|blvd|boulevard|ln|lane|ct|court|way|pkwy|parkway|hwy|highway|cir|circle|trl|trail|pl|place|loop|pass|path|ter|terrace|strasse|aly|alley|cv|cove|plz|plaza|row|xing|crossing|bnd|bend|trce|trace|holw|hollow|pt|point|spur|walk|pike|expy|expressway|fwy|freeway)\b\.?)|\b\d{2,6}\s+(?:[NSEW]\.?|north|south|east|west)\s+\d{1,3}(?:st|nd|rd|th)\b/i;
const BIZ = /\bsuite\b|\bste\.?\s*#?\d/i, PARTY = ['diy', 'club', 'rap', 'rave'];   // checks.BIZ, checks.PARTY_VIBES
const STREET_AT = new RegExp('^(?:' + STREET_RX.source + ')', 'i');      // checks.STREET_SPAN.match
const FIRST_ROOM = /\b(roof\s*top|hotel)\b/i;                             // checks.FIRST_ROOM
const SWEEP_NOTE = /\s*\(@[^)]*\)|\s*\([^)]*(?:tagged|not named|not stated|not printed|cut off|flyer reads|caption|ticket page|from the lead|fetched|songkick|venue not|address only|garbled|location not|per the)[^)]*(?:\)|$)/gi;   // checks.SWEEP_NOTE (replace only)
const YIELD_ROOM = /\b(bar|lounge|tavern|pub|saloon|cantina|ice\s*house|icehouse|hall|ballroom|theat(?:er|re)|gallery|records|brew\w*|tap\s*room|taproom|cafe|café|coffee|night\s*club|nightclub|club|social|arena|center|centre|pavilion|kitchen|grill|bistro|winery|distillery|roof\s*top|hotel)\b/i;   // checks.YIELD_ROOM
const splitTop = v => { const out = []; let depth = 0, cur = ''; for (const ch of String(v || '')) { if (ch === '(') depth++; else if (ch === ')' && depth > 0) depth--; if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out.filter(Boolean); };
// checks.ROOM_WORD: '1234 Example Ln' on a party card is a house; '117 Social House' and '1902 Nightclub' are rooms (made-up streets only, ever)
const ROOM_WORD = /\b(social|night\s*club|nightclub|club|bar|lounge|tavern|pub|saloon|cantina|ice\s*house|icehouse|hall|ballroom|theat(?:er|re)|gallery|studios?|records|brew\w*|tap\s*room|taproom|cafe|café|coffee|venue|live|music|stage|room|arena|center|centre|pavilion|social house|warehouse|collective|kitchen|grill|bistro|winery|distillery)\b/i;
const houseNum = s => { const m = /^\s*(\d{2,6})\s+(.+)$/.exec(s || ''); return !!m && !ROOM_WORD.test(m[2]) && !FIRST_ROOM.test(m[2]); };   // checks.house_number_name
const vfParts = v => splitTop(v).map(p => p.replace(/\([^)]*\)/g, ' ').trim()).filter(Boolean);   // checks._parts
const bareHouse = (v, diy) => { const parts = vfParts(v); return parts.length > 0 && houseNum(parts[0]) && !ROOM_WORD.test(diy ? parts.join(' ') : String(v).replace(SWEEP_NOTE, ' ')) && !BIZ.test(v); };
const privPlace = it => {           // checks.place_class(); it.kr / it.pb: the build cleared a house word in the name / a public room's street
  const n = String(it.n || ''), v = String(it.vf || ''), diy = it.v === 'diy' || !!it.run;   // a Run row counts as DIY, as in the build
  if ((it.mn && !it.run) || PUBLIC_ROOM.test(v)) return false;     // a Run row's mn is its kind, not a main event
  if (PRIV_V.test(v) || PRIV_NOTE.test(String(it.no || '')) || PRIV_HOUSEY.test(v) || HELD_N.test(n)) return true;
  if ((PRIV_N.test(n) || PRIV_HOUSEY.test(n)) && !it.kr && (diy || !YIELD_ROOM.test(vfParts(v)[0] || ''))) return true;
  if (PRIV_HELD.test(n + ' | ' + v)) return true;
  return (PARTY.includes(it.v) || !!it.run) && bareHouse(v, diy) && !it.pb;
};
const heldPlace = it => !!it.wh || PRIV_HELD.test((String(it.n || '') + ' | ' + String(it.vf || '')).replace(/address (on the flyer|not out yet)/gi, ''));
const privVf = (vf, held) => {      // a private place's venue line: the room's name, never its street (wall_build.private_vf)
  const parts = splitTop(vf), first = (parts[0] || '').replace(/\([^)]*\)/g, ' ').trim();
  const out = houseNum(first) || STREET_AT.test(first) ? 'Address on the flyer' : parts.length > 1 ? first + (held ? ' (address not out yet)' : ' (address on the flyer)') : String(vf || '');
  return STREET_RX.test(out) ? 'Address on the flyer' : out;
};
const noStreet = (t, put) => !STREET_RX.test(String(t || '')) ? String(t || '')
  : String(t).replace(new RegExp(STREET_RX.source, 'gi'), put).replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').replace(/^[\s,;:|·-]+|[\s,;:|·-]+$/g, '');
function hydrate(D){
  const T = D.meta.img || {};
  const site = D.meta.host === 'site';
  const top = v => { let depth = 0, cur = ''; for (const ch of String(v || '')) { if (ch === '(') depth++; else if (ch === ')' && depth > 0) depth--; if (ch === ',' && depth === 0) break; cur += ch; } return cur.trim(); };
  D.items.forEach(it => {
    if (it.f && T.s && !it.im) { it.im = T.s.replace('{f}', it.f); it.il = (T.l || T.s).replace('{f}', it.f); }
    if (site && !it.mine && !it.gd && (it.pv || privPlace(it))) {      // THE PLACE TEST, above
      if (!it.pv) delete it.dk;            // THE MAP: the build placed it as a public room; found private here, it leaves its district
      it.pv = 1; it.nm = 1; delete it.maps;
      if (heldPlace(it)) it.wh = 1;
      if (it.wh) delete it.dk;             // THE MAP: a place that comes later or by DM never sits on a district
      const pvf = privVf(it.vf, !!it.wh);
      if (pvf !== it.vf) { it.vf = pvf; delete it.vs; }
      it.n = noStreet(it.n, '') || 'Show at a private address';
      if (it.no) it.no = noStreet(it.no, '(address on the flyer)');
      if (it.l) it.l = noStreet(it.l, '(address on the flyer)');
    }
    if (!it.vs) it.vs = top(it.vf) || 'Venue on the flyer';
    if (!it.nm && !it.maps) {
      let q = String(it.vf || '').replace(/\([^)]*\)/g, '').replace(/\s+,/g, ',').trim();
      if (q && !/^(venue|address) on/i.test(q)) {      // never a map search for a placeholder
        if (it.c && q.toLowerCase().indexOf(it.c.toLowerCase()) < 0) q += ', ' + it.c;
        it.maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q + ', TX');
      }
    }
    if (Array.isArray(it.ln)) it.ln = it.ln.map(igLink);
    if (it.o && Array.isArray(it.o.ln)) it.o.ln = it.o.ln.map(igLink);     // a Run twin the build decorated keeps its first links in o, short too (fold_run)
  });
}
function app(D){
hydrate(D);
const HOST = D.meta.host;
const ITEMS = D.items;
const BY = Object.fromEntries(ITEMS.map(it => [it.id, it]));
const DAYS = D.days;
const TZ = 'America/Chicago';
const GKEY = HOST === 'private' ? 'fw-going' : 'wall-going';
const SKEY = 'wall-going-synced', OKEY = 'wall-going-off';   // what the database held at the last sync, and marks taken off that it has not heard about yet
const FKEY = 'wall-filter-v1';
/* the vibe check (his ask 10/2: "add like a vibe to it ... maybe like emojis"): read off each flyer's own words at build time */
const VIBES = [['goth','🦇','Goth'],['spooky','🎃','Spooky'],['heavy','🤘','Heavy'],['dance','🪩','Dance'],['rave','🔊','Rave'],
  ['diy','🏠','DIY + co-ops'],['drag','💅','Drag + cabaret'],['queer','🏳️‍🌈','Queer'],['market','🛍️','Markets'],['fights','🤼','Fights'],
  ['anime','🌸','Anime + K-pop'],['rap','🎤','Rap'],['art','🎨','Art'],['film','🎬','Film'],['comedy','😂','Comedy'],['live','🎸','Live bands'],
  ['late','🌙','Late night'],['scene','✨','Scene'],['culture','🌎','Culture']];
const VB = Object.fromEntries(VIBES.map(([k, e, l]) => [k, {e, l}]));
const vibeEm = it => (it.vb || []).filter(k => VB[k]).map(k => VB[k].e).join('');
const vibeLabel = it => (it.vb || []).filter(k => VB[k]).map(k => VB[k].l).join(', ');
const vibeSpan = it => (it.vb && it.vb.length) ? `<span class="vb" role="img" aria-label="Vibe: ${esc(vibeLabel(it))}" title="${esc(vibeLabel(it))}">${vibeEm(it)}</span>` : '';
const AREAS = [['all','All'],['SA','SA'],['SMTX','SMTX'],['ATX','ATX'],['ROAD','Road']];
const DRIVE = {'SA|SMTX':'45 min drive','SA|ATX':'1h 20 drive','SMTX|ATX':'40 min drive','SA|ROAD':'drive','SMTX|ROAD':'drive','ATX|ROAD':'drive'};
/* ONE CALENDAR + THE PLANNER (10/4, his asks: "combine those two calendars so there's not like two calendars", "add main
   events ... concerts that are in these cities coming up", "if you had ADHD, it would be useful ... make it easy to plan out
   your night or your future nights"). What that means on the page:
   - it.mn = a main event (the big rooms, festivals, fight cards). They run past the swept month, on nights marked d.far.
   - the house's own calendar (the Run, the database's `calendar` view) is read into this one when the wall opens (mergeRun).
   - My night is a plan, not a list: stops in time order, the drive between them, when to leave, a short checklist, a reminder.
   The rules it is built to: one answer first (Next up, Leave by), time you can see, nothing you have to remember, nothing that nags. */
const DRIVE_MIN = {'SA|SMTX':45, 'SA|ATX':80, 'SMTX|ATX':40};      // the same table the routes use, in minutes
const AREA_ORDER = ['SA','SMTX','ATX','ROAD'];
const HOMES = [['SA','San Antonio'],['SMTX','San Marcos'],['ATX','Austin']];
const pairKey = (a, b) => [a, b].sort((x, y) => AREA_ORDER.indexOf(x) - AREA_ORDER.indexOf(y)).join('|');
const driveMin = (a, b) => (!a || !b || a === 'ROAD' || b === 'ROAD') ? null : a === b ? 25 : (DRIVE_MIN[pairKey(a, b)] || null);
// his own rows from the build (state/his_own.json, 10/14) carry dh, the drive from his house; it counts while his home base is SA
const homeDm = it => (it && typeof it.dh === 'number' && HOME === 'SA') ? it.dh : driveMin(HOME, it && it.a);
const driveTxt = m => m == null ? '' : m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ' ' + (m % 60) : ''}`;
const ICON = {
  check:'<img class="ic" src="../assets/cathedral/w/going.webp" alt="" width="31" height="31" decoding="async">',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  left:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  cal:'<img class="ic" src="../assets/cathedral/a/coming.webp" alt="" width="24" height="24" decoding="async">',
  sliders:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>'
};

/* ---------- storage, always optional ---------- */
function load(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch(e){ return d; } }
function save(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
let going = load(GKEY, {});
if (typeof going !== 'object' || Array.isArray(going)) going = {};
if (HOST === 'private' && Array.isArray(D.meta.going)) {
  /* HIS GOING (round 2, his call: "Site taps are the one list"). going_from 'site': his Going taps on the Crypt. A mark an earlier
     build put on this copy that the site no longer has comes off (the first time, also what plans.json going marked:
     meta.going_plans), and a tap that is new on the site since the last build wins over an old untap on this copy (the first
     time, every site tap does). A tap made on this copy itself never came from a build, so it stays. The site marks are saved,
     so a plans.json build (the fallback: no token, the door down) keeps them; it only adds, as before. */
  const ungo = load('fw-ungoing', {}), site = D.meta.going_from === 'site';
  let was = load('fw-going-built', {}); if (!was || typeof was !== 'object' || Array.isArray(was)) was = {};
  const first = site && load('fw-going-src', '') !== 'site', now = new Set(D.meta.going);
  if (first) (D.meta.going_plans || []).forEach(id => { was[id] = 1; });
  if (site) {
    Object.keys(was).forEach(id => { if (!now.has(id)) delete going[id]; });
    D.meta.going.forEach(id => { if (ungo[id] && (first || !was[id])) delete ungo[id]; });
    save('fw-ungoing', ungo);
  } else D.meta.going.forEach(id => { was[id] = 1; });
  D.meta.going.forEach(id => { if (!ungo[id] && BY[id]) going[id] = 1; });
  if (site) { save(GKEY, going); save('fw-going-built', Object.fromEntries(D.meta.going.map(id => [id, 1]))); save('fw-going-src', 'site'); }
  else save('fw-going-built', Object.fromEntries(Object.keys(was).filter(id => BY[id]).map(id => [id, 1])));
}
let F = Object.assign({area:'all', vibes:[], free:false, ended:false, view:'list', main:false}, load(FKEY, {}));
let HOME = load('wall-home', 'SA'); if (!HOMES.some(h => h[0] === HOME)) HOME = 'SA';       // where they leave from: the Leave by line and the drive chips use it
let CHECK = load('wall-check', {}); if (!CHECK || typeof CHECK !== 'object' || Array.isArray(CHECK)) CHECK = {};
const homeName = () => (HOMES.find(h => h[0] === HOME) || HOMES[0])[1];
if (!Array.isArray(F.vibes)) F.vibes = [];
F.vibes = F.vibes.filter(v => ['goth','spooky','heavy','dance','rave','diy','drag','queer','market','fights','anime','rap','art','comedy','live','late','scene','culture'].includes(v));

/* ---------- time, always Central ---------- */
const fmtParts = new Intl.DateTimeFormat('en-CA', {timeZone:TZ, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
function nowCT(){
  const p = {}; fmtParts.formatToParts(new Date()).forEach(x => p[x.type] = x.value);
  const h = (+p.hour) % 24;
  return {date:`${p.year}-${p.month}-${p.day}`, min:h * 60 + (+p.minute)};
}
const dayNum = s => Date.UTC(+s.slice(0,4), +s.slice(5,7) - 1, +s.slice(8,10)) / 86400000;
const isoOf = n => new Date(n * 86400000).toISOString().slice(0,10);
function absNow(){ const n = nowCT(); return dayNum(n.date) * 1440 + n.min; }
function nightOf(){ const n = nowCT(); return n.min < 300 ? isoOf(dayNum(n.date) - 1) : n.date; }
function hm(min){
  let m = ((min % 1440) + 1440) % 1440, h = Math.floor(m / 60), mm = m % 60;
  const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
  return mm ? `${h}:${String(mm).padStart(2,'0')}${ap}` : `${h}${ap}`;
}
function status(it, A){
  if (it.pp) return {k:'pp', t: it.cx ? 'Cancelled' : 'Postponed'};
  if (it.s == null) return {k:'', t:''};
  const base = dayNum(it.d) * 1440, s = base + it.s, e = base + (it.e != null ? it.e : it.s + 180);
  if (A >= e) return {k:'done', t:'Ended'};
  if (A >= s) return {k:'on', t:'On now'};
  const m = s - A;
  if (m <= 180) return {k:'soon', t: m < 60 ? `In ${m}m` : `In ${Math.floor(m/60)}h${m % 60 ? ' ' + (m % 60) + 'm' : ''}`};
  return {k:'later', t:''};
}
function whenChip(it, st){
  if (st.k === 'on' || st.k === 'soon' || st.k === 'pp' || st.k === 'done') return `<span class="ch ${st.k}" data-st="${it.id}">${st.t}</span>`;
  return `<span class="ch when" data-st="${it.id}">${it.s != null ? hm(it.s) : 'Time on flyer'}</span>`;
}

/* ---------- helpers ---------- */
const $ = (s, el) => (el || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isFree = it => /^(free|no cover)/i.test(it.cost || '');
function costChip(it){
  if (!it.cost) return '';
  const short = it.cost.length > 18 ? it.cost.slice(0, 17).replace(/[\s,(]+$/, '') + '…' : it.cost;
  return `<span class="ch ${isFree(it) ? 'free' : 'cost'}">${esc(short)}</span>`;
}
const cityChip = it => `<span class="ch ${it.a}">${esc(it.a === 'ROAD' ? (it.c || 'Road trip') : it.a)}</span>`;
const mainChip = it => (it.mn ? '<span class="ch main" title="Main event">◆ Main</span>' : '') + (it.so ? '<span class="ch pp">Sold out</span>' : '');
const dayOf = k => DAYS.find(x => x.k === k);
function dayLabel(k){
  if (k === night) return 'Tonight';
  if (dayNum(k) === dayNum(night) + 1) return 'Tomorrow';
  const d = dayOf(k); return d ? d.long : k;
}
/* READ RULES (10/14): a night of a 'Date not confirmed' card ('dq'), named even when it is outside this build's DAYS */
const dqDay = k => { const d = dayOf(k); if (d) return d.long; const x = new Date(dayNum(k) * 86400000); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x.getUTCDay()] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][x.getUTCMonth()] + ' ' + x.getUTCDate(); };   // the build's day.long shape ('Tue Oct 13')
function inDays(k){ const n = dayNum(k) - dayNum(night); return n <= 0 ? '' : n === 1 ? 'tomorrow' : n < 14 ? `in ${n} days` : `in ${Math.round(n / 7)} weeks`; }
/* a card with no flyer leads with its date (or its time, on a list that is all one night) instead of a question mark */
function dateBadge(it){
  const d = dayOf(it.d), mo = d ? d.long.split(' ')[1] : '';
  return `<span class="db" style="--c:${it.bg || '#16151c'}"><i>${esc(d ? d.short : '')}</i><b>${esc(d ? d.num : String(+it.d.slice(8)))}</b><i>${esc(mo)}</i></span>`;
}
const timeBadge = it => { if (it.s == null) return '<span class="tb tba">TBA<i>on the flyer</i></span>'; const t = hm(it.s); return `<span class="tb">${t.replace(/(AM|PM)$/, '')}<i>${t.slice(-2)}</i></span>`; };
/* THE PLATE (10/14): what a card with no flyer wears instead of a bare box: the night's first vibe, big, over the house mark */
/* 10/14 night: the plate is ART now (20 Higgs renders in assets/cathedral/w/plate/, one per vibe + none), keyed by the night's first vibe */
const plateKey = it => (it.vb || []).find(k => VB[k]) || 'none';
const plateEm = it => `<span class="pe" style="background-image:url(../assets/cathedral/w/plate/${plateKey(it)}.webp)" aria-hidden="true"></span>`;
const vibeEmFirst = it => { const k = (it.vb || []).find(k => VB[k]); return k ? VB[k].e : ''; };
function img(it, cls, big){
  const src = big ? (it.il || it.im) : it.im;
  if (!src) return '';
  return `<img class="${cls} fade" src="${esc(src)}" alt="" loading="${big ? 'eager' : 'lazy'}" decoding="async"${it.w ? ` width="${it.w}" height="${it.h}"` : ''}>`;
}
function goBtn(it){
  if (it.mine) return `<button type="button" class="go mine" data-mine="${it.id}" aria-label="Change ${esc(it.n)}">✎</button>`;
  const on = !!going[it.id];
  return `<button type="button" class="go" data-go="${it.id}" aria-pressed="${on}" aria-label="${on ? 'Going. Tap to undo' : 'Mark as going'}: ${esc(it.n)}">${on ? ICON.check : ICON.plus}</button>`;
}
function passes(it){
  if (it.mine) return true;                       // your own plans never hide behind a filter
  if (AREA !== 'all' && it.a !== AREA) return false;
  if (F.free && !isFree(it)) return false;
  if (F.vibes.length && !F.vibes.some(v => (it.vb || []).includes(v))) return false;
  if (F.main && !it.mn) return false;
  return true;
}
function toast(msg, ms){ const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms || 1800); }
function buzz(){ try { navigator.vibrate && navigator.vibrate(12); } catch(e){} }

/* ---------- state ---------- */
const DAYKEYS = DAYS.map(d => d.k);
let night = nightOf();
let cur = DAYKEYS.includes(night) ? night : (DAYKEYS.find(k => k > night) || DAYKEYS[DAYKEYS.length - 1]);
let planIx = 0;
let order = [];       // ids in display order for the open day, used by the sheet to flip
let showDone = false;
let AREA = 'all';
/* ---------- YOUR OWN (10/7, his ask: "create a custom calendar and add ur events so u know where ur going") ----------
   Anything you are going to that is not in the Crypt. It lives on this phone only, never the database (the going sync only
   carries real event ids), and it joins your nights the way a + does: My night, the plan and Leave by, Remind me, the
   calendar's Mine view, search. Tap one to change it or delete it. Ids are u + 9 hex so they can never pass for an f id. */
const MKEY = HOST === 'private' ? 'fw-mine' : 'wall-mine';
const MINE_AREAS = [['SA','SA','San Antonio'],['SMTX','SMTX','San Marcos'],['ATX','ATX','Austin'],['ROAD','Other','']];
let MINE = load(MKEY, []); if (!Array.isArray(MINE)) MINE = [];
let MF = null;                                   // the form that is open: {id, del}
let calMine = load('wall-cal-mine', false) === true;
let Q = '', QF = {}, qT = 0;                     // search every night: the words, the quick chips
const ownIds = () => ITEMS.filter(it => it.mine).map(it => it.id);
const savedIds = () => Object.keys(going).filter(id => BY[id]).concat(ownIds());
function mineItem(r){
  const areaName = (MINE_AREAS.find(x => x[0] === r.a) || [])[2] || '';
  const it = {id: r.id, d: r.d, n: r.n, t: r.s != null ? hm(r.s) + (r.e != null ? ' to ' + hm(r.e) : '') : '', s: r.s, e: r.e, vf: r.vf || '', c: r.c || areaName,
    a: r.a || 'ROAD', cost: '', g: '', v: 'mine', l: '', no: r.no || '', p: false, pp: false, ac: '', ln: r.link ? [['Info', 'Web', r.link]] : [], vb: [], mine: 1};
  if (typeof r.dh === 'number') it.dh = r.dh;      // his own rows from the build (10/14): the drive from his house
  if (r.bk) it.bk = r.bk;
  if (!it.vf) { it.nm = 1; it.vs = areaName || 'Your own'; }
  else if (r.nm) it.nm = 1;                        // a place with no map (home)
  hydrate({meta: D.meta, items: [it]});
  return it;
}
function mineDrop(id){ const i = ITEMS.findIndex(x => x.id === id); if (i >= 0) ITEMS.splice(i, 1); delete BY[id]; }
function minePut(r){
  mineDrop(r.id); const it = mineItem(r); ITEMS.push(it); BY[it.id] = it;
  if (it.d >= night) addDay(it.d);
  ITEMS.sort((a, b) => a.d.localeCompare(b.d) || ((a.s ?? 9999) - (b.s ?? 9999)));
}
(function mineMerge(){
  const keep = isoOf(dayNum(night) - 45);          // a month and a half of what already happened stays, for "already happened"
  // HIS OWN (10/14, his copy only): rows the build carries from state/his_own.json (a gig, an invite at home) land in this phone's
  // list ONCE, then they are his to change or delete. fw-mine-baked = {id: the bk that last landed}. A row the build changed lands
  // again while his copy of it is untouched (it still has that bk); an edit saves without bk and a delete stays deleted.
  if (HOST === 'private' && Array.isArray(D.mine) && D.mine.length) {
    let B = load('fw-mine-baked', {}); if (!B || typeof B !== 'object' || Array.isArray(B)) B = {};
    D.mine.forEach(r => {
      if (!r || !/^u[0-9a-f]{9}$/.test(r.id || '') || !r.bk || B[r.id] === r.bk) return;
      const i = MINE.findIndex(x => x && x.id === r.id);
      if (i < 0) { if (!(r.id in B)) MINE.push(Object.assign({}, r)); }
      else if (MINE[i].bk && MINE[i].bk === B[r.id]) MINE[i] = Object.assign({}, r);
      B[r.id] = r.bk;
    });
    save('fw-mine-baked', B);
  }
  MINE = MINE.filter(r => r && /^u[0-9a-f]{9}$/.test(r.id || '') && /^\d{4}-\d{2}-\d{2}$/.test(r.d || '') && r.d >= keep && String(r.n || '').trim());
  MINE.forEach(r => { if (!BY[r.id]) minePut(r); });
  save(MKEY, MINE);
})();     // the city in effect for the night on screen: their pick (F.area) when that night has it, All when it does not

/* ---------- pages (his pick 10/3, "by section"): Tonight, All, People, Month, My night ---------- */
const CVN = {ok: false};          /*cvn: the Coven's cards (the end of app() fills it in)*/
const PAGES = ['tonight', 'all', 'people', 'month', 'film', 'mine'];
const PAGE0 = (() => { try { return sessionStorage.getItem('wall-page'); } catch(e){ return null; } })();
let PAGE = PAGES.includes(PAGE0) && PAGE0 !== 'people' ? PAGE0 : 'tonight';
const SCROLL = {};
const TICON = {
  tonight: '<img class="ic" src="../assets/cathedral/w/tonight.webp" alt="" width="29" height="29" decoding="async">',
  all: '<img class="ic" src="../assets/cathedral/w/all.webp" alt="" width="29" height="29" decoding="async">',
  people: '<img class="ic" src="../assets/cathedral/w/people.webp" alt="" width="29" height="29" decoding="async">',
  month: ICON.cal,
  film: '<img class="ic" src="../assets/cathedral/w/film.webp" alt="" width="29" height="29" decoding="async">',
  mine: '<img class="ic" src="../assets/cathedral/w/mine.webp" alt="" width="29" height="29" decoding="async">'
};
function renderTabs(){
  const el = $('#tabbar'); if (!el) return;
  const d = DAYS.find(x => x.k === cur);
  const lab = {tonight: !d || d.k === night ? 'Tonight' : dayNum(d.k) === dayNum(night) + 1 ? 'Tomorrow' : `${d.short} ${d.num}`,
    all: 'All', people: 'Kin', month: 'Calendar', film: 'Film', mine: 'My night'};      // Kin (10/11, "rename it from people"): label only, the key stays people
  const A1 = absNow(), mineN = savedIds().filter(id => BY[id].d >= night && status(BY[id], A1).k !== 'done').length;
  const pplN = ((SOC.me && SOC.me.admin) ? (DESK.pending || 0) : 0) + ((typeof DM !== 'undefined' && DM.unread) || 0) + ((typeof FR !== 'undefined' && FR.asks) ? FR.asks.length : 0);
  const pplDot = !pplN && SPACE.mine && SPACE.mine.fresh && !load('wall-ppl-seen', 0);
  /*cvn*/ if (CVN.paint) CVN.paint();
  if (CVN.ok) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="tabbar-in">${PAGES.filter(k => k !== 'people' || SOC.on).map(k => `<button type="button" class="tab" data-page="${k}"${PAGE === k ? ' aria-current="page"' : ''}>${TICON[k]}<span>${esc(lab[k])}</span>${k === 'mine' && mineN ? `<b class="bd">${mineN}</b>` : ''}${k === 'people' && pplN ? `<b class="bd">${pplN}</b>` : ''}${k === 'people' && pplDot ? '<b class="bd dot" aria-label="new"></b>' : ''}</button>`).join('')}</div>`;
}
function setPage(p){
  if (CVN.onPage) CVN.onPage(p);      /*cvn*/
  vidStop();                          /*cvn: and so does one playing in the copy of your page (item 8)*/
  if (!PAGES.includes(p) || (p === 'people' && !SOC.on)) p = 'tonight';
  if (p !== PAGE) { SCROLL[PAGE] = window.scrollY; PAGE = p; try { sessionStorage.setItem('wall-page', p); } catch(e){} }
  else SCROLL[p] = 0;
  if (p === 'people') save('wall-ppl-seen', 1);
  renderPage(false);
  window.scrollTo(0, SCROLL[p] || 0);
  if (p === 'all') mvLand();
}
function renderPage(anim){
  const nightsOn = PAGE === 'tonight' || PAGE === 'all';
  $('#nights').hidden = !nightsOn;
  if (nightsOn) renderDay(anim);
  else if (PAGE === 'people') { order = []; renderPeople(); }
  else if (PAGE === 'month') renderCal(calMonth);
  else if (PAGE === 'mine') renderMine();
  else if (PAGE === 'film') renderFilm();
  renderTabs(); renderSide();
}

/* ---------- header ---------- */
function renderClock(){
  const n = nowCT();
  const d = new Date(Date.UTC(+n.date.slice(0,4), +n.date.slice(5,7) - 1, +n.date.slice(8,10)));
  const dw = d.toLocaleDateString('en-US', {weekday:'short', timeZone:'UTC'});
  $('#clock').innerHTML = `${esc(dw)} · Central<b>${hm(n.min)}</b>`;
}
function renderSub(){
  // the label stops at the last swept night, so the count does too (main events and rooms run on to Dec 31 in ITEMS)
  const se = D.meta.sweep_end, n = se ? ITEMS.filter(it => it.d <= se).length : ITEMS.length;
  $('#sub').innerHTML = `<b>${esc(D.meta.label)}</b> · ${n} events`;
}

/* ---------- night tabs ---------- */
function renderNights(){
  night = nightOf();
  const el = $('#nights');
  const ym = (cur || night).slice(0, 7);
  const monthN = ITEMS.filter(it => it.d.startsWith(ym)).length;
  el.innerHTML = `<button type="button" class="night monthbtn" data-cal aria-label="Open the whole month">
      <span class="dw">Month</span>${ICON.cal}<span class="ct">${monthN}</span></button>` + (MAPD ? mvKey() : '') + DAYS.filter(d => !d.far || d.k === cur).map(d => {
    const n = ITEMS.filter(it => it.d === d.k).length;
    const past = d.k < night, tn = d.k === night;
    return `<button type="button" class="night${past ? ' past' : ''}${tn ? ' tonight' : ''}" role="tab" aria-selected="${d.k === cur}" data-day="${d.k}">
      <span class="dw">${tn ? 'Tonight' : esc(d.short)}</span><span class="dn">${esc(d.num)}</span><span class="ct">${n}</span></button>`;
  }).join('');
  const sel = el.querySelector('[aria-selected="true"]');
  if (sel) sel.scrollIntoView({block:'nearest', inline:'center'});
}

/* ---------- the day ---------- */
function dayTitle(d){
  if (d.k === night) return 'Tonight';
  if (dayNum(d.k) === dayNum(night) + 1) return 'Tomorrow';
  return d.long;
}
function renderMove(d, A){
  const plans = (d.plan || []).filter(p => AREA === 'all' || p.steps.some(s => BY[s.id] && BY[s.id].a === AREA));
  if (!plans.length) return '';
  if (planIx >= plans.length) planIx = 0;
  const p = plans[planIx];
  const tabs = plans.length > 1 ? `<div class="ptabs" role="tablist" aria-label="Routes">${plans.map((x, i) =>
    `<button type="button" class="ptab" role="tab" aria-selected="${i === planIx}" data-plan="${i}"><b>${'ABCD'[i]}</b>${esc(x.title)}</button>`).join('')}</div>` : '';
  let prevArea = null, prevIt = null;
  const li = [];
  p.steps.forEach(s => {
    const it = BY[s.id];
    if (it && prevArea && it.a !== prevArea) {
      const k = [prevArea, it.a].sort((a, b) => ['SA','SMTX','ATX','ROAD'].indexOf(a) - ['SA','SMTX','ATX','ROAD'].indexOf(b)).join('|');
      li.push(`<li class="drive-li"><div class="drive">↳ ${esc(DRIVE[k] || 'drive')}</div></li>`);
    } else if (it && prevIt) {            // HONEST LEGS (10/29): inside one city, the map's district minutes
      const L = legOf(prevIt, it);
      if (L) li.push(`<li class="drive-li"><div class="drive${L.walk ? ' walk' : ''}">↳ ${esc(legTxt(L))}</div></li>`);
    }
    if (it) { prevArea = it.a; prevIt = it; }
    const st = it ? status(it, A) : {k:''};
    const sub = !it ? '' : (st.k === 'on' || st.k === 'soon' || st.k === 'done' || st.k === 'pp') ? st.t : (it.cost || '');
    li.push(`<li><button type="button" class="stop ${st.k}" ${it ? `data-open="${it.id}"` : 'disabled'}>
      <span class="t">${esc(s.t)}</span><span class="dot"></span>
      <span class="w">${esc(s.label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="go-ar" aria-hidden="true">›</span></button></li>`);
  });
  return `<section class="move" aria-label="The move">
    <div class="lbl"><span><b>The move</b></span><em>tap a stop for the flyer</em></div>
    ${tabs || `<p class="ptitle">${esc(p.title)}</p>`}<ol class="route">${li.join('')}</ol></section>`;
}
function betCard(it, A){
  const st = status(it, A);
  return `<article class="bet${st.k === 'done' ? ' done' : ''}" style="--c:${it.bg || '#16151c'}">
    <button type="button" class="open" data-open="${it.id}" aria-label="${esc(it.n)}">
      <span class="art${it.im ? '' : ' none'}">${it.im ? img(it, 'bed', false) + img(it, 'main', false) : plateEm(it) + `<span class="pt">${it.s != null ? hm(it.s) : 'Time on the flyer'}</span><span class="pv">${esc(it.vs)}</span>`}</span>
      <span class="cap"><span class="chips">${whenChip(it, st)}${mainChip(it)}${costChip(it)}${cityChip(it)}${vibeSpan(it)}<span class="socwrap" data-soc="${it.id}">${socChip(SOC.tally[it.id])}</span></span>
        <span class="nm">${esc(it.n)}</span><span class="vn">${esc(it.vs)}</span></span>
    </button>${goBtn(it)}</article>`;
}
function rowCard(it, A){
  const st = status(it, A);
  return `<article class="row${st.k === 'done' ? ' done' : ''}">
    <button type="button" class="open" data-open="${it.id}">
      <span class="th${it.im ? '' : ' none'}${!it.im && it.fm ? ' fmth' : ''}" style="--c:${it.bg || '#16151c'}">${it.im ? img(it, '', false) : (it.fm ? '' : plateEm(it)) + timeBadge(it)}</span>
      <span class="tx"><span class="nm">${esc(it.n)}</span>
        <span class="chips">${it.mine ? '<span class="ch yours">Yours</span>' : ''}${it.p ? '<span class="ch star" title="Best bet">★</span>' : ''}${whenChip(it, st)}${mainChip(it)}${filmChips(it)}${costChip(it)}${cityChip(it)}${vibeSpan(it)}<span class="socwrap" data-soc="${it.id}">${socChip(SOC.tally[it.id])}</span></span>
        <span class="vn">${esc(vsLine(it))}</span></span>
    </button>${goBtn(it)}</article>`;
}
function tile(it, A){
  const st = status(it, A);
  if (!it.im) return `<button type="button" class="tile noimg${st.k === 'done' ? ' done' : ''}" data-open="${it.id}" aria-label="${esc(it.n)}">${plateEm(it)}<span class="pn">${esc(it.n)}</span>${going[it.id] || it.mine ? `<span class="gg">${ICON.check}</span>` : ''}<span class="tt">${st.k === 'on' ? 'ON NOW' : st.k === 'done' ? 'ENDED' : it.s != null ? hm(it.s) : 'TBA'}</span></button>`;
  return `<button type="button" class="tile${st.k === 'done' ? ' done' : st.k === 'pp' ? ' pp' : ''}" data-open="${it.id}" style="--c:${it.bg || '#16151c'}" aria-label="${esc(it.n)}">
    ${img(it, '', false)}${it.p ? '<span class="pk">★</span>' : ''}${going[it.id] || it.mine ? `<span class="gg">${ICON.check}</span>` : ''}
    ${it.vb && it.vb.length ? `<span class="tv" aria-hidden="true">${vibeEm(it)}</span>` : ''}<span class="tt">${st.k === 'on' ? 'ON NOW' : st.k === 'done' ? 'ENDED' : st.k === 'pp' ? (it.cx ? 'CANCELLED' : 'POSTPONED') : it.s != null ? hm(it.s) : 'TBA'}</span></button>`;
}
function block(it){
  if (it.s == null) return 'tba';
  const m = it.s;
  return m < 17 * 60 ? 'day' : m < 22 * 60 ? 'night' : 'late';
}
const BLOCKS = [['on','On now'],['soon','Starting soon'],['day','Daytime'],['night','Evening, 5 to 10'],['late','Late, 10 and after'],['tba','Time on the flyer'],['pp','Off, postponed or moved']];

/* ---------- main events: one row shape for every list that runs across nights ---------- */
function mainRow(it, A){
  const st = status(it, A);
  const when = it.d === night ? (st.t || (it.s != null ? hm(it.s) : 'Tonight')) : (inDays(it.d) || dayLabel(it.d));
  return `<article class="mrow${st.k === 'done' ? ' done' : ''}">
    <button type="button" class="open" data-open="${it.id}">
      ${dateBadge(it)}
      <span class="tx"><span class="nm">${esc(it.n)}</span>
        <span class="chips"><span class="ch ${it.d === night && (st.k === 'on' || st.k === 'soon') ? st.k : 'when'}">${esc(when)}</span>${it.s != null && it.d !== night ? `<span class="ch">${hm(it.s)}</span>` : ''}${it.so ? '<span class="ch pp">Sold out</span>' : ''}${cityChip(it)}${costChip(it)}</span>
        <span class="vn">${esc(it.vs)}</span></span>
    </button>${goBtn(it)}</article>`;
}
const mainsAfter = k => ITEMS.filter(it => it.mn && it.d > k && !it.pp && (F.area === 'all' || it.a === F.area))
  .sort((a, b) => a.d.localeCompare(b.d) || ((a.s ?? 9999) - (b.s ?? 9999)));
/* it.mn is 2 for the arenas, amphitheaters, festivals and the desk's own dates, 1 for the big halls. "Coming up" leads
   with the 2s: those are the nights a ticket has to be bought ahead for, and four of them fit on a phone. */
const bigFirst = (list, n) => { const big = list.filter(it => it.mn === 2); return (big.length >= Math.min(n, 3) ? big : list).slice(0, n); };
function comingUp(k, n){
  const list = mainsAfter(k); if (!list.length) return '';
  const A = absNow();
  return `<section class="coming" aria-label="Main events coming up">
    <div class="lbl"><span><b>Main events coming up</b></span><button type="button" class="lnk" data-page="month">All ${list.length} →</button></div>
    ${bigFirst(list, n || 4).map(it => mainRow(it, A)).join('')}</section>`;
}

/* ---------- WHO'S PLAYING (10/10, his ask: "include whos playing at the venues like rockbox, paper tiger, emos etc") ----------
   Every room with a calendar (state/main_events.json: the Rock Box complex, Paper Tiger, Emo's, Mohawk, Elysium...) lists every
   show on every night, flyer or not (it.rv = the room, it.rm = a calendar show with no flyer). The night page groups that night
   by room; the Rooms sheet lists each room with its next shows and opens one room's whole calendar. */
const ROOMS = D.meta.rooms || [];
// the room's own city first (Leaving from), then SA, San Marcos, Austin, each A to Z
const roomRank = n => { const i = ROOMS.findIndex(r => r[0] === n); return i < 0 ? 999 : (ROOMS[i][1] === HOME ? 0 : 500) + i; };
// "w/" only names the acts the title does not already name (calendars often repeat the headliner as the lineup)
function support(it){
  if (!it.l) return '';
  const nn = qn(it.n);
  const rest = String(it.l).split(/\s*(?:,|;|\bw\/|\bwith\b|\+|&|\band\b)\s*/i).map(x => x.trim()).filter(x => x && qn(x) && nn.indexOf(qn(x)) < 0);
  return rest.join(', ');
}
let WHO_ALL = false;       // the night's room list shows eight rooms until "Show all"
const roomLine = it => { const w = support(it); return `<button type="button" class="rm-ln" data-open="${it.id}"><span class="rm-t">${it.s != null ? hm(it.s) : 'TBA'}</span><span class="rm-n">${it.p ? '<em>★</em> ' : ''}${esc(it.n)}${w ? `<small>w/ ${esc(w)}</small>` : ''}</span>${it.cost ? `<span class="rm-c">${esc(it.cost)}</span>` : ''}</button>`; };
function whoPlaying(all, inArea, A){
  const list = all.filter(it => it.rv && inArea(it) && !it.pp && status(it, A).k !== 'done');
  if (!list.length) return '';
  const by = {}; list.forEach(it => (by[it.rv] = by[it.rv] || []).push(it));
  const names = Object.keys(by).sort((a, b) => roomRank(a) - roomRank(b) || a.localeCompare(b));
  const CAP = 8, shown = WHO_ALL ? names : names.slice(0, CAP);
  return `<section class="who-sec" aria-label="Who's playing">
    <div class="lbl"><span><img class="lbi" src="../assets/cathedral/w/rooms.webp" alt="" width="26" height="26" decoding="async"><b>Who's playing</b> · ${names.length} room${names.length === 1 ? '' : 's'}</span><button type="button" class="lnk" data-rooms>All rooms →</button></div>
    ${shown.map(n => `<div class="rm-g"><button type="button" class="rm-h" data-room="${esc(n)}"><b>${esc(n)}</b>${cityChip(by[n][0])}<i aria-hidden="true">→</i></button>${by[n].sort(byStart(A)).map(roomLine).join('')}</div>`).join('')}
    ${names.length > shown.length ? `<button type="button" class="more" data-whoall>Show all ${names.length} rooms</button>` : ''}
  </section>`;
}
function roomRow(it, A){
  const st = status(it, A);
  return `<article class="mrow${st.k === 'done' ? ' done' : ''}">
    <button type="button" class="open" data-open="${it.id}">
      ${dateBadge(it)}
      <span class="tx"><span class="nm">${esc(it.n)}</span>
        <span class="chips">${it.p ? '<span class="ch star" title="Best bet">★</span>' : ''}<span class="ch when">${esc(it.d === night ? 'Tonight' : (inDays(it.d) || dayLabel(it.d)))}</span>${it.s != null ? `<span class="ch">${hm(it.s)}</span>` : ''}${mainChip(it)}${costChip(it)}</span>
        ${support(it) ? `<span class="vn">w/ ${esc(support(it))}</span>` : ''}</span>
    </button>${goBtn(it)}</article>`;
}
let ROOMV = null;          // the room open in the Rooms sheet: '' = the list of rooms, null = the sheet is closed
function openRooms(name){
  const A = absNow();
  const up = ITEMS.filter(it => it.rv && it.d >= night && !it.pp && status(it, A).k !== 'done')
    .sort((a, b) => a.d.localeCompare(b.d) || ((a.s ?? 9999) - (b.s ?? 9999)));
  let h;
  if (!name) {
    ROOMV = '';
    const by = {}; up.forEach(it => (by[it.rv] = by[it.rv] || []).push(it));
    const cities = [['SA', 'San Antonio'], ['SMTX', 'San Marcos'], ['ATX', 'Austin'], ['ROAD', 'Out of town']];
    const pick = F.area !== 'all' && ROOMS.some(r => r[1] === F.area && by[r[0]]) ? F.area : 'all';
    h = `<div class="rmv"><div class="fhero rm-hero"><img src="../assets/cathedral/w/stage.webp" alt="" width="1200" height="462" decoding="async"><div class="fhero-t"><h2 id="rm-t">Who's playing where</h2><span>${Object.keys(by).length} rooms · every show on their calendars</span></div></div>` +
      cities.filter(([a]) => pick === 'all' || a === pick).map(([a, label]) => {
        const rs = ROOMS.filter(r => r[1] === a && by[r[0]]);
        if (!rs.length) return '';
        return `<h3 class="rm-city">${label}</h3>` + rs.map(([n]) => { const nx = by[n][0];
          return `<button type="button" class="rm-row" data-room="${esc(n)}"><span class="rm-rn"><b>${esc(n)}</b><small>${esc(nx.d === night ? 'Tonight' : dayLabel(nx.d))} · ${esc(nx.n)}</small></span><span class="rm-k">${by[n].length}</span></button>`; }).join('');
      }).join('') + (pick !== 'all' ? `<button type="button" class="more" data-rooms-all>Every city's rooms</button>` : '') + `</div>`;
    order = [];
  } else {
    ROOMV = name;
    const list = up.filter(it => it.rv === name);
    order = list.map(it => it.id);
    const r = ROOMS.find(x => x[0] === name);
    h = `<div class="rmv"><button type="button" class="lnk rm-back" data-rooms>← All rooms</button>
      <div class="pk-h"><h2 id="rm-t">${esc(name)}</h2><small>${list.length} show${list.length === 1 ? '' : 's'} coming up</small></div>
      ${list.length ? list.map(it => roomRow(it, A)).join('') : '<div class="empty">Nothing on their calendar right now.</div>'}
      ${r && r[2] ? `<a class="btn rm-dir" href="${esc(r[2])}" target="_blank" rel="noopener">Directions to ${esc(name)}</a>` : ''}</div>`;
  }
  const sc = $('#rm-scroll'); sc.innerHTML = h; sc.scrollTop = 0;
  if (openSheet !== $('#rmsheet')) showSheet($('#rmsheet'));
}

/* ---------- THE FILM TAB (10/10, his ask: "since i am a film student lets add a section for movies showing and coming up") ----------
   His picks: screenings + releases, its own tab, posters and credits from TMDB, and four extras: director + DP credits, format
   chips, Q&A / in person flags, student deals + festivals. Screenings are nights' events (it.fm, it.fx formats, it.qa, it.sr
   series, it.fd director, it.fg guest); Out now, Coming soon, festivals and deals ride in D.meta.film. */
const FILM = D.meta.film || {};
const FBY = {}; [...(FILM.now || []), ...(FILM.soon || [])].forEach(f => { f.id = String(f.id); FBY[f.id] = f; });
const TIMG = D.meta.img || {};
const WKEY = HOST === 'private' ? 'fw-watch' : 'wall-watch';
let WATCH = load(WKEY, []); if (!Array.isArray(WATCH)) WATCH = []; WATCH = WATCH.map(String);
/* Out now leads (10/14, his ask: "when you go to the film tab the first thing you see should be out now"): first tab, the default. */
let FTAB = (() => { try { return sessionStorage.getItem('wall-ftab') || 'now'; } catch(e){ return 'now'; } })();
const FTABS = [['now', 'Out now'], ['screen', 'Screenings'], ['soon', 'Coming soon'], ['fest', 'Festivals'], ['deals', 'Deals']];
const FTI = {screen: '../assets/cathedral/w/screen.webp', now: '../assets/cathedral/w/film.webp', fest: '../assets/cathedral/w/fest.webp', deals: '../assets/cathedral/w/deal.webp'};
const posterOf = (f, big) => f.pi || (f.f && TIMG.s ? (big ? (TIMG.l || TIMG.s) : TIMG.s).replace('{f}', f.f) : '');
const filmChips = it => !it.fm ? '' : (it.fx || []).map(x => `<span class="ch fmt">${esc(x)}</span>`).join('')
  + (it.qa ? '<span class="ch qa">Q&amp;A</span>' : it.fg ? '<span class="ch qa">In person</span>' : '') + (it.sr ? `<span class="ch sr">${esc(it.sr)}</span>` : '');
const longDate = k => new Date(dayNum(k) * 86400000).toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric', timeZone:'UTC'});
const screensFrom = A => ITEMS.filter(it => it.fm && it.d >= night && !it.pp && status(it, A).k !== 'done');
function screeningsOn(all, inArea, A){
  const list = all.filter(it => it.fm && inArea(it) && !it.pp && status(it, A).k !== 'done').sort(byStart(A));
  if (!list.length) return '';
  const CAP = 8, more = list.length - CAP;
  if (more > 0) list.length = CAP;
  return `<section class="who-sec film-sec" aria-label="Screenings">
    <div class="lbl"><span><img class="lbi" src="../assets/cathedral/w/screen.webp" alt="" width="26" height="26" decoding="async"><b>Screenings</b> · ${list.length}</span><button type="button" class="lnk" data-page="film">Film tab →</button></div>
    <div class="rm-g">${list.map(it => `<button type="button" class="rm-ln" data-open="${it.id}"><span class="rm-t">${it.s != null ? hm(it.s) : 'TBA'}</span><span class="rm-n">${esc(it.n)}<small>${esc(it.vs)}${it.l ? ' · ' + esc(it.l) : ''}</small>${filmChips(it) ? `<span class="chips fmc">${filmChips(it)}</span>` : ''}</span>${it.cost ? `<span class="rm-c">${esc(it.cost)}</span>` : ''}</button>`).join('')}</div>
    ${more > 0 ? `<button type="button" class="more" data-page="film">${more} more screenings tonight on the Film tab</button>` : ''}
  </section>`;
}
function filmCount(k, A){
  if (k === 'screen') return screensFrom(A).length;
  if (k === 'now') return (FILM.now || []).length;
  if (k === 'soon') return (FILM.soon || []).length;
  if (k === 'fest') return (FILM.fest || []).length;
  return (FILM.deals || []).length;
}
function filmCard(f, kind){
  const src = posterOf(f, false);
  const sub = kind === 'soon' ? longDate(f.rd) : (f.dir && f.dir.length ? 'dir. ' + f.dir[0] : (f.g || []).join(', '));
  return `<button type="button" class="fcard" data-film="${esc(f.id)}" aria-label="${esc(f.t)}">
    <span class="fp">${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">` : `<span class="fp-none">${esc(f.t)}</span>`}${WATCH.includes(f.id) ? '<i class="fw" aria-label="On your watchlist">★</i>' : ''}${(f.co || [])[0] ? `<i class="fh">${esc(f.co[0])}</i>` : ''}</span>
    <span class="fc-t">${esc(f.t)}</span><span class="fc-m">${esc(sub)}</span>${kind === 'now' && (f.va || f.rt || f.cert) ? `<span class="fc-r">${f.va ? `<b>★ ${Number(f.va).toFixed(1)}</b>` : ''}${f.rt ? `<i>${esc(runtime(f.rt))}</i>` : ''}${f.cert ? `<i>${esc(f.cert)}</i>` : ''}</span>` : ''}</button>`;
}
function filmCitySeg(list){
  const area = F.area !== 'all' && list.some(it => it.a === F.area) ? F.area : 'all';
  const count = k => list.filter(it => k === 'all' || it.a === k).length;
  return {area, seg: list.length ? `<div class="tools solo"><div class="seg city" role="group" aria-label="City">${AREAS.filter(([k]) => k === 'all' || list.some(it => it.a === k)).map(([k, l]) =>
    `<button type="button" data-area="${k}" aria-pressed="${area === k}"><span>${l}</span><small>${count(k)}</small></button>`).join('')}</div></div>` : ''};
}
const FSCHIPS = [['all', 'All'], ['qa', 'Q&A + guests'], ['fmt', '35 / 70mm'], ['fest', 'Festivals'], ['free', 'Free']];
let FSF = 'all';
const FEST_RX = /festival|film fest|\bfest\b/i;
const fsPass = it => FSF === 'all' || (FSF === 'qa' && (it.qa || it.fg)) || (FSF === 'fmt' && (it.fx || []).some(x => /mm$/.test(x)))
  || (FSF === 'fest' && FEST_RX.test([it.sr, it.vf, it.n, it.no].join(' '))) || (FSF === 'free' && isFree(it));
function filmScreens(A){
  const all = screensFrom(A).filter(fsPass);
  const {area, seg} = filmCitySeg(all);
  const list = all.filter(it => area === 'all' || it.a === area).sort((a, b) => a.d.localeCompare(b.d) || byStart(A)(a, b));
  order = list.map(it => it.id);
  if (!list.length) return seg + (FSF !== 'all' ? `<div class="qchips" role="group" aria-label="Screenings">${FSCHIPS.map(([k, l]) => `<button type="button" class="qc" data-fsf="${k}" aria-pressed="${FSF === k}">${esc(l)}</button>`).join('')}</div><div class="empty">Nothing like that coming up.</div>` : '<div class="empty">No screenings on the list yet. The theater scouts read AFS, the Alamos, Slab Cinema and the rest every Tuesday.</div>');
  const groups = {}; list.forEach(it => (groups[it.d] = groups[it.d] || []).push(it));
  const chips = `<div class="qchips" role="group" aria-label="Screenings">${FSCHIPS.map(([k, l]) => `<button type="button" class="qc" data-fsf="${k}" aria-pressed="${FSF === k}">${esc(l)}</button>`).join('')}</div>`;
  return seg + chips + `<p class="fnote">Repertory, 35mm and 70mm, Q&amp;As, cult series, festivals and free outdoor shows. Not the regular showtimes.</p>` +
    Object.keys(groups).map(k => `<section class="grp srch-g"><h3>${esc(dayLabel(k) === k ? longDate(k) : dayLabel(k))}${dayNum(k) - dayNum(night) >= 2 ? ` <small>${esc(inDays(k))}</small>` : ''} <i>${groups[k].length}</i></h3>${groups[k].map(it => rowCard(it, A)).join('')}</section>`).join('');
}
function filmSoon(){
  const list = FILM.soon || [];
  if (!list.length) return '<div class="empty">No release dates loaded yet.</div>';
  const by = {}; list.forEach(f => (by[f.rd] = by[f.rd] || []).push(f));
  return Object.keys(by).sort().map(k => `<h3 class="fs-d">${esc(longDate(k))}<small>${esc(inDays(k))}</small><i>${by[k].length}</i></h3><div class="fgrid">${by[k].map(f => filmCard(f, 'soon')).join('')}</div>`).join('');
}
function filmFests(){
  const list = FILM.fest || [];
  if (!list.length) return '<div class="empty">No festivals loaded yet.</div>';
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  return list.map(x => {
    const on = iso.test(x.start || '') && x.start <= night && (!iso.test(x.end || '') || x.end >= night);
    const when = iso.test(x.start || '') ? longDate(x.start) + (iso.test(x.end || '') && x.end !== x.start ? ' to ' + longDate(x.end) : '') : ('Dates TBA' + (x.usual ? ', usually ' + x.usual : ''));
    const soon = iso.test(x.start || '') && x.start > night ? inDays(x.start) : '';
    return `<article class="fx-card${on ? ' on' : ''}"><div class="fx-h"><b>${esc(x.name)}</b>${on ? '<span class="ch on">Happening now</span>' : soon ? `<span class="ch">${esc(soon)}</span>` : ''}</div>
      <p class="fx-w">${esc(when)}${x.city ? ' · ' + esc(x.city) : ''}</p>
      ${x.passes ? `<p><b>Passes</b>${esc(x.passes)}</p>` : ''}${x.student ? `<p><b>Students</b>${esc(x.student)}</p>` : ''}
      ${x.volunteer ? `<p><b>Volunteer</b>${esc(x.volunteer)}</p>` : ''}${x.submissions ? `<p><b>Submit</b>${esc(x.submissions)}</p>` : ''}
      ${x.url ? `<a class="btn" href="${esc(x.url)}" target="_blank" rel="noopener">Festival site</a>` : ''}</article>`;
  }).join('');
}
function filmDeals(){
  const list = FILM.deals || [];
  if (!list.length) return '<div class="empty">No deals loaded yet.</div>';
  return `<p class="fnote">Checked ${esc(FILM.xupd || '')}. Prices change, so tap through before you go.</p>` + list.map(d => `<article class="fx-card"><div class="fx-h"><b>${esc(d.theater)}</b>${d.days ? `<span class="ch">${esc(d.days)}</span>` : ''}</div>
      <p class="fx-w">${esc(d.deal)}${d.price && d.price.length <= 40 ? ' · <b class="fx-p">' + esc(d.price) + '</b>' : ''}</p>
      ${d.price && d.price.length > 40 ? `<p><b>Price</b>${esc(d.price)}</p>` : ''}
      ${d.where ? `<p><b>Where</b>${esc(d.where)}</p>` : ''}${d.needs ? `<p><b>You need</b>${esc(d.needs)}</p>` : ''}
      ${d.url ? `<a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener">Details</a>` : ''}</article>`).join('');
}
function renderFilm(){
  if (PAGE !== 'film') return;
  const A = absNow();
  const nS = screensFrom(A).length;
  let h = `<div class="fhero"><img src="../assets/cathedral/w/film-hero.webp" alt="" width="1200" height="462" decoding="async"><div class="fhero-t"><h2>Film</h2><span>${(FILM.now || []).length} out now · ${nS} screening${nS === 1 ? '' : 's'} · ${(FILM.soon || []).length} coming</span></div></div>`;
  h += `<div class="ftabs" role="tablist" aria-label="Film">${FTABS.map(([k, l]) => { const n = filmCount(k, A); return `<button type="button" class="ftab" role="tab" data-ftab="${k}" aria-selected="${FTAB === k}">${FTI[k] ? `<img class="fti" src="${FTI[k]}" alt="" width="22" height="22" decoding="async">` : ''}${esc(l)}${n ? `<small>${n}</small>` : ''}</button>`; }).join('')}</div>`;
  const wl = WATCH.map(id => FBY[id]).filter(Boolean);
  if (wl.length && (FTAB === 'now' || FTAB === 'soon')) h += `<div class="lbl"><span><b>Your watchlist</b> · ${wl.length}</span><em>on this phone</em></div><div class="frail">${wl.map(f => filmCard(f, f.rd > night ? 'soon' : 'now')).join('')}</div>`;
  if (FTAB === 'screen') h += filmScreens(A);
  else if (FTAB === 'now') { order = []; h += (FILM.now || []).length ? `<div class="fgrid">${FILM.now.map(f => filmCard(f, 'now')).join('')}</div>` : '<div class="empty">No releases loaded yet.</div>'; }
  else if (FTAB === 'soon') { order = []; h += filmSoon(); }
  else if (FTAB === 'fest') { order = []; h += filmFests(); }
  else { order = []; h += filmDeals(); }
  h += FILM.src === 'alamo'
    ? `<p class="tmdb">Out now and Coming soon: what the Alamo Drafthouse plays in San Antonio and Austin (posters, synopses, showtimes from <a href="https://drafthouse.com/" target="_blank" rel="noopener">drafthouse.com</a>); director and cinematographer credits from Wikipedia.${FILM.upd ? ' Updated ' + esc(FILM.upd) + '.' : ''}</p>`
    : `<p class="tmdb"><a href="https://www.themoviedb.org/" target="_blank" rel="noopener">TMDB</a> supplies the posters, credits and release dates${/alamo/.test(FILM.src || '') ? '; the Alamo Drafthouse supplies its San Antonio and Austin showtimes' : ''}. Streaming info by JustWatch via TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.${FILM.upd ? ' Updated ' + esc(FILM.upd) + '.' : ''}</p>`;
  $('#day').innerHTML = h; settleImages($('#day'));
}
const runtime = m => m ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : '';
function filmItem(f){
  return {id: 'tm' + f.id, d: f.rd, s: null, e: null, n: 'In theaters: ' + f.t, vf: 'Movie theaters', c: '', t: '', cost: '', g: f.cert || '',
    l: (f.dir || []).length ? 'Directed by ' + f.dir.join(', ') : '', no: f.ov || '', ln: [['Info', 'TMDB', 'https://www.themoviedb.org/movie/' + f.id]], mine: true, a: HOME};
}
function openFilm(id){
  const f = FBY[id]; if (!f) return;
  const on = WATCH.includes(f.id);
  const city = {SA: 'San Antonio', SMTX: 'San Marcos', ATX: 'Austin'}[HOME] || 'San Antonio';
  const src = posterOf(f, true);
  const out = f.rd && f.rd <= night;
  const facts = [['Directed by', (f.dir || []).join(', ')], ['Shot by', (f.dp || []).join(', ')], ['Starring', (f.cast || []).join(', ')],
    ['Runtime', runtime(f.rt)], ['Rated', f.cert], ['Genre', (f.g || []).join(', ')],
    ['Release', f.rd ? (out ? 'Out since ' : 'Opens ') + longDate(f.rd) + (f.lim ? ', limited first' : '') : ''],
    ['Streaming', f.wp && f.wp.flat ? f.wp.flat.join(', ') : '']].filter(x => x[1]);
  $('#fm-scroll').innerHTML = `<div class="fm">
    <div class="fm-top">${src ? `<img class="fm-p" src="${esc(src)}" alt="" decoding="async">` : `<span class="fm-p fm-none">${esc(f.t)}</span>`}<div class="fm-h"><h2 id="fm-t" class="sh-t">${esc(f.t)}</h2>
      <p class="fm-y">${esc([f.y || '', runtime(f.rt), f.cert || ''].filter(Boolean).join(' · '))}</p>${f.hl ? `<p class="fm-hl">${esc(f.hl)}</p>` : ''}
      <div class="chips">${(f.co || []).map(c => `<span class="ch house">${esc(c)}</span>`).join('')}${(f.fx || []).map(x => `<span class="ch fmt">${esc(x)}</span>`).join('')}${f.rr ? '<span class="ch">Re-release</span>' : ''}${f.lim ? '<span class="ch">Limited</span>' : ''}${out ? '<span class="ch on">In theaters</span>' : `<span class="ch">${esc(inDays(f.rd) || longDate(f.rd))}</span>`}</div></div></div>
    ${f.ov ? `<p class="sh-note">${esc(f.ov)}</p>` : ''}
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <div class="acts">
      <button type="button" class="big" data-watch="${esc(f.id)}" aria-pressed="${on}">${on ? ICON.check + 'On your watchlist' : ICON.plus + 'Add to watchlist'}</button>
      ${f.tu || f.tr ? `<a class="btn" href="${esc(f.tu || 'https://www.youtube.com/watch?v=' + encodeURIComponent(f.tr))}" target="_blank" rel="noopener">Trailer</a>` : ''}
      ${Object.entries(f.al || {}).map(([a, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">Alamo ${a === 'ATX' ? 'Austin' : a}${f.n && f.n[a] ? ' · ' + f.n[a] + ' shows' : ''}</a>`).join('')}
      ${out ? (Object.keys(f.al || {}).length ? '' : `<a class="btn" href="https://www.google.com/search?q=${encodeURIComponent(f.t + ' showtimes ' + city)}" target="_blank" rel="noopener">Showtimes near you</a>`)
        : HOST === 'site' ? `<button type="button" class="btn" data-icsfilm="${esc(f.id)}">${ICON.cal}Remind me</button>` : `<a class="btn" href="${esc(gcal(filmItem(f)))}" target="_blank" rel="noopener">${ICON.cal}Google Calendar</a>`}
      ${f.wp && f.wp.link ? `<a class="btn" href="${esc(f.wp.link)}" target="_blank" rel="noopener">Where to stream</a>` : ''}
      <a class="btn" href="${/^\d+$/.test(f.id) ? 'https://letterboxd.com/tmdb/' + f.id + '/' : 'https://letterboxd.com/search/' + encodeURIComponent(f.t) + '/'}" target="_blank" rel="noopener">Letterboxd</a>
    </div>
    <p class="tmdb">${String(f.id).startsWith('al-') ? 'Poster, synopsis and showtimes: Alamo Drafthouse. Credits: Wikipedia.' : 'Credits and poster: TMDB' + (f.wp && (f.wp.flat || []).length ? ', streaming by JustWatch' : '') + '.'}${Object.keys(f.al || {}).length ? '' : ' Showtimes open a search for ' + esc(city) + ' (change it under Leaving from on Your path).'}</p></div>`;
  const sc = $('#fm-scroll'); sc.scrollTop = 0;
  showSheet($('#fmsheet'));
}
function toggleWatch(id){
  const i = WATCH.indexOf(id);
  if (i >= 0) WATCH.splice(i, 1); else WATCH.unshift(id);
  save(WKEY, WATCH); buzz();
  toast(i >= 0 ? 'Off your watchlist' : 'On your watchlist. It stays on this phone.');
  if (openSheet === $('#fmsheet')) openFilm(id);
  if (PAGE === 'film') renderFilm();
}

/* ---------- the plan: what they saved for a night, in time order, with when to leave ---------- */
const myStops = k => savedIds().map(id => BY[id]).filter(it => it && it.d === k)
  .sort((a, b) => ((a.s ?? 9999) - (b.s ?? 9999)) || a.n.localeCompare(b.n));
function leaveInfo(it){
  if (!it || it.s == null) return null;
  const dm = homeDm(it); if (dm == null) return null;
  return {at: dayNum(it.d) * 1440 + it.s - dm - 15, dm};       // the drive, plus fifteen to park and get through the door
}
function leaveText(at, A){
  const m = at - A;
  if (m <= 0) return {t: 'Leave now', c: 'on'};
  if (m <= 180) return {t: 'Leave in ' + (m < 60 ? m + 'm' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '')), c: m <= 45 ? 'soon' : 'when'};
  return {t: 'Leave by ' + hm(at), c: 'when'};
}
function leaveChip(L, A){
  if (!L) return '';
  const x = leaveText(L.at, A);
  return `<span class="ch ${x.c}" data-leave="${L.at}">${x.t}</span>`;
}
function planCard(k, A){
  const stops = myStops(k); if (!stops.length) return '';
  const live = stops.filter(it => { const x = status(it, A).k; return x !== 'done' && x !== 'pp'; });
  const next = live[0];
  const head = k === night ? 'Your night' : 'Your plan';
  if (!next) return `<section class="plan mini" aria-label="${head}"><div class="lbl"><span><b>${head}</b></span><button type="button" class="lnk" data-page="mine">Open my plan →</button></div>
    <p class="pl-then">Everything you saved for this night already happened.</p></section>`;
  const st = status(next, A);
  const L = leaveInfo(next);
  return `<section class="plan mini" aria-label="${head}">
    <div class="lbl"><span><b>${head}</b> · ${stops.length} ${stops.length === 1 ? 'stop' : 'stops'}</span><button type="button" class="lnk" data-page="mine">Open my plan →</button></div>
    <button type="button" class="nxt" data-open="${next.id}">
      <span class="nx-k">${st.k === 'on' ? 'On now' : 'Next up'}</span>
      <span class="nx-n">${esc(next.n)}</span>
      <span class="nx-m">${esc([next.s != null ? hm(next.s) : (next.t || 'Time on the flyer'), next.vs].filter(Boolean).join(' · '))}</span>
      <span class="chips">${whenChip(next, st)}${st.k === 'on' ? '' : leaveChip(L, A)}${cityChip(next)}</span>
    </button>
    ${live.length > 1 ? `<p class="pl-then"><b>Then</b>${live.slice(1, 3).map(it => esc((it.s != null ? hm(it.s) + ' ' : '') + it.n)).join(' · ')}${live.length > 3 ? ` · +${live.length - 3} more` : ''}</p>` : ''}
    <div class="pl-acts">${next.maps ? `<a class="btn" href="${esc(next.maps)}" target="_blank" rel="noopener">Directions</a>` : ''}${HOST === 'site' ? `<button type="button" class="btn" data-icsnight="${k}">${ICON.cal}Remind me</button>` : ''}</div>
  </section>`;
}

/* ---------- pick one for me: one answer when the list is too long to choose from ---------- */
let PICK = null, pickSeen = [];
function pickForMe(){
  const A = absNow();
  const k = (PAGE === 'tonight' || PAGE === 'all') && cur >= night ? cur : night;
  const ok = it => it.d === k && !it.pp && !it.mine && !going[it.id] && status(it, A).k !== 'done';
  let pool = ITEMS.filter(it => ok(it) && (F.area === 'all' || it.a === F.area));
  if (!pool.length) pool = ITEMS.filter(ok);
  if (!pool.length) { toast('Nothing left to pick for that night.'); return; }
  const left = it => it.s == null ? 999 : dayNum(it.d) * 1440 + (it.e != null ? it.e : it.s + 180) - A;       // minutes until it is over
  const score = it => { const x = status(it, A).k; return (it.p ? 5 : 0) + (it.mn ? 2 : 0) + (it.a === HOME ? 2 : 0) + (isFree(it) ? 1.5 : 0) + (x === 'soon' ? 3 : x === 'on' ? (left(it) < 75 ? -4 : 2) : 0) + (it.im ? 1 : 0) + ((SOC.tally[it.id] || {}).going ? 1 : 0); };
  const ranked = pool.slice().sort((a, b) => score(b) - score(a) || ((a.s ?? 9999) - (b.s ?? 9999)));
  let c = ranked.find(it => !pickSeen.includes(it.id));
  if (!c) { pickSeen = []; c = ranked[0]; }
  pickSeen.push(c.id);
  const st = status(c, A), dm = driveMin(HOME, c.a);
  const why = [c.p ? 'a best bet' : c.mn ? 'a main event' : '', st.k === 'on' ? 'on right now' : st.k === 'soon' ? 'starts ' + st.t.toLowerCase() : (c.s != null ? 'starts at ' + hm(c.s) : ''),
    isFree(c) ? 'free' : '', c.a === HOME ? 'in your city' : (dm ? driveTxt(dm) + ' from you' : '')].filter(Boolean).join(' · ');
  PICK = {id: c.id, why, more: ranked.length > 1};
  order = ranked.map(it => it.id);
  buzz(); openItem(c.id);
}
function dayParts(tonightPage){
  const d = DAYS.find(x => x.k === cur);
  const A = absNow();
  const all = ITEMS.filter(it => it.d === cur);
  // a city picked on Saturday must not blank out a Monday that has nothing there: fall back to All for that night, keep the pick
  AREA = (F.area !== 'all' && all.some(it => it.a === F.area)) ? F.area : 'all';
  const inArea = it => AREA === 'all' || it.a === AREA;
  const areaCount = k => all.filter(it => (k === 'all' || it.a === k) && (tonightPage || ((!F.free || isFree(it)) && (!F.main || it.mn) && (!F.vibes.length || F.vibes.some(v => (it.vb || []).includes(v)))))).length;
  const citySeg = `<div class="seg city" role="group" aria-label="City">${AREAS.filter(([k]) => k === 'all' || all.some(it => it.a === k)).map(([k, l]) =>
        `<button type="button" data-area="${k}" aria-pressed="${AREA === k}"><span>${l}</span><small>${areaCount(k)}</small></button>`).join('')}</div>`;
  const early = (D.meta.deep_end && d.k > D.meta.deep_end) ? `<p class="note early"><b>Early look</b>Flyers for this night are still dropping. It fills in the week before.</p>` : '';
  const farOff = d.k > night && dayNum(d.k) > dayNum(night) + 1;
  let head = `<div class="dayhead"><h2>${esc(dayTitle(d))}</h2><span>${esc(farOff ? inDays(d.k) : d.long)}</span></div>`;
  if (d.head) head += `<p class="note me">${esc(d.head)}</p>`;
  return {d, A, all, inArea, citySeg, early, head};
}
function renderDay(anim){
  if (PAGE !== 'tonight' && PAGE !== 'all') return;
  let h;
  if (PAGE === 'all') h = searchBar() + `<div id="allbody">${allBody()}</div>`;
  else {
    const {d, A, all, inArea, citySeg, early, head} = dayParts(true);
    h = head;
    order = [];
    // the quick answer, in the order a night gets decided: your own plan when you have one, any heads up, the best
    // bets, the big rooms, a route, then what is coming, then everything
    h += `<div class="tools solo">${citySeg}</div><div id="planslot">${planCard(d.k, A)}</div>` + early;
    if (d.tip) h += `<p class="note tip"><b>Heads up</b>${esc(d.tip)}</p>`;
    const picks = all.filter(it => it.p && inArea(it)).sort(byStart(A));
    const canPick = d.k >= night && all.some(it => inArea(it) && !it.pp && status(it, A).k !== 'done');
    const pickBtn = canPick ? '<button type="button" class="lnk pickme" data-pickme>Pick one for me</button>' : '<em>swipe</em>';
    if (picks.length) {
      h += `<div class="lbl"><span><b>Best bets</b> · ${picks.length}</span>${pickBtn}</div><div class="rail">${picks.map(it => betCard(it, A)).join('')}</div>`;
      order = picks.map(it => it.id);
    }
    const mains = all.filter(it => it.mn && !it.p && inArea(it)).sort(byStart(A));
    if (mains.length) {
      h += `<div class="lbl"><span><b>Main events ${d.k === night ? 'tonight' : esc(d.short)}</b> · ${mains.length}</span>${picks.length ? '<em>the big rooms</em>' : pickBtn}</div><div class="mlist">${mains.map(it => rowCard(it, A)).join('')}</div>`;
      order.push(...mains.map(it => it.id));
    }
    // everything on the night, one line each, under the picks (10/13): the night page used to stop at the picks and the rooms
    NL.base = order.slice();
    h += nightListHTML(d.k, A, inArea);
    order = NL.base.concat(NL.ids.filter(id => !NL.base.includes(id)));
    const mv = renderMove(d, A);
    h += mv;
    const who = whoPlaying(all, inArea, A) + screeningsOn(all, inArea, A);
    h += who;
    if (!all.length) h += '<div class="empty">Nothing posted for this night yet.</div>';
    h += comingUp(d.k > night ? d.k : night);
    const n = all.filter(inArea).length;
    if (n) h += `<button type="button" class="more seeall" data-page="all">See everything ${esc(d.k === night ? 'tonight' : d.short)} · ${n} →</button>`;
  }
  const el = $('#day');
  const paint = () => { el.innerHTML = h; settleImages(el); };
  if (anim) { el.classList.add('swap'); requestAnimationFrame(() => setTimeout(() => { paint(); requestAnimationFrame(() => el.classList.remove('swap')); }, 120)); }
  else paint();
}
/* everything that night: filters first, then the whole list by time (best bets marked ★). Search takes this box over. */
function allBody(){
  const {d, A, all, inArea, citySeg, early, head} = dayParts(false);
  order = [];
  if (searching()) return searchHTML(A);
  const view = F.view === 'map' ? (MAPD ? 'map' : 'list') : F.view === 'grid' ? 'grid' : 'list';      // THE MAP: List | Flyers | Map
  let h = view === 'map' ? head.replace('<div class="dayhead">', '<div class="dayhead slim">') : head;
    // everything that night: filters first, then the whole list by time (best bets marked ★)
    const vis = all.filter(passes);
    const nf = (F.free ? 1 : 0) + (F.main ? 1 : 0) + F.vibes.length;
    h += `<div class="tools">${citySeg}
      <button type="button" class="tbtn" id="fbtn">${ICON.sliders}Filter${nf ? `<b>${nf}</b>` : ''}</button>
      <div class="seg view" role="group" aria-label="View"><button type="button" data-view="list" aria-pressed="${view === 'list'}">List</button><button type="button" data-view="grid" aria-pressed="${view === 'grid'}">Flyers</button>${MAPD ? `<button type="button" data-view="map" aria-pressed="${view === 'map'}">Map</button>` : ''}</div>
    </div>${activeChips()}` + (view === 'map' ? mvVibes(all) : vibeCheck(all)) + early;
    if (view === 'map') h += `<div class="mapv" id="mapv">${mvBody()}</div>`;
    else if (view === 'grid') {
      const sorted = vis.slice().sort((a, b) => (b.p - a.p) || byStart(A)(a, b));
      order = sorted.map(it => it.id);
      h += `<div class="lbl"><span><b>Every flyer</b> · ${vis.length}</span><em>★ = best bet</em></div>`;
      /* the grid in sections (10/14, his "update the UI and UX" on All): what is on right now first, then the rest of the night, then
         the ended ones folded behind one button so the wall leads with what you can still walk into */
      const sk = it => status(it, A).k, gOn = sorted.filter(it => sk(it) === 'on'), gEnd = sorted.filter(it => sk(it) === 'done'), gRest = sorted.filter(it => sk(it) !== 'on' && sk(it) !== 'done');
      const grid = l => `<div class="grid">${l.map(it => tile(it, A)).join('')}</div>`;
      if (!sorted.length) h += emptyMsg(all.length);
      else if (!gOn.length && !gEnd.length) h += grid(gRest);
      else {
        if (gOn.length) h += `<div class="glbl on"><b>On now</b> · ${gOn.length}</div>` + grid(gOn);
        if (gRest.length) h += `<div class="glbl"><b>${gOn.length ? 'Later' : d.k === night ? 'Still to come' : 'The night'}</b> · ${gRest.length}</div>` + grid(gRest);
        if (gEnd.length) h += showDone ? `<div class="glbl dim"><b>Ended</b> · ${gEnd.length}</div>` + grid(gEnd) : `<button type="button" class="more" data-showdone>Show ${gEnd.length} that ended</button>`;
      }
    } else {
      h += `<div class="lbl"><span><b>Everything</b> · ${vis.length}</span><em>★ = best bet</em></div>`;
      const groups = {}; const done = [];
      vis.slice().sort(byStart(A)).forEach(it => {
        const st = status(it, A);
        if (st.k === 'done') { done.push(it); return; }
        const g = st.k === 'on' ? 'on' : st.k === 'soon' ? 'soon' : st.k === 'pp' ? 'pp' : block(it);
        (groups[g] = groups[g] || []).push(it);
      });
      let any = false;
      BLOCKS.forEach(([k, label]) => {
        const g = groups[k]; if (!g || !g.length) return;
        any = true; order.push(...g.map(it => it.id));
        h += `<section class="grp ${k}"><h3>${esc(label)} <i>${g.length}</i></h3>${g.map(it => rowCard(it, A)).join('')}</section>`;
      });
      if (done.length) {
        const showAll = showDone || F.ended;
        if (showAll) {
          order.push(...done.map(it => it.id));
          h += `<section class="grp done"><h3>Already happened <i>${done.length}</i></h3>${done.map(it => rowCard(it, A)).join('')}</section>`;
        } else {
          h += `<button type="button" class="more" id="showdone">Show ${done.length} that already happened</button>`;
        }
        any = true;
      }
      if (!any) h += emptyMsg(all.length);
    }
    if (d.k >= night) h += `<button type="button" class="more addmine" data-addmine="${d.k}">Going somewhere that is not on here? <b>Add it to ${esc(dayLabel(d.k))}</b></button>`;
    h += suggestHTML();
  return h;
}

/* ---------- THE MAP (10/29, v1: his "push it" on the night map mock of 10/28) ----------
   His ask (10/28): "is there any way we can implement like a map?", to read the crowd from the place ("that strip of bars
   downtown", "say it's a co-op ... college vibes") and to see the night's shape ("this is far", "I want my night to be short").
   A third view on All (List | Flyers | Map, kept in F.view like Flyers) and a Map key by Month that opens it on the picked night.
   Everything here is worked out per night from D.items, under the page's own filters (the city, the vibe row, Filter, Free only),
   and drawn from D.meta.map: the build's districts and base maps, in pixels, with no coordinate anywhere. So the map draws with no
   signal, on the site and on his own copy alike. The rules it keeps:
   - a card counts only where the build put it (it.dk). A card the build left without a district never gets a mark here.
   - a party at a private place (the site's pv, his copy's pk) counts only on a privacy-OK zone (in practice the co-op blocks),
     as '+N parties at private addresses', and is never named on the map or in a tray. A place that comes later (wh, pk 'w')
     never sits on a district.
   - film screenings (fm) stay out of the counts. The badge vibe skips late, live, scene, culture and spooky.
   - tonight it counts what is still on (review 10/29: at 1 AM it sent him to rooms that were done). A flyer that ended, or one
     called off, leaves every count, badge, board row and tray; 'Show ended' in Filter, or 'Show N that ended' under a district,
     puts them back, the way the List folds them away. tick() repaints it when a show ends.
   - a freeway name never sits on a district's name or mark: an empty district's faint name sits on its badge spot, or on its
     name spot when the badge spot touches a freeway name, and a freeway name that still touches a word or a mark is left out
     that night (review 10/29: on most nights I-37 ran into SOUTHSIDE and MOPAC into CO-OP BLOCKS).
   - the words name room types and times, never people. Every mark is a real 44 px button, and none carries data-st (tick()
     rewrites the class of those every minute).
   tests/wall_map_test.js cuts this block out (down to the end line) and runs it on a build's data. */
const MAPD = D.meta && D.meta.map && D.meta.map.cities ? D.meta.map : null;
const MV_CITIES = ['SA', 'SMTX', 'ATX'].filter(ck => !!(MAPD && MAPD.cities[ck]));
const MV_SKIP = ['late', 'live', 'scene', 'culture', 'spooky'];
const MV = {pick: null, cu: false, open: {}, towns: false, key: '', lvl: '', landY: -1, sig: '', follow: false};
const MVK = {};
MV_CITIES.forEach(ck => { MVK[ck] = {}; MAPD.cities[ck].ds.forEach(d => { MVK[ck][d.k] = d; }); });
/* the Map key by Month: its number is the picked night's flyers on the three city maps (films out), like a night's own count */
function mvKey(){
  const n = ITEMS.filter(it => it.d === cur && MV_CITIES.includes(it.a) && !it.fm && ['pub', 'party'].includes(mvClass(it))).length;
  return `<button type="button" class="night mapbtn" data-mapkey aria-label="Map: ${n} ${mvPl(n, 'flyer', 'flyers')} by district, ${esc(mvOn(cur))}"><span class="dw">Map</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 5.5h17v13h-17z"/><path d="M3.5 12h7l3-6.5M10.5 12l3 6.5M13.5 12h7"/></svg><span class="ct">${n}</span></button>`;
}
const MV_PLACEHOLDER = /^\s*(?:(?:venue|address|location)\s+(?:on the flyer|tba|tbd|coming soon)|tba|tbd|multiple (?:venues|bars|rooms))\b/i;
const mvPriv = it => !!(it.pv || it.pk === 'p' || it.pk === 'w');          // the site's pv (wh too), his copy's pk
const mvHeld = it => !!(it.wh || it.pk === 'w');
const mvRoadTown = it => it.a === 'ROAD' || (it.a === 'SMTX' && !!it.c && it.c !== 'San Marcos');   // the one area rule: off the San Marcos map
const mvDist = (ck, k) => (MVK[ck] && k && MVK[ck][k]) || null;
const mvZoneOK = d => !!(d && d.po && d.m && d.m.z);                         // a privacy-OK zone, never a strip
/* what the map does with a card: pub (counted on its district), party (a private party counted on a privacy-OK zone), addr
   (Address on the flyer), later (Location drops later), else (Elsewhere in the city), road (a road town), run and own (Not on the map) */
function mvClass(it){
  if (it.mine) return 'own';
  const d = it.gd || it.run ? null : mvDist(it.a, it.dk);       // a guide card or a Run row never counts on a district, whatever it carries
  if (mvHeld(it)) return 'later';
  if (mvPriv(it)) return mvZoneOK(d) ? 'party' : 'addr';
  if (it.run) return 'run';
  if (it.dt) return 'later';
  if (d) return 'pub';
  return mvRoadTown(it) ? 'road' : 'else';
}
/* a desk fix that moves the room: the page has no placement tables, so the district comes off (undo puts it back, FIX_KEYS) */
function mvRefix(it){
  delete it.dk; delete it.dt;
  if (HOST === 'private' && !it.pk && !it.mine && privPlace(it)) it.pk = heldPlace(it) ? 'w' : 'p';
  if (!mvPriv(it) && MV_PLACEHOLDER.test(it.vf || '')) it.dt = 1;
}
function mvPass(it){       // passes() without the city: the corridor and the road towns read every city at once
  if (it.mine) return true;
  if (F.free && !isFree(it)) return false;
  if (F.vibes.length && !F.vibes.some(v => (it.vb || []).includes(v))) return false;
  if (F.main && !it.mn) return false;
  return true;
}
const mvFiltered = () => !!(F.free || F.main || F.vibes.length);
/* tonight the map counts what is still on: a flyer that ended or was called off (status done or pp) leaves the counts, unless
   'Show ended' (Filter) or the List's 'Show N that already happened' is on. Any other night counts every flyer. */
const mvLive = k => k === night && !F.ended && !showDone;
const mvGone = (it, A) => { const s = status(it, A).k; return s === 'done' || s === 'pp'; };
const mvSig = () => mvLive(cur) ? String(ITEMS.filter(it => it.d === cur && mvGone(it, absNow())).length) : '';   // tick() repaints when this moves
const mvStr = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const mvOrd = (a, b) => ((a.s == null) - (b.s == null)) || ((a.s == null ? 0 : a.s) - (b.s == null ? 0 : b.s)) || mvStr(String(a.n || '').toLowerCase(), String(b.n || '').toLowerCase()) || mvStr(a.id, b.id);
const mvWhen = k => { if (k === night) return 'tonight'; if (dayNum(k) === dayNum(night) + 1) return 'tomorrow'; const d = dayOf(k); return d ? d.short + ' ' + d.num : k; };   // tonight, tomorrow, Sat 31
const mvOn = k => { const w = mvWhen(k); return w === 'tonight' || w === 'tomorrow' ? w : 'on ' + w; };
const mvPl = (n, one, many) => n === 1 ? one : many;
const mvReduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };

/* ---------- one city, one night: the counts per district under the filters, and the trays ---------- */
function mvNight(k, ck){
  const c = MAPD.cities[ck], by = {}, live = mvLive(k), A = live ? absNow() : 0;
  c.ds.forEach(d => { by[d.k] = {d, n: 0, pub: [], party: [], films: 0, vl: [], done: []}; });
  const T = {addr: 0, held: 0, noroom: 0, else: [], efilms: 0, own: 0, run: 0, road: [], films: 0, gone: 0, goneMap: 0};
  let total = 0;
  ITEMS.forEach(it => {
    if (it.d !== k || it.a !== ck || !mvPass(it)) return;
    total++;
    const cl = mvClass(it);
    if (live && mvGone(it, A)) {                          // tonight: it ended or was called off, so it leaves the counts
      T.gone++;
      if ((cl === 'pub' || cl === 'party') && !it.fm) { T.goneMap++; if (cl === 'pub') by[it.dk].done.push(it); }
      return;
    }
    if (cl === 'pub' || cl === 'party') {
      const x = by[it.dk];
      if (it.fm) { x.films++; T.films++; return; }        // film screenings: out of the counts
      x[cl].push(it); x.n++; return;
    }
    if (cl === 'addr') T.addr++;
    else if (cl === 'later') T[mvHeld(it) ? 'held' : 'noroom']++;
    else if (cl === 'own' || cl === 'run') T[cl]++;
    else if (cl === 'else' && it.fm) T.efilms++;          // a film in a room off the map: out of the counts here too
    else T[cl].push(it);                                  // road, else
  });
  c.ds.forEach(d => { const x = by[d.k]; x.pub.sort(mvOrd); x.party.sort(mvOrd); x.done.sort(mvOrd); x.vl = x.pub.concat(x.party).map(it => it.vb || []); });
  const R = c.ds.map(d => ({d, n: by[d.k].n, i: c.board.indexOf(d.k)})).sort((a, b) => (b.n - a.n) || (a.i - b.i));
  return {c, ck, k, by, T, total, R, live};
}
/* the Wall's topVibe (first vibe 1.5, the rest 1, ties to the vibe seen first), skipping late, live, scene, culture and spooky */
function mvTop(lists){
  const sc = {}, ord = [];
  lists.forEach(ks => ks.forEach((k, i) => { if (!VB[k] || MV_SKIP.includes(k)) return; if (!(k in sc)) { sc[k] = 0; ord.push(k); } sc[k] += i === 0 ? 1.5 : 1; }));
  let best = '';
  ord.forEach(k => { if (!best || sc[k] > sc[best]) best = k; });
  return best;
}
const mvEmo = k => k && VB[k] ? VB[k].e : '';
const mvVibe = (m, keys) => mvTop([].concat(...keys.map(k => m.by[k] ? m.by[k].vl : [])));
/* the crowd line: room types and start times from the whole window's public flyers in the district; under 4, not much here yet */
const MV_TYPE = {show: 'shows', club: 'clubs', diy: 'DIY', rave: 'raves', rap: 'rap', art: 'art', film: 'film', market: 'markets', culture: 'culture', scene: 'scene nights', fight: 'fights'};
const MV_TORD = ['show', 'club', 'diy', 'rave', 'rap', 'art', 'film', 'market', 'culture', 'scene', 'fight'];
const mvRound = x => { const f = Math.floor(x), r = x - f; return r > .5 ? f + 1 : r < .5 ? f : (f % 2 ? f + 1 : f); };   // halves to even, as the mock's numbers were made
function mvCrowd(ck){
  const end = D.meta.sweep_end || '9999-12-31', by = {}, out = {};
  ITEMS.forEach(it => { if (it.a === ck && it.d <= end && mvClass(it) === 'pub') (by[it.dk] = by[it.dk] || []).push(it); });
  const ti = t => { const i = MV_TORD.indexOf(t); return i < 0 ? 99 : i; }, w = t => MV_TYPE[t] || t;
  MAPD.cities[ck].ds.forEach(d => {
    const cs = by[d.k] || [], n = cs.length;
    if (n < 4) { out[d.k] = 'not much here yet'; return; }
    const v = {}, mix = [];
    cs.forEach(it => { const t = it.v || 'show'; if (!(t in v)) { v[t] = 0; mix.push(t); } v[t]++; });
    mix.sort((a, b) => (v[b] - v[a]) || (ti(a) - ti(b)));
    const st = cs.filter(it => it.s != null).map(it => it.s).sort((a, b) => a - b), h = st.length >> 1;
    const med = !st.length ? null : st.length % 2 ? st[h] : (st[h - 1] + st[h]) / 2;
    const top = mix[0], share = v[top] / n;
    const types = share >= .75 ? 'mostly ' + w(top) : share < .3 ? 'a mix: ' + mix.slice(0, 3).map(w).join(', ')
      : w(top) + (mix.slice(1).filter(t => v[t] / n >= .1).map(t => ' + ' + w(t))[0] || '');
    out[d.k] = types + ', ' + (med == null ? 'start times not on the flyers' : 'most start ' + hm(mvRound(med / 15) * 15));
  });
  return out;
}

/* ---------- the plate, the minutes, a pick ---------- */
const mvPlateOf = (c, k) => c.plates.find(p => p.members.includes(k)) || null;
const mvPlateWord = p => p.label.charAt(0) + p.label.slice(1).toLowerCase();       // DOWNTOWN: Downtown, CENTRAL: Central
const mvRow = (c, a, b) => (c.mins[a] && c.mins[a][b]) || null;
function mvPlateMin(c, p, from){ let best = null; p.members.forEach(k => { const r = mvRow(c, from, k); if (r && (!best || r[0] < best[0])) best = r; }); return best; }
const mvWalk = r => !!(r && /^walk/i.test(r[1]));
const mvNum = r => { const x = r && /(\d+)/.exec(r[1]); return x ? x[1] : (r ? String(r[0]) : ''); };
const mvFlip = r => r ? `<b class="bm2">${esc(mvNum(r))}</b><span class="bm1">${mvWalk(r) ? 'walk' : 'min'}</span>` : '<b class="bm2">far</b>';
const mvPartyLine = n => `+${n} ${mvPl(n, 'party at a private address', 'parties at private addresses')}, address on the flyer`;
/* picking a district under the plate steps into the close-up, where it has its own badge; picking one with no mark there steps back out */
function mvSetPick(c, k){
  MV.pick = k || null;
  if (!k) return;
  if (c.cu && mvPlateOf(c, k)) { MV.cu = true; return; }
  if (MV.cu) { const d = mvDist(c.key, k); if (!(d && d.c && d.c.b && d.c.bd)) MV.cu = false; }
}

/* ---------- your night: his saved stops on this night in this city, in time order, joined by the minutes table ---------- */
function mvPlan(m){
  const all = myStops(m.k);
  if (!all.length) return null;
  const here = all.filter(it => it.a === m.ck);
  if (!here.length) { const away = MV_CITIES.find(ck => all.some(it => it.a === ck)); return away ? {away} : null; }
  const S = here.map((it, i) => { const cl = mvClass(it); return {it, n: i + 1, k: (cl === 'pub' || cl === 'party') ? it.dk : null}; });
  const P = S.filter(s => s.k), legs = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], r = mvRow(m.c, a.k, b.k), walk = mvWalk(r);
    const gap = a.it.s != null && b.it.s != null ? b.it.s - a.it.s : null;
    legs.push({a, b, r, walk, tight: !!(r && gap != null && gap < r[0] + (walk ? 15 : 30))});
  }
  const lt = here.slice().reverse().find(it => it.s != null), home = lt ? (lt.e != null ? lt.e : lt.s + 120) : null;
  const off = S.length - P.length;
  let line;
  if (P.length) {
    const parts = [];
    P.forEach((s, i) => { if (i && P[i - 1].k === s.k) parts[parts.length - 1].n++; else parts.push({d: mvDist(m.ck, s.k), n: 1, leg: i ? legs[i - 1] : null}); });
    line = parts.map((p, i) => {
      const nm = p.d.n + (p.n > 1 ? ` (${p.n} stops)` : '');
      if (!i) return nm;
      return (i === parts.length - 1 && parts.length > 2 ? 'then ' : '') + (p.leg.walk ? 'walk to ' + nm : (p.leg.r ? p.leg.r[1] : 'a drive') + ' to ' + nm);
    }).join(', ') + '.';
    if (off) line += ` ${off} ${mvPl(off, 'stop is', 'stops are')} off the map.`;
  } else line = `${S.length} ${mvPl(S.length, 'stop', 'stops')} here, off the map.`;
  if (home != null) line += ` Home around ${hm(home)}.`;
  const drives = legs.filter(l => !l.walk).length;
  const token = !legs.length ? `${S.length} ${mvPl(S.length, 'stop', 'stops')}` : !drives ? 'all walkable' : drives === 1 ? '1 drive' : drives + ' drives';
  return {on: P.length > 0, stops: S, placed: P, keys: P.map(s => s.k), legs, line, token, home};
}
/* HONEST LEGS (10/29, the map plan step 7, his "Yes, build them"): the trip between two of his stops, for My night, the move and
   the night card. Inside one city it reads the map's district minutes (meta.map: 'walk N' only inside one strip or a hand-marked
   walkable pair, 'about N min' otherwise, every in-city number an about); a stop with no district draws no in-city leg (the old
   flat 25 stays for leave times only); city to city keeps the DRIVE table; a road town reads the I-35 corridor's town minutes.
   A private party counts by its district only (the Co-op blocks), never its place. {m, t, walk, far} or null. */
const legKey = it => { const c = mvClass(it); return (c === 'pub' || c === 'party') ? it.dk : null; };
const legTown = it => { const n = String(it.c || '').trim().toLowerCase(), R = MAPD && MAPD.corridor && MAPD.corridor.road; return n && R ? (R.towns || []).find(t => String(t.n).toLowerCase() === n) || null : null; };
function legOf(a, b){
  if (!a || !b) return null;
  if (a.a === b.a && a.a !== 'ROAD') {
    const c = MAPD && MAPD.cities[a.a], ka = c && legKey(a), kb = c && legKey(b), r = ka && kb ? mvRow(c, ka, kb) : null;
    return r ? {m: r[0], t: r[1], walk: mvWalk(r), far: false} : null;
  }
  if (a.a === 'ROAD' || b.a === 'ROAD') {
    if (a.a === 'ROAD' && b.a === 'ROAD') return null;
    const town = legTown(a.a === 'ROAD' ? a : b), m = town && town.mf ? town.mf[a.a === 'ROAD' ? b.a : a.a] : null;
    return m != null ? {m, t: `about ${driveTxt(m)} drive`, walk: false, far: true} : null;
  }
  const m = driveMin(a.a, b.a);
  return m == null ? null : {m, t: DRIVE[pairKey(a.a, b.a)] || `${driveTxt(m)} drive`, walk: false, far: true};
}
const legTxt = L => L.walk || L.far ? L.t : L.t + ' drive';                      // 'walk 5', 'about 14 min drive', '45 min drive'
const legTight = L => L.walk ? `a ${L.m} min walk` : L.far ? driveTxt(L.m) : `about ${driveTxt(L.m)}`;
/* the night card's word for the whole night: 'all walkable', '1 drive', '2 drives' (one city, every leg known), else nothing */
function legsWord(stops){
  if (stops.length < 2 || new Set(stops.map(it => it.a)).size > 1) return '';
  const L = stops.slice(1).map((it, i) => legOf(stops[i], it));
  if (L.some(x => !x)) return '';
  const n = L.filter(x => !x.walk).length;
  return !n ? 'all walkable' : n === 1 ? '1 drive' : `${n} drives`;
}
/* THE DISTRICT ON ROWS (10/29, the map plan step 8): a flyer's district rides on its row, My night's stop line and its Where line
   ('Elysium · Red River · Austin'). A private party shows the Co-op blocks only; a held or private place shows no district. */
const distName = it => { const k = legKey(it), d = k && mvDist(it.a, k); return d ? d.n : ''; };
const vsLine = it => { const d = distName(it); return d ? `${it.vs} · ${d}` : (it.vs || ''); };
/* 'N more there tonight': the other flyers in that district that night, the way the map counts them (films out; tonight, what is
   still on), and the key that opens the map there */
function distMore(it){
  const k = legKey(it); if (!k || !MAPD || !MAPD.cities[it.a]) return '';
  const live = mvLive(it.d), A = live ? absNow() : 0;
  const n = ITEMS.filter(x => x !== it && x.d === it.d && x.a === it.a && !x.fm && legKey(x) === k && !(live && mvGone(x, A))).length;
  return `<button type="button" class="dmore" data-mapto="${esc(it.a)}|${esc(k)}|${esc(it.d)}">${n ? `${n} more there ${esc(mvOn(it.d))}` : 'See it on the map'}</button>`;
}
const mvDim = (NP, k) => NP && NP.on && !MV.pick && !NP.keys.includes(k) ? ' dim' : '';

/* ---------- the loud line ---------- */
function mvBusy(m, R){     // the busiest three; the ones under the city map's plate say so: '... and Red River 8 (both downtown)'
  const parts = R.map(r => ({t: `${esc(r.d.n)} <i>${r.n}</i>`, p: mvPlateOf(m.c, r.d.k)}));
  const inP = parts.filter(x => x.p);
  if (!inP.length) return parts.map(x => x.t).join(', ');
  const word = esc(inP[0].p.word), first = parts.findIndex(x => x.p);
  if (inP.length > 1 && parts.slice(first).every(x => x.p)) {
    const head = parts.slice(0, first).map(x => x.t), tail = parts.slice(first).map(x => x.t);
    const tag = (tail.length === 2 ? 'both ' : 'all ') + word;
    return head.concat([(tail.length === 2 && head.length ? tail.join(' and ') : tail.join(', ')) + ` <span class="lt">(${tag})</span>`]).join(', ');
  }
  return parts.map(x => x.p ? `${x.t} <span class="lt">(${word})</span>` : x.t).join(', ');
}
function mvLoudHTML(m, sub, NP){
  const c = m.c, cu = !!(MV.cu && c.cu), when = mvWhen(m.k), pd = MV.pick && mvDist(m.ck, MV.pick);
  let t;
  if (pd) t = `<b>Minutes from</b> <span class="lp">${esc(pd.n)}</span><span class="lq">, about</span>`;
  else if (NP && NP.line) t = '<b>Your night:</b> ' + esc(NP.line);
  else if (cu && c.plates[0]) {
    const p = c.plates[0], R = m.R.filter(r => r.n > 0 && p.members.includes(r.d.k)), top = R.length <= 4 ? R : R.slice(0, 3);
    t = `<b>${esc(mvPlateWord(p))} ${esc(when)}:</b> ` + (top.length ? top.map(r => `${esc(r.d.n)} <i>${r.n}</i>`).join(', ') : 'quiet');
  } else {
    const R = m.R.filter(r => r.n > 0).slice(0, 3), still = m.live && m.T.goneMap > 0;     // tonight, some ended: what is still on
    t = R.length ? `<b>${sub ? esc(c.name) + (still ? ', still on' : ', busiest') : still ? 'Still on' : 'Busiest'} ${esc(when)}:</b> ` + mvBusy(m, R)
      : still ? `<b>Nothing still on ${esc(when)}:</b> ${m.T.goneMap} ended on the ${esc(c.name)} map`
      : `<b>Quiet ${esc(when)}:</b> nothing on the ${esc(c.name)} map`;
  }
  return `<div class="loud${sub ? ' second' : ''}" id="${sub ? 'mvloud2' : 'mvloud'}"><p>${t}</p></div>`;
}

/* ---------- the map: stained glass ---------- */
const mvClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MV_HUE = {v: 'gv', i: 'gi'};
const mvStep = n => n <= 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4;   // the 5 glow steps
function mvGlass(m, L, cu, skip){
  const c = m.c, W = L.w, H = L.h;
  let defs = `<filter id="mv-ggrain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -.62" result="a"/><feFlood style="flood-color:var(--white)" result="f"/><feComposite in="f" in2="a" operator="in"/></filter>`
    + `<linearGradient id="mv-gsheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--white)" stop-opacity="0"/><stop offset=".34" style="stop-color:var(--white)" stop-opacity="0"/><stop offset=".42" style="stop-color:var(--white)" stop-opacity=".07"/><stop offset=".47" style="stop-color:var(--white)" stop-opacity="0"/><stop offset=".56" style="stop-color:var(--white)" stop-opacity=".04"/><stop offset=".6" style="stop-color:var(--white)" stop-opacity="0"/></linearGradient>`
    + `<filter id="mv-gblur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2"/></filter><filter id="mv-gblur2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter>`
    + `<linearGradient id="mv-gwat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--g-water-hi)"/><stop offset="1" style="stop-color:var(--g-water)"/></linearGradient>`
    + `<radialGradient id="mv-gcamp" cx=".5" cy=".5" r=".6"><stop offset="0" style="stop-color:var(--g-campus-core)" stop-opacity=".85"/><stop offset="1" style="stop-color:var(--g-campus)" stop-opacity=".1"/></radialGradient>`;
  let halos = '', panes = '', leads = '', pk = '', strips = '', pieces = '';
  c.ds.forEach(d => {
    const g = cu ? d.c : d.m; if (!g) return;
    const s = mvStep(m.by[d.k].n), h = d.h ? ' h' + d.h : '', T = MV_HUE[d.h] || 'g';
    if (g.z) {
      const bb = g.bb || [0, 0, W, H], a = g.a || [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2];
      const r = mvClamp(Math.max(bb[2] - bb[0], bb[3] - bb[1]) * .5, cu ? 44 : 30, cu ? 150 : 118);
      defs += `<radialGradient id="mv-lit-${d.k}" gradientUnits="userSpaceOnUse" cx="${a[0]}" cy="${a[1]}" r="${r}"><stop offset="0" style="stop-color:var(--${T}-core)"/><stop offset=".42" style="stop-color:var(--${T}-mid)" stop-opacity=".7"/><stop offset="1" style="stop-color:var(--${T}-pane)" stop-opacity="0"/></radialGradient><clipPath id="mv-cp-${d.k}"><path d="${g.z}"/></clipPath>`;
      if (s >= 3) halos += `<path class="halo s${s}${h}" d="${g.z}"/>`;
      panes += `<path class="pane s${s}${h}" d="${g.z}"/><path class="lit s${s}" d="${g.z}" fill="url(#mv-lit-${d.k})"/><path class="rim s${s}${h}" d="${g.z}" clip-path="url(#mv-cp-${d.k})"/>`;
      /* the city map: a lit pane is cut along its own streets into tinted pieces; an empty pane stays one faint sheet */
      if (!cu && s >= 1 && g.gp) pieces += `<g class="gpz">${g.gp.map((p, i) => p ? `<path class="gpc gpc${i + 1}" d="${p}"/>` : '').join('')}${g.gx ? `<path class="gcut" d="${g.gx}"/>` : ''}</g>`;
      leads += `<path class="zlead${MV.pick === d.k ? ' zpk' : ''}" d="${g.z}"/><path class="zlead-h" d="${g.z}"/>`;
    }
    if (g.s && d.lit) strips += g.s;
    if (g.s && MV.pick === d.k) pk += `<path class="gst-pk" d="${g.s}"/>`;
  });
  const lay = (cls, k) => L[k] ? `<path class="${cls}" d="${L[k]}"/>` : '';
  const labs = (L.lab || []).map(([t, x, y, r], i) => skip && skip.has(i) ? '' : `<text class="fwl" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" transform="rotate(${r} ${x} ${y})">${esc(t)}</text>`).join('');
  const st = (L.strip || '') + strips;
  return `<svg class="base" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(c.name)} by district, ${esc(mvOn(m.k))}"><defs>${defs}</defs>`
    + `<rect class="gbg" width="${W}" height="${H}"/>${lay('gwat', 'water')}<g filter="url(#mv-gblur2)">${halos}</g>${panes}`
    + (L.campus ? `<path class="gcamp" d="${L.campus}"/><path class="gcamp-lit" d="${L.campus}" fill="url(#mv-gcamp)"/>` : '')
    + (cu ? (L.pc || []).map((d, i) => d ? `<path class="gpc gpc${i}" d="${d}"/>` : '').join('') : pieces)
    + (L.river ? `<path class="griv-l" d="${L.river}"/><path class="griv" d="${L.river}"/>` : '') + lay('gsm', 'small')
    + (L.major ? `<path class="gmj" d="${L.major}"/><path class="gmj-h" d="${L.major}"/>` : '')
    + (L.freeway ? `<path class="gfw" d="${L.freeway}"/><path class="gfw-c" d="${L.freeway}"/>` : '')
    + leads + lay('gwat-l', 'water') + lay('gcamp-l', 'campus')
    + (st ? `<path class="gst-l" d="${st}"/><path class="gst-g" d="${st}"/><path class="gst" d="${st}"/><path class="gst-c" d="${st}"/>` : '')
    + `<rect class="ggrain" width="${W}" height="${H}" filter="url(#mv-ggrain)"/><rect class="gsheen" width="${W}" height="${H}" fill="url(#mv-gsheen)"/>`
    + pk + labs + `<rect class="gedge" x="1" y="1" width="${W - 2}" height="${H - 2}"/></svg>`;
}
/* which marks show: on the city map the plate stands in for its members, in the close-up each gets its own badge. A district
   with nothing (under the filters) gets no badge, only its faint name; an empty far place gets no chip at all. */
function mvMarks(m, cu){
  const out = [];
  m.c.ds.forEach(d => {
    const g = cu ? d.c : d.m; if (!g) return;
    const n = m.by[d.k].n;
    if (!cu && g.ch) { if (n > 0) out.push({t: 'chip', d, g}); }
    else if (g.b && (!cu || g.bd)) out.push({t: n > 0 ? 'bdg' : 'zero', d, g});
  });
  return out;
}
function mvAria(m, d, n){
  const v = mvVibe(m, [d.k]), np = m.by[d.k].party.length;
  return `${d.n}, ${n} ${mvOn(m.k)}` + (np ? `, ${np} at private addresses` : '') + (v ? `, top vibe ${VB[v].l}` : '') + '. Tap for minutes from here and its flyers.';
}
function mvBadge(m, d, g, cu, NP){
  const c = m.c, n = m.by[d.k].n, on = MV.pick === d.k;
  let cls = `bdg s${mvStep(n)}`, inner, lab;
  if (MV.pick && !on) {
    const r = mvRow(c, MV.pick, d.k);
    cls += ' min' + (mvWalk(r) ? ' walk' : ''); inner = mvFlip(r);
    lab = `${d.n}, ${(r || [0, 'far'])[1]} from ${mvDist(m.ck, MV.pick).n}`;
  } else { inner = `<span class="bv">${mvEmo(mvVibe(m, [d.k]))}</span><b class="bn">${n}</b>`; lab = mvAria(m, d, n); }
  if (on) cls += ' on';
  if (cu && g.bd === 'partial') cls += ' part';
  return `<button type="button" class="${cls}${mvDim(NP, d.k)}" style="left:${g.b[0]}px;top:${g.b[1]}px" data-mvpick="${d.k}" data-mvk="${d.k}" aria-label="${esc(lab)}">${inner}</button>`;
}
function mvChip(m, d, g, NP){
  const c = m.c, n = m.by[d.k].n, on = MV.pick === d.k, r = on ? null : mvRow(c, MV.pick || c.chipFrom.key, d.k);
  const lab = `${d.n}, ${n} ${mvOn(m.k)}, ${on ? 'picked' : (r ? r[1] : 'far') + ' from ' + (MV.pick ? mvDist(m.ck, MV.pick).n : c.chipFrom.name)}`;
  return `<button type="button" class="chip s${mvStep(n)}${on ? ' on' : ''}${g.ch.top ? ' top' : ''}${mvDim(NP, d.k)}" style="left:${g.ch.x}px;top:${g.ch.y}px" data-mvpick="${d.k}" data-mvk="${d.k}" aria-label="${esc(lab)}"><span class="ch1"><b class="bn">${n}</b><span class="bv">${mvEmo(mvVibe(m, [d.k]))}</span></span><span class="ch2">${on ? 'from here' : esc(r ? r[1] : 'far')}</span></button>`;
}
function mvPlate(m, p, NP){
  const mem = p.members.filter(k => m.by[k]), n = mem.reduce((a, k) => a + m.by[k].n, 0), inside = MV.pick && p.members.includes(MV.pick);
  let cls = `plate s${mvStep(n)}`, l1 = p.label, l2, lab;
  if (inside) {
    const d = mvDist(m.ck, MV.pick);
    cls += ' on' + (d.l.length > 9 ? ' wide' : ''); l1 = d.l;
    l2 = `<b class="bn">${m.by[d.k].n}</b><span class="bv">${mvEmo(mvVibe(m, [d.k]))}</span>`;
    lab = `${d.n} is picked, inside ${p.label}. Tap to step in.`;
  } else if (MV.pick) {
    const r = mvPlateMin(m.c, p, MV.pick);
    cls += ' min' + (mvWalk(r) ? ' walk' : '');
    l2 = `<span class="pmin">${r ? (mvWalk(r) ? 'walk ' + esc(mvNum(r)) : esc(mvNum(r)) + ' min') : 'far'}</span>`;
    lab = `${p.label}, ${r ? r[1] : 'far'} from ${mvDist(m.ck, MV.pick).n}. Tap to step in.`;
  } else {
    l2 = n ? `<b class="bn">${n}</b><span class="bv">${mvEmo(mvVibe(m, mem))}</span>` : '<span class="pmin">quiet</span>';
    lab = `${p.label}, ${n} ${mvOn(m.k)} in ${mem.length} districts, the bar strips. Tap to step in.`;
    if (!n) cls += ' quiet';
  }
  if (NP && NP.on && !MV.pick && !p.members.some(k => NP.keys.includes(k))) cls += ' dim';
  return `<button type="button" class="${cls}" style="left:${p.x}px;top:${p.y}px" data-mvplate="${esc(p.k)}" data-mvk="plate" aria-label="${esc(lab)}"><span class="pl1">${esc(l1)}</span><span class="pl2">${l2}</span></button>`;
}
function mvName(d, g, t, NP, at0){
  const at = at0 || (t === 'zero' ? g.b : g.nm);
  if (!at) return '';
  const cls = t === 'chip' ? 'ed' : d.lit ? 'st' : d.camp ? 'cp' : 'zn';
  return `<span class="nm ${cls}${t === 'zero' ? ' zero' : ''}${mvDim(NP, d.k)}" style="left:${at[0]}px;top:${at[1]}px" data-mvk="${d.k}">${esc(d.l)}</span>`;
}
function mvOver(m, L, cu, marks, NP){
  const W = L.w, H = L.h;
  let s = '';
  marks.forEach(({t, d, g}) => {
    const dim = mvDim(NP, d.k) ? ' class="dim"' : '';
    if (t === 'bdg' && g.ld) { const [x1, y1, x2, y2] = g.ld; s += `<g${dim}><line class="ldr" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/></g>`; }
    if (t === 'chip' && !g.ch.top) {
      const x = g.ch.x, y = g.ch.y;
      let x1 = x, y1 = y, ex = x, ey = y, tri;
      if (g.ch.side === 's') { y1 = y + 22; ey = H; tri = `${x - 6},${H + 1} ${x + 6},${H + 1} ${x},${H + 8}`; }
      else if (g.ch.side === 'n') { y1 = y - 22; ey = 0; tri = `${x - 6},-1 ${x + 6},-1 ${x},-8`; }
      else if (g.ch.side === 'w') { x1 = x - 42; ex = 0; tri = `-1,${y - 6} -1,${y + 6} -8,${y}`; }
      else { x1 = x + 42; ex = W; tri = `${W + 1},${y - 6} ${W + 1},${y + 6} ${W + 8},${y}`; }
      s += `<g${dim}>` + (Math.hypot(ex - x1, ey - y1) > 3 ? `<line class="econ" x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}"/>` : '') + `<polygon class="earr" points="${tri}"/></g>`;
    }
  });
  return `<svg class="over" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${s}</svg>`;
}
/* the gold stop circles: each touches a corner of its own mark, at the first corner that clears every other mark by 6 px and
   the frame's corner ornaments by 8 (the mock's own layout rule, worked out here because a night is his) */
const MV_CW = 6.71, MV_NH = 16.65, MV_SR = 11;
const mvNameRect = (t, x, y, pad, track) => { const w = String(t).length * (MV_CW + (track || 0) * 11) + 2 * (pad == null ? 3 : pad); return [x - w / 2, y - MV_NH / 2, x + w / 2, y + MV_NH / 2]; };
const mvGap = (a, b) => { const dx = Math.max(a[0] - b[2], b[0] - a[2]), dy = Math.max(a[1] - b[3], b[1] - a[3]); return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy); };
const mvCorners = (W, H) => [[-10, -10, 20, 20], [W - 20, -10, W + 10, 20], [-10, H - 20, 20, H + 10], [W - 20, H - 20, W + 10, H + 10]];
function mvItems(m, cu, marks){
  const it = [];
  marks.forEach(({t, d, g, at: zat}) => {
    if (t === 'chip') it.push({k: d.k, t, r: [g.ch.x - 42, g.ch.y - 22, g.ch.x + 42, g.ch.y + 22]});
    else if (t === 'bdg') it.push({k: d.k, t, r: [g.b[0] - 22, g.b[1] - 22, g.b[0] + 22, g.b[1] + 22]});
    const at = t === 'zero' ? (zat || g.b) : g.nm;
    if (at) it.push({k: d.k, t: 'nm', r: mvNameRect(d.l, at[0], at[1])});
  });
  if (!cu) {
    m.c.plates.forEach(p => { const pd = MV.pick && p.members.includes(MV.pick) && mvDist(m.ck, MV.pick), hw = pd && pd.l.length > 9 ? 48 : 38;   // a picked strip's name widens the plate
      it.push({k: 'plate', t: 'plate', r: [p.x - hw, p.y - 22, p.x + hw, p.y + 22]}); });
    (m.c.campusNames || []).forEach(([t, x, y]) => it.push({k: 'camp', t: 'nm', r: mvNameRect(t, x, y, 4, .18)}));
  }
  return it;
}
/* the freeway names against the night's words and marks. A name is a box (JetBrains Mono 700 at 11 px, .06 em tracking, with its
   lead stroke) turned with its road; mvHit asks whether it touches a square box (the separating axis test, grown by pad px). */
const MV_FW = 7.26;
function mvFwBox(t, x, y, r){
  const w = String(t).length * MV_FW + 4, h = 14, a = r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([dx, dy]) => [x + dx * c - dy * s, y + dx * s + dy * c]);
}
function mvHit(P, R, pad){
  const r = [R[0] - pad, R[1] - pad, R[2] + pad, R[3] + pad], Q = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
  const ax = [[1, 0], [0, 1], [P[1][0] - P[0][0], P[1][1] - P[0][1]], [P[3][0] - P[0][0], P[3][1] - P[0][1]]];
  return ax.every(([ux, uy]) => { const pa = P.map(([x, y]) => x * ux + y * uy), qa = Q.map(([x, y]) => x * ux + y * uy);
    return Math.max(...pa) >= Math.min(...qa) && Math.max(...qa) >= Math.min(...pa); });
}
/* an empty district's faint name sits on its badge spot (the mock's); when that touches a freeway name it sits on its name spot,
   which the build laid out clear of every freeway name (state/map/make_map_static.py, 'each badge as if lit') */
function mvZeroSpots(marks, L){
  const fw = (L.lab || []).map(([t, x, y, r]) => mvFwBox(t, x, y, r)), hits = (at, l) => fw.some(P => mvHit(P, mvNameRect(l, at[0], at[1]), 1));
  marks.forEach(mk => { if (mk.t === 'zero') mk.at = mk.g.nm && hits(mk.g.b, mk.d.l) && !hits(mk.g.nm, mk.d.l) ? mk.g.nm : mk.g.b; });
}
/* the freeway names left out tonight: any that touches a district's name, a badge, a far chip, the plate, a campus name or a gold
   stop circle (the mock dropped 71 the same way when its night's stop sat on it). The set holds their places in L.lab. */
function mvFwSkip(m, L, cu, marks, stops){
  const R = mvItems(m, cu, marks).map(x => x.r).concat((stops || []).map(([x, y]) => [x - MV_SR, y - MV_SR, x + MV_SR, y + MV_SR])), skip = new Set();
  (L.lab || []).forEach(([t, x, y, r], i) => { const P = mvFwBox(t, x, y, r); if (R.some(q => mvHit(P, q, 1))) skip.add(i); });
  return skip;
}
function mvSpot(at, half, own, items, W, H){
  const [x, y] = at, [hw, hh] = half;
  let best = null, bestGap = -1e9;
  /* the four corners touching the mark first (the mock's rule); when none clears every mark by 6, the same four corners 5 and 10
     px further out, then the one that clears the most (review 10/29: a crowded close-up put a circle on a name) */
  const ring = o => [[x - hw - o, y - hh - o], [x + hw + o, y - hh - o], [x + hw + o, y + hh + o], [x - hw - o, y + hh + o]];
  for (const [cx, cy] of ring(MV_SR - 3).concat(ring(MV_SR + 2), ring(MV_SR + 7))) {
    const r = [cx - MV_SR, cy - MV_SR, cx + MV_SR, cy + MV_SR];
    if (r[0] < 2 || r[1] < 2 || r[2] > W - 2 || r[3] > H - 2) continue;
    if (mvCorners(W, H).some(cb => mvGap(r, cb) < 8)) continue;
    const gap = Math.min(1e9, ...items.filter(it => !(it.k === own && it.t !== 'nm')).map(it => mvGap(r, it.r)));
    if (gap >= 6) return [cx, cy];
    if (gap > bestGap) { best = [cx, cy]; bestGap = gap; }       // no corner clears every mark by 6: the one that clears the most (review 10/29)
  }
  return best || ring(MV_SR - 3)[0];
}
function mvEdge(a, b, W, H, inset){     // where the line from a (inside the frame) to b (outside) leaves the frame, pulled back inset px
  const dx = b[0] - a[0], dy = b[1] - a[1];
  let t = 1;
  if (dx > 0) t = Math.min(t, (W - a[0]) / dx); if (dx < 0) t = Math.min(t, -a[0] / dx);
  if (dy > 0) t = Math.min(t, (H - a[1]) / dy); if (dy < 0) t = Math.min(t, -a[1] / dy);
  const len = Math.hypot(dx, dy) || 1, ti = Math.max(0, t - inset / len);
  return [a[0] + dx * ti, a[1] + dy * ti];
}
const mvExit = (dx, dy, hw, hh) => Math.min(dx ? hw / Math.abs(dx) : 1e9, dy ? hh / Math.abs(dy) : 1e9, 1);
function mvNightLayer(m, L, cu, NP, marks){
  if (!NP || !NP.on || MV.pick) return {svg: '', html: '', stops: []};
  const c = m.c, W = L.w, H = L.h, items = mvItems(m, cu, marks), M = [];
  NP.placed.forEach(st => {
    const d = mvDist(m.ck, st.k), g = d && (cu ? d.c : d.m), p = !cu && mvPlateOf(c, st.k);
    if (p) M.push({st, at: [p.x, p.y], half: [38, 22], own: 'plate'});        // a downtown stop rides on the plate on the city map
    else if (g && !cu && g.ch) M.push({st, at: [g.ch.x, g.ch.y], half: [42, 22], own: st.k});
    else if (g && g.b && (!cu || g.bd)) M.push({st, at: g.b, half: [22, 22], own: st.k});
    else if (cu && d && d.m && c.cuRect) {                                      // off the close-up: carried in from the city map
      const q = d.m.ch ? [d.m.ch.x, d.m.ch.y] : d.m.b, R = c.cuRect;
      if (q) M.push({st, at: [(q[0] - R[0]) * W / R[2], (q[1] - R[1]) * H / R[3]], half: [0, 0], off: true});
    }
  });
  const inF = p => p[0] >= 0 && p[0] <= W && p[1] >= 0 && p[1] <= H;
  let legs = '', html = '';
  for (let i = 0; i + 1 < M.length; i++) {
    const A = M[i], B = M[i + 1], dx = B.at[0] - A.at[0], dy = B.at[1] - A.at[1];
    const ta = A.off ? 0 : mvExit(dx, dy, A.half[0] + 3, A.half[1] + 3), tb = B.off ? 0 : mvExit(dx, dy, B.half[0] + 3, B.half[1] + 3);
    if (ta + tb >= 1) continue;
    const pts = `${(A.at[0] + dx * ta).toFixed(1)},${(A.at[1] + dy * ta).toFixed(1)} ${(B.at[0] - dx * tb).toFixed(1)},${(B.at[1] - dy * tb).toFixed(1)}`;
    legs += `<polyline class="leg-c" points="${pts}"/><polyline class="leg" points="${pts}"/>`;
  }
  const stops = [];
  const put = (mk, at) => {
    items.push({k: '_stop', t: 'stop', r: [at[0] - MV_SR, at[1] - MV_SR, at[0] + MV_SR, at[1] + MV_SR]});
    stops.push(at);
    html += `<span class="stopn" style="left:${at[0].toFixed(1)}px;top:${at[1].toFixed(1)}px" aria-hidden="true">${mk.st.n}</span>`;
  };
  /* a stop off the close-up comes in at the frame edge along its leg; with no neighbor on the close-up (review 10/29: Lady Bird
     Lake trail went missing), along the line from the middle toward its spot on the city map. It slides in along that line
     until it clears every mark and word by 3 px and every other stop by 4 (else every other stop only). */
  const clear = (p, all) => { const r = [p[0] - MV_SR, p[1] - MV_SR, p[0] + MV_SR, p[1] + MV_SR];
    return items.every(x => x.t === 'stop' ? mvGap(r, x.r) >= 4 : !all || mvGap(r, x.r) >= 3); };
  M.forEach((mk, i) => {
    if (!mk.off) return;
    const nb = [M[i - 1], M[i + 1]].find(x => x && !x.off && inF(x.at)), a0 = nb ? nb.at : [W / 2, H / 2];
    const tries = [15, 28, 41, 54, 67, 80].map(inset => mvEdge(a0, mk.at, W, H, inset));
    put(mk, tries.find(p => clear(p, true)) || tries.find(p => clear(p, false)) || tries[0]);
  });
  M.forEach(mk => { if (!mk.off) put(mk, mvSpot(mk.at, mk.half, mk.own, items, W, H)); });
  return {svg: `<svg class="legs" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${legs}</svg>`, html, stops};
}
function mvZoomVal(){    // a phone narrower than 375: the whole framed map steps down (never under .7), words and all.
  // Wider than the frame (an iPad, a laptop; 10/29, his "edge to edge, with a little space"): it steps UP to fill the
  // column it sits in, the frame 10 px past the column on each side as on a phone, so the map keeps a little edge.
  const w = document.documentElement.clientWidth || 375;
  if (w < 375) return Math.max(.7, (w - 12) / 363);
  const col = document.querySelector('.day') || document.querySelector('.wall'), cs = col && getComputedStyle(col);
  const cw = col ? col.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0) : w - 32;
  const z = (cw + 20) / 363;
  return z > 1.02 ? Math.min(z, 2.4) : 1;
}
function mvZoom(toprail){
  if (typeof document === 'undefined' || !document.documentElement) return '';
  const z = mvZoomVal();
  if (z === 1) return '';
  if (z < 1) return ` style="zoom:${z.toFixed(3)}"`;
  const m = n => (n / z).toFixed(2) + 'px';   // margins in the zoomed frame's own units, so they land where the unzoomed ones do
  return ` style="zoom:${z.toFixed(3)};margin:${m(toprail ? 24 : 10)} ${m(-10)} ${m(8)}"`;
}
function mvMapHTML(m, NP){
  const c = m.c, cu = !!(MV.cu && c.cu), L = cu ? c.cu : c.mp, H = L.h, marks = mvMarks(m, cu);
  mvZeroSpots(marks, L);
  let html = '';
  marks.forEach(({t, d, g, at}) => { html += mvName(d, g, t, NP, at); });
  if (!cu) (c.campusNames || []).forEach(([t, x, y]) => { html += `<span class="nm camp" style="left:${x}px;top:${y}px" data-mvk="camp">${esc(t)}</span>`; });
  marks.forEach(({t, d, g}) => { if (t === 'chip') html += mvChip(m, d, g, NP); else if (t === 'bdg') html += mvBadge(m, d, g, cu, NP); });
  if (!cu) c.plates.forEach(p => { html += mvPlate(m, p, NP); });
  const nl = mvNightLayer(m, L, cu, NP, marks);
  html += nl.html + `<span class="osm">${esc(MAPD.attribution || '© OpenStreetMap contributors')}</span>`;
  const toprail = !cu && marks.some(x => x.t === 'chip' && x.g.ch.top);
  const lvl = c.key + (cu ? '/cu' : ''), fresh = MV.lvl && MV.lvl !== lvl && !mvReduce();
  MV.lvl = lvl;
  const skip = mvFwSkip(m, L, cu, marks, nl.stops);
  return `<div class="mapfit${toprail ? ' toprail' : ''}"${mvZoom(toprail)}><div class="mapbox glass${cu ? ' cu' : ''}" style="height:${H + 20}px"><div class="stage${fresh ? ' fresh' : ''}" style="width:${L.w}px;height:${H}px">${mvGlass(m, L, cu, skip)}${mvOver(m, L, cu, marks, NP)}${nl.svg}${html}</div></div></div>`;
}
function mvCap(m, NP){
  const c = m.c, cu = !!(MV.cu && c.cu), edge = !cu && mvMarks(m, false).some(x => x.t === 'chip');
  let left;
  if (cu) left = `Close-up: ${esc(mvPlateWord(c.plates[0]))} ${esc(c.name)}`;
  else if (NP && NP.on && !MV.pick) left = 'Gold circles: your stops, in time order';
  else if (edge) left = `Edge: minutes from ${esc(MV.pick ? mvDist(m.ck, MV.pick).n : c.plates.length ? 'downtown' : c.chipFrom.name)}`;
  else left = 'Tap a badge for minutes from there';
  return `<div class="mapcap"><span>${left}</span>${MV.cu || MV.pick ? `<button type="button" class="back" data-mvback>All of ${esc(c.name)}</button>` : ''}</div>`;
}

/* ---------- under the map: the district's flyers, your night, the board, the trays ---------- */
function mvPickHTML(m){
  const x = MV.pick && m.by[MV.pick];
  if (!x) return '';
  const d = x.d, A = absNow(), L = x.pub.slice().sort(byStart(A)), np = x.party.length, nd = x.done.length;
  order = L.map(it => it.id);              // a flyer opened here swipes through this district only
  return `<section class="plist" aria-label="${esc(d.n)}"><div class="lbl"><span><b>${esc(d.n)}</b> · ${x.n}</span><em>${esc(d.w)}</em></div>`
    + `<div class="rm-g">${L.map(it => nlRow(it, A)).join('')}${np ? `<p class="pl-priv">${esc(mvPartyLine(np))}</p>` : ''}${!L.length && !np ? `<p class="pl-none">${nd ? 'Nothing still on' : 'Nothing'} here ${esc(mvOn(m.k))}.</p>` : ''}</div>`
    + (nd ? `<button type="button" class="more" data-mvdone>Show ${nd} that ended here</button>` : '')       // tonight's ended ones, folded the List's way
    + (x.films ? `<p class="pl-note">+ ${x.films} film ${mvPl(x.films, 'screening', 'screenings')} here, not counted (films are out of the counts).</p>` : '') + '</section>';
}
function mvNightHTML(m, NP){
  if (!NP) return '';
  if (NP.away) { const nm = MAPD.cities[NP.away].name; return `<p class="nnote"><span>Your night is in ${esc(nm)}.</span><button type="button" class="back" data-area="${NP.away}">Open ${esc(nm)}</button></p>`; }
  const A = absNow();
  let li = '';
  NP.stops.forEach((s, i) => {
    const it = s.it, d = s.k ? mvDist(m.ck, s.k) : null, priv = mvPriv(it);
    const name = priv ? 'A party at a private address' : it.n, room = priv ? 'address on the flyer' : (it.vs || '');
    li += `<li><span class="no${s.k ? '' : ' off'}" aria-hidden="true">${s.n}</span><button type="button" class="rm-ln" data-open="${esc(it.id)}"><span class="rm-t">${it.s != null ? hm(it.s) : 'TBA'}</span><span class="rm-n">${esc(name)}<small>${esc([room, d ? d.n : 'not on the map'].filter(Boolean).join(' · '))}</small></span><span class="rm-c">${esc(status(it, A).t || '')}</span></button></li>`;
    const lg = NP.legs.find(l => l.a === s), nx = NP.stops[i + 1];
    if (lg && nx && lg.b === nx) li += `<li class="lg${lg.tight ? ' tight' : ''}">${esc(lg.r ? (lg.walk ? lg.r[1] : lg.r[1] + ' drive') : 'a drive')}${lg.tight ? ' · tight' : ''}</li>`;
  });
  return `<section class="nightc" aria-label="Your night"><div class="lbl"><span><b>Your night</b></span><em>${esc(NP.token)}${NP.home != null ? ' · home around ' + esc(hm(NP.home)) : ''}</em></div><div class="rm-g"><ol class="mvnl">${li}</ol></div></section>`;
}
function mvBoardHTML(m){
  const c = m.c, crowd = mvCrowd(m.ck), lit = m.R.filter(r => r.n > 0), quiet = m.R.filter(r => r.n === 0), pd = MV.pick && mvDist(m.ck, MV.pick);
  const rows = lit.map(({d, n}) => {
    const on = MV.pick === d.k, np = m.by[d.k].party.length;
    let right;
    if (on) right = '<span class="br-m walk">picked</span>';
    else if (pd) { const r = mvRow(c, MV.pick, d.k); right = `<span class="br-m${mvWalk(r) ? ' walk' : ''}">${esc(r ? r[1] : '')}</span>`; }
    else right = `<span class="br-e" aria-hidden="true">${mvEmo(mvVibe(m, [d.k]))}</span>`;
    return `<button type="button" class="brow s${mvStep(n)}${on ? ' on' : ''}" data-mvpick="${d.k}" data-mvfrom="board"><span class="br-n"><b>${esc(d.n.toUpperCase())} <i>${n}</i></b> · ${esc(d.w)}<small>${esc(crowd[d.k] || '')}</small>${np ? `<small class="br-pl">${esc(mvPartyLine(np))}</small>` : ''}</span>${right}</button>`;
  }).join('');
  const q = quiet.length ? `<p class="quiet-l"><b>${m.live && m.T.goneMap ? 'Nothing still on' : 'Quiet ' + esc(mvWhen(m.k))}</b>${quiet.map(r => esc(r.d.n)).join(', ')}</p>` : '';
  return `<section class="board" aria-label="Every district"><div class="lbl"><span><b>Every district</b> · ${lit.length} lit</span><em>${pd ? 'minutes from ' + esc(pd.n) : 'busiest first'}</em></div><div class="rm-g">${rows}${q}</div>`
    + `<p class="pl-note">Each line comes from a month of that district's flyers: what kind of rooms, and when most start.</p></section>`;
}
const mvTown = it => /\bgruene\b/i.test(String(it.vf || '') + ' ' + String(it.n || '')) ? 'Gruene' : String(it.c || '').trim();
function mvRooms(list){      // the rooms of public flyers, busiest first; never a street address, never a placeholder, never a list of rooms
  const by = {};
  list.forEach(it => { const r = String(it.vs || '').trim(); if (!r || r.includes(' / ') || STREET_RX.test(r) || houseNum(r) || MV_PLACEHOLDER.test(r)) return; (by[r] = by[r] || []).push(it); });
  return Object.keys(by).sort((a, b) => (by[b].length - by[a].length) || mvOrd(by[a].slice().sort(mvOrd)[0], by[b].slice().sort(mvOrd)[0]));
}
function mvTraysHTML(m){
  const T = m.T, out = [];
  if (T.addr) out.push(['addr', 'Address on the flyer', T.addr, `${T.addr} ${mvPl(T.addr, 'flyer gives', 'flyers give')} a private place: a home, a co-op house or a bare street address. They stay off the map; the address is on the flyer.`]);
  if (T.held + T.noroom) {
    const b = [];
    if (T.held) b.push(`${T.held} ${mvPl(T.held, 'flyer says', 'flyers say')} the place comes later or by DM`);
    if (T.noroom) b.push(`${T.noroom} ${mvPl(T.noroom, 'names', 'name')} no room yet`);
    out.push(['later', 'Location drops later', T.held + T.noroom, b.join(', and ') + '.']);
  }
  if (T.else.length) {
    const n = T.else.length, rooms = mvRooms(T.else).slice(0, 4), f = T.efilms;
    out.push(['else', `Elsewhere in ${m.c.name}`, n, `${n} ${mvPl(n, 'flyer is', 'flyers are')} in rooms not sorted into a district yet${rooms.length ? ', like ' + rooms.join(', ') : ''}.`
      + (f ? ` ${f} more ${mvPl(f, 'is a film screening', 'are film screenings')}, out of the counts.` : '')]);
  }
  if (T.road.length) {
    const tw = {}, pub = T.road.filter(it => !mvPriv(it));
    pub.forEach(it => { const t = mvTown(it) || 'another town'; tw[t] = (tw[t] || 0) + 1; });
    const names = Object.keys(tw).sort((a, b) => tw[b] - tw[a]).map(t => `${t} ${tw[t]}`), np = T.road.length - pub.length;
    out.push(['road', 'Road towns', T.road.length, `${T.road.length} ${mvPl(T.road.length, 'flyer is', 'flyers are')} in towns off the ${m.c.name} map${names.length ? ': ' + names.join(', ') : ''}${np ? `, and ${np} at ${mvPl(np, 'a private address', 'private addresses')}` : ''}. They are on the I-35 card under All.`]);
  }
  if (T.own + T.run) {
    const b = [];
    if (T.run) b.push(`${T.run} from the house calendar`);
    if (T.own) b.push(`${T.own} of your own`);
    const one = T.own + T.run === 1;
    out.push(['off', 'Not on the map', T.own + T.run, b.join(' and ') + `: no district for ${one ? 'it' : 'them'} yet. ${one ? 'It is' : 'They are'} in List.`]);
  }
  if (!out.length) return '';
  return `<div class="trays">${out.map(([k, l, n, x]) => `<button type="button" class="tray" data-mvtray="${k}" aria-expanded="${!!MV.open[k]}"><span>${esc(l)}</span><i>${n}</i></button>${MV.open[k] ? `<p class="tray-x">${esc(x)}</p>` : ''}`).join('')}</div>`;
}
function mvCityHTML(ck, sub){
  const m = mvNight(cur, ck), NP = mvPlan(m);
  if (MV.pick && !m.by[MV.pick]) MV.pick = null;
  if (MV.cu && !m.c.cu) MV.cu = false;
  order = [];
  const h = mvLoudHTML(m, sub, NP && !NP.away ? NP : null) + mvMapHTML(m, NP && !NP.away ? NP : null) + mvCap(m, NP && !NP.away ? NP : null)
    + mvPickHTML(m) + mvNightHTML(m, NP) + mvBoardHTML(m) + mvTraysHTML(m);
  if (!MV.pick && NP && NP.stops) order = NP.stops.map(s => s.it.id);
  return h;
}

/* ---------- All and Road: the corridor ---------- */
function mvTotals(k){
  const city = {}, town = {}, live = mvLive(k), A = live ? absNow() : 0;
  let roadN = 0, roadPriv = 0, gone = 0;
  MV_CITIES.forEach(ck => { city[ck] = 0; });
  ITEMS.forEach(it => {
    if (it.d !== k || it.mine || !mvPass(it)) return;
    if (live && mvGone(it, A)) { gone++; return; }        // tonight: ended or called off
    if (mvRoadTown(it)) { roadN++; if (mvPriv(it)) roadPriv++; else { const t = mvTown(it) || 'another town'; town[t] = (town[t] || 0) + 1; } return; }
    if (it.a in city) city[it.a]++;
  });
  return {city, town, roadN, roadPriv, gone, live};
}
function mvTownList(tot){
  const T = ((MAPD.corridor || {}).road || {}).towns || [], low = {};
  Object.keys(tot.town).forEach(n => { low[n.toLowerCase()] = n; });
  const out = T.map(t => ({n: t.n, mf: t.mf || null, along: t.along, route: t.route || '', t: tot.town[low[String(t.n).toLowerCase()]] || 0}));
  Object.keys(tot.town).forEach(n => { if (!T.some(t => String(t.n).toLowerCase() === n.toLowerCase())) out.push({n, mf: null, along: null, route: '', t: tot.town[n]}); });
  return out;
}
function mvCorridorHTML(tot){
  const co = MAPD.corridor;
  if (!co || !co.cities) return '';
  const W = 305, X0 = 30, X1 = 275, xOf = a => X0 + (X1 - X0) * a, half = 22;
  const city = {}; co.cities.forEach(x => { city[x.k] = x; });
  const leg = (a, b) => (co.legs || []).find(l => l.a === a && l.b === b);
  const lit = mvTownList(tot).filter(t => t.t > 0 && t.along > 0 && t.along < 1).sort((a, b) => a.along - b.along);
  const dots = lit.map(t => xOf(t.along));
  /* each leg's minutes ride on its own stretch of road, clear of the town dots; a stretch with no room for them puts them
     above the road, between the two cities, and the road steps down to make that room */
  const legs = [['SA', 'SMTX'], ['SMTX', 'ATX']].map(([a, b]) => {
    const l = leg(a, b); if (!l || !city[a] || !city[b]) return null;
    let spans = [[xOf(city[a].along) + half + 3, xOf(city[b].along) - half - 3]];
    dots.forEach(x => { spans = [].concat(...spans.map(([s0, e0]) => x + 8 <= s0 || x - 8 >= e0 ? [[s0, e0]] : [[s0, x - 8], [x + 8, e0]].filter(([p0, q0]) => q0 - p0 > 0))); });
    const best = spans.sort((u, v) => (v[1] - v[0]) - (u[1] - u[0]))[0], mm = /(\d+)/.exec(l.label);
    const on = !!(best && best[1] - best[0] >= 34);
    return {l, n: mm ? mm[1] : '', on, x: on ? (best[0] + best[1]) / 2 : (xOf(city[a].along) + xOf(city[b].along)) / 2};
  }).filter(Boolean);
  const lift = legs.some(g => !g.on) ? 16 : 0, Y = 64 + lift;
  let svg = `<line class="c35" x1="${X0}" y1="${Y}" x2="${X1}" y2="${Y}"/><line class="c35b" x1="${X0}" y1="${Y}" x2="${X1}" y2="${Y}"/>`, tl = '';
  const rows = [];        // town names hang below the road, alternating sides; one that would touch its neighbor steps down a row
  lit.forEach((t, i) => {
    const x = xOf(t.along), w = (t.n.length + 1 + String(t.t).length) * 7.3 + 8;
    let at = null;
    for (let r = 0; r < 4 && !at; r++) for (const right of (i % 2 ? [true, false] : [false, true])) {
      const x0 = right ? x - 1 : x + 1 - w, x1 = x0 + w;
      if (x0 < -14 || x1 > W + 14 || (rows[r] || []).some(([a, b]) => x0 < b + 6 && x1 > a - 6)) continue;
      at = {r, right, x0, x1}; break;
    }
    if (!at) at = {r: rows.length, right: true, x0: x - 1, x1: x - 1 + w};
    (rows[at.r] = rows[at.r] || []).push([at.x0, at.x1]);
    const ly = Y + 34 + at.r * 22;
    svg += `<line class="ctick" x1="${x.toFixed(1)}" y1="${Y + 5}" x2="${x.toFixed(1)}" y2="${ly}"/><circle class="ctown" cx="${x.toFixed(1)}" cy="${Y}" r="5"/>`;
    tl += `<span class="ctl tw" style="left:${(x + (at.right ? -1 : 1)).toFixed(1)}px;top:${ly}px;transform:translate(${at.right ? '0' : '-100%'},-50%)">${esc(t.n.toUpperCase())} ${t.t}</span>`;
  });
  const H = Math.max(116 + lift, Y + 34 + Math.max(0, rows.length - 1) * 22 + 16);
  legs.forEach(g => { tl += `<span class="ctl lg" style="left:${g.x.toFixed(1)}px;top:${g.on ? Y : Y - 35}px" aria-label="${esc(g.l.label)}"><b>${g.n}</b>min</span>`; });
  let nodes = '';
  co.cities.forEach((x, i) => {
    const cx = xOf(x.along), n = tot.city[x.k] || 0;
    nodes += `<button type="button" class="cnode" style="left:${cx.toFixed(1)}px;top:${Y}px" data-area="${x.k}" aria-label="${esc(x.n)}, ${n} ${esc(mvOn(cur))}. Open its map."><b class="bn">${n}</b></button>`;
    const al = i === 0 ? 'left:' + (cx - half).toFixed(1) + 'px;transform:translate(0,-50%)' : i === co.cities.length - 1 ? 'left:' + (cx + half).toFixed(1) + 'px;transform:translate(-100%,-50%)' : 'left:' + cx.toFixed(1) + 'px';
    nodes += `<span class="ctl cty" style="${al};top:${Y - 46 - lift}px">${esc(x.n.toUpperCase())}</span>`;
  });
  const sa = leg('SA', 'ATX');
  return `<section class="corr" aria-label="I-35"><div class="corr-h"><b>On I-35</b><em>tap a city for its map</em></div>`
    + `<div class="corr-d" style="height:${H}px"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${svg}</svg>${tl}${nodes}</div>`
    + `<p class="corr-s">${sa ? `<b>SA to Austin: about ${esc(sa.label.replace(/ drive$/, ''))}.</b>` : ''}${tot.roadPriv ? ' ' + esc(`${tot.roadPriv} ${mvPl(tot.roadPriv, 'private party', 'private parties')} on the road, address on the flyer.`) : ''}</p></section>`;
}
function mvTownsHTML(tot, all){
  const T = mvTownList(tot), lit = T.filter(t => t.t > 0).sort((a, b) => (b.t - a.t) || ((a.along || 0) - (b.along || 0))), rest = T.filter(t => !t.t).sort((a, b) => (a.along || 0) - (b.along || 0));
  const show = all || MV.towns ? lit.concat(rest) : lit, nm = {SA: 'SA', SMTX: 'San Marcos', ATX: 'Austin'};
  const row = t => {
    const ks = t.mf ? Object.keys(t.mf).sort((a, b) => t.mf[a] - t.mf[b]) : [];
    const mins = ks.map((k, i) => i === 0 ? `about ${t.mf[k]} min from ${nm[k] || k}` : `${t.mf[k]} from ${nm[k] || k}`).join(', ');
    return `<div class="rm-ln town"><span class="rm-t">${t.t ? t.t + (cur === night ? ' tonight' : mvPl(t.t, ' flyer', ' flyers')) : ''}</span><span class="rm-n">${esc(t.n)}${mins ? `<small>${esc(mins)}</small>` : ''}</span><span class="rm-c">${esc(String(t.route || '').split(';')[0])}</span></div>`;
  };
  const more = !all && rest.length ? `<div class="trays"><button type="button" class="tray" data-mvtowns aria-expanded="${MV.towns}"><span>${MV.towns ? 'Show only towns with flyers' : `Show ${rest.length} more road towns`}</span><i>${MV.towns ? '' : rest.length}</i></button></div>` : '';
  return `<section aria-label="Road towns"><div class="lbl"><span><b>Road towns</b> · ${tot.roadN} ${esc(mvOn(cur))}</span><em>drive minutes</em></div>${show.length ? `<div class="rm-g">${show.map(row).join('')}</div>` : ''}${more}</section>`;
}
/* All: the corridor card, Leaving from, that city's map, then the road towns (review 10/29: with the towns above it, his city's
   map started 923 px down; the corridor card already shows every lit town on I-35) */
function mvAllHTML(){
  const tot = mvTotals(cur), R = MV_CITIES.map(ck => ({ck, n: tot.city[ck]})).sort((a, b) => b.n - a.n);
  const hc = MV_CITIES.includes(HOME) ? HOME : MV_CITIES[0], still = tot.live && tot.gone > 0, any = R.some(r => r.n > 0), when = esc(mvWhen(cur));
  const head = still && !any ? `<b>Nothing still on ${when}:</b> ${tot.gone} ended`
    : `<b>${still ? (mvFiltered() ? 'Matching, still on' : 'Still on') : mvFiltered() ? 'Matching' : 'Every flyer'} ${when}:</b> ${R.map(r => `${esc(MAPD.cities[r.ck].name)} <i>${r.n}</i>`).join(', ')}`;
  return `<div class="loud" id="mvloud"><p>${head}</p></div>`
    + mvCorridorHTML(tot)
    + `<div class="mvhome"><div class="lbl"><span><b>Leaving from</b></span><em>set on Your path</em></div><div class="seg" role="group" aria-label="Leaving from">${HOMES.filter(([a]) => MV_CITIES.includes(a)).map(([a, l]) => `<button type="button" data-home="${a}" aria-pressed="${hc === a}">${esc(l)}</button>`).join('')}</div></div>`
    + mvCityHTML(hc, true) + mvTownsHTML(tot, false);
}
function mvRoadHTML(){
  const tot = mvTotals(cur), T = mvTownList(tot).filter(t => t.t > 0).sort((a, b) => b.t - a.t);
  return `<div class="loud" id="mvloud"><p><b>On the road ${esc(mvWhen(cur))}:</b> ${T.length ? T.map(t => `${esc(t.n)} <i>${t.t}</i>`).join(', ') : tot.live && tot.gone ? 'nothing still on' : 'nothing yet'}</p></div>` + mvCorridorHTML(tot) + mvTownsHTML(tot, true);
}
const mvCk = () => AREA === 'all' ? (MV_CITIES.includes(HOME) ? HOME : MV_CITIES[0]) : AREA === 'ROAD' ? null : (MV_CITIES.includes(AREA) ? AREA : null);
function mvBody(){
  const ck = mvCk(), key = cur + '|' + (ck || AREA);
  if (MV.key !== key) { MV.key = key; MV.pick = null; MV.cu = false; MV.open = {}; }
  order = [];
  MV.sig = mvSig();                        // what has ended tonight, as painted (tick() repaints when it moves)
  if (AREA === 'ROAD' || !ck) return mvRoadHTML();
  return AREA === 'all' ? mvAllHTML() : mvCityHTML(ck, false);
}
/* the vibe row in Map view counts what the map counts: placed flyers, films out, in the city (or all three), under Free only and
   Main events, and tonight only what is still on (the vibes themselves stay tappable whatever is picked) */
function mvVibes(all){
  if (AREA === 'ROAD') return vibeCheck(all);
  const cks = AREA === 'all' ? MV_CITIES : [AREA], n = {}, live = mvLive(cur), A = live ? absNow() : 0;
  all.forEach(it => {
    if (!cks.includes(it.a) || it.fm || (F.free && !isFree(it)) || (F.main && !it.mn) || (live && mvGone(it, A))) return;
    const cl = mvClass(it);
    if (cl === 'pub' || cl === 'party') (it.vb || []).forEach(k => { if (VB[k]) n[k] = (n[k] || 0) + 1; });
  });
  F.vibes.forEach(k => { if (VB[k] && !(k in n)) n[k] = 0; });
  const keys = Object.keys(n).sort((a, b) => (F.vibes.includes(b) - F.vibes.includes(a)) || n[b] - n[a] || VIBES.findIndex(v => v[0] === a) - VIBES.findIndex(v => v[0] === b));
  if (!keys.length) return '';
  return `<section class="vibecheck" aria-label="Vibe check">
    <div class="vc-h"><b>Vibe check</b><em>${F.vibes.length ? `showing ${F.vibes.map(mvEmo).join('')} only` : 'map counts, tap one for only that'}</em></div>
    <div class="vc-row">${keys.map(k => `<button type="button" class="vc" data-vc="${k}" aria-pressed="${F.vibes.includes(k)}" aria-label="${esc(VB[k].l)}, ${n[k]}"><span class="vc-e" aria-hidden="true">${VB[k].e}</span><span class="vc-t"><b>${n[k]}</b>${esc(VB[k].l)}</span></button>`).join('')}${F.vibes.length ? '<button type="button" class="vc clear" data-vcclear>Show all</button>' : ''}</div>
  </section>`;
}

/* ---------- landing: the loud line and the map in view (what tapping Map does) ---------- */
function mvScrollTo(own, smooth){
  const l = own ? $('#mvloud') : ($('#mvloud2') || $('#mvloud')), n = $('#nights');
  if (!l) return;
  const top = n && !n.hidden ? (parseFloat(getComputedStyle(n).top) || 0) + n.offsetHeight : 0;
  const y = Math.max(0, Math.round(l.getBoundingClientRect().top + window.scrollY - top - 4));
  MV.landY = y;
  window.scrollTo({top: y, behavior: smooth && !mvReduce() ? 'smooth' : 'auto'});
}
function mvLand(){       // arriving on All in Map view: when the loud line or the map would sit under the tab bar, the page opens at the map
  if (PAGE !== 'all' || !MAPD || F.view !== 'map' || searching()) return;
  const go = () => {
    const l = $('#mvloud'), tb = $('#tabbar'); if (!l) return;
    const lim = tb && getComputedStyle(tb).position === 'fixed' ? tb.getBoundingClientRect().top : window.innerHeight;
    const r = l.getBoundingClientRect(), st = $('#mapv .stage'), mt = st ? st.getBoundingClientRect().top : r.bottom;
    if (r.top >= 0 && (r.bottom > lim || mt > lim - 160)) mvScrollTo(true, false);
  };
  go();
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (MV.landY >= 0 && Math.abs(window.scrollY - MV.landY) < 2) mvScrollTo(true, false); else if (window.scrollY < 2) go(); });
}
/* after a city chip, a vibe or a Filter change in Map view (review 10/29: after tapping SA only 60 px of the map showed): when the
   loud line sits above the screen or under the tab bar, or the map starts too low to see, the page glides back to the loud line */
function mvFollow(){
  MV.follow = false;
  if (PAGE !== 'all' || !MAPD || F.view !== 'map' || searching() || openSheet) return;
  const l = $('#mvloud'), tb = $('#tabbar'), nb = $('#nights'); if (!l) return;
  const lim = tb && getComputedStyle(tb).position === 'fixed' ? tb.getBoundingClientRect().top : window.innerHeight;
  const top = nb && !nb.hidden ? nb.getBoundingClientRect().bottom : 0;
  const r = l.getBoundingClientRect(), st = $('#mapv .stage'), mt = st ? st.getBoundingClientRect().top : r.bottom;
  if (r.top < top - 1 || r.bottom > lim || mt > lim - 160) mvScrollTo(true, true);
}
function mvRepaint(){
  const box = $('#mapv');
  if (!box || PAGE !== 'all') { renderDay(false); return; }
  box.innerHTML = mvBody(); settleImages(box);
}
/* the map's own buttons (the click router only takes button and a) */
function mvClick(t, ds){
  if (ds.mapkey != null) {
    const was = PAGE;
    F.view = 'map'; save(FKEY, F); buzz();
    if (was !== 'all') { SCROLL.all = 0; setPage('all'); } else renderDay(false);
    mvScrollTo(true, was === 'all');
    return true;
  }
  if (!MAPD) return false;
  /* THE DISTRICT ON ROWS (10/29): 'N more there tonight' under a flyer's Where line, and My night's 'See it on the map':
     All in Map view on that night and city, the district picked (its flyers listed, minutes from there), the loud line in view */
  if (ds.mapto != null) {
    const [ck, dk, k] = String(ds.mapto).split('|');
    if (!MAPD.cities[ck]) return true;
    buzz();
    const go = () => {
      if (k && DAYKEYS.includes(k) && k !== cur) { cur = k; planIx = 0; showDone = false; }
      F.view = 'map'; F.area = ck; save(FKEY, F);
      MV.key = cur + '|' + ck; MV.cu = false; MV.pick = null; MV.open = {};      // mvBody keeps a pick made for this night and city
      if (dk) mvSetPick(MAPD.cities[ck], dk);
      SCROLL.all = 0; setPage('all'); renderNights();
      mvScrollTo(true, false);
    };
    if (openSheet) { hideSheet(openSheet); setTimeout(go, 380); } else go();      // the sheet's own history step lands first
    return true;
  }
  if (ds.mvpick) {
    const ck = mvCk(), c = ck && MAPD.cities[ck];
    if (!c) return true;
    const was = MV.cu;
    mvSetPick(c, MV.pick === ds.mvpick ? null : ds.mvpick); buzz(); mvRepaint();
    if ((ds.mvfrom === 'board' && MV.pick) || was !== MV.cu) mvScrollTo(false, true);
    return true;
  }
  if (ds.mvplate != null) { MV.cu = true; buzz(); mvRepaint(); return true; }
  if (ds.mvback != null) { MV.cu = false; MV.pick = null; mvRepaint(); return true; }
  if (ds.mvtray) { MV.open[ds.mvtray] = !MV.open[ds.mvtray]; mvRepaint(); return true; }
  if (ds.mvtowns != null) { MV.towns = !MV.towns; mvRepaint(); return true; }
  if (ds.mvdone != null) { showDone = true; buzz(); mvRepaint(); return true; }      // tonight's ended ones come back, the List's way
  /* a city key inside the map (a corridor node, 'Open Austin' under All): that city's map, with its loud line in view (review
     10/29: 'Open Austin' left him at the board, the map 800 px above) */
  if (ds.area && t.closest && t.closest('#mapv')) { F.area = ds.area; save(FKEY, F); buzz(); renderPage(false); mvScrollTo(false, true); return true; }
  return false;
}
window.addEventListener('resize', () => { document.querySelectorAll('.mapv .mapfit').forEach(f => { const m = /style="([^"]*)"/.exec(mvZoom(f.classList.contains('toprail'))); f.setAttribute('style', m ? m[1] : ''); }); });
/* ---------- end of THE MAP ---------- */

/* ---------- SEARCH EVERY NIGHT (10/7, "optimize looking for events"; FIND IT FAST 10/13, "make a system to make finding
   flyers/events easier and more accurate") ----------
   One box looks through every night from tonight on, in EVERY city: the header says how many are in each, and a city tapped
   inside the search narrows only the search, never the city saved on the night tabs. What it reads:
   - an Instagram link (/p/, /reel/, /tv/, the ?igsh share tail and all) or a bare post code: that flyer opens. Every post the
     build kept for the event counts (it.pc), not only the one on its link. Not on: "Not on yet", and Send it drops the link,
     cleaned to instagram.com/p/<code>/, in the desk's flyer sources (migration 032, repeats dedupe there). Members and the desk only.
   - an @: the poster, and every @ written in the flyer's caption (a search-only list from the build, never drawn on the page).
   - words: apostrophes drop out (emos, stubbs), words run together still match (rockbox, newguild, atxtunnels), co-op, coop and
     co op are one word, halloween finds spooky. Every word still has to match the start of a word.
   - a date in the words is a night filter, not a word: oct 17, 10/17, the 17th, sat, tonight, tomorrow, this weekend.
   - nothing at all: close spellings (one letter off, two on long words), under "Did you mean".
   Quick chips narrow it (this weekend, free, main events, all ages, 18+ can go). "/" opens it on a computer. */
const QCHIPS = [['wk','This weekend'],['free','Free'],['main','Main events'],['allages','All ages'],['u21','18+ can go']];
const QAREA = {SA:'sa satx san antonio', SMTX:'smtx san marcos', ATX:'atx austin', ROAD:'road trip out of town'};
const AGE_ALL = /all ages|family|all welcome|kids/i, AGE_18 = /18\s*\+|18 and up|all ages|family|all welcome/i;
const searching = () => !!(Q.trim() || Object.keys(QF).some(k => QF[k]));
const qWords = () => !!Q.trim();         // the Calendar searches on words only: All's quick chips are not on its screen (10/14 review)
let QRX = null, QAPOS = null, QA = 'all', QR = null, QAUTO = '';     // QA: a city tapped inside the search; QR: its last answer
function qn(v){
  if (!QRX) {
    QRX = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g');     // accents off: "mexico" finds "México"
    QAPOS = new RegExp("['`" + String.fromCharCode(0x2018, 0x2019) + ']', 'g');                          // apostrophes join: emo's is emos
  }
  return String(v || '').toLowerCase().normalize('NFD').replace(QRX, '').replace(QAPOS, '').replace(/\bco[\s-]+op(s?)\b/g, 'coop$1')
    .replace(/&/g, ' and ').replace(/[^a-z0-9$+]+/g, ' ').trim();
}
const sqn = v => qn(v).replace(/ /g, '');
// the co-op houses (wall_build.py's COOP_RE, read on the folded words): they answer coop, co-op and diy, and the night list's chip
const COOP_RX = /\bcoops?\b|house of audre lorde|house of commons|new guild|arrakis|french house|eden house|houseofeden|helios co|royal house co|taos co|halstead|cimarron|rosewood co|anormalidad|friendly rio|rio venue/;
const QSYN = {halloween: ['halloween', 'spooky'], spooky: ['spooky', 'halloween']};
const IG_RX = /instagram\.com\/(?:[A-Za-z0-9._]+\/)?(?:p|reels?|tv)\/([A-Za-z0-9_-]{5,40})/i;
const CODE_RX = /^[A-Za-z0-9_-]{5,40}$/;
const igUrl = c => 'https://www.instagram.com/p/' + c + '/';
/* the SEARCH-ONLY list (wall_build.py, 10/13): each card's caption @s (h) and the other names it went by before doubles were folded
   (a), never drawn on the page. The site reads wall/search.json (sealed with the week's key, like the data) on the first search;
   his copy carries it in <script id="wall-search">. Older shapes still read: D.hk inline, or a flat {id: "h1 h2"}. */
let HK = null, AKA = {}, hkP = null, hkFailAt = 0;
const hkList = v => (Array.isArray(v) ? v : String(v || '').split(/[\s,]+/)).map(h => String(h || '').replace(/^@+/, '').replace(/\.+$/, '').toLowerCase()).filter(h => /^[a-z0-9._]{2,30}$/.test(h));
function hkFrom(raw){
  const o = {}, put = (id, v) => { if (typeof id === 'string') o[id] = hkList(v); };
  AKA = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && (raw.h || raw.a)) {
    if (raw.h && typeof raw.h === 'object') Object.keys(raw.h).forEach(id => put(id, raw.h[id]));
    if (raw.a && typeof raw.a === 'object') Object.keys(raw.a).forEach(id => { AKA[id] = String(raw.a[id] || '').slice(0, 600); });
  } else if (Array.isArray(raw)) raw.forEach(r => { if (Array.isArray(r)) put(r[0], r[1]); });
  else if (raw && typeof raw === 'object') Object.keys(raw).forEach(id => put(id, raw[id]));
  return o;
}
function hkDone(){ qDirty(); if (searching()) qRepaint(); if ($('#nl-box')) nlPaint(); if (PEEK && $('#pk-rows')) pkPaint(); wantTry(); }
function hkLoad(){
  if (HK) return Promise.resolve(HK);
  if (D.hk) { HK = hkFrom(D.hk); qDirty(); return Promise.resolve(HK); }
  const tag = document.getElementById('wall-search');           // his copy: the list rides in the page
  if (tag) { try { HK = hkFrom(JSON.parse(tag.textContent)); } catch(e){ HK = {}; } qDirty(); return Promise.resolve(HK); }
  const mu = window.__WALL_SEARCH_URL__ || '';
  const u = mu || (D.meta && D.meta.hk ? String(typeof D.meta.hk === 'string' ? D.meta.hk : (D.meta.hk.u || '')) : 'search.json');
  const okU = /^[a-z0-9._/-]{1,80}\.json$/i.test(u) || /^https:\/\/(?:cdn\.0fftheprint\.com|0fftheprint\.com)\/[a-z0-9._/-]+\.json$/i.test(u);
  if (HOST !== 'site' || !okU) { HK = {}; return Promise.resolve(HK); }
  if (hkP) return hkP;
  if (Date.now() - hkFailAt < 30000) return Promise.resolve({});
  return (hkP = (async () => {
    try {
      const r = await fetch(u + '?v=' + encodeURIComponent(D.meta.v || ''));
      if (r.status === 404) { HK = {}; return HK; }              // a build from before the list: words still search, @s from captions do not
      if (!r.ok) throw new Error('search list ' + r.status);
      const j = await r.json(), k = getK();
      HK = j && j.ct ? (k ? hkFrom(await unseal(j, k)) : {}) : hkFrom(j);
    } catch(e){ hkP = null; hkFailAt = Date.now(); return {}; }      // offline: a later search tries again
    hkDone();
    return HK;
  })());
}
/* D.gone, one shape for the page: wall_build.py writes [id, night, name, to, code] ('to' = the card that took its place, '' = it
   came down; code = its Instagram post, on came-down rows), or objects {id, d, n, to, why, pc} */
const goneCodes = v => (Array.isArray(v) ? v : v ? [v] : []).filter(c => typeof c === 'string' && CODE_RX.test(c));
const goneRows = () => (Array.isArray(D.gone) ? D.gone : []).map(g => Array.isArray(g) ? {id: g[0], d: g[1], n: g[2] || '', to: g[3] || '', why: g[3] ? 'moved' : 'down', pc: goneCodes(g[4])}
  : (g && typeof g === 'object' ? Object.assign({why: g.to ? 'moved' : 'down'}, g, {pc: goneCodes(g.pc)}) : null)).filter(g => g && typeof g.id === 'string');
/* "came down" can be wrong when the show is still on under another card (10/14 review: "Belalcazar presents Soft Kill" left while
   "Soft Kill w/ Salt+ and VIDE" stayed on the same night). Before the page says so, it looks on that night for a card that shares
   the name's real words (two of them, or the one when the name has one word of 5+ letters), in its name or its lineup. */
const NEAR_STOP = new Set(('the and with presents present pres presented by at in on of an live night nights party show shows tour feat featuring plus b2b official '
  + 'hosted host day days tickets free edition vol part halloween spooky market markets fest festival club dance music concert film movie screening comedy '
  + 'drag brunch happy hour open mic karaoke trivia band bands world annual anniversary release record vinyl popup early late matinee all ages year years '
  + 'texas austin san antonio marcos atx smtx satx downtown east west north south new special').split(' '));
const nearWords = v => new Set(qn(v).split(' ').map(w => w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w).filter(w => w.length >= 3 && !NEAR_STOP.has(w) && !/^\d+$/.test(w)));
function nearShows(g){
  if (!g || !g.d || !g.n || g.d < night) return [];
  const W = nearWords(g.n); if (!W.size) return [];
  const one = W.size === 1;                 // a one-word name: its word, 5+ letters, in the other card's name, and at most two of them
  if (one && [...W][0].length < 5) return [];
  const L = ITEMS.filter(it => it.d === g.d && !it.mine && it.id !== g.id).map(it => {
    const H = nearWords(it.n + (one ? '' : ' ' + (it.l || ''))); let n = 0; W.forEach(w => { if (H.has(w)) n++; }); return [it, n];
  }).filter(x => x[1] >= (one ? 1 : 2));
  if (one && L.length > 2) return [];
  const top = Math.max(0, ...L.map(x => x[1]));
  return L.filter(x => x[1] === top).map(x => x[0]).slice(0, 3);
}
const nearHTML = L => L.length ? `<div class="rm-g nl-rows gone-near">${L.map(it => nlRow(it, absNow())).join('')}</div>` : '';
// every search index is built lazily and thrown away when the items change (his fixes, the Run, the handle list)
function qDirty(){ ITEMS.forEach(it => { delete it._x; delete it._q; }); }
function hix(it){
  if (it._x) return it._x;
  const wd = new Date(dayNum(it.d) * 86400000).toLocaleDateString('en-US', {weekday:'long', timeZone:'UTC'});
  const H = new Set(), ac = String(it.ac || '').replace(/^@+/, '').toLowerCase();
  if (ac) H.add(ac);
  ((HK && HK[it.id]) || []).forEach(h => H.add(h));
  const coop = COOP_RX.test(qn([it.n, it.vf, it.no, it.ac].join(' ')));
  const diy = coop || it.v === 'diy' || (it.vb || []).includes('diy');
  const text = qn([it.n, it.l, it.vf, it.c, it.ac, it.kd, it.g, it.cost, it.t, it.no, (it.vb || []).map(k => VB[k] ? VB[k].l : k).join(' '),
    QAREA[it.a] || '', wd, wd.slice(0, 3), isFree(it) ? 'free' : '', it.mn ? 'main event' : '', it.p ? 'best bet pick' : '', it.mine ? 'yours mine' : '',
    coop ? 'coop coops diy' : diy ? 'diy' : '', [...H].join(' '), AKA[it.id] || ''].join(' '));
  const W = text.split(' ').filter(Boolean), st = new Set();
  let sq = '';
  W.forEach(w => { st.add(sq.length); sq += w; });          // words run together, with where each one starts: "rock box" answers rockbox
  const codes = new Set((Array.isArray(it.pc) ? it.pc : []).filter(c => typeof c === 'string' && CODE_RX.test(c)));
  (it.ln || []).forEach(l => { const m = IG_RX.exec(String((l && l[2]) || '')); if (m) codes.add(m[1]); });
  return (it._x = {q: ' ' + text + ' ', sq, st, HP: [...H].map(h => h.replace(/[._]/g, '')), w: [...new Set(W)].filter(w => w.length >= 4), codes, H, coop, diy});
}
function qJoin(X, t){
  if (t.length < 4) return false;
  if (X.HP.some(h => h.startsWith(t))) return true;
  for (let i = X.sq.indexOf(t); i >= 0; i = X.sq.indexOf(t, i + 1)) if (X.st.has(i)) return true;
  return false;
}
function qEd1(a, b){
  if (a === b) return true;
  const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < la && j < lb) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (la > lb) i++; else if (lb > la) j++; else { i++; j++; } }
  return e + (la - i) + (lb - j) <= 1;
}
function qLev(a, b){
  if (Math.abs(a.length - b.length) > 2) return 9;
  let prev = Array.from({length: b.length + 1}, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}
const QMON = {jan:1, feb:2, mar:3, apr:4, may:5, jun:6, jul:7, aug:8, sep:9, oct:10, nov:11, dec:12};
const QWDAY = {sun:0, mon:1, tue:2, wed:3, thu:4, fri:5, sat:6};
const ymd = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
function qDate(m, d){            // a month and a day: this year, or next year when it is long gone ("jan 3" in December)
  m = +m; d = +d; if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const y = +night.slice(0, 4); let k = ymd(y, m, d);
  if (dayNum(k) < dayNum(night) - 60) k = ymd(y + 1, m, d);
  return k;
}
function qDay(d){                // "the 17th": the next 17th from tonight
  d = +d; if (!(d >= 1 && d <= 31)) return null;
  let y = +night.slice(0, 4), m = +night.slice(5, 7);
  if (d < +night.slice(8, 10)) { m++; if (m > 12) { m = 1; y++; } }
  return ymd(y, m, d);
}
/* Dates in the box (10/14 review): a number can be a date or part of a name ("13th floor", "1st annual", "50th anniversary",
   "east 5th", "24/7"). P.num says which reading goes first: 'd' = the date (a bare "17th", "the 17th", "sat 17th", oct 17, 10/17,
   tonight), the words only when the date finds nothing; 'w' = a bare Nth next to other words, the words first, the date when they
   find nothing. numWord = the words reading (no dates; a bare Nth stays a word, its "on the" dropped). The little words around a
   date (on, the, this, next) go with it, so "the 17th" is the whole 17th and "next friday" is every Friday, the next one first. */
function qParse(raw, noWday, numWord){
  const q = String(raw || '').trim().slice(0, 300);
  const P = {raw: q, code: null, sure: false, handle: null, dates: null, wday: null, wword: '', toks: [], whole: '', num: null, nw: !!numWord, phr: []};
  let m = IG_RX.exec(q) || /^#?ig-([A-Za-z0-9_-]{5,40})$/.exec(q);
  if (m) { P.code = m[1]; P.sure = true; return P; }
  if (/^[A-Za-z0-9_-]{10,14}$/.test(q) && /[A-Z]/.test(q) && /[a-z]/.test(q)) P.code = q;      // looks like a post code: tried as one first, then as words
  m = /^@([A-Za-z0-9._]{2,30})$/.exec(q) || /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{2,30})\/?(?:[?#].*)?$/i.exec(q);      // an @, or a pasted profile link
  if (m && !/^(p|reels?|tv|stories|explore|accounts)$/i.test(m[1])) { P.handle = m[1].toLowerCase().replace(/\.+$/, ''); if (!/^@/.test(q)) return Object.assign(P, {toks: qn(P.handle).split(' ').filter(Boolean), whole: sqn(P.handle)}); }
  let s = ' ' + q.toLowerCase() + ' ', r, k = null, ord = false;
  const take = (re, put) => { const x = re.exec(s); if (x) s = s.slice(0, x.index) + ' ' + (put ? put(x) : '') + ' ' + s.slice(x.index + x[0].length); return x; };
  if (numWord) {                // the words reading: "the 13th floor" is 13th floor; a 24/7 must be there as written
    take(/\b(?:(?:on|for)\s+)?(?:the\s+)?(\d{1,2}(?:st|nd|rd|th))\b/, x => x[1]);
    for (let x, i = 0; i < 3 && (x = take(/\b\d{1,4}\/\d{1,4}(?:\/\d{2,4})?\b/)); i++) P.phr.push(qn(x[0]));
  } else if ((r = take(/\b(?:(?:on|for)\s+)?(?:the\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\b/))) k = qDate(QMON[r[1].slice(0, 3)], r[2]);
  else if ((r = take(/\b(?:(?:on|for)\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/))) k = qDate(QMON[r[2].slice(0, 3)], r[1]);
  else if ((r = take(/\b(?:(?:on|for)\s+)?(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/))) k = qDate(r[1], r[2]);
  else if ((r = take(/\b(?:(?:on|for)\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/))) { k = qDay(r[1]); ord = true; }
  else if ((r = take(/\btonight\b/))) k = night;
  else if ((r = take(/\btomorrow\b/))) k = isoOf(dayNum(night) + 1);
  if (r) P.dates = new Set(k ? [k] : []);
  else if (!numWord && (r = take(/\b(?:(?:this|next|on|for)\s+)?(?:the\s+)?weekend\b/))) P.dates = weekendSet(/\bnext\b/.test(r[0]));
  if (!noWday && (r = take(/\b(?:(?:on|this|next|for)\s+)?(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:s|nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)s?\b/))) {
    P.wday = QWDAY[r[1].slice(0, 3)]; P.wword = r[1];
    if (!numWord && !P.dates && /^\s*this\b/.test(r[0])) { const n0 = dayNum(night); P.dates = new Set([isoOf(n0 + (P.wday - new Date(n0 * 86400000).getUTCDay() + 7) % 7)]); }      // "this friday": the coming one
  }
  P.toks = qn(s).split(' ').filter(Boolean);
  P.whole = P.toks.join('');
  if (P.dates) P.num = ord && P.toks.length ? 'w' : 'd';
  return P;
}
function qWhen(P, it){
  if (P.dates && !P.dates.has(it.d)) return false;
  return P.wday == null || new Date(dayNum(it.d) * 86400000).getUTCDay() === P.wday;
}
const qPhr = (P, X) => !P.phr || P.phr.every(ph => X.q.includes(' ' + ph + ' '));
function qMatch(P, it){
  if (!qWhen(P, it)) return false;
  if (P.phr && P.phr.length && !qPhr(P, hix(it))) return false;
  if (!P.toks.length) return true;
  const X = hix(it);
  if (P.whole.length >= 6 && qJoin(X, P.whole)) return true;
  return P.toks.every(tk => (QSYN[tk] || [tk]).some(t => X.q.includes(' ' + t) || qJoin(X, t)));
}
function qClose(P, it){          // "did you mean": one letter off (two on 8+ letters), same first letter
  if (!qWhen(P, it)) return false;
  const X = hix(it);
  if (!qPhr(P, X)) return false;
  return P.toks.every(t => X.q.includes(' ' + t) || qJoin(X, t) || (t.length >= 4 && X.w.some(w => w[0] === t[0] && (t.length >= 8 ? qLev(t, w) <= 2 : qEd1(t, w)))));
}
function weekendSet(next){
  const n0 = dayNum(night), dow = new Date(n0 * 86400000).getUTCDay();     // 0 Sunday, 5 Friday, 6 Saturday
  let a = (dow >= 5 || dow === 0) ? n0 : n0 + (5 - dow);
  let b = dow === 0 ? n0 : dow === 6 ? n0 + 1 : a + 2;
  if (next) { a = dow >= 5 || dow === 0 ? n0 + ((12 - dow) % 7 || 7) : a + 7; b = a + 2; }      // "next weekend": the Friday to Sunday after this one
  const out = new Set(); for (let x = a; x <= b; x++) out.add(isoOf(x)); return out;
}
// one answer for the box: {kind: 'code' (a post), 'handle' (an @) or 'text', hits (tonight on, in date order), past, fuzzy}
function qRun(A, q, noChips){
  let P = qParse(q);
  const C = noChips ? {} : QF;              // the Calendar's box shows no chips, so they do not narrow it
  const wk = C.wk ? weekendSet() : null;
  const chip = it => (!wk || wk.has(it.d)) && (!C.free || isFree(it)) && (!C.main || it.mn) && (!C.allages || AGE_ALL.test(it.g || '')) && (!C.u21 || AGE_18.test(it.g || ''));
  const live = it => it.d >= night && status(it, A).k !== 'done';
  if (P.code) {
    const all = ITEMS.filter(it => !it.mine && hix(it).codes.has(P.code)).sort(byTime);
    if (all.length || P.sure) return {P, kind: 'code', hits: all.filter(live), past: all.filter(it => !live(it))};
  }
  const pool = ITEMS.filter(it => live(it) && chip(it));
  if (P.handle) {
    let L = pool.filter(it => hix(it).H.has(P.handle));
    if (!L.length) L = pool.filter(it => [...hix(it).H].some(h => h.startsWith(P.handle)));
    if (L.length) return {P, kind: 'handle', hits: L.sort((a, b) => a.d.localeCompare(b.d) || byStart(A)(a, b))};
  }
  let hits = pool.filter(it => qMatch(P, it)), fuzzy = false;
  if (P.num) {                                        // a date that may be part of a name: "13th floor", "1st annual", "24/7"
    const P2 = qParse(q, false, true), h2 = pool.filter(it => qMatch(P2, it));
    if (P.num === 'w' ? (h2.length || !hits.length) : (!hits.length && h2.length)) { P = P2; hits = h2; }
  }
  if (!hits.length && P.wday != null) {               // "sun room": a weekday word that was really part of a name
    const P2 = qParse(q, true, P.nw), h2 = pool.filter(it => qMatch(P2, it));
    if (h2.length) { P = P2; hits = h2; }
  }
  if (!hits.length && P.toks.length) { hits = pool.filter(it => qClose(P, it)); fuzzy = hits.length > 0; }
  if (!hits.length && P.code) return {P, kind: 'code', hits: [], past: []};      // it looked like a post code and nothing else fits
  const nz = P.whole.length >= 3 ? P.whole : null;
  const named = it => nz && sqn(it.n).includes(nz) ? 1 : 0;      // the name itself matches: first on its night
  hits.sort((a, b) => a.d.localeCompare(b.d) || (named(b) - named(a)) || byStart(A)(a, b));
  return {P, kind: 'text', hits, fuzzy};
}
// "1 in SA, 2 more in ATX": their city first (the saved one, else where they leave from)
function cityLine(L){
  const n = {}; L.forEach(it => { n[it.a] = (n[it.a] || 0) + 1; });
  const ks = Object.keys(n); if (!ks.length) return '';
  const name = k => k === 'ROAD' ? 'out of town' : 'in ' + k;
  if (ks.length === 1) return name(ks[0]);
  const first = F.area !== 'all' ? F.area : HOME;
  ks.sort((a, b) => ((b === first) - (a === first)) || AREA_ORDER.indexOf(a) - AREA_ORDER.indexOf(b));
  return ks.map((k, i) => `${n[k]}${i && ks[0] === first ? ' more' : ''} ${name(k)}`).join(', ');
}
const MISS = {sent: {}};
function missHTML(code, hadPast){
  const g = goneRows().find(x => x.pc.includes(code)), near = g && !hadPast ? nearShows(g) : [];
  const can = HOST === 'site' && SOC.on, sent = MISS.sent[code];
  const line = hadPast ? 'Its night already happened. Nothing coming up uses that post.'
    : g ? `It was on${g.n ? ' as ' + g.n : ''} and came down.${near.length ? ` A flyer with a close name is still on ${g.d === night ? 'tonight' : 'that night'}, so it may be the same show:` : ''}` : 'That post is not on the Coven.';
  const act = can ? (sent ? `<p class="miss-ok" role="status">${esc(sent)}</p>`
      : `<button type="button" class="primary miss-go" data-sendig="${esc(code)}">Send it</button><p class="miss-f">It goes to the desk. Once the desk says yes, the next sweep reads it and puts it up.</p>`)
    : HOST === 'private' ? `<a class="btn miss-go" href="${esc((D.meta.public_url || 'https://0fftheprint.com/wall/') + '#ig-' + code)}" target="_blank" rel="noopener">Send it from the site</a>` : '';
  return `<section class="miss" aria-label="Not on yet"><p class="miss-k">Not on yet</p><p class="miss-t">${esc(line)}</p>${nearHTML(near)}
    <p class="miss-l"><a href="${esc(igUrl(code))}" target="_blank" rel="noopener">instagram.com/p/${esc(code)}</a></p>${act}</section>`;
}
function codeHTML(R, A){
  const L = R.hits, past = R.past, nights = new Set(L.map(it => it.d)).size;
  order = L.map(it => it.id);
  let h = `<div class="dayhead srch-h"><h2>That post</h2><span>${L.length ? `On the Coven · ${nights} night${nights === 1 ? '' : 's'}` : past.length ? 'Already happened' : 'Not on yet'}</span></div>`;
  const groups = {}; L.forEach(it => (groups[it.d] = groups[it.d] || []).push(it));
  Object.keys(groups).forEach(k => { h += `<section class="grp srch-g"><h3>${esc(dayLabel(k))}${dayNum(k) - dayNum(night) >= 2 ? ` <small>${esc(inDays(k))}</small>` : ''} <i>${groups[k].length}</i></h3>${groups[k].map(it => rowCard(it, A)).join('')}</section>`; });
  if (past.length) h += `<section class="grp srch-g done"><h3>Already happened <i>${past.length}</i></h3>${past.slice(-6).map(it => rowCard(it, A)).join('')}</section>`;
  if (!L.length) h += missHTML(R.P.code, past.length > 0);
  return h;
}
function searchHTML(A, noChips){
  if (!HK) hkLoad();            // the caption @s: inline at once, or the build's file on the first search (it repaints when it lands)
  const R = QR = qRun(A, Q, noChips);
  if (R.kind === 'code') return codeHTML(R, A);
  const area = QA !== 'all' && R.hits.some(it => it.a === QA) ? QA : 'all';
  const hits = R.hits.filter(it => area === 'all' || it.a === area);
  const cities = AREAS.filter(([k]) => k !== 'all' && R.hits.some(it => it.a === k));
  const count = k => R.hits.filter(it => k === 'all' || it.a === k).length;
  const seg = cities.length > 1 ? `<div class="tools solo"><div class="seg city" role="group" aria-label="City">${[['all', 'All']].concat(cities).map(([k, l]) =>
      `<button type="button" data-qarea="${k}" aria-pressed="${area === k}"><span>${l}</span><small>${count(k)}</small></button>`).join('')}</div></div>` : '';
  const CAP = 120, shown = hits.slice(0, CAP);
  order = shown.map(it => it.id);
  const nn = new Set(hits.map(it => it.d)).size, where = cityLine(R.hits);
  let h = `<div class="dayhead srch-h"><h2>${Q.trim() ? 'Search' : 'Filtered'}</h2><span>${R.hits.length} found${nn ? ' · ' + nn + ' night' + (nn === 1 ? '' : 's') : ''}${where ? ' · ' + esc(where) : ''}</span></div>` + seg;
  if (R.kind === 'handle') h += `<div class="lbl"><span><b>@${esc(R.P.handle)}</b></span><em>the poster, or an @ in the caption</em></div>`;
  if (R.fuzzy) h += `<div class="lbl"><span><b>Did you mean</b></span><em>nothing matched "${esc(Q.trim().slice(0, 40))}" exactly</em></div>`;
  if (!hits.length) return h + `<div class="empty">Nothing matches that. Try an artist, a room, an @, a date like oct 17, or a vibe like goth or rave. Paste an Instagram link to check one post.<br><button type="button" class="more" data-addmine="">Going somewhere that is not on here? Add your own</button></div>`;
  const groups = {}; shown.forEach(it => (groups[it.d] = groups[it.d] || []).push(it));
  Object.keys(groups).forEach(k => {
    h += `<section class="grp srch-g"><h3>${esc(dayLabel(k))}${dayNum(k) - dayNum(night) >= 2 ? ` <small>${esc(inDays(k))}</small>` : ''} <i>${groups[k].length}</i></h3>${groups[k].map(it => rowCard(it, A)).join('')}</section>`;
  });
  if (hits.length > CAP) h += `<p class="note">The first ${CAP} of ${hits.length}. Add a word or a date to narrow it down.</p>`;
  return h;
}
// a pasted link (or a whole post code) that is on exactly one upcoming night opens that flyer, once per post
function qAuto(){
  const R = QR;
  if (!R || R.kind !== 'code' || R.hits.length !== 1 || QAUTO === R.P.code || openSheet) return;
  QAUTO = R.P.code; openItem(R.hits[0].id);
}
function qRepaint(){ if (PAGE === 'all') paintAll(); else if (PAGE === 'month' && qWords()) calSearchPaint(); }
const SRCH_I = '<svg class="srch-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
function searchBar(){
  return `<div class="srch" role="search">${SRCH_I}
      <input id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="300" placeholder="Search: a name, a room, an @, oct 17, or paste a post link" aria-label="Search every night" value="${esc(Q)}">
      <button type="button" class="srch-x" data-qclear aria-label="Clear the search"${searching() ? '' : ' hidden'}>✕</button></div>
    <div class="qchips" role="group" aria-label="Quick filters">${QCHIPS.map(([k, l]) => `<button type="button" class="qc" data-qchip="${k}" aria-pressed="${!!QF[k]}">${esc(l)}</button>`).join('')}</div>`;
}
function paintAll(){
  if (PAGE !== 'all') return;
  const b = $('#allbody'); if (!b) { renderDay(false); return; }
  b.innerHTML = allBody(); settleImages(b);
  const x = $('.srch-x'); if (x) x.hidden = !searching();
  if (searching()) qAuto();
}
function openSearch(q){
  if (openSheet) hideSheet(openSheet, typeof q !== 'string');
  if (typeof q === 'string') { Q = q; QA = 'all'; QAUTO = ''; }
  if (PAGE !== 'all' || typeof q === 'string') setPage('all');
  setTimeout(() => { const el = $('#q'); if (!el) return; el.scrollIntoView({block:'center'}); el.focus({preventScroll:true}); try { el.setSelectionRange(el.value.length, el.value.length); } catch(e){} }, 60);
}
// Send it: the post goes to the desk's flyer sources (032 wall_source_suggest) as instagram.com/p/<code>/, so a repeat is a dup there
async function sendIg(code, btn){
  if (!(HOST === 'site' && SOC.on) || !CODE_RX.test(code || '')) return;
  btn.disabled = true;
  let r; try { r = await db().rpc('wall_source_suggest', {p_source: igUrl(code), p_note: 'Sent from Crypt search: not on yet'}); } catch(err){ r = {error: err}; }
  btn.disabled = false;
  if (!r || r.error) { const m = (r && r.error && r.error.message) || ''; toast(/slow down/i.test(m) ? 'Slow down, try again tomorrow.' : 'That did not send. Try again.'); return; }
  const d = r.data && typeof r.data === 'object' ? r.data : {};
  const say = d.dup ? (d.status === 'approved' ? 'Already sent. The desk said yes, so the next sweep reads it.' : d.status === 'denied' ? 'Already sent. The desk passed on that one.' : 'Already sent. The desk will look at it.')
    : 'Sent. The desk will look at it.';
  MISS.sent[code] = say; buzz(); toast(say, 2600);
  qRepaint();
  SUG.mine = null; SUG.loading = false; loadSugMine();
}

/* ---------- EVERYTHING ON THE NIGHT (10/13, find it fast: "the Saturday night page showed 44 of 118") ----------
   Under the best bets and the main events, every event on the night gets one line (time, name, place) with its own filter box
   (the search's rules, inside that night) and a Co-ops chip. The calendar's hold-a-day peek lists the whole day the same way. */
const NL = {k: null, q: '', coop: false, all: false, ids: [], base: []};
const NL_CAP = 24;
const PKL = {k: null, q: '', coop: false};
function nlFilter(list, q, coop){
  const run = P => { if (P) { P.dates = null; P.wday = null; } return list.filter(it => (!coop || hix(it).diy) && (!P || (P.code && hix(it).codes.has(P.code)) || (!P.sure && qMatch(P, it)))); };
  if (!String(q || '').trim()) return run(null);
  const L = run(qParse(q, true, true));          // inside one night a number is a name first ("13th floor"); a typed date is dropped after
  return L.length ? L : run(qParse(q, true));
}
function nlRow(it, A){
  const st = status(it, A);
  const sub = [st.k === 'pp' ? (it.cx ? 'Cancelled' : 'Postponed') : st.k === 'on' ? 'On now' : st.k === 'done' ? 'Ended' : '', vsLine(it), it.el ? 'early look' : '', it.dq ? 'date not confirmed' : ''].filter(Boolean).join(' · ');
  return `<button type="button" class="rm-ln nl-r${st.k === 'done' ? ' done' : ''}${st.k === 'pp' ? ' pp' : ''}" data-open="${it.id}"><span class="rm-t">${it.s != null ? hm(it.s) : 'TBA'}</span><span class="rm-n">${it.p ? '<em>★</em> ' : ''}${esc(it.n)}<small>${esc(sub)}</small></span><span class="rm-c">${esc(it.a === 'ROAD' ? (it.c || 'Road') : it.a)}</span></button>`;
}
const nlTools = (id, val, lab, chip, n, on) => `<div class="nl-tools"><div class="srch nl-q" role="search">${SRCH_I}<input id="${id}" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="120" placeholder="Filter: a name, a room, an @" aria-label="Filter ${esc(lab)}" value="${esc(val)}"></div>${n ? `<button type="button" class="qc nl-coop" ${chip} aria-pressed="${on}">Co-ops + DIY <b>${n}</b></button>` : ''}</div>`;
function nightListHTML(k, A, inArea){
  if (NL.k !== k) { NL.k = k; NL.q = ''; NL.coop = false; NL.all = false; }
  const all = ITEMS.filter(it => it.d === k && inArea(it));
  if (!all.length) { NL.ids = []; return ''; }
  const nCoop = all.filter(it => hix(it).diy).length;
  if (!nCoop) NL.coop = false;
  const d = dayOf(k), lab = k === night ? 'tonight' : 'on ' + (d ? d.short : 'this night');
  return `<section class="nl" aria-label="Everything ${esc(lab)}">
    <div class="lbl"><span><b>Everything ${esc(lab)}</b> · ${all.length}${AREA !== 'all' ? ' in ' + esc(AREA === 'ROAD' ? 'road trips' : AREA) : ''}</span><em>time · name · place</em></div>
    ${nlTools('nq', NL.q, k === night ? 'tonight' : 'this night', 'data-nlcoop', nCoop, NL.coop)}
    <div id="nl-box">${nlBody(k, A, inArea)}</div></section>`;
}
function nlBody(k, A, inArea){
  const L = nlFilter(ITEMS.filter(it => it.d === k && inArea(it)).sort(byStart(A)), NL.q, NL.coop);
  const cap = (NL.all || NL.q.trim() || NL.coop) ? L.length : Math.min(L.length, NL_CAP);
  NL.ids = L.slice(0, cap).map(it => it.id);
  if (!L.length) return '<p class="nl-none">Nothing on this night matches that.</p>';
  return `<div class="rm-g nl-rows">${L.slice(0, cap).map(it => nlRow(it, A)).join('')}</div>${cap < L.length ? `<button type="button" class="more" data-nlall>Show all ${L.length}</button>` : ''}`;
}
function nlPaint(){
  const box = $('#nl-box'); if (!box || PAGE !== 'tonight') return;
  if (!HK && NL.q.trim()) hkLoad();             // the caption @s answer the night's filter too (it repaints when the list lands)
  box.innerHTML = nlBody(cur, absNow(), it => AREA === 'all' || it.a === AREA);
  order = NL.base.concat(NL.ids.filter(id => !NL.base.includes(id)));      // the sheet flips through the picks, then this list
}
function pkRows(k){
  const A = absNow(), L = nlFilter(ITEMS.filter(it => it.d === k).sort(byStart(A)), PKL.q, PKL.coop);
  return {ids: L.map(it => it.id), html: L.length ? `<div class="rm-g nl-rows">${L.map(it => nlRow(it, A)).join('')}</div>` : '<p class="nl-none">Nothing on this day matches that.</p>'};
}
function pkPaint(){
  if (!PEEK) return;
  if (!HK && PKL.q.trim()) hkLoad();
  const box = $('#pk-rows'); if (!box) return;
  const R = pkRows(PEEK.k); box.innerHTML = R.html;
  PEEK.ids = PEEK.fl.concat(R.ids.filter(id => !PEEK.fl.includes(id))); order = PEEK.ids.slice();
}

/* ---------- the Calendar's own search box (10/13): the same search, the results in place of the month while it has words ---------- */
function calSearchBar(){
  return `<div class="srch cal-q" role="search">${SRCH_I}<input id="calq" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="300" placeholder="Search: a name, a room, an @, oct 17, or a post link" aria-label="Search every night" value="${esc(Q)}"><button type="button" class="srch-x" data-qclear aria-label="Clear the search"${qWords() ? '' : ' hidden'}>✕</button></div>`;
}
function calSearchPaint(){
  if (PAGE !== 'month') return;
  const res = $('#calres'), main = $('#calmain');
  const had = document.activeElement && document.activeElement.id === 'calq';
  if (!res || !main || !qWords()) {
    renderCal(calMonth);         // the month and its own flip order come back
    if (had) { const q = $('#calq'); if (q) { q.focus({preventScroll:true}); try { q.setSelectionRange(q.value.length, q.value.length); } catch(e){} } }
    return;
  }
  res.hidden = false; main.hidden = true;
  res.innerHTML = searchHTML(absNow(), true); settleImages(res);
  const x = $('.cal-q .srch-x'); if (x) x.hidden = false;
  qAuto();
}

/* ---------- links that always open (10/13, find it fast) ----------
   A #e-<id> or #ig-<post code> link is held until it lands: tried right after the first paint, and again when the Run, his
   fixes and the caption list come in (any of them can bring the flyer). Once the last one is in (or after eight seconds) and it
   is still not here: a newer build (wall/build.txt) reloads the page once; else D.gone (ids that left in the last two builds,
   written by wall_build.py) says whether it moved (the new card opens when it can be found) or came down, instead of dropping
   them on Tonight with no word. An #ig- link that is on no flyer lands on the search: Not on yet, with Send it. */
const WANT = {k: null, v: null, done: true, final: false, asked: false, gone: false};
let HIDE_AT = 0;                   // a sheet just closed: the hash change its history step makes is not a new link
function wantSet(h){
  let m = /^#e-([a-z0-9]{1,40})$/i.exec(h || '');
  if (m) return Object.assign(WANT, {k: 'e', v: m[1], done: false, final: false, asked: false, gone: false});
  m = /^#ig-([A-Za-z0-9_-]{5,40})$/.exec(h || '');
  if (m) return Object.assign(WANT, {k: 'ig', v: m[1], done: false, final: false, asked: false, gone: false});
  return Object.assign(WANT, {k: null, v: null, done: true, final: false, asked: false, gone: false});
}
function wantTry(final){
  if (WANT.done) { wantBack(); return; }
  if (final) WANT.final = true;
  if (WANT.k === 'e' && BY[WANT.v]) {                // your own (u...) opens its form, as before
    WANT.done = true; if (!(openSheet === $('#sheet') && shId === WANT.v)) openItem(WANT.v); freshNote(); return;
  }
  if (WANT.k === 'ig') {
    const L = ITEMS.filter(it => !it.mine && hix(it).codes.has(WANT.v)), live = L.filter(it => it.d >= night);
    if (L.length) { WANT.done = true; if (live.length === 1 || L.length === 1) openItem((live[0] || L[0]).id); else openSearch(WANT.v); freshNote(); return; }
  }
  // not in this copy: when a newer build is up (Tuesday night, the saved page opened first) go get it now, without waiting on the Run
  if (!WANT.asked) { WANT.asked = true; freshBuild().then(b => { if (b && !WANT.done && reloadFor(b)) WANT.done = true; }); }
  if (!WANT.final) return;
  WANT.done = true;
  freshBuild().then(b => { if (!(b && reloadFor(b))) wantGone(); });
}
/* the link already got its answer (came down, or not on the Crypt) and then his live fixes or the Run brought that very flyer back
   (the desk put it back up after the build): open it after all, while that answer is still the sheet on screen */
function wantBack(){
  if (!WANT.gone || WANT.k !== 'e' || !BY[WANT.v]) return;
  WANT.gone = false;
  if (openSheet === $('#sheet') && !shId) openItem(WANT.v);
}
function sameShow(g){
  if (!g || !g.d || !g.n) return null;
  const k = fixKey(g.n, 12), L = ITEMS.filter(it => it.d === g.d && !it.mine && fixKey(it.n, 12) === k);
  return L.length === 1 ? L[0] : null;
}
function wantGone(){
  if (WANT.k === 'ig') { openSearch(WANT.v); return; }
  // it came back while the page asked build.txt (his live fixes put a hidden flyer back, or the Run brought it): open it after all
  if (BY[WANT.v]) { openItem(WANT.v); freshNote(); return; }
  WANT.gone = true;
  const id = WANT.v, hid = FIX.hidden[id];
  if (hid) { openGone({id, d: hid.d, n: hid.n, why: 'down'}); return; }
  const g = goneRows().find(x => x.id === id);
  if (g) {                     // moved, or "came down" while a card with the same name is on that night: it opens that card
    const to = (g.to && BY[g.to] && !BY[g.to].mine ? BY[g.to] : null) || sameShow(g);
    if (to) { WANT.gone = false; openItem(to.id); toast('That flyer moved. Here it is.', 2600); return; }
  }
  openGone(g || {id, why: 'none'});
}
function openGone(g){
  shId = null; PICK = null;
  const d = g.d ? dayOf(g.d) : null, past = !!g.d && g.d < night, on = !!g.d && DAYKEYS.includes(g.d) && !past;
  const near = past ? [] : nearShows(g);
  const head = g.why === 'moved' ? 'This flyer moved' : g.why === 'none' ? 'That flyer is not on the Coven' : near.length ? 'This flyer changed' : 'This flyer came down';
  const line = past ? 'That night already happened.'
    : near.length ? `This link is off the Coven, but a flyer with a close name is on ${g.d === night ? 'tonight' : 'that night'}. It may be the same show:`
    : g.why === 'moved' ? 'It is still on, under a new link. Look on its night, or search for it by name.'
    : g.why === 'none' ? 'The link is old, or the flyer came down. Search for it by name, room or @.'
    : "It is off the Coven now. Check the promoter's post before you go.";
  $('#sh-scroll').innerHTML = `<div class="sh-body gone"><h2 class="sh-t" id="sh-t">${esc(head)}</h2>
    ${g.n ? `<p class="gone-n"><b>${esc(g.n)}</b>${g.d ? ` · ${esc(d ? d.long : g.d)}` : ''}</p>` : ''}
    <p class="sh-note">${esc(line)}</p>${nearHTML(near)}
    <div class="acts">${on ? `<button type="button" class="big" data-calday="${esc(g.d)}">See ${esc(dayLabel(g.d))}</button>` : ''}<button type="button" class="btn" data-gosearch="${esc(g.n || '')}">Search for it</button></div></div>`;
  const sh = $('#sheet'); if (!sh.classList.contains('on')) showSheet(sh);
}
/* a newer build than the one on screen (the worker opens the saved page first): wall/build.txt holds its build id */
const BUILD_NOW = String((D.meta && (D.meta.build || D.meta.v)) || '');
let FRESH = null;
function freshBuild(){
  if (HOST !== 'site' || !/^\d{8,20}$/.test(BUILD_NOW)) return Promise.resolve(null);
  return FRESH || (FRESH = fetch('build.txt?t=' + Date.now(), {cache: 'no-store'}).then(r => r.ok ? r.text() : '').then(t => {
    const b = String(t || '').trim().split(/\s+/)[0] || '';
    return /^\d{8,20}$/.test(b) && b.length === BUILD_NOW.length && b > BUILD_NOW ? b : null;
  }).catch(() => null));
}
function goBuild(b){ const s = new URLSearchParams(location.search); s.set('b', b); location.replace(location.pathname + '?' + s.toString() + location.hash); }
function reloadFor(b){
  let tried = ''; try { tried = sessionStorage.getItem('wall-b') || ''; } catch(e){ return false; }
  if (tried === b) return false;               // once per build: a newer build that still does not have it never loops
  try { sessionStorage.setItem('wall-b', b); } catch(e){ return false; }
  goBuild(b); return true;
}
// nothing they asked for is missing: a quiet line offers the newer build instead of swapping the page under them
function freshNote(){
  freshBuild().then(b => {
    if (!b || $('#newb')) return;
    let seen = ''; try { seen = sessionStorage.getItem('wall-newb') || ''; } catch(e){}
    if (seen === b) return;
    const bar = document.createElement('div'); bar.className = 'newb'; bar.id = 'newb'; bar.setAttribute('role', 'status');
    bar.innerHTML = `<p><b>New flyers are in.</b> This copy is from ${esc(D.meta.built || 'an older build')}.</p><button type="button" class="primary" data-newbuild="${esc(b)}">Load them</button><button type="button" class="newb-x" data-newbx="${esc(b)}" aria-label="Not now">✕</button>`;
    const n = $('#nights'); if (n && n.parentNode) n.parentNode.insertBefore(bar, n);
  });
}

/* ---------- the form for your own ---------- */
function mineForm(id, dk){
  const r = id ? MINE.find(x => x.id === id) : null;
  if (id && !r) return;
  MF = {id: r ? r.id : null, del: false};
  const d0 = r ? r.d : (dk && dk >= night ? dk : night);
  const t2 = m => m == null ? '' : String(Math.floor((m % 1440) / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const a0 = r ? r.a : (F.area !== 'all' ? F.area : HOME);
  $('#mf-scroll').innerHTML = `<form class="mf" id="mf-form" novalidate data-nodrag>
    <h2 id="mf-t">${r ? 'Change it' : 'Add your own'}</h2>
    <p class="mf-sub">Somewhere you are going that is not in the Coven. It stays on this phone and lands in Your path with the rest of your plans.</p>
    ${HOST === 'private' && r && r.link ? `<a class="btn mf-open" href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.lk || 'Open the link')}</a>` : ''}
    <label class="mf-f"><span>What</span><input id="mf-n" maxlength="120" value="${esc(r ? r.n : '')}" placeholder="A birthday, a show, a pop up" autocomplete="off"></label>
    <div class="mf-row"><label class="mf-f"><span>Day</span><input id="mf-d" type="date" min="${r && r.d < night ? r.d : night}" value="${d0}"></label>
      <label class="mf-f"><span>Starts</span><input id="mf-s" type="time" value="${t2(r && r.s)}"></label>
      <label class="mf-f"><span>Ends</span><input id="mf-e" type="time" value="${t2(r && r.e)}"></label></div>
    <label class="mf-f"><span>Where</span><input id="mf-v" maxlength="120" value="${esc(r ? r.vf : '')}" placeholder="The place or an address (optional)" autocomplete="off"></label>
    <div class="mf-f"><span>City</span><div class="seg mf-a" role="group" aria-label="City">${MINE_AREAS.map(([k, l]) => `<button type="button" data-mfa="${k}" aria-pressed="${a0 === k}">${l}</button>`).join('')}</div></div>
    <label class="mf-f"><span>Link</span><input id="mf-l" type="url" maxlength="300" value="${esc(r && r.link || '')}" placeholder="Tickets or the post (optional)" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
    <label class="mf-f"><span>Notes</span><textarea id="mf-o" maxlength="300" rows="2" placeholder="Who you are going with, what to bring (optional)">${esc(r ? r.no : '')}</textarea></label>
    <p class="mf-err" id="mf-err" role="alert" hidden></p>
    <div class="mf-acts"><button type="submit" class="primary">${r ? 'Save' : 'Add it'}</button>${r ? '<button type="button" class="btn mf-del" data-mfdel>Delete</button>' : ''}</div>
  </form>`;
  showSheet($('#mnsheet'));
  if (!r) setTimeout(() => { const n = $('#mf-n'); if (n) n.focus({preventScroll:true}); }, 380);
}
function mineSubmit(){
  const v = id => (($('#' + id) || {}).value || '').trim();
  const err = msg => { const x = $('#mf-err'); if (x) { x.textContent = msg; x.hidden = false; } };
  const n = v('mf-n'), dd = v('mf-d'), lk = v('mf-l');
  if (!n) { err('Give it a name.'); $('#mf-n').focus(); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dd)) { err('Pick a day.'); return; }
  const old = MF && MF.id ? MINE.find(x => x.id === MF.id) : null;
  if (dd < night && !(old && old.d === dd)) { err('Pick today or a day after.'); return; }
  const mins = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  let st = mins(v('mf-s')), en = mins(v('mf-e'));
  if (st != null && st < 300) st += 1440;          // 1 in the morning belongs to the night before it, like every flyer here
  if (en != null && st == null) en = null;
  if (en != null && en <= st) en += 1440;
  const link = /^https?:\/\/[^\s"'<>]+$/i.test(lk) ? lk : '';
  if (lk && !link) { err('That link has to start with http.'); return; }
  const pick = document.querySelector('#mf-form [data-mfa][aria-pressed="true"]');
  const a = pick ? pick.dataset.mfa : 'ROAD';
  let id = old ? old.id : '';
  if (!id) { try { id = 'u' + [...crypto.getRandomValues(new Uint8Array(5))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 9); } catch(e){ id = 'u' + Math.random().toString(16).slice(2, 11).padEnd(9, '0'); } }
  const rec = {id, d: dd, n: n.slice(0, 120), s: st, e: en, vf: v('mf-v').slice(0, 120), a, c: '', link, no: v('mf-o').slice(0, 300), at: Date.now()};
  if (old) {                                       // his own rows from the build keep what the form has no field for (never bk: an edit is his now)
    if (typeof old.dh === 'number' && old.a === a) rec.dh = old.dh;
    if (old.lk && old.link === link) rec.lk = old.lk;
    if (old.nm && old.vf === rec.vf) rec.nm = 1;
    if (old.c && old.a === a) rec.c = old.c;
  }
  MINE = MINE.filter(x => x.id !== id).concat([rec]); save(MKEY, MINE);
  minePut(rec);
  hideSheet($('#mnsheet')); buzz();
  toast(old ? 'Saved.' : `Added to ${dayLabel(dd)}. It's on Your path.`);
  renderNights(); renderPage(false);
}
function mineDelete(btn){
  if (!MF || !MF.id) return;
  if (!MF.del) { MF.del = true; btn.textContent = 'Tap again to delete'; btn.classList.add('warn'); return; }
  const id = MF.id;
  MINE = MINE.filter(x => x.id !== id); save(MKEY, MINE); mineDrop(id);
  hideSheet($('#mnsheet')); buzz(); toast('Deleted.');
  renderNights(); renderPage(false);
}
function vibeCheck(all){
  const pool = all.filter(it => AREA === 'all' || it.a === AREA);
  const n = {};
  pool.forEach(it => (it.vb || []).forEach(k => { if (VB[k]) n[k] = (n[k] || 0) + 1; }));
  // the vibes you picked stay up front, so the one you tapped never scrolls off the edge
  const keys = Object.keys(n).sort((a, b) => (F.vibes.includes(b) - F.vibes.includes(a)) || n[b] - n[a] || VIBES.findIndex(v => v[0] === a) - VIBES.findIndex(v => v[0] === b));
  if (!keys.length) return '';
  return `<section class="vibecheck" aria-label="Vibe check">
    <div class="vc-h"><b>Vibe check</b><em>${F.vibes.length ? `showing ${F.vibes.map(k => VB[k] ? VB[k].e : '').join('')} only` : 'tap one to see only that'}</em></div>
    <div class="vc-row">${keys.map(k => `<button type="button" class="vc" data-vc="${k}" aria-pressed="${F.vibes.includes(k)}" aria-label="${esc(VB[k].l)}, ${n[k]}">
      <span class="vc-e" aria-hidden="true">${VB[k].e}</span><span class="vc-t"><b>${n[k]}</b>${esc(VB[k].l)}</span></button>`).join('')}
      ${F.vibes.length ? '<button type="button" class="vc clear" data-vcclear>Show all</button>' : ''}</div>
  </section>`;
}
function emptyMsg(n){
  return `<div class="empty">${n ? 'Nothing matches those filters tonight. <br><button type="button" class="more" data-reset>Clear filters</button>' : 'Nothing posted for this night yet.'}</div>`;
}
function activeChips(){
  const c = [];
  if (F.free) c.push(`<button type="button" data-unfree>Free only ✕</button>`);
  if (F.main) c.push(`<button type="button" data-unmain>◆ Main events ✕</button>`);
  F.vibes.forEach(v => { const x = VB[v] || {e: '', l: v}; c.push(`<button type="button" data-unvibe="${v}">${x.e} ${esc(x.l)} ✕</button>`); });
  return c.length ? `<div class="active">${c.join('')}</div>` : '';
}
function byStart(A){
  return (a, b) => {
    const sa = a.s == null ? 9999 : a.s, sb = b.s == null ? 9999 : b.s;
    const rank = it => { const k = status(it, A).k; return k === 'done' ? 2 : k === 'pp' ? 1 : 0; };
    const da = rank(a), db = rank(b);
    return (da - db) || (sa - sb) || a.n.localeCompare(b.n);
  };
}
function settleImages(root){
  root.querySelectorAll('img.fade').forEach(im => { if (im.complete && im.naturalWidth) im.classList.add('on'); });
}
document.addEventListener('load', e => { const t = e.target; if (t && t.tagName === 'IMG') t.classList.add('on'); }, true);
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG') t.style.visibility = 'hidden'; }, true);

/* ---------- live chips, once a minute ---------- */
function tick(){
  renderClock();
  const was = night, n = nightOf();
  if (n !== was) {
    if (cur === was && DAYKEYS.includes(n)) { cur = n; planIx = 0; showDone = false; SCROLL.tonight = SCROLL.all = 0; }   // unless they picked another night on purpose
    renderNights();
    if (PAGE === 'people') renderTabs(); else renderPage(false);        // People has boxes somebody may be typing in
  }
  const A = absNow();
  document.querySelectorAll('[data-st]').forEach(el => {
    const it = BY[el.dataset.st]; if (!it) return;
    const st = status(it, A);
    if (st.k === 'on' || st.k === 'soon' || st.k === 'pp' || st.k === 'done') { el.className = 'ch ' + st.k; el.textContent = st.t; }
    else { el.className = 'ch when'; el.textContent = it.s != null ? hm(it.s) : 'Time on flyer'; }
  });
  document.querySelectorAll('[data-leave]').forEach(el => { const x = leaveText(+el.dataset.leave, A); el.className = 'ch ' + x.c; el.textContent = x.t; });
  // THE MAP: tonight it counts what is still on, so when a show ends its badge, the board and the loud line drop it
  if (PAGE === 'all' && F.view === 'map' && MAPD && cur === night && $('#mapv') && mvSig() !== MV.sig) mvRepaint();
  spTick();
}

/* ---------- sheets ---------- */
let openSheet = null, lastFocus = null, pushed = false;
function showSheet(el){
  if (el.id !== 'sheet' && el.id !== 'spsheet' && el.id !== 'dmsheet' && el.id !== 'frsheet') BACK.length = 0;
  if (openSheet && openSheet !== el) hideSheet(openSheet, true);
  lastFocus = document.activeElement;
  const sc = $('#scrim'); sc.hidden = false; el.hidden = false;
  el.style.transform = '';
  requestAnimationFrame(() => requestAnimationFrame(() => { sc.classList.add('on'); el.classList.add('on'); }));
  document.documentElement.style.overflow = 'hidden';
  openSheet = el; if (CVN.paint) CVN.paint();      /*cvn*/
  setTimeout(() => { const x = el.querySelector('[data-close]'); if (x) x.focus({preventScroll:true}); }, 60);
  if (HOST === 'site' && !pushed) { try { history.pushState({sheet:1}, ''); pushed = true; } catch(e){} }
}
function hideSheet(el, quick){
  el = el || openSheet; if (!el) return;
  const sc = $('#scrim');
  el.classList.remove('on'); el.style.transform = '';
  if (!quick) sc.classList.remove('on');
  setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; if (!openSheet) sc.hidden = true; }, 360);
  if (openSheet === el) { openSheet = null; if (CVN.paint) CVN.paint(); }      /*cvn*/
  if (el.id === 'spsheet') { spClosed(); vidStop(); }      /*cvn: a video that is playing stops with its page (item 8)*/
  if (el.id === 'dmsheet') dmClosed();
  if (el.id === 'frsheet') { FR.sheetList = null; FR.q = ''; }
  if (el.id === 'pksheet' && !quick) pkClosed();
  if (el.id === 'rmsheet' && !quick) ROOMV = null;
  if (el.id === 'fsheet' && !quick && MV.follow) setTimeout(() => { if (!openSheet && MV.follow) mvFollow(); }, 380);   // THE MAP: a Filter change in Map view, the map back in view once the sheet is down
  if (!quick) {
    HIDE_AT = Date.now();
    document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({preventScroll:true});
    if (HOST === 'site' && pushed) { pushed = false; try { history.back(); } catch(e){} }
    if (location.hash) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch(e){} }
    if ((el.id === 'sheet' || el.id === 'spsheet' || el.id === 'dmsheet' || el.id === 'frsheet') && BACK.length) {
      const b = BACK.pop();
      setTimeout(() => { if (openSheet) return; if ('space' in b) openSpace(b.space || null); else if ('peek' in b) openPeek(b.peek); else if ('room' in b) openRooms(b.room); else if (BY[b.item]) openItem(b.item); }, 380);
    }
  }
}
window.addEventListener('popstate', () => {
  if (openSheet) { pushed = false; hideSheet(openSheet); }
  // closing a flyer or a page that was opened from a shared link lands back on the entry that still carries #e- / #s-
  else if (/^#([es]-|me$)/.test(location.hash)) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch(e){} }
});

function facts(it){
  const rows = [];
  const d = DAYS.find(x => x.k === it.d);
  rows.push(['When', `${esc(d ? d.long : it.d)}${it.t ? ` · ${esc(it.t)}` : ''}`]);
  const where = it.maps ? `<a href="${esc(it.maps)}" target="_blank" rel="noopener">${esc(it.vf)}</a>` : esc(it.vf);
  const dn = distName(it);           // THE DISTRICT (10/29): 'Elysium · Red River · Austin', and the key into the map there
  rows.push(['Where', `${where}${dn ? ` · ${esc(dn)}` : ''}${it.c ? ` · ${esc(it.c)}` : ''}${dn ? distMore(it) : ''}`]);
  if (it.cost) rows.push(['Cost', esc(it.cost)]);
  if (it.g) rows.push(['Ages', esc(it.g)]);
  if (it.l) rows.push(['Who', esc(it.l)]);
  return `<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}
/* ---------- getting there (10/10): a spot's own guide, from state/guides.json via meta.gd ---------- */
const GART = {tunnels: '../assets/cathedral/w/tunnel.webp'};
function guideBox(it){
  const g = it.gd && D.meta.gd && D.meta.gd[it.gd];
  if (!g) return '';
  const acl = (g.acl_dates || []).indexOf(it.d) >= 0 && g.acl;
  const park = (g.park || []).map(([n, rule, walk, url], i) => `<li><b class="gt-n">${i + 1}</b><div><p class="gt-pn">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(n)}</a>` : esc(n)}${walk ? `<span>${esc(walk)}</span>` : ''}</p><p>${esc(rule)}</p></div></li>`).join('');
  return `<section class="gt" aria-label="${esc(g.title || 'Getting there')}">
    ${GART[it.gd] ? `<img class="gt-art" src="${GART[it.gd]}" alt="" width="1200" height="462" loading="lazy" decoding="async">` : ''}
    <p class="gt-h"><img class="lbi" src="../assets/cathedral/w/pin.webp" alt="" width="24" height="24" decoding="async">${esc(g.title || 'Getting there')}</p>
    ${acl ? `<p class="gt-acl"><b>Tonight</b>${esc(acl)}</p>` : ''}
    ${g.spot ? `<p class="gt-spot">${esc(g.spot)}</p>` : ''}
    ${g.map || ''}
    ${park ? `<p class="gt-sub">Where to park</p><ol class="gt-park">${park}</ol>` : ''}
    ${g.avoid ? `<p class="gt-line"><b>Don't park</b>${esc(g.avoid)}</p>` : ''}
    ${g.warn ? `<p class="gt-line gt-warn"><b>Rain</b>${esc(g.warn)}</p>` : ''}
    ${g.bring ? `<p class="gt-line"><b>Bring</b>${esc(g.bring)}</p>` : ''}
    ${g.rules ? `<p class="gt-line"><b>The rules</b>${esc(g.rules)}</p>` : ''}
    <div class="gt-acts">${g.walk ? `<a class="btn" href="${esc(g.walk)}" target="_blank" rel="noopener">Walk me to the tunnel</a>` : ''}${(g.src || []).map(([l, u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('')}</div>
  </section>`;
}
/* ---------- his fixes from the phone (W2, call 10: "hide, cancel or fix the time from inside the Crypt", migration 045) ----------
   A fix never touches the built items for good: the page lays the fixes over them each time, LAST (the build, then the Run, then
   the fixes). FIX.orig is what each fixed flyer had before this pass, FIX.hidden the flyers a fix took down, so every pass starts
   from the build again. A row finds its flyer by id, else by the night plus the name and venue keys (045's wall_fix_key) on ONE
   swept flyer: two that fit is no match, so a fix never lands on the wrong flyer. The Tuesday build seals the same rows in as
   D.fixes, so his private copy shows them too. */
const FIX = {rows: [], orig: {}, hidden: {}, of: {}, at: {}};
const FIX_KEYS = ['t', 's', 'e', 'vf', 'vs', 'maps', 'nm', 'pp', 'cx', 'p', 'dn', 'dq', 'pv', 'wh', 'n', 'no', 'l'];   // pv, wh, n, no, l: the place test
FIX_KEYS.push('dk', 'dt', 'pk');       // THE MAP: a fix that moves the room takes the district off (mvRefix), and undo puts it back
const fixKey = (v, n) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, n);
const byTime = (a, b) => a.d.localeCompare(b.d) || ((a.s ?? 9999) - (b.s ?? 9999));
function fixUndo(){
  const n = Object.keys(FIX.orig).length + Object.keys(FIX.hidden).length;
  Object.keys(FIX.hidden).forEach(id => { const it = FIX.hidden[id]; if (!BY[id]) { ITEMS.push(it); BY[id] = it; } });
  Object.keys(FIX.orig).forEach(id => { const it = BY[id], o = FIX.orig[id]; if (it) FIX_KEYS.forEach(k => { if (o[k] === undefined) delete it[k]; else it[k] = o[k]; }); });
  FIX.orig = {}; FIX.hidden = {}; FIX.of = {}; FIX.at = {};
  return n;
}
function fixFind(r){
  const own = BY[r.event_id]; if (own) return own.mine ? null : own;
  const L = ITEMS.filter(it => it.d === r.on_date && !it.run && !it.mine && fixKey(it.n, 12) === r.name_key && fixKey(it.vf, 9) === r.venue_key);
  return L.length === 1 ? L[0] : null;
}
function applyFixes(rows){
  const undone = fixUndo();
  FIX.rows = Array.isArray(rows) ? rows.filter(r => r && typeof r.event_id === 'string' && typeof r.state === 'string') : [];
  let n = 0;
  for (const r of FIX.rows) {
    const it = fixFind(r); if (!it || FIX.of[it.id] || FIX.hidden[it.id]) continue;
    FIX.of[it.id] = r; FIX.at[r.event_id] = it.id; n++;
    if (r.state === 'hidden') { const i = ITEMS.indexOf(it); if (i >= 0) ITEMS.splice(i, 1); delete BY[it.id]; FIX.hidden[it.id] = it; continue; }
    const o = {}; FIX_KEYS.forEach(k => { o[k] = it[k]; }); FIX.orig[it.id] = o;
    delete it.dq;                 // READ RULES (10/14): the desk looked at this card on its night, so 'Date not confirmed' comes off
    if (r.state === 'cancelled') { it.pp = true; it.cx = 1; it.p = false; }
    else if (r.state === 'postponed') { it.pp = true; delete it.cx; it.p = false; }
    else if (r.state === 'on') { it.pp = false; delete it.cx; }
    const P = r.patch && typeof r.patch === 'object' ? r.patch : {};
    if ('s' in P) { it.s = P.s == null ? null : +P.s; if (typeof P.t !== 'string') it.t = it.s != null ? hm(it.s) : ''; }
    if ('e' in P) it.e = P.e == null ? null : +P.e;
    if (typeof P.t === 'string') it.t = P.t;
    if (typeof P.vf === 'string' && P.vf.trim()) { it.vf = P.vf.trim(); delete it.vs; if (!it.gd && !it.pv) { delete it.nm; delete it.maps; } if (it.vf !== o.vf) mvRefix(it); hydrate({meta: D.meta, items: [it]}); }   // a private card stays off the map (THE PLACE TEST)
    if (typeof P.dn === 'string' && P.dn.trim()) it.dn = P.dn.trim();
  }
  if (n || undone) ITEMS.sort(byTime);
  qDirty();                       // it._q / it._x: the search reads the fixed time and place, not the swept one
  return n;
}
function fixPaint(){
  renderSub(); renderNights();
  if (PAGE === 'people') { renderTabs(); renderSide(); if (SOC.me && SOC.me.admin) renderAdmin(); }
  else renderPage(false);
  if (openSheet === $('#sheet') && shId) { if (BY[shId]) openItem(shId); else hideSheet($('#sheet')); }
}
// the live rows, for members on the site (members only, 045): kept on the phone so the next first paint already has them
async function fixStart(){
  if (HOST !== 'site' || !SOC.on) return;
  const c = db(); if (!c) return;
  let r; try { r = await c.rpc('wall_event_fixes'); } catch(e){ return; }
  if (!r || r.error || !Array.isArray(r.data)) return;
  save('wall-fix', r.data);
  if (JSON.stringify(r.data) === JSON.stringify(FIX.rows)) return;      // nothing new: nothing repaints
  applyFixes(r.data); fixPaint(); wantTry();
}
const agoTxt = ts => { const a = ago(ts); return a === 'now' ? 'just now' : a + ' ago'; };
const hhmm = m => m == null ? '' : `${String(Math.floor((((m % 1440) + 1440) % 1440) / 60)).padStart(2, '0')}:${String((((m % 1440) + 1440) % 1440) % 60).padStart(2, '0')}`;
const asBuilt = it => FIX.orig[it.id] ? Object.assign({}, it, FIX.orig[it.id]) : it;
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/* the Run's own facts on a flyer it matches or makes (rec.rw, from the build or mergeRun): whose night, who put it up, the house */
const SLUG_RX = /^[a-z0-9][a-z0-9-]{0,58}[a-z0-9]$/;
const runWho = (slug, name) => esc(name || slug || '');      /*cvn: a name on the Run is plain text, the artist pages are gone*/
function runPill(it){
  const h = it.rw && it.rw.house_status;
  return h === 'shot' ? '<span class="ch house">The house shot it</span>' : (h === 'going' || h === 'on_list') ? '<span class="ch house">The house is going</span>' : '';
}
function runLine(it){
  const w = it.rw; if (!w) return '';
  const house = D.meta.house || 'vamppsych', bits = [];
  if (w.credit) bits.push(`${runWho(w.credit, w.credit_name)}'s night`);
  if (w.by === house && !w.credit) bits.push("On the house's run");
  else if (w.by && w.by !== house) bits.push(`Put up by ${runWho(w.by, w.by_name)}`);
  const note = w.note && !it.pv && w.note !== it.no ? `<br>${esc(w.note)}` : '';
  return bits.length || note ? `<p class="sh-run">${bits.join(' · ')}${note}</p>` : '';
}
/* the desk's box on a flyer: on, postponed, cancelled, a time or a place, a line, take it down. Only him, only on the site. */
function deskFixHTML(it){
  if (HOST !== 'site' || !(SOC.me && SOC.me.admin) || it.mine) return '';
  const head = '<p class="soc-h">The desk <em>only you see this</em></p>';
  if (it.run || it.rw) {
    const rid = it.rw && UUID_RX.test(String(it.rw.id || '')) ? ':' + it.rw.id : '';
    return `<section class="admin desk-fix" id="desk-fix">${head}<p class="adm-n">This one is from the Run. Fix it on the board.</p><a class="adm-board" href="${esc(siteUrl('board/#run' + rid))}">Open the Run</a></section>`;
  }
  const fx = FIX.of[it.id], now = it.pp ? (it.cx ? 'cancelled' : 'postponed') : 'on';
  const st = (k, l, cls) => `<button type="button"${cls ? ` class="${cls}"` : ''} data-dfstate="${k}" data-fix="${it.id}" aria-pressed="${now === k}">${l}</button>`;
  return `<section class="admin desk-fix" id="desk-fix">${head}
    <div class="df-st" role="group" aria-label="Is it on?">${st('on', 'On')}${st('postponed', 'Postponed')}${st('cancelled', 'Cancelled', 'bad')}</div>
    <details class="df-fix"><summary>Fix the time or the place</summary>
      <form class="df-form" id="df-form" data-fix="${it.id}" novalidate>
        <div class="df-two"><label>Starts<input type="time" id="df-s" value="${hhmm(it.s)}"></label><label>Ends (if the flyer says)<input type="time" id="df-e" value="${hhmm(it.e)}"></label></div>
        <label>Where<input id="df-vf" maxlength="120" value="${esc(it.vf || '')}" autocomplete="off"></label>
        <label>A line from the desk<input id="df-dn" maxlength="200" value="${esc(it.dn || '')}" placeholder="Moved inside. Doors at 9 now." autocomplete="off"></label>
        <div class="df-acts"><button type="submit" class="primary">Save it</button><button type="button" data-dfcancel>Never mind</button></div>
      </form></details>
    <button type="button" class="df-down" data-dfdown="${it.id}">Take it down</button>
    ${fx ? `<p class="df-was">You changed this ${esc(agoTxt(fx.updated_at))}. <button type="button" data-dfundo="${esc(fx.event_id)}">Undo my changes</button></p>` : ''}
  </section>`;
}
// one write: state + the five fields, keyed on the flyer as it was BUILT (045 keeps the name and venue keys for the next sweep)
async function deskFix(id, state, patch, say){
  const it = BY[id]; if (!it) return;
  const b = asBuilt(it), fx = FIX.of[id];
  let r; try { r = await db().rpc('wall_event_fix', {p_event: id, p_date: it.d, p_label: b.n, p_venue: b.vf || null, p_state: state, p_patch: patch || {}}); } catch(e){ r = {error: e}; }
  if (!r || r.error) { toast('That did not go through.'); return; }
  if (fx && fx.event_id !== id) { try { await db().rpc('wall_event_unfix', {p_event: fx.event_id}); } catch(e){} }    // a row found by name moves onto this id
  buzz(); toast(say, 2600);
  await fixStart();
}
async function deskUnfix(eid){
  let r; try { r = await db().rpc('wall_event_unfix', {p_event: eid}); } catch(e){ r = {error: e}; }
  if (!r || r.error) { toast('That did not go through.'); return; }
  buzz(); toast('Back the way the sweep had it.');
  await fixStart();
}
let shId = null;
function openItem(id, dir){
  const it = BY[id]; if (!it) return;
  if (it.mine) { mineForm(id); return; }
  if (it.d !== cur && (PAGE === 'tonight' || PAGE === 'all')) { cur = it.d; planIx = 0; showDone = false; renderNights(); renderDay(false); renderTabs(); }
  if (shId !== id) { CED.id = null; CED.draft = null; if (RP.open && RP.open.indexOf('flyer_comment:') === 0) RP.open = null; }
  shId = id;
  const A = absNow(), st = status(it, A);
  const ix = order.indexOf(id);
  const on = !!going[id];
  const links = (it.ln || []).map(([label, kind, url]) => `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${esc(label === 'Flyer' ? (kind === 'IG' ? 'Open the post' : 'Full flyer') : label === 'Info' ? 'Tickets + info' : label)}</a>`);
  const html = `<div class="sh-art" id="sh-art" style="--c:${it.bg || '#16151c'}">
      ${it.im ? img(it, 'bed', false) + img(it, 'main', true) : `<div class="noart${it.fm ? ' fmart' : ''}">${it.fm ? '' : plateEm(it)}<span>${esc(it.n)}</span></div>`}
      ${ix >= 0 && order.length > 1 ? `<button type="button" class="flip prev" data-flip="-1" aria-label="Previous flyer"><span>${ICON.left}</span></button><button type="button" class="flip next" data-flip="1" aria-label="Next flyer"><span>${ICON.right}</span></button>` : ''}
    </div>
    <div class="sh-body">
      ${PICK && PICK.id === id ? `<div class="sh-why"><p><b>Picked for you</b>${esc(PICK.why)}</p>${PICK.more ? '<button type="button" class="lnk" data-pickme>Another →</button>' : ''}</div>` : ''}
      <div class="sh-top">${whenChip(it, st)}${it.d > night ? `<span class="ch">${esc(inDays(it.d))}</span>` : ''}${it.p ? '<span class="ch star">★ Best bet</span>' : ''}${mainChip(it)}${runPill(it)}${filmChips(it)}${costChip(it)}${cityChip(it)}</div>
      <h2 class="sh-t" id="sh-t">${esc(it.n)}</h2>
      ${it.vb && it.vb.length ? `<div class="sh-vibes">${it.vb.filter(k => VB[k]).map(k => `<span>${VB[k].e} ${esc(VB[k].l)}</span>`).join('')}</div>` : ''}
      ${it.dn ? `<p class="sh-desk"><b>From the desk</b> ${esc(it.dn)}</p>` : ''}
      ${it.el ? `<p class="sh-early"><b>Early look</b>Not re-checked this week. Check the promoter's post before you go.</p>` : ''}
      ${Array.isArray(it.dq) && it.dq.length ? `<p class="sh-early sh-dq"><b>Date not confirmed</b>Posts about it name ${esc(it.dq.map(dqDay).join(' or '))}. Check the promoter's post before you go.</p>` : ''}
      ${facts(it)}
      ${runLine(it)}
      ${it.no ? `<p class="sh-note">${esc(it.no)}</p>` : ''}
      ${guideBox(it)}
      ${HOST === 'site' ? '<section class="soc-box" id="soc-box" hidden></section>' : ''}
      <div class="acts">
        <button type="button" class="big" data-go="${it.id}" aria-pressed="${on}">${on ? ICON.check + "You're going" : ICON.plus + "I'm going"}</button>
        ${links.join('')}
        ${it.maps ? `<a class="btn" href="${esc(it.maps)}" target="_blank" rel="noopener">Directions</a>` : ''}
        ${HOST === 'site' ? `<button type="button" class="btn" data-ics="${it.id}">${ICON.cal}Add to calendar</button>` : `<a class="btn" href="${esc(gcal(it))}" target="_blank" rel="noopener">${ICON.cal}Google Calendar</a>`}
        <button type="button" class="btn" data-copy="${it.id}">Copy link</button>
      </div>
      ${it.ac ? `<p class="credit">Flyer: <a href="https://www.instagram.com/${esc(it.ac.replace(/^@/, ''))}/" target="_blank" rel="noopener">${esc(it.ac)}</a></p>` : ''}
      ${deskFixHTML(it)}
      ${ix >= 0 && order.length > 1 ? `<p class="pos">${ix + 1} of ${order.length} · swipe the flyer for the next one</p>` : ''}
    </div>`;
  const box = $('#sh-scroll');
  box.innerHTML = html; box.scrollTop = 0; settleImages(box);
  if (dir) {
    const m = box.querySelector('.sh-art .main');
    if (m) { m.style.transition = 'none'; m.style.transform = `translateX(${dir * 40}px)`; m.style.opacity = '0';
      requestAnimationFrame(() => requestAnimationFrame(() => { m.style.transition = ''; m.style.transform = ''; m.style.opacity = ''; })); }
  }
  const sh = $('#sheet');
  if (!sh.classList.contains('on')) showSheet(sh);
  try { history.replaceState(history.state, '', '#e-' + id); } catch(e){}
  if (SOC.on) paintSocialBox(id, true);
}
function flip(dir){
  if (!shId || order.length < 2) return;
  let ix = order.indexOf(shId);
  if (ix < 0) return;                 // opened from The Move, a space or a shared link: there is no list to flip through
  ix = (ix + dir + order.length) % order.length;
  buzz(); openItem(order[ix], dir);
}

/* ---------- members: going counts, who's going, vibe votes, comments (his picks 10/2) ---------- */
const VOTES = [['lit','🔥','Lit'],['chill','😌','Chill'],['dead','💀','Dead']];
const VOTE_OK = new Set(['lit','chill','dead','goth','spooky','heavy','dance','rave','diy','drag','queer','market','fights','anime','rap','art','comedy','live']);
const SOC = {on:false, me:null, tally:{}, myVotes:{}, thread:null, timer:null, reported:{}};      // reported: 'kind:target' this login already sent to the desk (W2)
const db = () => (window.OTP && OTP.sb && OTP.sb()) || null;
const blankTally = id => ({event_id:id, going:0, votes:{}, comments:0, who:[]});
function voteMeta(k){ const v = VOTES.find(x => x[0] === k); return v ? {e:v[1], l:v[2]} : (VB[k] || {e:'', l:k}); }
function socChip(t){
  if (!t) return '';
  let h = t.going ? `<span class="ch soc" title="${t.going} going">👥 ${t.going}</span>` : '';
  const top = Object.entries(t.votes || {}).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] > 0) h += `<span class="ch soc" title="the crowd says">${voteMeta(top[0]).e} ${top[1]}</span>`;
  if (t.comments) h += `<span class="ch soc" title="${t.comments} comments">💬 ${t.comments}</span>`;
  return h;
}
const paintChips = id => document.querySelectorAll(`[data-soc="${id}"]`).forEach(x => { x.innerHTML = socChip(SOC.tally[id]); });
/* the database takes a going mark from 8 days back to 120 days out (034 wall_mark_guard, Chicago's date); a far Run date waits on the
   phone and goes up once it is inside, and one refused row would sink the whole batch with it. night is never ahead of Chicago's date. */
const goFar = () => isoOf(dayNum(night) + 120);
const goBack = () => isoOf(dayNum(night) - 8);
function ago(ts){ const m = Math.max(0, Math.round((Date.now() - new Date(ts).getTime()) / 60000)); return m < 1 ? 'now' : m < 60 ? m + 'm' : m < 1440 ? Math.round(m / 60) + 'h' : Math.round(m / 1440) + 'd'; }
async function socialStart(){
  if (HOST !== 'site' || SOC.on) return;
  const c = db(); if (!c) return;
  try {
    const me = await c.rpc('wall_me');
    const row = me.data && me.data[0];
    if (me.error || !row || !row.member) return;
    SOC.me = row; SOC.on = true; renderTabs();
    spaceStart();
    fixStart();                       // his fixes, live (members only): the cached copy already painted them
    // going syncs across phones: theirs come down, marks made on this phone go up
    // only the nights the database still takes marks for (the rows are never cleared, so the whole history would grow for life)
    const back = goBack(), inWin = id => !!(BY[id] && BY[id].d >= back);
    const g = await c.from('wall_going').select('event_id,day').gte('day', back);
    if (!g.error && Array.isArray(g.data)) {
      const remote = new Set(g.data.map(r => r.event_id));
      const synced = new Set(load(SKEY, [])), off = load(OKEY, {});
      let changed = false;
      // taken off on this phone while the database was not answering: finish that, do not bring it back
      // (an older night is outside what came down, so its delete is sent blind: nothing happens when the row is already gone)
      const undo = Object.keys(off).filter(id => !going[id] && (remote.has(id) || (BY[id] && !inWin(id))));
      if (undo.length) { const r = await c.from('wall_going').delete().in('event_id', undo); if (!r.error) undo.forEach(id => { remote.delete(id); delete off[id]; }); }
      Object.keys(off).forEach(id => { if (!remote.has(id) || going[id]) delete off[id]; });
      // on the database last time, gone now: it was taken off on another phone, so it comes off here too (only inside the window that came down)
      synced.forEach(id => { if (!remote.has(id) && going[id] && inWin(id)) { delete going[id]; changed = true; } });
      remote.forEach(id => { if (BY[id] && !going[id] && !off[id]) { going[id] = 1; changed = true; } });
      const from = isoOf(dayNum(night) - 1), far = goFar();
      const up = Object.keys(going).filter(id => BY[id] && !remote.has(id) && BY[id].d >= from && BY[id].d <= far).map(id => ({event_id: id, day: BY[id].d}));
      if (up.length) { const r = await c.from('wall_going').upsert(up, {onConflict: 'user_id,event_id', ignoreDuplicates: true}); if (!r.error) up.forEach(x => remote.add(x.event_id)); }
      save(SKEY, [...remote].filter(id => BY[id])); save(OKEY, off);
      // a mark on a night still ahead whose event is gone from the page (a later sweep filed it under a new date or name, its Run row was
      // moved or taken down) drops off My night: say so once, with the night, instead of letting it vanish. Only once the Run has answered.
      const ahead = g.data.filter(r => r && remote.has(r.event_id) && r.day >= night);
      if (ahead.length) Promise.resolve(SOC.runP).then(() => {
        if (!runFresh) return;
        const seen = new Set(load('wall-lost-seen', [])), L = ahead.filter(r => !BY[r.event_id] && !seen.has(r.event_id));
        if (!L.length) return;
        save('wall-lost-seen', [...seen].concat(L.map(r => r.event_id)).slice(-200));
        const lbl = k => { const d = dayOf(k); if (d) return d.long; return new Date(dayNum(k) * 864e5).toLocaleDateString('en-US', {timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric'}); };
        const days = [...new Set(L.map(r => r.day))].sort().map(lbl);
        toast(L.length === 1 ? `A night you saved (${days[0]}) changed or came off the Coven. Check that night's flyers.`
          : `${L.length} nights you saved changed or came off the Coven (${days.slice(0, 3).join(', ')}${days.length > 3 ? ', more' : ''}). Check those nights.`, 6500);
      });
      if (changed) {
        save(GKEY, going); renderDock();
        document.querySelectorAll('[data-go]').forEach(b => { const on = !!going[b.dataset.go]; b.setAttribute('aria-pressed', String(on)); if (b.classList.contains('big')) b.innerHTML = on ? ICON.check + "You're going" : ICON.plus + "I'm going"; else b.innerHTML = on ? ICON.check : ICON.plus; });
        if (PAGE === 'mine') renderMine();
        if (PAGE === 'month') renderCal(calMonth);
      }
    }
    await refreshTally();
    renderAdmin(); deskCounts();
    spaceStart();
    clearInterval(SOC.timer); SOC.timer = setInterval(() => { if (!document.hidden) refreshTally(); }, 120000);
  } catch(e){}
}
async function refreshTally(only){
  const c = db(); if (!c || !SOC.on) return;
  const from = isoOf(dayNum(night) - 1);
  // a going tap asks for that one night (about 40 bytes), not every night from yesterday on again (1,800+ ids, ~24 KB)
  const ids = Array.isArray(only) ? only.filter(id => BY[id] && !BY[id].mine) : ITEMS.filter(it => it.d >= from && !it.mine).map(it => it.id);      // your own never leave the phone
  if (!ids.length) return;
  const r = await c.rpc('wall_tally', {p_ids: ids});
  if (r.error || !Array.isArray(r.data)) return;
  if (Array.isArray(only)) {
    ids.forEach(id => { delete SOC.tally[id]; });               // a night with nothing left comes back as no row
    r.data.forEach(x => { SOC.tally[x.event_id] = x; });
    ids.forEach(paintChips);
    if (openSheet === $('#sheet') && shId && ids.includes(shId)) paintSocialBox(shId, false);
    return;
  }
  SOC.tally = Object.fromEntries(r.data.map(x => [x.event_id, x]));
  document.querySelectorAll('[data-soc]').forEach(x => { x.innerHTML = socChip(SOC.tally[x.dataset.soc]); });
  if (openSheet === $('#sheet') && shId) paintSocialBox(shId, !(SOC.thread && SOC.thread.id === shId));
}
async function paintSocialBox(id, fetchMore){
  const box = $('#soc-box'); if (!box || !SOC.on) return;
  if (fetchMore) {
    const c = db();
    let mv = null, th = null;
    try { [mv, th] = await Promise.all([c.from('wall_votes').select('vibe').eq('event_id', id), c.rpc('wall_thread', {p_event: id})]); } catch(e){}
    if (mv && !mv.error) SOC.myVotes[id] = new Set((mv.data || []).map(r => r.vibe));
    if (shId !== id || !$('#soc-box')) return;     // flipped to another flyer meanwhile: its comments are not this one's
    if (th && !th.error) { SOC.thread = {id, rows: th.data || []}; SOC.threadBad = null; rpMine('flyer_comment', SOC.thread.rows.filter(r => !r.mine).map(r => r.id), () => { if (shId === id) paintSocialBox(id, false); }); } else SOC.threadBad = id;
  }
  const it = BY[id], t = SOC.tally[id] || blankTally(id), mine = SOC.myVotes[id] || new Set();
  const opts = [...new Set(VOTES.map(v => v[0]).concat((it.vb || []).filter(k => VOTE_OK.has(k))))];
  const who = t.who || [], hiddenN = Math.max(0, (t.going || 0) - who.length);
  const rows = (SOC.thread && SOC.thread.id === id) ? SOC.thread.rows : [];
  const admin = !!(SOC.me && SOC.me.admin);
  const ta = $('#c-body'), draft = ta ? ta.value : '', typing = ta && document.activeElement === ta;
  const ce = $('#ce-body'), ceTyping = ce && document.activeElement === ce; if (ce) CED.draft = ce.value;
  // W2 (his calls 8 and 9): your own comment is yours to fix (no time limit, it says edited); somebody else's goes to the desk
  const cRow = r => {
    const editing = r.mine && CED.id === r.id, canRep = !r.mine && !admin && r.kind !== 'desk', sent = !!SOC.reported['flyer_comment:' + r.id];
    const acts = [];
    if (r.mine && !editing) acts.push(`<button type="button" data-cedit="${r.id}">Edit</button>`);
    if (r.mine || admin) acts.push(`<button type="button" data-cdel="${r.id}">Delete</button>`);
    if (admin) acts.push(`<button type="button" data-chide="${r.id}" data-h="${r.hidden ? 0 : 1}">${r.hidden ? 'Unhide' : 'Hide'}</button>`);
    if (canRep && !sent && !rpOpen('flyer_comment', r.id)) acts.push(`<button type="button" data-report="flyer_comment" data-target="${r.id}">Report</button>`);
    return `<li class="${r.hidden ? 'hid' : ''}"><div class="c-top">${r.sid ? `<button type="button" class="c-name" data-space="${esc(r.sid)}">${esc(r.name)}</button>` : `<b>${esc(r.name)}</b>`}${r.ig ? `<a href="https://www.instagram.com/${esc(r.ig)}/" target="_blank" rel="noopener">@${esc(r.ig)}</a>` : ''}<time>${esc(ago(r.created_at))}</time>${r.edited_at ? '<span class="c-ed">edited</span>' : ''}${r.hidden ? '<span class="c-flag">hidden</span>' : ''}${canRep && sent ? '<span class="c-rep">Reported</span>' : ''}</div>
      ${editing ? `<form class="c-edit" data-ceform="${r.id}"><textarea id="ce-body" maxlength="280" rows="3" aria-label="Fix your comment">${esc(CED.draft != null ? CED.draft : r.body)}</textarea><div class="c-acts"><button type="submit" class="primary">Save</button><button type="button" data-cecancel>Never mind</button></div><p class="c-err" role="alert">${esc(CED.err || '')}</p></form>` : `<p>${esc(r.body)}</p>`}
      ${acts.length ? `<div class="c-acts">${acts.join('')}</div>` : ''}${rpOpen('flyer_comment', r.id) ? rpHTML('flyer_comment', r.id) : ''}</li>`;
  };
  box.hidden = false;
  box.innerHTML = `
    <div class="soc-sec"><p class="soc-h">👥 ${t.going ? `${t.going} going` : 'Nobody marked going yet'}</p>
      ${who.length ? `<div class="who">${who.map(w => w.s ? `<button type="button" data-space="${esc(w.s)}">${esc(w.n)}</button>` : w.ig ? `<a href="https://www.instagram.com/${esc(w.ig)}/" target="_blank" rel="noopener">${esc(w.n)}</a>` : `<span>${esc(w.n)}</span>`).join('')}${hiddenN ? `<span class="more-n">+${hiddenN}</span>` : ''}</div>` : ''}</div>
    <div class="soc-sec"><p class="soc-h">The crowd says <em>tap to vote, tap again to take it back</em></p>
      <div class="vote-row">${opts.map(k => { const m = voteMeta(k), n = (t.votes || {})[k] || 0;
        return `<button type="button" class="vote" data-vote="${k}" aria-pressed="${mine.has(k)}" aria-label="${esc(m.l)}, ${n} votes"><span aria-hidden="true">${m.e}</span><b>${n || ''}</b><i>${esc(m.l)}</i></button>`; }).join('')}</div></div>
    <div class="soc-sec"><p class="soc-h">💬 The word${rows.length ? ` <em>${rows.length}</em>` : ''}</p>
      <form class="c-form" id="c-form" data-ev="${id}"><textarea id="c-body" maxlength="280" rows="2" placeholder="Line long? Cover went up? Say it."></textarea><button type="submit" class="primary">Post</button></form>
      <ol class="c-list">${rows.map(cRow).join('') || (SOC.threadBad === id ? '<li class="c-empty">Could not load the comments. Trying again soon.</li>' : '<li class="c-empty">Nothing yet. Be the first.</li>')}</ol></div>`;
  const nt = $('#c-body'); if (nt) { nt.value = draft; if (typing) nt.focus(); }
  const nce = $('#ce-body'); if (nce && ceTyping) nce.focus();
}
/* ---------- fix your own comment, tell the desk about somebody else's (W2, his calls 8 and 9; migrations 044 / 045) ----------
   CED is the one flyer comment being fixed. RP is the one report chooser open ('kind:target'): why, as chips from desk.js
   (OTP.reportChoices), 'Never mind', and 'Something else' opens a line first. It is the homepage's pattern, one at a time. */
const CED = {id: null, draft: null, err: ''};
const RP = {open: null, other: false};
const rpOpen = (kind, target) => RP.open === kind + ':' + target;
const RP_FALLBACK = [['mean', 'Mean or a threat'], ['spam', 'Spam'], ['private', 'Private stuff'], ['other', 'Something else']];
function rpHTML(kind, target){
  const ch = (window.OTP && typeof OTP.reportChoices === 'function' && OTP.reportChoices(kind)) || RP_FALLBACK;
  const d = `data-kind="${esc(kind)}" data-target="${esc(String(target))}"`;
  return `<div class="rp" role="group" aria-label="Tell the desk why"><p>Tell the desk why</p>${RP.other
    ? `<input id="rp-note" maxlength="140" placeholder="What is wrong? (optional)" autocomplete="off" aria-label="What is wrong"><div class="rp-chips"><button type="button" data-rpsend ${d}>Send</button><button type="button" class="rp-no" data-rpno>Never mind</button></div>`
    : `<div class="rp-chips">${ch.map(([w, l]) => `<button type="button" data-rpwhy="${esc(w)}" ${d}>${esc(l)}</button>`).join('')}<button type="button" class="rp-no" data-rpno>Never mind</button></div>`}</div>`;
}
// repaint wherever that kind of thing shows
function rpPaint(kind){
  if (kind === 'flyer_comment') { if (shId && $('#soc-box')) paintSocialBox(shId, false); }
  else if (kind === 'space_post') { paintSec('posts'); paintInline('posts'); }
  else if (kind === 'space') paintSec('contact');
}
// which of these this login already reported (report_mine), so the button reads Reported instead
async function rpMine(kind, ids, then){
  if (!ids.length || !(window.OTP && typeof OTP.myReports === 'function')) return;
  let got; try { got = await OTP.myReports(kind, ids); } catch(e){ return; }
  let n = 0; (got ? [...got] : []).forEach(x => { const k = kind + ':' + x; if (!SOC.reported[k]) { SOC.reported[k] = true; n++; } });
  if (n && then) then();
}
async function rpSend(kind, target, why, note){
  RP.open = null; RP.other = false;
  let r; try { r = await OTP.report(kind, target, why, note || null); } catch(e){ toast((e && e.message) || 'That did not send. Try again.', 3200); rpPaint(kind); return; }
  SOC.reported[kind + ':' + target] = true;
  buzz(); toast(r === 'already' ? 'You sent this one. The desk has it.' : 'Sent. Only the desk sees who sent it.', 3200); rpPaint(kind);
}
async function vote(id, k){
  const c = db(); if (!c || !SOC.on) return;
  const mine = SOC.myVotes[id] = SOC.myVotes[id] || new Set();
  const t = SOC.tally[id] = SOC.tally[id] || blankTally(id); t.votes = t.votes || {};
  const had = mine.has(k);
  if (had) { mine.delete(k); t.votes[k] = Math.max(0, (t.votes[k] || 1) - 1); } else { mine.add(k); t.votes[k] = (t.votes[k] || 0) + 1; }
  buzz(); paintSocialBox(id, false); paintChips(id);
  const r = had ? await c.from('wall_votes').delete().eq('event_id', id).eq('vibe', k) : await c.from('wall_votes').insert({event_id: id, vibe: k});
  if (r.error) { toast('That vote did not save. Try again.'); refreshTally(); }
}
document.addEventListener('submit', async e => {
  const f = e.target;
  if (f.id === 'c-form') {
    e.preventDefault();
    const id = f.dataset.ev, ta = $('#c-body'), body = (ta.value || '').trim(); if (!body) return;
    const btn = f.querySelector('button'); btn.disabled = true;
    const r = await db().from('wall_comments').insert({event_id: id, body});
    btn.disabled = false;
    if (r.error) { toast(/slow down/i.test(r.error.message || '') ? 'Slow down, try again in a bit.' : 'That did not post. Try again.'); return; }
    ta.value = ''; const t = SOC.tally[id] = SOC.tally[id] || blankTally(id); t.comments = (t.comments || 0) + 1;
    await paintSocialBox(id, true); paintChips(id); buzz();
  }
  if (f.dataset.ceform) {
    e.preventDefault();
    const id = +f.dataset.ceform, ta = $('#ce-body'), body = ((ta && ta.value) || '').trim();
    if (!body) { CED.err = 'Say something, 280 characters max.'; CED.draft = ta ? ta.value : ''; paintSocialBox(shId, false); return; }
    const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
    try { await OTP.editComment('flyer', id, body); }
    catch(err){ CED.err = (err && err.message) || 'That did not save. Try again.'; CED.draft = body; paintSocialBox(shId, false); return; }
    const row = SOC.thread && SOC.thread.rows.find(r => r.id === id);
    if (row) { row.body = body.slice(0, 280); row.edited_at = new Date().toISOString(); }
    CED.id = null; CED.draft = null; CED.err = ''; buzz(); toast('Fixed.');
    await paintSocialBox(shId, true);
    return;
  }
  if (f.id === 'df-form') {
    // the desk fixes the time or the place. A start before 5 AM belongs to the night before it; an end at or before the start is the next morning.
    e.preventDefault();
    const id = f.dataset.fix, it = BY[id]; if (!it) return;
    const b = asBuilt(it), fx = FIX.of[id], P = Object.assign({}, fx ? fx.patch : {});
    const mins = v => { const m = /^(\d{1,2}):(\d{2})/.exec(v || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
    let s = mins($('#df-s').value), en = mins($('#df-e').value);
    if (s != null && s < 300) s += 1440;
    if (en != null && s != null && en <= s) en += 1440;
    let vf = ($('#df-vf').value || '').trim(), kept = '';
    const dn = ($('#df-dn').value || '').trim();
    if (vf && vf !== (it.vf || '') && vf !== (b.vf || '') && HOST === 'site' && (it.pv || privPlace(Object.assign({}, it, {vf, pv: 0, kr: 0, pb: 0})))) { const pvf = privVf(vf); if (pvf !== vf) { vf = pvf; kept = ' The street stays off the Coven.'; } }
    const t0 = JSON.stringify([P.s, P.e]);
    if (s === (b.s ?? null) && en === (b.e ?? null)) { delete P.s; delete P.t; delete P.e; }
    else if (s == null) { P.s = null; P.t = ''; delete P.e; }
    else { P.s = s; P.t = hm(s); if (en != null) P.e = en; else delete P.e; }
    if (vf && vf !== (b.vf || '')) P.vf = vf; else delete P.vf;
    if (dn) P.dn = dn; else delete P.dn;
    const btn = f.querySelector('[type="submit"]'); btn.disabled = true;
    await deskFix(id, fx ? fx.state : 'built', P, (JSON.stringify([P.s, P.e]) !== t0 ? 'Time fixed.' : 'Saved.') + kept);
    btn.disabled = false;
  }
});

/* ---------- their space (his ask 10/2: "lets make ther page customizable like a myspace page") ----------
   Every member gets a page the others open by tapping their name. The look comes off fixed lists plus their own
   colors; nothing anyone types is ever markup (the database refuses anything off the lists, see migration-030).
   It saves itself while they edit. Everyone starts in the HOUSE skin with the desk as their Tom (10/3, his ask:
   "custom peoples page to look like this default cuz rn everyones shit looks bland"; it was 2006).
   ⛔ NO DATABASE CHANGE. The table still defaults a row to skin 'classic', so a page that was never dressed is
      recognised by what it is (classic, the skin's own font, no pattern, no colours, no wallpaper) and wears the house
      skin: see dressed(). Picking 2006 on purpose stores font 'verdana' with it, which is what keeps it 2006. */
const SKINS = {
  house:   {n:'0TP',     bg:'#0a0a0d', box:'#131217', ink:'#f4eef2', hot:'#ff79c6', head:'#f58fca', hink:'#1a0a14', label:'#ff9ed6', line:'#3a3542', pat:'none',     pc:'#ff79c6', pa:.14, font:'house', wall:'../assets/cathedral/w/nave.webp'},
  classic: {n:'2006',    bg:'#e5ecf4', box:'#ffffff', ink:'#1a1a1a', hot:'#003399', head:'#4a78b0', hink:'#ffffff', label:'#cc4e00', line:'#b9cde6', pat:'none',     pc:'#4a78b0', pa:.16, font:'verdana', body:'verdana'},
  emo:     {n:'Emo',     bg:'#0b0b0c', box:'#141416', ink:'#f2f2f2', hot:'#ff2e93', head:'#ff2e93', hink:'#0b0b0c', label:'#ff2e93', line:'#2b2b30', pat:'checker',  pc:'#ffffff', pa:.06, font:'marker'},
  scene:   {n:'Scene',   bg:'#14001c', box:'#1e002b', ink:'#fdf6ff', hot:'#39ff14', head:'#00e5ff', hink:'#14001c', label:'#ff4fd8', line:'#3d0b52', pat:'leopard',  pc:'#ff4fd8', pa:.2,  font:'pixel'},
  church:  {n:'Church',  bg:'#0f0607', box:'#1a0b0d', ink:'#e8dcc8', hot:'#e94b57', head:'#a8121f', hink:'#e8dcc8', label:'#c9b9a0', line:'#3a1418', pat:'crosses',  pc:'#a8121f', pa:.38, font:'gothic'},
  glitter: {n:'Glitter', bg:'#ffd6ee', box:'#fff4fa', ink:'#3d0a2a', hot:'#d4126f', head:'#ff5fb0', hink:'#3d0a2a', label:'#d4126f', line:'#ffb3dc', pat:'sparkles', pc:'#ff5fb0', pa:.55, font:'script'},
  chrome:  {n:'Chrome',  bg:'#cdd6e1', box:'#f5f8fc', ink:'#0b1626', hot:'#0050e6', head:'#9fb0c4', hink:'#0b1626', label:'#0050e6', line:'#aebccd', pat:'stars',    pc:'#ffffff', pa:.85, font:'chrome'},
  zine:    {n:'Zine',    bg:'#efebe2', box:'#ffffff', ink:'#141414', hot:'#c40000', head:'#141414', hink:'#efebe2', label:'#c40000', line:'#141414', pat:'plaid',    pc:'#c40000', pa:.13, font:'type'}
};
// [label, stack, weight, style, size factor]
const SPFONTS = {
  verdana: ['Verdana', "Verdana,Tahoma,'DejaVu Sans',sans-serif", 700, 'normal', 1],
  comic:   ['Comic', "'Comic Neue','Comic Sans MS','Chalkboard SE',cursive", 700, 'normal', 1.05],
  gothic:  ['Gothic', "'UnifrakturMaguntia','Old English Text MT',serif", 400, 'normal', 1.12],
  pixel:   ['Pixel', "'VT323','Courier New',monospace", 400, 'normal', 1.3],
  type:    ['Typewriter', "'Special Elite','Courier New',monospace", 400, 'normal', 1.02],
  script:  ['Script', "'Pacifico','Brush Script MT',cursive", 400, 'normal', .96],
  chrome:  ['Chrome', "'Orbitron','Arial Black',sans-serif", 800, 'normal', .84],
  marker:  ['Marker', "'Permanent Marker','Marker Felt',cursive", 400, 'normal', 1],
  house:   ['0TP', "'Saira Condensed','Arial Narrow',Impact,sans-serif", 900, 'italic', 1.1]
};
const SPFONT_CSS = 'https://fonts.googleapis.com/css2?family=Comic+Neue:wght@700&family=UnifrakturMaguntia&family=VT323&family=Special+Elite&family=Pacifico&family=Orbitron:wght@800&family=Permanent+Marker&display=swap';
const MOODS = ['😈','🖤','🥀','💀','👻','🦇','🌙','✨','🔥','😌','😴','😭','😤','🥳','😎','🤘','💅','🤡','🎧','🍓'];
const FALLS = {none:['None', ''], snow:['Snow', '❄️'], bats:['Bats', '🦇'], hearts:['Hearts', '💗'], stars:['Stars', '⭐'], petals:['Petals', '🌸']};
const STAR = 'M0-10L2.4-3.3 9.5-3.1 3.8 1.2 5.9 8.1 0 4-5.9 8.1-3.8 1.2-9.5-3.1-2.4-3.3Z';
const HEART = 'M0 7C-4 3.6-10 -.4-10-5.2-10-8.6-7.4-11-4.6-11-2.6-11-1-9.9 0-8.3 1-9.9 2.6-11 4.6-11 7.4-11 10-8.6 10-5.2 10-.4 4 3.6 0 7Z';
const BAT = 'M0-2.6C.9-2.6 1.4-4.4 1.4-4.4L2.3-2.5C4.5-4.3 8.6-5.1 13-3.6 10.6-2.4 9.6-.4 9.8 2 8.1.6 5.6.6 3.9 2 3.3.6 1.8 0 .6.8L0 3.8-.6.8C-1.8 0-3.3.6-3.9 2-5.6.6-8.1.6-9.8 2-9.6-.4-10.6-2.4-13-3.6-8.6-5.1-4.5-4.3-2.3-2.5L-1.4-4.4S-.9-2.6 0-2.6Z';
const TWINKLE = 'M0-9C.9-2.2 2.2-.9 9 0 2.2.9.9 2.2 0 9-.9 2.2-2.2.9-9 0-2.2-.9-.9-2.2 0-9Z';
const at = (list, f) => list.map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${f}</g>`).join('');
const PAT = {
  checker:  ['Checker', 24, c => `<rect width="12" height="12" fill="${c}"/><rect x="12" y="12" width="12" height="12" fill="${c}"/>`],
  stars:    ['Stars', 64, c => at([[12,14,.7],[44,30,.45],[24,50,.55],[56,58,.3],[54,6,.3]], `<path d="${STAR}" fill="${c}"/>`)],
  hearts:   ['Hearts', 60, c => at([[15,18,.7],[45,46,.55]], `<path d="${HEART}" fill="${c}"/>`)],
  bats:     ['Bats', 80, c => at([[22,22,1.1],[60,58,.8]], `<path d="${BAT}" fill="${c}"/>`)],
  crosses:  ['Crosses', 44, c => at([[11,12,.8],[33,34,.8]], `<rect x="-1.6" y="-9" width="3.2" height="18" fill="${c}"/><rect x="-5.6" y="-5" width="11.2" height="3.2" fill="${c}"/>`)],
  zebra:    ['Zebra', 48, c => `<path d="M-2 5C10-1 18 12 30 7S44 1 50 5L50 11C42 8 38 15 30 13S12 5-2 11Z" fill="${c}"/><path d="M-2 29C8 24 20 37 31 31S45 25 50 29L50 35C41 31 37 40 29 37S10 29-2 35Z" fill="${c}"/>`],
  leopard:  ['Leopard', 60, c => at([[15,15,1],[45,40,.9],[12,47,.75],[46,10,.6]], `<path d="M-6-2C-5-6 1-7 4-4M6 1C7 4 3 7 0 6M-5 5C-7 3-7 1-6-1" stroke="${c}" stroke-width="2.8" stroke-linecap="round" fill="none"/><circle r="2" fill="${c}" opacity=".6"/>`)],
  sparkles: ['Sparkles', 56, c => at([[14,14,.9],[42,38,.6],[24,46,.4],[46,10,.35]], `<path d="${TWINKLE}" fill="${c}"/>`)],
  plaid:    ['Plaid', 48, c => `<rect width="48" height="12" fill="${c}"/><rect width="12" height="48" fill="${c}"/><rect y="26" width="48" height="2" fill="${c}"/><rect x="26" width="2" height="48" fill="${c}"/>`]
};
function patURL(k, c, a){
  const P = PAT[k]; if (!P) return 'none';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${P[1]}" height="${P[1]}" viewBox="0 0 ${P[1]} ${P[1]}"><g opacity="${a}">${P[2](c)}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = h => { const [r, g, b] = hexRGB(h).map(c => c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const bestInk = bg => contrast('#ffffff', bg) >= contrast('#111111', bg) ? '#ffffff' : '#111111';
const mix = (a, b, t) => { const B = hexRGB(b); return '#' + hexRGB(a).map((c, i) => Math.round((c * (1 - t) + B[i] * t) * 255).toString(16).padStart(2, '0')).join(''); };
const isHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => Array.from(w)[0] || '').join('').toUpperCase() || '?';
const firstName = n => String(n || 'Member').trim().split(/\s+/)[0];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOOK0 = {skin:'house', bg:'', box:'', ink:'', hot:'', pattern:'none', font:'skin', fall:'none', sparkle:false, marquee:false, wallpaper:null, tile:false};
const LOOKKEYS = Object.keys(LOOK0);
/* the rest of the page (10/11, migration 039): fixed lists, same keys as the database CHECKs; the scene list is the Crypt's own vibes */
const CITIES = {sa:'San Antonio', smtx:'San Marcos', atx:'Austin', elsewhere:'Elsewhere'};
const HERE_FOR = ['shooting', 'dancing', 'djing', 'playing', 'vending', 'the pit', 'the bar', 'friends', 'afters', 'markets'];
const SIGNS = [['aries','♈'],['taurus','♉'],['gemini','♊'],['cancer','♋'],['leo','♌'],['virgo','♍'],['libra','♎'],['scorpio','♏'],['sagittarius','♐'],['capricorn','♑'],['aquarius','♒'],['pisces','♓']];
const SCENE_OF = Object.fromEntries(VIBES.map(([k, e, l]) => [k, [e, l]]));
const DETAIL_TXT = {pronouns: 20, gear: 80, music: 300, movies: 200, haunts: 160};
const LIMITS = Object.assign({about: 600, meet: 300, headline: 80, mood: 24}, DETAIL_TXT);
const SPF_PAINT = {about: 'blurbs', meet: 'blurbs', gear: 'details', music: 'interests', movies: 'interests', haunts: 'interests'};
const cap = v => String(v || '').charAt(0).toUpperCase() + String(v || '').slice(1);
const hasRest = V => !!(V && V.details);            // the database has migration 039; before it, the new boxes stay dark
// a posting member's link-in-bio row (021): the base is hardcoded here and the handle is a bare word, the same rule as the card back
// (Bandcamp's handle is the store's subdomain: bandcamp.com/<h> is a fan collection or a 404, <h>.bandcamp.com is the artist)
const LINK_BASE = {instagram:['Instagram','https://instagram.com/'], tiktok:['TikTok','https://www.tiktok.com/@'], youtube:['YouTube','https://www.youtube.com/@'],
  x:['X','https://x.com/'], twitch:['Twitch','https://twitch.tv/'], threads:['Threads','https://www.threads.net/@'], spotify:['Spotify','https://open.spotify.com/artist/'],
  soundcloud:['SoundCloud','https://soundcloud.com/'], bandcamp:['Bandcamp', h => 'https://' + h + '.bandcamp.com/']};
const linkHref = (B, h) => typeof B[1] === 'function' ? B[1](h) : B[1] + h;
const siteUrl = p => (HOST === 'site' ? '../' : 'https://0fftheprint.com/') + p;
const nightName = slug => { const m = String(slug || '').match(/^(\d{4})-(\d{2})-(\d{2})-(.+)$/); return m ? `${m[4].replace(/-/g, ' ').toUpperCase()} · ${m[2]}.${m[3]}.${m[1].slice(2)}` : String(slug || ''); };
const XTRA = {frames: {}, rooms: null, take: null, t: 0, busy: {}, thumbs: {}, all: {}};   // what the other tables know about a member, fetched once
/* a tagged frame's thumbnail comes from that night's own data.json (media[frame].thumb): the file names skip numbers where a photo
   came out and the clips are v01_t.jpg..., so building 0NN_t.jpg from the frame number drew the wrong photo or a broken tile */
const MEDIA_RX = /^[a-z0-9][a-z0-9_-]{0,40}$/;        // a frame's own name (043 FRAME_NAME_OK), e.g. 017 for media/017_t.jpg
const frameThumb = (slug, i) => { const T = XTRA.thumbs[slug];
  if (T === null || T === undefined) return siteUrl('events/' + slug + '/media/' + String(i + 1).padStart(3, '0') + '_t.jpg');   // the night's list did not load: the old guess
  const t = T[i]; return /^media\/[A-Za-z0-9_-]{1,40}\.(jpe?g|png|webp)$/.test(t || '') ? siteUrl('events/' + slug + '/' + t) : ''; };
let INL = false;                                   // true while the People tab's inline copy of your page is being drawn
const PPL = {night: null};
/* a saved row that is still exactly what the table hands out was never dressed: it wears the house skin (see SKINS) */
const dressed = L => !(L && L.skin === 'classic' && (L.font || 'skin') === 'skin' && (L.pattern || 'none') === 'none' && !L.wallpaper && !['bg', 'box', 'ink', 'hot'].some(k => isHex(L[k])));
const houseIfBare = L => (L && !dressed(L)) ? Object.assign({}, L, {skin: 'house'}) : L;

/* night mode is automatic (his ask 10/3): bright skins put on their night colors after 7pm, before 7am, and any time the
   phone is in dark mode. The four bright skins have hand-made night versions; anyone's own bright colors keep their hues
   at night weight; wallpapers get a dark veil. What they saved never changes, only what shows. */
const NIGHT = {
  classic: {bg:'#0d1420', box:'#131c2b', ink:'#e6ecf5', hot:'#7fa8ff', head:'#2d4f80', hink:'#ffffff', label:'#ff9a4d', line:'#24324a', pc:'#4a78b0', pa:.24},
  glitter: {bg:'#1a0612', box:'#260a1b', ink:'#ffe3f2', hot:'#ff6fb5', head:'#ff5fb0', hink:'#2a0718', label:'#ff9fd0', line:'#4a1534', pc:'#ff5fb0', pa:.32},
  chrome:  {bg:'#0b0f16', box:'#141a24', ink:'#dfe6ef', hot:'#6aa2ff', head:'#3a4a60', hink:'#e9f0f8', label:'#8fb8ff', line:'#2a3444', pc:'#9fb0c4', pa:.4},
  zine:    {bg:'#121110', box:'#1b1a18', ink:'#ece6da', hot:'#ff4d4d', head:'#ece6da', hink:'#121110', label:'#ff6b6b', line:'#3a3632', pc:'#c40000', pa:.26}
};
const darkQ = matchMedia('(prefers-color-scheme: dark)');
const isNight = () => { if (darkQ.matches) return true; const h = new Date().getHours(); return h >= 19 || h < 7; };
function spTheme(L, night){
  if (night === undefined) night = isNight();
  L = Object.assign({}, LOOK0, houseIfBare(L) || {});
  const base = SKINS[L.skin] || SKINS.house;
  const nightSkin = !!(night && NIGHT[L.skin] && !['bg', 'box', 'ink', 'hot'].some(k => isHex(L[k])));
  const S = nightSkin ? Object.assign({}, base, NIGHT[L.skin]) : base;
  const day = {bg: isHex(L.bg) ? L.bg : base.bg, box: isHex(L.box) ? L.box : base.box, ink: isHex(L.ink) ? L.ink : base.ink, hot: isHex(L.hot) ? L.hot : base.hot};
  let bg = isHex(L.bg) ? L.bg : S.bg, box = isHex(L.box) ? L.box : S.box;
  let ink = isHex(L.ink) ? L.ink : S.ink, hot = isHex(L.hot) ? L.hot : S.hot;
  const fixInk = contrast(ink, box) < 3.2, fixTo = bestInk(box);
  if (fixInk) ink = fixTo;
  if (contrast(hot, box) < 2.8) hot = mix(hot, bestInk(box), .5);
  let head = isHex(L.hot) ? hot : S.head, hink = isHex(L.hot) ? bestInk(head) : S.hink;
  let label = isHex(L.hot) ? hot : S.label;
  let line = (isHex(L.box) || isHex(L.ink)) ? mix(box, ink, .22) : S.line;
  if (night && !nightSkin && lum(box) > .35) {
    box = mix(box, '#0c0c10', .86);
    if (lum(bg) > .2) bg = mix(bg, '#06060a', .86);
    if (contrast(ink, box) < 4.5) ink = mix(ink, '#ffffff', .86);
    if (contrast(ink, box) < 4.5) ink = '#f1eef4';
    let n = 0; while (contrast(hot, box) < 4.5 && n++ < 8) hot = mix(hot, '#ffffff', .2);
    if (lum(head) > .3) head = mix(head, '#000000', .55);
    hink = bestInk(head);
    n = 0; while (contrast(label, box) < 4.5 && n++ < 8) label = mix(label, '#ffffff', .2);
    line = mix(box, ink, .18);
  }
  const F = SPFONTS[L.font !== 'skin' && SPFONTS[L.font] ? L.font : S.font] || SPFONTS.verdana;
  let img = 'none', size = 'auto', rep = 'repeat';
  if (L.wallpaper) {
    const u = `url("${String(L.wallpaper).replace(/["\\()\s]/g, '')}")`;
    img = night ? `linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),${u}` : u; size = L.tile ? 'auto' : 'cover'; rep = L.tile ? 'repeat' : 'no-repeat';
  }
  else if (PAT[L.pattern]) img = patURL(L.pattern, isHex(L.hot) ? L.hot : S.pc, S.pa);
  else if (S.wall && !isHex(L.bg)) { img = `linear-gradient(rgba(8,6,12,.55),rgba(8,6,12,.86)),url("${S.wall}")`; size = 'cover'; rep = 'no-repeat'; }   // the skin's own room, under a veil so the boxes read
  const hotink = contrast('#ffffff', hot) >= contrast('#111111', hot) ? '#ffffff' : '#111111';
  /*cvn*/ const bare = L.skin === 'house' && (L.font || 'skin') === 'skin' && (L.pattern || 'none') === 'none' && !L.wallpaper && !['bg', 'box', 'ink', 'hot'].some(k => isHex(L[k]));      // nothing picked: no skin of their own, no colours, no wallpaper, no pattern, no face
  return {S, bare, skin: SKINS[L.skin] ? L.skin : 'house', bg, box, ink, hot, hotink, head, hink, label, line, img, size, rep, F, body: S.body === 'verdana' ? SPFONTS.verdana[1] : 'var(--f-body)', fixInk, fixTo, dark: lum(box) < .25, night, day};
}

const SPACE = {sid:null, data:null, mine:null, draft:null, edit:false, tab:'look', people:null, q:'', saveT:null, saving:false, again:false, dirty:false, trash:[], ctrash:[], myUid:null, playing:null, cache:{}, sparkle:false, peek:false};
const BACK = [];
function loadSpFonts(){
  if (document.getElementById('spfonts')) return;
  const l = document.createElement('link'); l.id = 'spfonts'; l.rel = 'stylesheet'; l.href = SPFONT_CSS; document.head.appendChild(l);
}
function lookOf(dr){ const o = {}; LOOKKEYS.forEach(k => { o[k] = dr[k]; }); return o; }
function draftFrom(d){
  const L = Object.assign({}, LOOK0, houseIfBare(d.look) || {}), dd = d.details || {};
  return Object.assign(lookOf(L), {bg: L.bg || '', box: L.box || '', ink: L.ink || '', hot: L.hot || '',
    pic: d.pic || null, headline: String(d.headline || '').slice(0, 80), mood_e: d.mood_e || '', mood: String(d.mood || '').slice(0, 24),
    about: String(d.about || '').slice(0, 600), meet: String(d.meet || '').slice(0, 300), song: d.song || '', top8: (d.top8 || []).slice(0, 8), wear: !!d.wear,
    rest: hasRest(d), pronouns: String(dd.pronouns || '').slice(0, 20), city: dd.city || '', here_for: (dd.here_for || []).slice(0, 5), scene: (dd.scene || []).slice(0, 5),
    sign: dd.sign || '', gear: String(dd.gear || '').slice(0, 80), music: String(dd.music || '').slice(0, 300), movies: String(dd.movies || '').slice(0, 200),
    haunts: String(dd.haunts || '').slice(0, 160), pics: (d.pics || []).slice(0, 6),
    holder: !!d.kind && d.kind !== 'member'});      // a posting member's pic and song are the card's too (044): sent only when touched
}
const DETAIL_KEYS = ['pronouns', 'city', 'here_for', 'scene', 'sign', 'gear', 'music', 'movies', 'haunts', 'pics'];
/* v: 2 (044) is the new Crypt: only a save that says so writes a posting member's pic and song through to their card. A posting member's
   save leaves pic and song out unless they changed them here, so a Top 8 tap or a skin change never touches the card. */
const spPayload = dr => {
  const o = Object.assign({}, dr, {top8: dr.top8.map(f => f.s), song: dr.song || null, pic: dr.pic || null, wallpaper: dr.wallpaper || null, mood_e: dr.mood_e || null});
  ['rest', 'holder', 'picTouched', 'songTouched'].forEach(k => { delete o[k]; });
  if (!dr.rest) DETAIL_KEYS.forEach(k => { delete o[k]; });      // a database without 039 is sent exactly what 030 took
  if (dr.holder) { if (!dr.picTouched) delete o.pic; if (!dr.songTouched) delete o.song; }
  o.v = 2;
  return o;
};
const detailsOf = dr => ({pronouns: dr.pronouns || null, city: dr.city || null, here_for: dr.here_for.slice(), scene: dr.scene.slice(), sign: dr.sign || null,
  gear: dr.gear || null, music: dr.music || null, movies: dr.movies || null, haunts: dr.haunts || null});
/* the draft, written back onto the saved page (after a save, after Done) */
function fromDraft(M, dr){
  Object.assign(M, {look: lookOf(dr), pic: dr.pic, headline: dr.headline, mood_e: dr.mood_e, mood: dr.mood, about: dr.about, meet: dr.meet, song: dr.song, top8: dr.top8.slice(), wear: dr.wear});
  if (dr.rest) { M.details = detailsOf(dr); M.pics = dr.pics.slice(); }
}
function viewNow(){
  const V = SPACE.data; if (!V) return null;
  if (!(SPACE.edit && V.mine && SPACE.draft)) return Object.assign({}, V, {look: Object.assign({}, LOOK0, V.look || {})});
  const dr = SPACE.draft;
  return Object.assign({}, V, {look: lookOf(dr), pic: dr.pic, headline: dr.headline, mood_e: dr.mood_e, mood: dr.mood,
    about: dr.about, meet: dr.meet, song: dr.song, top8: dr.top8, wear: dr.wear}, dr.rest ? {details: detailsOf(dr), pics: dr.pics} : {});
}
const thumb = u => /\/public\/cards\/.+-full\.jpg$/i.test(u || '') ? u.replace(/-full\.jpg$/i, '-card.jpg') : u;   // a posting member's face at avatar size: the card-size file, not the full art
const avatar = (p, n, cls) => p ? `<img class="${cls}" src="${esc(cls === 'sp-pic' ? p : thumb(p))}" alt="" decoding="async" loading="lazy">` : `<span class="${cls} sp-ini" aria-hidden="true">${esc(initials(n))}</span>`;

/* a comment on a page (W2, his calls 8 and 9): yours comes down; on YOUR page somebody else's comes down, blocks them or goes to the
   desk; on somebody else's page theirs goes to the desk. A writer whose page is hidden has no sid here, so nothing is offered on them. */
function postActs(V, p){
  const me = SPACE.mine && SPACE.mine.sid, admin = !!(SOC.me && SOC.me.admin), own = !!(me && p.s === me), key = 'space_post:' + p.id;
  const acts = [];
  if (p.del) acts.push(`<button type="button" class="sp-del" data-spdel="${p.id}">Delete</button>`);
  if (V.mine && !own && p.s) acts.push(`<button type="button" class="sp-del" data-spblock="${p.id}">Block</button>`);
  const canRep = !own && p.s && !admin && !(V.mine === false && p.del);
  if (canRep && !SOC.reported[key] && !rpOpen('space_post', p.id)) acts.push(`<button type="button" class="sp-del" data-report="space_post" data-target="${p.id}">Report</button>`);
  if (canRep && SOC.reported[key]) acts.push('<span class="c-rep">Reported</span>');
  return (acts.length ? `<div class="sp-pacts">${acts.join('')}</div>` : '') + (rpOpen('space_post', p.id) ? rpHTML('space_post', p.id) : '');
}
/* the page, one box at a time (so typing in the editor only repaints the box it changes) */
/*cvn: A PERSON'S OWN VIDEOS ON THEIR PAGE (item 8). The videos somebody saved through compose/, read from the public videos
   view (migrations 014 and 015) by their card name, the read the artist page made. The database's own rules decide what
   comes back: published ones, and never a banned or a closed person's. Nothing a member typed reaches the page as an
   address: the id is shape-checked here as well and every address is built here. VID.on is the one that is playing
   ('s' + id in the sheet, 'i' + id in the copy of your page). var, not const: setPage() can run before this line does.*/
var VID = {of: {}, busy: {}, all: {}, on: ''};
const vidRow = r => { if (!r || r.id == null) return null; const p = String(r.provider || ''), id = String(r.vid || '');
  if (!(p === 'youtube' ? /^[A-Za-z0-9_-]{11}$/ : p === 'tiktok' ? /^\d{17,21}$/ : p === 'instagram' ? /^[A-Za-z0-9_-]{5,30}$/ : /^$/).test(id)) return null;
  const ours = /^https:\/\/frqpvcpyglhmerwpvosl\.supabase\.co\/storage\/v1\/object\/public\/(posts|take|cards|spaces)\/[^"'<>\s]+$/.test(r.cover || '');
  return {id: String(r.id).replace(/[^A-Za-z0-9-]/g, ''), provider: p, vid: id, title: String(r.title || '').slice(0, 80), at: r.created_at,
    pic: ours ? r.cover : p === 'youtube' ? 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg' : '',
    href: p === 'tiktok' ? 'https://www.tiktok.com/@video/video/' + id : p === 'instagram' ? 'https://www.instagram.com/reel/' + id + '/' : ''}; };
function vidStop(){ if (!VID || !VID.on) return; VID.on = ''; paintSec('videos'); paintInline('videos'); document.querySelectorAll('.sp-vdf').forEach(n => n.remove()); }
const SEC = {
  hdr(V){
    const kind = {desk:'The Desk', card:'Member', member:'Member'}[V.kind]      /*cvn: one kind of person*/ || 'Member';
    const since = V.since ? new Date(V.since).toLocaleDateString('en-US', {month:'short', year:'numeric', timeZone:TZ}) : '';
    const mood = (V.mood_e || V.mood) ? `<p class="sp-mood"><b>Mood:</b> ${esc(V.mood_e || '')} ${esc(V.mood || '')}</p>` : '';
    const head = V.headline ? `<p class="sp-quote${V.look.marquee ? ' sp-marq' : ''}"><span>"${esc(V.headline)}"</span></p>` : '';
    const lw = Math.max(...String(V.name).split(/\s+/).map(w => Array.from(w).length));   // one long handle shrinks instead of breaking mid-word
    const pro = hasRest(V) && V.details.pronouns ? V.details.pronouns : '';
    // the numbers a page can wear: nights marked, frames they are in, Top 8s they sit in, comments on flyers (039 counts; before it, what the page knows)
    const nums = hasRest(V) ? [['friend' in V ? +V.friends_n || 0 : 0, 'kindred', 'kindred', ''], [+V.nights_n || 0, 'night', 'nights', ''], [+V.frames_n || 0, 'frame', 'frames', ''], [+V.fans || 0, 'Top 8', 'Top 8s', 'in '], [+V.comments_n || 0, 'comment', 'comments', '']]
                            : [[(V.going || []).length, 'night', 'nights', ''], [+V.fans || 0, 'Top 8', 'Top 8s', 'in ']];
    const stats = nums.filter(x => x[0] > 0).map(x => `<span>${x[3]}<b>${x[0]}</b> ${x[0] === 1 ? x[1] : x[2]}</span>`).join('');
    const links = (Array.isArray(V.links) ? V.links : []).map(l => { const B = l && LINK_BASE[l.p];
      if (!B || !/^[A-Za-z0-9._-]{1,30}$/.test(l.h || '') || (l.p === 'instagram' && String(l.h).toLowerCase() === String(V.ig || '').toLowerCase())) return '';
      return `<a class="sp-lk" href="${esc(linkHref(B, l.h))}" target="_blank" rel="noopener">${esc(B[0])}</a>`; }).join('');
    return `<h2 class="sp-name" id="sp-t" style="--nk:${lw > 8 ? Math.max(.55, 8 / lw).toFixed(2) : 1}">${esc(V.name)}</h2>
      <div class="sp-id">${avatar(V.pic, V.name, 'sp-pic')}<div class="sp-facts">${head}${mood}
        <p class="sp-k">${esc(kind)}${since ? ` · since ${esc(since)}` : ''}${pro ? ` · ${esc(pro)}` : ''}</p>
        ${stats ? `<p class="sp-stats">${stats}</p>` : ''}
        ${V.ig ? `<a class="sp-ig" href="https://www.instagram.com/${esc(V.ig)}/" target="_blank" rel="noopener">@${esc(V.ig)}</a>` : ''}
        ${links ? `<p class="sp-links">${links}</p>` : ''}</div></div>`;
  },
  song(V){
    if (!V.song) return V.mine && SPACE.edit ? `<h3 class="sp-bh">♫ Your song</h3><div class="sp-in"><p class="sp-empty">Add one in the Song tab.</p></div>` : '';
    const on = SPACE.playing === V.song;
    return `<h3 class="sp-bh">♫ ${esc(firstName(V.name))}'s song</h3><div class="sp-in"><div class="sp-player" id="sp-player">${on
      ? `<iframe src="https://open.spotify.com/embed/track/${esc(V.song)}?utm_source=generator" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="${esc(firstName(V.name))}'s song"></iframe>`
      : `<button type="button" class="sp-play" data-spplay="${esc(V.song)}">▶ Play it</button>`}</div></div>`;
  },
  contact(V){
    // W2 (his call 7): Your account is the one place for your name, email, password and leaving, for every role; the desk's tools live on the board
    if (V.mine) return `<h3 class="sp-bh">This is you</h3><div class="sp-in sp-acts">
      ${INL ? `<button type="button" class="sp-act big" data-spnudge>✎ Edit my page</button>` : SPACE.edit ? '' : `<button type="button" class="sp-act big" data-spedit>✎ Edit my page</button>`}${''/*11/14, his pick: in the sheet the key is this box's first row too (it floated over Log out); not drawn while the editor is open*/}
      <button type="button" class="sp-act" data-spcopy="${esc(V.sid)}">🔗 Copy my link</button>
      <button type="button" class="sp-act" ${INL ? 'data-sppreview' : 'data-spmine'}>👀 See it as them</button>
      ${''/*cvn: the My card key went with the artist pages*/}
      ${V.kind === 'card' ? `<a class="sp-act" href="${esc(siteUrl('dates/'))}">Put a date up</a>` : ''}
      <a class="sp-act" href="${esc(siteUrl('my/#account'))}">Your account</a>
      ${SOC.me && SOC.me.admin ? `<a class="sp-act" href="${esc(siteUrl('board/'))}">The desk</a>` : ''}
      <button type="button" class="sp-act" data-wallout>Log out</button></div>`;
    const inTop = !!(SPACE.mine && (SPACE.mine.top8 || []).some(f => f.s === V.sid));
    // his call 20: Message here (it blocks and reports) is the button; Instagram is the small line under it
    return `<h3 class="sp-bh">Contacting ${esc(firstName(V.name))}</h3><div class="sp-in sp-acts">
      <button type="button" class="sp-act big" data-dm="${esc(V.sid)}">💬 Message</button>
      ${'friend' in V ? frBtn(V) : ''}
      <button type="button" class="sp-act" data-sptop="${esc(V.sid)}" aria-pressed="${inTop}">${inTop ? '★ In your Top 8' : '☆ Add to Top 8'}</button>
      <button type="button" class="sp-act" data-spcopy="${esc(V.sid)}">🔗 Copy their link</button>
      ${''/*cvn: the Their card key went with the artist pages*/}
      ${V.ig ? `<p class="sp-igm"><a href="https://ig.me/m/${esc(V.ig)}" target="_blank" rel="noopener">Or message @${esc(V.ig)} on Instagram</a></p>` : ''}
      ${V.kind !== 'desk' && !(SOC.me && SOC.me.admin) ? (rpOpen('space', V.sid) ? rpHTML('space', V.sid) : SOC.reported['space:' + V.sid] ? '<p class="sp-fine">Reported. The desk has it.</p>' : `<button type="button" class="sp-rep" data-report="space" data-target="${esc(V.sid)}">⚑ Report this page</button>`) : ''}</div>`;
  },
  net(V){
    if (V.mine && !V.open) return `<p><b>Your page is hidden.</b> Turn on Show me in the Coven (Edit, then Me) so members can see it.</p>`;
    if (V.mine && V.fresh) return `<p><b>This is your page.</b> Everyone starts in the house colors. Tap Edit my page and make it yours.</p>`;
    if (V.mine) return `<p><b>This is your page.</b> Members see it when they tap your name.</p>`;
    if (!V.open) return `<p><b>Hidden from members.</b> Only the desk can see this one.</p>`;
    return `<p><b>${esc(firstName(V.name))} is in your extended network</b></p>`;
  },
  blurbs(V){
    const f = esc(firstName(V.name));
    const txt = (v, fallback) => v ? `<p class="sp-txt">${esc(v)}</p>` : `<p class="sp-txt sp-empty">${fallback}</p>`;
    return `<h3 class="sp-bh">${f}'s Blurbs</h3><div class="sp-in">
      <p class="sp-lbl">About me:</p>${txt(V.about, V.mine ? 'Say something about you. Edit, then Me.' : 'Nothing yet.')}
      <p class="sp-lbl">Who I'd like to meet:</p>${txt(V.meet, V.mine ? 'Who should find you here?' : 'Nothing yet.')}</div>`;
  },
  nights(V){
    const list = (V.going || []).map(id => BY[id]).filter(it => it && it.d >= isoOf(dayNum(night) - 1))
      .sort((a, b) => a.d.localeCompare(b.d) || ((a.s ?? 9999) - (b.s ?? 9999)));
    const f = esc(firstName(V.name));
    const rows = list.slice(0, 12).map(it => { const d = DAYS.find(x => x.k === it.d);
      return `<button type="button" class="sp-night" data-open="${it.id}"><b>${esc(it.d === night ? 'Tonight' : d ? d.short + ' ' + d.num : it.d)}</b><span>${esc(it.n)}</span><small>${esc(it.vs || it.vf || '')}${it.c ? ' · ' + esc(it.c) : ''}</small></button>`; }).join('');
    return `<h3 class="sp-bh">${f}'s nights</h3><div class="sp-in">${rows || `<p class="sp-empty">${V.mine ? 'Tap + on a flyer and it shows up here.' : 'No nights picked yet.'}</p>`}</div>`;
  },
  friends(V){
    if (!('friend' in V)) return '';
    const f = esc(firstName(V.name)), L = Array.isArray(V.friends) ? V.friends : [], n = +V.friends_n || 0, a = V.mine ? (+V.asks_n || 0) : 0;
    const asks = a ? `<p class="sp-fn"><button type="button" class="spe-link" data-frall="">${a} ${a === 1 ? 'ask waits' : 'asks wait'} for you →</button></p>` : '';
    if (!n) return V.mine ? `<h3 class="sp-bh">${f}'s Kindred</h3><div class="sp-in">${asks}<p class="sp-empty">No kindred yet. Open somebody's page and tap Add to kindred.</p></div>` : '';
    return `<h3 class="sp-bh">${f}'s Kindred <em>${n}</em></h3><div class="sp-in">${asks}<div class="sp-8">${L.map(x => `<button type="button" class="sp-f" data-space="${esc(x.s)}">${avatar(x.p, x.n, 'sp-fp')}<span>${esc(x.n)}</span></button>`).join('')}</div>
      <p class="sp-fn"><button type="button" class="spe-link" data-frall="${V.mine ? '' : esc(V.sid)}">${V.mine ? 'All my kindred' : `All ${n}`} →</button></p></div>`;
  },
  top8(V){
    const f = esc(firstName(V.name)), t = V.top8 || [];
    return `<h3 class="sp-bh">${f}'s Top 8</h3><div class="sp-in">
      <p class="sp-fn"><b>${f}</b> has <b>${t.length}</b> in their Top 8${V.fans ? ` · in <b>${V.fans}</b> Top 8${V.fans === 1 ? '' : 's'}` : ''}</p>
      ${t.length ? `<div class="sp-8">${t.map(x => `<button type="button" class="sp-f" data-space="${esc(x.s)}">${avatar(x.p, x.n, 'sp-fp')}<span>${esc(x.n)}</span></button>`).join('')}</div>`
        : `<p class="sp-empty">${V.mine ? 'Pick your Top 8: Edit, then Top 8.' : 'Nobody yet.'}</p>`}</div>`;
  },
  posts(V){
    const f = esc(firstName(V.name)), P = V.posts || [];
    const ta = $(INL ? '#pp-body' : '#sp-body'), tf = ta && ta.closest('form');
    const draft = tf && tf.dataset.sid === V.sid ? ta.value : '';     // a comment half typed on one page never rides along to the next person's
    return `<h3 class="sp-bh">${f}'s Kindred Comments</h3><div class="sp-in">
      <p class="sp-fn">Displaying <b>${P.length}</b> of <b>${V.posts_n || 0}</b> comments</p>
      <form class="c-form sp-cf" id="sp-form" data-sid="${esc(V.sid)}"><textarea id="sp-body" maxlength="280" rows="2" placeholder="${V.mine ? 'Write on your own wall' : `Leave ${f} a comment`}">${esc(draft)}</textarea><button type="submit" class="primary">Post</button></form>
      <ol class="sp-posts">${P.map(p => `<li><button type="button" class="sp-pa" ${p.s ? `data-space="${esc(p.s)}"` : 'disabled'}>${avatar(p.p, p.n, 'sp-fp')}<b>${esc(p.n)}</b></button>
        <div class="sp-pb"><time>${esc(ago(p.t))}</time><p>${esc(p.b)}</p>${postActs(V, p)}</div></li>`).join('')
        || '<li class="c-empty">No comments yet. Say hi.</li>'}</ol>${P.length && P.length < (V.posts_n || 0) && !V.olderOff
        ? `<p class="sp-fn"><button type="button" class="spe-link" data-spolder="${esc(V.sid)}">Show older</button></p>` : ''}</div>`;
  },
  /* ---- the rest of the page (10/11) ---- */
  details(V){
    if (!hasRest(V)) return '';
    const d = V.details || {}, f = esc(firstName(V.name)), rows = [];
    if (d.pronouns) rows.push(['Pronouns', esc(d.pronouns)]);
    if (d.city) rows.push(['City', esc(CITIES[d.city] || d.city)]);
    if ((d.here_for || []).length) rows.push(['Here for', `<span class="sp-chips">${d.here_for.map(x => `<i>${esc(x)}</i>`).join('')}</span>`]);
    if ((d.scene || []).length) rows.push(['Scene', `<span class="sp-chips">${d.scene.map(k => { const x = SCENE_OF[k] || ['', k]; return `<i>${x[0]} ${esc(x[1])}</i>`; }).join('')}</span>`]);
    if (d.sign) { const g = SIGNS.find(x => x[0] === d.sign); rows.push(['Sign', `${g ? g[1] + ' ' : ''}${esc(cap(d.sign))}`]); }
    if (d.gear) rows.push(['Gear', esc(d.gear)]);
    if (!rows.length) return V.mine ? `<h3 class="sp-bh">${f}'s Details</h3><div class="sp-in"><p class="sp-empty">City, scene, sign, gear. Edit, then Details.</p></div>` : '';
    return `<h3 class="sp-bh">${f}'s Details</h3><div class="sp-in"><dl class="sp-dl">${rows.map(([k, v]) => `<div><dt>${k}:</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
  },
  interests(V){
    if (!hasRest(V)) return '';
    const d = V.details || {}, f = esc(firstName(V.name));
    const rows = [['Music', d.music], ['Movies', d.movies], ['Haunts', d.haunts]].filter(r => r[1]);
    if (!rows.length) return V.mine ? `<h3 class="sp-bh">${f}'s Interests</h3><div class="sp-in"><p class="sp-empty">Music, movies, the rooms you are always at. Edit, then Details.</p></div>` : '';
    return `<h3 class="sp-bh">${f}'s Interests</h3><div class="sp-in"><dl class="sp-dl">${rows.map(([k, v]) => `<div><dt>${k}:</dt><dd class="sp-txt">${esc(v)}</dd></div>`).join('')}</dl></div>`;
  },
  pics(V){
    if (!hasRest(V)) return '';
    const P = Array.isArray(V.pics) ? V.pics : [], f = esc(firstName(V.name));
    if (!P.length) return V.mine ? `<h3 class="sp-bh">${f}'s Pics</h3><div class="sp-in"><p class="sp-empty">Up to six pictures. Edit, then Pics.</p></div>` : '';
    return `<h3 class="sp-bh">${f}'s Pics <em>${P.length} of 6</em></h3><div class="sp-in"><div class="sp-grid3">${P.map((u, i) =>
      `<button type="button" class="sp-g" data-splight="${esc(u)}" aria-label="Picture ${i + 1}"><img src="${esc(u)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div></div>`;
  },
  frames(V){
    const T = XTRA.frames[V.sid];
    if (T === undefined) return V.mine ? `<h3 class="sp-bh">In our frames</h3><div class="sp-in"><p class="sp-empty">Looking…</p></div>` : '';
    // only the frames that can be drawn are counted: a frame past its night's photo list (taken down since) is left out of the number too.
    // W2 (043, frames by name): a tag carries its photo's own name (media), so the thumbnail and the link need no list at all
    const L = T.map(x => { const i = (x && x.frame) | 0, slug = String((x && x.event_slug) || ''), md = String((x && x.media) || '');
      if (!/^[a-z0-9-]+$/.test(slug)) return null;
      if (MEDIA_RX.test(md)) return {i, slug, th: siteUrl('events/' + slug + '/media/' + md + '_t.jpg'), href: siteUrl('events/' + slug + '/#m' + md)};
      const th = frameThumb(slug, i); return th ? {i, slug, th, href: siteUrl('events/' + slug + '/#f' + (i + 1))} : null; }).filter(Boolean);
    if (!L.length) return V.mine ? `<h3 class="sp-bh">In our frames</h3><div class="sp-in"><p class="sp-empty">Find yourself in <a href="${esc(siteUrl('#find'))}">a night's photos</a> and tap "I'm in this one". They land here.</p></div>` : '';
    const all = !!XTRA.all[V.sid];
    return `<h3 class="sp-bh">In our frames <em>${L.length}</em></h3><div class="sp-in"><div class="sp-grid3">${(all ? L : L.slice(0, 9)).map(x =>
      `<a class="sp-g" href="${esc(x.href)}" title="${esc(nightName(x.slug))}"><img src="${esc(x.th)}" alt="" loading="lazy" decoding="async"></a>`).join('')}</div>
      ${L.length > 9 ? `<p class="sp-fn"><button type="button" class="spe-link" data-spframes="${esc(V.sid)}">${all ? 'Show fewer' : `Show all ${L.length}`}</button></p>` : ''}</div>`;
  },
  rooms(V){
    const L = XTRA.rooms, f = esc(firstName(V.name));
    if (!Array.isArray(L)) return '';
    const mine = L.filter(r => r && ((V.mine && r.mine) || (r.sid && r.sid === V.sid) || (V.card && r.card_slug === V.card)) && (r.published || V.mine) && /^[A-Za-z0-9]{22}$/.test(r.playlist || ''));
    if (!mine.length) return '';      /*cvn: no rooms, no box (11/14): the line here sent you to a room maker that is gone*/
    return `<h3 class="sp-bh">${f}'s Rooms <em>${mine.length}</em></h3><div class="sp-in">${mine.slice(0, 5).map(r => `<div class="sp-rm"><b>${esc(r.name)}</b>${r.label || !r.published ? `<small>${esc(r.label || '')}${!r.published ? (r.label ? ' · ' : '') + 'on the desk' : ''}</small>` : ''}
      ${SPACE.room === r.playlist ? `<iframe src="https://open.spotify.com/embed/playlist/${esc(r.playlist)}?utm_source=generator&theme=0" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" title="${esc(r.name)}"></iframe>`
        : `<div class="sp-rm-acts"><button type="button" class="sp-act" data-sproom="${esc(r.playlist)}">▶ Play it</button><a class="sp-act" href="https://open.spotify.com/playlist/${esc(r.playlist)}" target="_blank" rel="noopener">In Spotify</a></div>`}</div>`).join('')}</div>`;
  },
  take(V){
    const L = XTRA.take, f = esc(firstName(V.name));
    if (!Array.isArray(L)) return '';
    const mine = L.filter(r => r && ((V.mine && r.mine) || (r.sid && r.sid === V.sid) || (V.card && r.card_slug === V.card))).slice(0, 6);
    const all = V.mine ? `<p class="sp-fn"><a href="${esc(siteUrl('compose/'))}">All your posts →</a></p>` : '';
    if (!mine.length) return V.mine ? `<h3 class="sp-bh">${f}'s posts</h3><div class="sp-in"><p class="sp-empty">Nothing lately. <a href="${esc(siteUrl('take/'))}">Post a photo on the Take</a> and it shows up here.</p>${all}</div>` : '';
    const ours = u => /^https:\/\/frqpvcpyglhmerwpvosl\.supabase\.co\/storage\/v1\/object\/public\/(posts|take)\//.test(u || ''), isVid = u => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u || '');
    return `<h3 class="sp-bh">${f}'s posts</h3><div class="sp-in"><div class="sp-grid3">${mine.map(r => r.image_url && ours(r.image_url) && !isVid(r.image_url)
      ? `<a class="sp-g" href="${esc(siteUrl('take/' + (+r.id > 0 ? '?post=' + (+r.id) : '')))}" title="${esc(ago(r.created_at))} ago"><img src="${esc(r.image_url)}" alt="${esc(r.image_alt || '')}" loading="lazy" decoding="async"></a>`
      : `<a class="sp-g txt" href="${esc(siteUrl('take/'))}"><span>${esc(String(r.text || (isVid(r.image_url) ? '▶ a clip' : '')).slice(0, 120))}</span></a>`).join('')}</div>
      <p class="sp-fn"><a href="${esc(siteUrl('take/'))}">The Take →</a></p>${all}</div>`;
  },
  videos(V){            /*cvn: their own videos (item 8): only when they have any, newest first, nothing of a player before the tap*/
    const L = V.card ? VID.of[V.card] : null, f = esc(firstName(V.name));
    if (!Array.isArray(L) || !L.length) return '';
    const w = INL ? 'i' : 's', all = !!VID.all[V.card], SITE = {tiktok: 'TikTok', instagram: 'Instagram'};
    return `<h3 class="sp-bh">${f}'s Videos <em>${L.length}</em></h3><div class="sp-in"><div class="sp-vds">${(all ? L : L.slice(0, 4)).map(v => {
      const t = esc(v.title || 'Video'), when = v.at ? ' · ' + ago(v.at) + ' ago' : '';
      const pic = v.pic ? `<img src="${esc(v.pic)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '';
      if (v.provider !== 'youtube') return `<div class="sp-vd"><a class="sp-vd-k" href="${esc(v.href)}" target="_blank" rel="noopener noreferrer" aria-label="${t}. Opens on ${SITE[v.provider]}.">${pic}<i class="sp-vd-p" aria-hidden="true"></i></a><b class="sp-vd-t">${t}</b><small class="sp-vd-s">Opens on ${SITE[v.provider]}${when}</small></div>`;
      if (VID.on === w + v.id) return `<div class="sp-vd on"><div class="sp-vdf"><iframe src="https://www.youtube-nocookie.com/embed/${esc(v.vid)}?autoplay=1&playsinline=1&rel=0" title="${t}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><b class="sp-vd-t">${t}</b><button type="button" class="sp-act" data-spvid="${esc(v.id)}">Stop</button></div>`;
      return `<div class="sp-vd"><button type="button" class="sp-vd-k" data-spvid="${esc(v.id)}" aria-label="Play ${t}. It plays here, from YouTube.">${pic}<i class="sp-vd-p" aria-hidden="true"></i></button><b class="sp-vd-t">${t}</b><small class="sp-vd-s">Plays here${when}</small></div>`; }).join('')}</div>
      ${L.length > 4 ? `<p class="sp-fn"><button type="button" class="spe-link" data-spvids="${esc(V.card)}">${all ? 'Show fewer' : `Show all ${L.length}`}</button></p>` : ''}</div>`;
  },
  desk(V){
    if (!(SOC.me && SOC.me.admin) || V.mine) return '';
    return `<h3 class="sp-bh">The desk <em>only you see this</em></h3><div class="sp-in sp-acts"><a class="sp-act" href="${esc(siteUrl('board/#members/' + V.sid))}">Manage on the board</a><button type="button" class="sp-act" data-spreset="${esc(V.sid)}">Reset this space</button></div>`;
  }
};
const LEFT = ['hdr', 'song', 'contact', 'details', 'interests'], RIGHT = ['net', 'blurbs', 'pics', 'videos', 'frames', 'nights', 'friends', 'top8', 'rooms', 'take', 'posts', 'desk'];
const secHTML = (k, V) => { const h = SEC[k](V); return `<section class="sp-box sp-${k}" id="sp-${k}"${h ? '' : ' hidden'}>${h}</section>`; };
function paintSec(k){ const V = viewNow(), el = $('#sp-' + k); if (!V || !el) return; const h = SEC[k](V); el.innerHTML = h; el.hidden = !h; settleImages(el); }
const themeMap = T => ({'--sp-bg':T.bg, '--sp-box':T.box, '--sp-ink':T.ink, '--sp-hot':T.hot, '--sp-hotink':T.hotink || '#ffffff', '--sp-head':T.head, '--sp-hink':T.hink,
    '--sp-label':T.label, '--sp-line':T.line, '--sp-img':T.img, '--sp-size':T.size, '--sp-rep':T.rep,
    '--sp-df':T.F[1], '--sp-dw':String(T.F[2]), '--sp-ds':T.F[3], '--sp-dx':String(T.F[4]), '--sp-bf':T.body});
function wearTheme(el, T){
  Object.entries(themeMap(T)).forEach(([k, x]) => el.style.setProperty(k, x));
  el.dataset.skin = T.bare && CVN.ok ? 'cards' : T.skin;      /*cvn: a page nobody dressed wears the cards' look; the house skin when the cards are not up*/
  el.dataset.bare = T.bare ? '1' : '0';
  el.classList.toggle('sp-dark', T.dark);
}
function paintTheme(L){
  const T = spTheme(L);
  wearTheme($('#spsheet'), T);
  SPACE.sparkle = !!(L && L.sparkle) && !reduced();
  SPACE.T = T; SPACE.night = T.night;
  return T;
}
/* ---- the People tab's copy of your page (10/11): the same boxes, drawn into the tab, ids pp- instead of sp- ---- */
const inlineIds = h => h.replace(/ id="sp-/g, ' id="pp-');
function pplSpaceHTML(){
  const V = SPACE.mine; if (!V) return '';
  INL = true; let h;
  try { h = `<div class="sp-page"><div class="sp-col">${LEFT.map(k => secHTML(k, V)).join('')}</div><div class="sp-col">${RIGHT.map(k => secHTML(k, V)).join('')}</div></div>`; }
  finally { INL = false; }
  return `<section class="ppl-sp sp" id="ppl-sp" aria-label="Your page">${inlineIds(h)}</section>`;
}
function pplTheme(){
  const el = $('#ppl-sp'), V = SPACE.mine; if (!el || !V) return;
  const T = spTheme(V.look); wearTheme(el, T); PPL.night = T.night;
}
function paintInline(k){
  const V = SPACE.mine, el = $('#pp-' + k); if (!V || !el) return;
  INL = true; let h; try { h = SEC[k](V); } finally { INL = false; }
  el.innerHTML = inlineIds(h); el.hidden = !h; settleImages(el);
}
function paintInlineAll(){
  const box = $('#ppl-sp'); if (!box || !SPACE.mine) return;
  const nu = pplSpaceHTML(); if (!nu) return;
  box.outerHTML = nu; pplTheme(); settleImages($('#ppl-sp'));
}
/* what the other tables know about a member: frames they are in (037), their rooms (038), posts (033).
   Fetched once per page (frames) or once per ten minutes (the two lists), then the boxes are painted where they show. */
async function spExtra(V){
  if (!V || !SOC.on) return;
  const c = db(); if (!c) return;
  const sid = V.sid, done = k => { if (SPACE.data && SPACE.data.sid === sid && openSheet === $('#spsheet')) paintSec(k); if (SPACE.mine && SPACE.mine.sid === sid) paintInline(k); };
  const safe = q => Promise.resolve(q).then(r => (r && !r.error && Array.isArray(r.data)) ? r.data : [], () => []);
  /*cvn: their videos (item 8), once per page load: the public videos view, by their card name*/
  if (/^[a-z0-9-]{1,80}$/.test(V.card || '') && VID.of[V.card] === undefined && !VID.busy[V.card]) { const k = V.card; VID.busy[k] = 1;
    Promise.resolve(c.from('videos').select('id,provider,vid,title,cover,created_at').eq('by', k).order('created_at', {ascending: false}).limit(24)).then(r => {
      delete VID.busy[k]; if (!r || r.error || !Array.isArray(r.data)) return; VID.of[k] = r.data.map(vidRow).filter(Boolean); done('videos'); }, () => { delete VID.busy[k]; }); }
  if (XTRA.frames[sid] === undefined && !XTRA.busy['f' + sid]) {
    XTRA.busy['f' + sid] = 1;
    let L = []; try { L = await safe(V.mine ? c.rpc('my_frames') : c.rpc('frames_of', {p_sid: sid})); } catch(e){}
    // each night's thumbnail names, once per night (a few KB each); a night that will not load falls back to the old guess.
    // A tag that carries its photo's name (043) needs none of it, so when every tag does, nothing is fetched.
    const want = [...new Set(L.filter(x => !MEDIA_RX.test(String((x && x.media) || ''))).map(x => String((x && x.event_slug) || '')).filter(x => /^[a-z0-9-]+$/.test(x) && !(x in XTRA.thumbs)))];
    await Promise.all(want.map(slug => fetch(siteUrl('events/' + slug + '/data.json')).then(r => r.ok ? r.json() : null).then(j => {
      XTRA.thumbs[slug] = j && Array.isArray(j.media) ? j.media.map(m => (m && m.thumb) || '') : null; }, () => { XTRA.thumbs[slug] = null; })));
    XTRA.frames[sid] = L;
    delete XTRA.busy['f' + sid]; done('frames');
  }
  if ((XTRA.rooms === null || Date.now() - XTRA.t > 10 * 60000) && !XTRA.busy.lists) {
    XTRA.busy.lists = 1;
    try {
      // W2 (his call 1): their posts are the Roll's too (members only), so the box reads roll_feed; desk.js falls back to the public Take
      const roll = (window.OTP && typeof OTP.rollFeed === 'function') ? OTP.rollFeed(60, {photos: false}).then(d => ({data: d}), () => c.rpc('take_feed', {p_limit: 60})) : c.rpc('take_feed', {p_limit: 60});
      const [rm, tk] = await Promise.all([safe(c.rpc('rooms_list')), safe(roll)]);
      XTRA.rooms = rm; XTRA.take = tk; XTRA.t = Date.now();
    } catch(e){ XTRA.rooms = XTRA.rooms || []; XTRA.take = XTRA.take || []; }
    delete XTRA.busy.lists; ['rooms', 'take'].forEach(done);
  }
}
function lightbox(u){
  if (!/^https:\/\/frqpvcpyglhmerwpvosl\.supabase\.co\/storage\/v1\/object\/public\/(spaces|cards)\//.test(u || '')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'sp-light'; b.setAttribute('aria-label', 'Close the picture');
  b.innerHTML = `<img src="${esc(u)}" alt="">`; b.addEventListener('click', () => b.remove()); document.body.appendChild(b); b.focus();
}
function spAsThem(){
  spEditClose(); const V = SPACE.data; if (!V) return;
  const save0 = V.mine; V.mine = false; SPACE.asThem = true; try { spPaintAll(); } finally { SPACE.asThem = false; V.mine = save0; } toast('This is what members see');      // 11/14: no floating key; spPaintAll puts the way back into editing at the top of the page
}
function paintFall(L){
  const s = $('#spsheet'); let box = s.querySelector('.sp-fall');
  const k = L && FALLS[L.fall] && L.fall !== 'none' ? L.fall : null;
  if (!k || reduced()) { if (box) box.remove(); return; }
  if (box && box.dataset.k === k) return;
  if (!box) { box = document.createElement('div'); box.className = 'sp-fall'; box.setAttribute('aria-hidden', 'true'); s.appendChild(box); }
  box.dataset.k = k;
  box.innerHTML = Array.from({length: 14}, (_, i) => `<i style="left:${((i * 7.3 + Math.random() * 6) % 100).toFixed(1)}%;animation-duration:${(8 + Math.random() * 7).toFixed(1)}s;animation-delay:-${(Math.random() * 12).toFixed(1)}s;font-size:${Math.round(14 + Math.random() * 14)}px;--dx:${Math.round(Math.random() * 60 - 30)}px">${FALLS[k][1]}</i>`).join('');
}
function spPaintAll(){
  const V = viewNow(); if (!V) return;
  paintTheme(V.look);
  const sc = $('#sp-scroll');
  // 11/14: while the page is shown as a member sees it (See it as them), its first row says so and holds the Edit my page key (the floating key did that job)
  const asThem = SPACE.asThem ? `<section class="sp-box sp-asthem" style="grid-column:1/-1"><h3 class="sp-bh">This is what members see</h3><div class="sp-in sp-acts"><button type="button" class="sp-act big" data-spedit>✎ Edit my page</button></div></section>` : '';
  sc.innerHTML = `<div class="sp-page">${asThem}<div class="sp-col">${LEFT.map(k => secHTML(k, V)).join('')}</div><div class="sp-col">${RIGHT.map(k => secHTML(k, V)).join('')}</div></div>`;
  sc.classList.toggle('editing', SPACE.edit);
  settleImages(sc);
  paintFall(V.look);
  // 11/14: (the floating key was shown and hidden here; the key is in the This is you box now, see SEC.contact)
}
function spSkeleton(){
  paintTheme(LOOK0);
  $('#sp-scroll').innerHTML = `<div class="sp-page"><div class="sp-col"><section class="sp-box sp-hdr"><h2 class="sp-name" id="sp-t">Opening their space…</h2></section></div></div>`;
}
function paintMe(){
  const b = $('#mebtn'), V = SPACE.mine; if (!b || !V) return;
  b.hidden = false;
  $('#mepic').innerHTML = V.pic ? `<img src="${esc(thumb(V.pic))}" alt="">` : esc(initials(V.name));
  if (CVN.paint) CVN.paint();
}
function applyWear(){
  const w = $('#wall'), V = SPACE.mine;
  const L = SPACE.edit && SPACE.draft ? SPACE.draft : (V && V.look);
  const on = SPACE.edit && SPACE.draft ? SPACE.draft.wear : !!(V && V.wear);
  if (!on || !L) { ['--glow', '--pink', '--pink-deep'].forEach(k => w.style.removeProperty(k)); return; }
  let c = spTheme(L).hot, n = 0;
  while (contrast(c, '#0a0a0d') < 4.5 && n++ < 8) c = mix(c, '#ffffff', .2);
  w.style.setProperty('--glow', c); w.style.setProperty('--pink', mix(c, '#ffffff', .45)); w.style.setProperty('--pink-deep', c);
}
let spaceBooted = false;
async function spaceStart(){
  if (!SOC.on || spaceBooted) return;
  spaceBooted = true;
  try {
    const r = await db().rpc('wall_space', {p_sid: null});
    if (!r.error && r.data) { SPACE.mine = r.data; paintMe(); applyWear(); renderTabs(); if (PAGE === 'people') renderPeople(); }
  } catch(e){}
  hereStart(); dmStart(); frStart();
  if (PAGE0 === 'people' && PAGE === 'tonight' && window.scrollY < 40) setPage('people');
  // #me (a card page's "your Crypt page" link, W2): your own page is the first thing on Kin
  if (location.hash === '#me') { setPage('people'); window.scrollTo(0, 0); try { history.replaceState(history.state, '', location.pathname + location.search); } catch(e){} }
  const m = (location.hash || '').match(/^#s-([0-9a-f]{10})$/);
  if (m) openSpace(m[1]);
}
async function openSpace(sid, opt){
  if (!SOC.on) { toast('Pages open for members'); return; }
  const wantEdit = !!(opt && opt.edit), wantPeek = !!(opt && opt.preview);
  loadSpFonts();
  if (SPACE.edit) spFlush();
  SPACE.edit = false; SPACE.draft = null; SPACE.playing = null; SPACE.peek = false;
  $('#sp-edit').hidden = true; $('#sp-edit').innerHTML = '';
  const s = $('#spsheet');
  SPACE.sid = sid || null;
  SPACE.data = (sid && SPACE.cache[sid]) || (!sid && SPACE.mine) || null;
  if (SPACE.data) spPaintAll(); else spSkeleton();
  if (openSheet !== s) showSheet(s); else $('#sp-scroll').scrollTop = 0;
  if (wantEdit && SPACE.data && SPACE.data.mine) spEditOpen();
  let r;
  try { r = await db().rpc('wall_space', {p_sid: sid || null}); } catch(e){ r = {error: e}; }
  if (SPACE.sid !== (sid || null) || openSheet !== s) return;          // tapped someone else meanwhile
  if (r.error || !r.data) {
    if (SPACE.data) return;                                            // keep the cached copy on a bad connection
    $('#sp-scroll').innerHTML = `<div class="sp-page"><div class="sp-col"><section class="sp-box sp-hdr"><h2 class="sp-name" id="sp-t">This page is closed</h2><p>They turned off Show me in the Coven, or they are not a member anymore.</p></section></div></div>`;
    return;
  }
  SPACE.data = r.data; SPACE.cache[r.data.sid] = r.data;
  if (r.data.mine) { SPACE.mine = r.data; paintMe(); }
  spPaintAll(); spExtra(r.data);
  if (!(SOC.me && SOC.me.admin)) {        // what this login already reported here reads Reported (044 report_mine)
    const sid0 = r.data.sid, here = () => SPACE.data && SPACE.data.sid === sid0 && openSheet === s;
    rpMine('space_post', (r.data.posts || []).filter(p => p.s && !(SPACE.mine && p.s === SPACE.mine.sid)).map(p => p.id), () => { if (here()) paintSec('posts'); });
    if (!r.data.mine && r.data.kind !== 'desk') rpMine('space', [sid0], () => { if (here()) paintSec('contact'); });
  }
  if (wantEdit && r.data.mine && !SPACE.edit) spEditOpen();
  else if (wantPeek && r.data.mine) spAsThem();
}
function spClosed(){
  if (SPACE.edit) spFlush();
  SPACE.edit = false; SPACE.draft = null; SPACE.playing = null;
  const s = $('#spsheet'), f = s.querySelector('.sp-fall'); if (f) f.remove();
  s.querySelectorAll('.sp-spk').forEach(x => x.remove());
  const p = $('#sp-player'); if (p) p.innerHTML = '';
  $('#sp-edit').hidden = true;
  applyWear(); paintInlineAll();
}

/* ---------- editing my space: it saves itself ---------- */
function spStatus(t, bad){ const e = $('#spe-st'); if (!e) return; e.textContent = t; e.classList.toggle('bad', !!bad); if (bad) e.dataset.spretry = '1'; else delete e.dataset.spretry; }
function spDirty(){ SPACE.dirty = true; spStatus('Saving…'); clearTimeout(SPACE.saveT); SPACE.saveT = setTimeout(spSave, 900); }
function spFlush(){ if (SPACE.dirty) { clearTimeout(SPACE.saveT); spSave(); } }
/* the old files come off only once the save that went through no longer points at them. A save redone from the page after one failed
   (the old pic again), or one that went out while a newer upload waited, leaves them queued for a later save. A posting member's save with
   no pic in it leaves their card photo as the server has it, so an old pic (cards, or spaces pic-) waits for a save that carries one;
   the same for album pictures when the save has no pics. */
function spSweep(P){
  const refs = [P.pic, P.wallpaper].concat(P.pics || []).filter(u => typeof u === 'string');
  const keyOf = (x, b) => b === 'cards' ? 'pic' : ({pic: 'pic', album: 'pics', wallpaper: 'wallpaper'})[(/^[^/]+\/(pic|album|wallpaper)-/.exec(x) || [])[1]];
  const held = (x, b) => { const k = keyOf(x, b); return (k && !(k in P)) || refs.some(u => u.indexOf('/public/' + b + '/' + x.replace(/-(?:full|card)\.jpg$/, '-')) > 0); };
  [['trash', 'spaces'], ['ctrash', 'cards']].forEach(([q, b]) => {
    if (!SPACE[q].length) return;
    const keep = [], gone = [];
    SPACE[q].splice(0).forEach(x => { const to = held(x, b) ? keep : gone; if (to.indexOf(x) < 0) to.push(x); });
    SPACE[q].push(...keep);
    if (gone.length) db().storage.from(b).remove(gone).catch(() => {});
  });
}
async function spSave(){
  const dr = SPACE.draft || SPACE.lastDraft; if (!dr) return;
  if (SPACE.saving) { SPACE.again = true; return; }
  SPACE.saving = true; SPACE.again = false;
  const sent = JSON.stringify(spPayload(dr));
  let r; try { r = await db().rpc('wall_space_save', {p: JSON.parse(sent)}); } catch(e){ r = {error: e}; }
  SPACE.saving = false;
  if (r.error) {
    SPACE.failed = true; spStatus('Did not save. Tap to retry', true);
    if (!SPACE.edit) toast('Your last change did not save. Open Edit to try again.');
    return;
  }
  SPACE.failed = false;
  if (JSON.stringify(spPayload(dr)) === sent && !SPACE.again) SPACE.dirty = false;
  spStatus(SPACE.dirty ? 'Saving…' : 'Saved ✓');
  const M = SPACE.mine || SPACE.data;
  if (M) {
    const wasFresh = !!M.fresh;
    fromDraft(M, dr); M.fresh = false;
    SPACE.mine = M; paintMe();
    if (wasFresh) { renderTabs(); if (PAGE === 'people') renderPeople(); } else paintInlineAll();
  }
  spSweep(JSON.parse(sent));
  if (!SPACE.edit) applyWear();
  if (SPACE.again || SPACE.dirty) spSave();
}
function spEditOpen(){
  const V = SPACE.data; if (!V || !V.mine) return;
  if (!SPACE.myUid) { try { db().auth.getSession().then(s => { const u = s && s.data && s.data.session && s.data.session.user; if (u && u.id) SPACE.myUid = u.id; }, () => {}); } catch(e){} }
  const was = SPACE.lastDraft;
  SPACE.edit = true; SPACE.draft = SPACE.lastDraft = draftFrom(V); SPACE.peek = false;
  // a posting member's new pic or song whose save has not gone through yet (the page shows it since Done): the next save still carries it
  if (was && (SPACE.failed || SPACE.dirty)) ['picTouched', 'songTouched'].forEach(k => { if (was[k]) SPACE.draft[k] = true; });
  if (!SPACE.tab) SPACE.tab = 'look';
  const ed = $('#sp-edit'); ed.hidden = false;
  renderEditor(); spPaintAll(); applyWear(); buzz();
}
function spEditClose(){
  const dr = SPACE.draft;
  spFlush();
  SPACE.edit = false;
  $('#sp-edit').hidden = true; $('#sp-edit').innerHTML = '';
  // the page keeps what they just made: the save for the last change may still be on its way (it used to snap back to the old look)
  const M = SPACE.mine || SPACE.data;
  if (M && dr) fromDraft(M, dr);
  SPACE.data = M; SPACE.draft = null;
  spPaintAll(); applyWear(); paintInlineAll();
}
const swatch = (k, S) => { const F = SPFONTS[S.font]; return `<button type="button" class="spe-skin" data-spskin="${k}" aria-pressed="${SPACE.draft.skin === k}" style="--a:${S.bg};--b:${S.box};--c:${S.hot};--d:${S.head}"><i aria-hidden="true"></i><span style="font-family:${esc(F[1])};font-weight:${F[2]};font-style:${F[3]}">${esc(S.n)}</span></button>`; };
const upBtn = (k, has, l1, l2) => `<label class="btn spe-up"><input type="file" accept="image/*" data-spup="${k}" aria-label="${esc(has ? l2 : l1)}">${esc(has ? l2 : l1)}</label>`;
// the Song tab's line: a posting member's song is the card's too (044)
const songSay = (dr, k) => k === 'set' ? (dr && dr.holder ? '✓ Got it. It plays on your page.' : '✓ Got it. It is on your page.')
  : (dr && dr.holder ? 'One song, on your page. In Spotify: tap ⋯ on a song, then Share, then Copy Song Link. Paste it here.'
    : 'In Spotify: tap ⋯ on a song, then Share, then Copy Song Link. Paste it here.');
function renderEditor(){
  const ed = $('#sp-edit'), dr = SPACE.draft; if (!dr) return;
  const T = spTheme(dr), tab = SPACE.tab;
  const tabs = [['look', 'Look'], ['me', 'Me']].concat(dr.rest ? [['details', 'Details'], ['pics', 'Pics']] : []).concat([['song', 'Song'], ['top8', 'Top 8']]);
  let body = '';
  if (tab === 'look') {
    body = `<p class="spe-h">Skin <em>one tap, done</em></p>
      <div class="spe-skins">${Object.entries(SKINS).map(([k, S]) => swatch(k, T.night && NIGHT[k] ? Object.assign({}, S, NIGHT[k]) : S)).join('')}</div>
      <p class="spe-fine">🌙 Night mode is automatic: bright skins go dark after 7pm and on phones set to dark mode.</p>
      <p class="spe-h">Your colors ${['bg', 'box', 'ink', 'hot'].some(k => dr[k]) ? '<button type="button" class="spe-link" data-spcolreset>Back to the skin\'s</button>' : '<em>on top of the skin</em>'}</p>
      <div class="spe-cols">${[['bg', 'Background'], ['box', 'Boxes'], ['ink', 'Text'], ['hot', 'Links']].map(([k, l]) =>
        `<label class="spe-col"><input type="color" data-spcol="${k}" value="${esc(dr[k] || T.day[k])}" aria-label="${l} color"><span>${l}</span></label>`).join('')}</div>
      <p class="spe-warn" id="spe-warn"${T.fixInk ? '' : ' hidden'}>That text was hard to read on those boxes, so it shows in ${T.fixTo === '#ffffff' ? 'white' : 'black'}.</p>
      <p class="spe-h">Pattern</p>
      <div class="spe-chips">${['none'].concat(Object.keys(PAT)).map(k => `<button type="button" class="spe-pat" data-sppat="${k}" aria-pressed="${dr.pattern === k}" style="background-image:${k === 'none' ? 'none' : esc(patURL(k, '#ffffff', .55))}"><span>${k === 'none' ? 'None' : PAT[k][0]}</span></button>`).join('')}</div>
      <p class="spe-h">Font <em>your name and the box headers</em></p>
      <div class="spe-chips">${['skin'].concat(Object.keys(SPFONTS)).map(k => { const F = SPFONTS[k]; return `<button type="button" data-spfont="${k}" aria-pressed="${dr.font === k}"${F ? ` style="font-family:${esc(F[1])};font-weight:${F[2]};font-style:${F[3]}"` : ''}>${k === 'skin' ? 'Skin font' : esc(F[0])}</button>`; }).join('')}</div>
      <p class="spe-h">Falling</p>
      <div class="spe-chips">${Object.entries(FALLS).map(([k, [l, e]]) => `<button type="button" data-spfall="${k}" aria-pressed="${dr.fall === k}">${e ? e + ' ' : ''}${l}</button>`).join('')}</div>
      <div><label class="sw"><span>Sparkle trail</span><input type="checkbox" data-spsw="sparkle"${dr.sparkle ? ' checked' : ''}></label>
      <label class="sw"><span>Scroll my headline</span><input type="checkbox" data-spsw="marquee"${dr.marquee ? ' checked' : ''}></label></div>
      <p class="spe-h">Wallpaper <em>your own picture behind it all</em></p>
      <div class="spe-row">${upBtn('wallpaper', dr.wallpaper, 'Upload wallpaper', 'Change wallpaper')}${dr.wallpaper ? '<button type="button" class="btn" data-sprm="wallpaper">Remove</button>' : ''}</div>
      <div>${dr.wallpaper ? `<label class="sw"><span>Tile it</span><input type="checkbox" data-spsw="tile"${dr.tile ? ' checked' : ''}></label>` : ''}
      <label class="sw"><span>Wear my colors in the Coven</span><input type="checkbox" data-spsw="wear"${dr.wear ? ' checked' : ''}></label></div>`;
  } else if (tab === 'me') {
    // W2 (his call 2): a posting member has ONE photo and ONE song, the card's; the headline and About me stay the Crypt's own
    const H = dr.holder;
    body = `<p class="spe-fine">Your name lives on <a href="${esc(siteUrl('my/#account'))}">Your account</a>. Your Instagram changes through the desk.</p>
      <p class="spe-h">Pic${H ? ' <em>your face across the site</em>' : ''}</p>
      <div class="spe-row">${avatar(dr.pic, SPACE.data.name, 'spe-av big')}${upBtn('pic', dr.pic, 'Upload a pic', 'Change pic')}${dr.pic ? '<button type="button" class="btn" data-sprm="pic">Remove</button>' : ''}</div>
      ${H ? `<p class="spe-fine">One photo for everything. It shows next to your posts and here.</p>
      <p class="spe-fine">Your links are on Your account. <a href="${esc(siteUrl('my/#linkscard'))}">Change them there.</a></p>` : ''}
      <label class="spe-f"><span>Headline <small>under your name</small></span><input data-spf="headline" maxlength="80" value="${esc(dr.headline)}" placeholder="dead inside but the fit is crazy" autocomplete="off"></label>
      <p class="spe-h">Mood</p>
      <div class="spe-moods">${MOODS.map(e => `<button type="button" data-spmood="${e}" aria-pressed="${dr.mood_e === e}" aria-label="Mood ${e}">${e}</button>`).join('')}</div>
      <label class="spe-f"><span>Feeling</span><input data-spf="mood" maxlength="24" value="${esc(dr.mood)}" placeholder="haunted" autocomplete="off"></label>
      <label class="spe-f"><span>About me <small data-cnt="about">${dr.about.length}/600</small></span><textarea data-spf="about" maxlength="600" rows="4" placeholder="What you shoot, what you play, where you hang">${esc(dr.about)}</textarea></label>
      ${H ? '<p class="spe-fine">Only members see your headline and About me.</p>' : ''}
      <label class="spe-f"><span>Who I'd like to meet <small data-cnt="meet">${dr.meet.length}/300</small></span><textarea data-spf="meet" maxlength="300" rows="3" placeholder="DJs, people with a car, anyone going to the co-op">${esc(dr.meet)}</textarea></label>
      <label class="sw"><span>Show me in the Coven<small>members see your space and your name on going lists</small></span><input type="checkbox" id="sp-show"${SOC.me && SOC.me.show_name ? ' checked' : ''}></label>`;
  } else if (tab === 'details') {
    body = `<label class="spe-f"><span>Pronouns <small data-cnt="pronouns">${dr.pronouns.length}/20</small></span><input data-spf="pronouns" maxlength="20" value="${esc(dr.pronouns)}" placeholder="they/them" autocomplete="off"></label>
      <p class="spe-h">City</p>
      <div class="spe-chips">${Object.entries(CITIES).map(([k, l]) => `<button type="button" data-spcity="${k}" aria-pressed="${dr.city === k}">${esc(l)}</button>`).join('')}</div>
      <p class="spe-h">Here for <em>${dr.here_for.length} of 5</em></p>
      <div class="spe-chips">${HERE_FOR.map(k => `<button type="button" data-sppick="here_for" data-v="${k}" aria-pressed="${dr.here_for.includes(k)}">${esc(k)}</button>`).join('')}</div>
      <p class="spe-h">Scene <em>${dr.scene.length} of 5</em></p>
      <div class="spe-chips">${VIBES.map(([k, e, l]) => `<button type="button" data-sppick="scene" data-v="${k}" aria-pressed="${dr.scene.includes(k)}">${e} ${esc(l)}</button>`).join('')}</div>
      <p class="spe-h">Sign</p>
      <div class="spe-chips">${SIGNS.map(([k, g]) => `<button type="button" data-spsign="${k}" aria-pressed="${dr.sign === k}">${g} ${esc(cap(k))}</button>`).join('')}</div>
      <label class="spe-f"><span>Gear <small data-cnt="gear">${dr.gear.length}/80</small></span><input data-spf="gear" maxlength="80" value="${esc(dr.gear)}" placeholder="what you shoot with, what you play on" autocomplete="off"></label>
      <p class="spe-h">Interests</p>
      <label class="spe-f"><span>Music <small data-cnt="music">${dr.music.length}/300</small></span><textarea data-spf="music" maxlength="300" rows="3" placeholder="who is on repeat">${esc(dr.music)}</textarea></label>
      <label class="spe-f"><span>Movies <small data-cnt="movies">${dr.movies.length}/200</small></span><textarea data-spf="movies" maxlength="200" rows="2" placeholder="the ones you put people on">${esc(dr.movies)}</textarea></label>
      <label class="spe-f"><span>Haunts <small data-cnt="haunts">${dr.haunts.length}/160</small></span><textarea data-spf="haunts" maxlength="160" rows="2" placeholder="the rooms you are always at">${esc(dr.haunts)}</textarea></label>`;
  } else if (tab === 'pics') {
    body = `<p class="spe-h">Pics <em>${dr.pics.length} of 6</em></p>
      <div class="spe-pics">${dr.pics.map((u, i) => `<div class="spe-pic"><img src="${esc(u)}" alt=""><button type="button" data-sppicrm="${i}" aria-label="Remove picture ${i + 1}">✕</button>${i > 0 ? `<button type="button" class="spe-pic-up" data-sppicup="${i}" aria-label="Move picture ${i + 1} earlier">↑</button>` : ''}</div>`).join('')}
        ${dr.pics.length < 6 ? `<label class="spe-pic add"><input type="file" accept="image/*" data-spup="pics" aria-label="Add a picture"><span>＋<small>Add</small></span></label>` : ''}</div>
      <p class="spe-fine">Your own pictures, six at most, shrunk on your phone first. Members see them on your page; the first one leads.</p>`;
  } else if (tab === 'song') {
    body = `<p class="spe-h">Profile song <em>${dr.holder ? 'on your page' : 'plays when someone taps it'}</em></p>
      <label class="spe-f"><span>Spotify song link</span><input data-spsong inputmode="url" autocomplete="off" placeholder="https://open.spotify.com/track/..." value="${dr.song ? 'https://open.spotify.com/track/' + esc(dr.song) : ''}"></label>
      <p class="spe-fine" id="spe-songst">${songSay(dr, dr.song ? 'set' : 'empty')}</p>
      ${dr.song ? '<div class="spe-row"><button type="button" class="btn" data-sprm="song">Remove song</button></div>' : ''}`;
  } else {
    body = `<p class="spe-h">Your Top 8 <em>${dr.top8.length} of 8</em></p>
      <ol class="spe-8">${dr.top8.map((f, i) => `<li><span class="spe-8n">${i + 1}</span>${avatar(f.p, f.n, 'spe-av')}<b>${esc(f.n)}</b>
        <button type="button" data-sp8up="${i}" aria-label="Move ${esc(f.n)} up"${i === 0 ? ' disabled' : ''}>↑</button><button type="button" data-sp8rm="${i}" aria-label="Take ${esc(f.n)} off">✕</button></li>`).join('')
        || '<li class="c-empty">Nobody yet. Add people below.</li>'}</ol>
      <p class="spe-h">Add people</p>
      <input class="spe-q" id="spe-q" type="search" placeholder="Search names" value="${esc(SPACE.q)}" autocomplete="off" aria-label="Search members">
      <ul class="spe-ppl" id="spe-ppl">${pplHTML()}</ul>`;
    if (SPACE.people == null) loadPeople();
  }
  const prev = $('#spe-body'), keep = prev && SPACE.lastTab === tab ? prev.scrollTop : 0;
  SPACE.lastTab = tab;
  ed.innerHTML = `<div class="spe-bar"><button type="button" class="spe-grab" data-sppeek aria-label="${SPACE.peek ? 'Show the editor' : 'Peek at the whole page'}"><i></i></button>
      <button type="button" class="spe-st" id="spe-st">${SPACE.saving || SPACE.dirty ? 'Saving…' : 'Saved ✓'}</button></div>
    <div class="spe-top"><div class="spe-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-spetab="${k}" aria-selected="${tab === k}">${l}</button>`).join('')}</div>
      <button type="button" class="spe-done" data-spdone>Done</button></div>
    <div class="spe-body" id="spe-body"${SPACE.peek ? ' hidden' : ''}>${body}</div>`;
  const nb = $('#spe-body'); if (nb && keep) nb.scrollTop = keep;
  if (SPACE.failed && !SPACE.saving) spStatus('Did not save. Tap to retry', true);     // switching tabs used to turn this back into "Saving…"
  ed.classList.toggle('peek', SPACE.peek);
  $('#sp-scroll').classList.toggle('editing', !SPACE.peek);
  settleImages(ed);
}
function pplHTML(){
  const dr = SPACE.draft; if (!dr) return '';
  if (SPACE.people == null) return '<li class="c-empty">Loading members…</li>';
  const picked = new Set(dr.top8.map(f => f.s)), q = SPACE.q.trim().toLowerCase();
  const ppl = SPACE.people.filter(p => !picked.has(p.sid) && (!q || (p.name + ' ' + (p.ig || '')).toLowerCase().includes(q))).slice(0, 60);
  return ppl.map(p => `<li><button type="button" data-sp8add="${esc(p.sid)}"${dr.top8.length >= 8 ? ' disabled' : ''}>${avatar(p.pic, p.name, 'spe-av')}<span><b>${esc(p.name)}</b>${p.ig ? `<small>@${esc(p.ig)}</small>` : ''}</span><em>Add</em></button></li>`).join('')
    || `<li class="c-empty">${q ? 'Nobody by that name.' : SPACE.people.length ? 'Everyone open is already in.' : 'Nobody else is open yet.'}</li>`;
}
async function loadPeople(){
  SPACE.people = SPACE.people || null;
  try { const r = await db().rpc('wall_space_people'); SPACE.people = (r && r.data) || []; } catch(e){ SPACE.people = []; }
  const ul = $('#spe-ppl'); if (ul) ul.innerHTML = pplHTML();
}
const spotifyId = v => { const s = String(v || '').trim(); const m = s.match(/track[/:]([A-Za-z0-9]{22})/); return m ? m[1] : (/^[A-Za-z0-9]{22}$/.test(s) ? s : null); };
async function shrinkImage(file, max, square){
  let src;
  try { src = await createImageBitmap(file); }
  catch(e){ src = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(file); }); }
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
  let sx = 0, sy = 0, sw = w0, sh = h0;
  if (square) { const m = Math.min(w0, h0); sx = (w0 - m) / 2; sy = (h0 - m) / 2; sw = sh = m; }
  const k = Math.min(1, max / Math.max(sw, sh));
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(src, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  return await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('encode')), 'image/jpeg', .86));
}
/* a posting member's old card photo (cards/<uid>/...-full.jpg and its -card twin, uploadCardArt's pair) comes off after the save that
   replaced it goes through. Only their own folder: anything else is never queued. */
function cardTrash(u){
  const m = /\/public\/cards\/([0-9a-f-]{36}\/[A-Za-z0-9._-]+)-full\.jpg(?:\?[^/]*)?$/i.exec(String(u || ''));
  if (!m || !SPACE.myUid || m[1].indexOf(SPACE.myUid + '/') !== 0) return;
  SPACE.ctrash.push(m[1] + '-full.jpg', m[1] + '-card.jpg');
}
async function spUpload(kind, file){
  if (!file || !SPACE.draft) return;
  const c = db();
  spStatus(kind === 'pic' ? 'Uploading pic…' : kind === 'pics' ? 'Uploading picture…' : 'Uploading wallpaper…');
  try {
    const s = await c.auth.getSession();
    const uid = s && s.data && s.data.session && s.data.session.user && s.data.session.user.id;
    if (!uid) throw new Error('signed out');
    SPACE.myUid = uid;
    if (kind === 'pic' && SPACE.draft.holder && window.OTP && typeof OTP.uploadCardArt === 'function') {
      // a posting member's pic IS the card photo (044): card art, both sizes, in their cards folder
      const url = await OTP.uploadCardArt(file);
      const old = SPACE.draft.pic;
      if (old && old.indexOf('/public/spaces/' + uid + '/') > 0) SPACE.trash.push(old.split('/public/spaces/')[1]);
      cardTrash(old);
      SPACE.draft.pic = url; SPACE.draft.picTouched = true;
      paintSec('hdr'); renderEditor(); spDirty(); buzz();
      return;
    }
    if (kind === 'pics' && SPACE.draft.pics.length >= 6) { spStatus('Six pictures is the ceiling.', true); return; }
    const blob = await shrinkImage(file, kind === 'pic' ? 600 : kind === 'pics' ? 1400 : 1600, kind === 'pic');
    const path = `${uid}/${kind === 'pics' ? 'album' : kind}-${Date.now().toString(36)}.jpg`;
    const up = await c.storage.from('spaces').upload(path, blob, {contentType: 'image/jpeg', cacheControl: '31536000', upsert: false});
    if (up.error) throw up.error;
    const url = c.storage.from('spaces').getPublicUrl(path).data.publicUrl;
    if (kind === 'pics') { SPACE.draft.pics.push(url); paintSec('pics'); }
    else {
      const old = SPACE.draft[kind];
      if (old && old.indexOf('/public/spaces/' + uid + '/') > 0) SPACE.trash.push(old.split('/public/spaces/')[1]);
      SPACE.draft[kind] = url;
      if (kind === 'pic') paintSec('hdr'); else paintTheme(SPACE.draft);
    }
    renderEditor(); spDirty(); buzz();
  } catch(e){ spStatus('That picture did not upload. Try another one.', true); }
}
function spSet(k, v, paint){
  const dr = SPACE.draft; if (!dr) return;
  dr[k] = v;
  if (paint === 'theme') { paintTheme(dr); const w = $('#spe-warn'); if (w) { const T = SPACE.T; w.hidden = !T.fixInk; w.textContent = `That text was hard to read on those boxes, so it shows in ${T.fixTo === '#ffffff' ? 'white' : 'black'}.`; } }
  else if (paint === 'fall') paintFall(dr);
  else if (paint) paintSec(paint);
  if (k === 'wear' || k === 'hot' || k === 'skin') applyWear();
  spDirty();
}
function pressed(attr, val){ document.querySelectorAll(`#sp-edit [${attr}]`).forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute(attr) === val))); }
async function toggleTop8(sid){
  const c = db(), V = SPACE.data; if (!V || V.sid !== sid) return;
  if (!SPACE.mine) { try { const r = await c.rpc('wall_space', {p_sid: null}); if (r.data) SPACE.mine = r.data; } catch(e){} }
  const M = SPACE.mine; if (!M) return;
  const dr = draftFrom(M), i = dr.top8.findIndex(f => f.s === sid);
  if (i >= 0) dr.top8.splice(i, 1);
  else { if (dr.top8.length >= 8) { toast('Your Top 8 is full. Swap someone in My space.'); return; } dr.top8.push({s: sid, n: V.name, p: V.pic}); }
  let r; try { r = await c.rpc('wall_space_save', {p: spPayload(dr)}); } catch(e){ r = {error: e}; }
  if (r.error) { toast('That did not save. Try again.'); return; }
  Object.assign(M, {top8: dr.top8, look: lookOf(dr), fresh: false});
  V.fans = Math.max(0, (V.fans || 0) + (i >= 0 ? -1 : 1));
  buzz(); toast(i >= 0 ? `${firstName(V.name)} is off your Top 8` : `${firstName(V.name)} is in your Top 8`);
  paintSec('contact'); paintSec('top8'); paintInline('top8');
}
async function refreshPosts(sid){
  const inSheet = openSheet === $('#spsheet') ? SPACE.data : null;
  const targets = [inSheet, SPACE.mine].filter((V, i, a) => V && (!sid || V.sid === sid) && a.indexOf(V) === i);
  for (const V of targets) {
    try {
      const r = await db().rpc('wall_space', {p_sid: V.mine ? null : V.sid});
      if (!r.data || r.data.sid !== V.sid) continue;
      V.posts = r.data.posts; V.posts_n = r.data.posts_n; if (!V.mine) SPACE.cache[V.sid] = V;
      if (SPACE.data && SPACE.data.sid === V.sid) paintSec('posts');
      if (SPACE.mine && SPACE.mine.sid === V.sid) paintInline('posts');
    } catch(e){}
  }
}
/* wall_space carries the newest 40 comments; older ones come 40 at a time from wall_space_posts_before (042), keyed on the
   oldest comment shown (its time exactly as received, plus its id for a tie). Before 042 is pasted the call errors: the button
   goes and the page stays as it was. refreshPosts (after a post or a delete) goes back to the newest 40. */
async function olderPosts(t){
  const V = t.closest('#ppl-sp') ? SPACE.mine : (SPACE.data && SPACE.data.sid === t.dataset.spolder ? SPACE.data : null);
  if (!V || !(V.posts || []).length) return;
  const last = V.posts[V.posts.length - 1];
  t.disabled = true;
  let r; try { r = await db().rpc('wall_space_posts_before', {p_sid: V.mine ? null : V.sid, p_before: last.t, p_before_id: last.id}); } catch(e){ r = {error: e}; }
  if (r.error || !Array.isArray(r.data) || !r.data.length) V.olderOff = true;
  else { const seen = new Set(V.posts.map(p => p.id)); V.posts = V.posts.concat(r.data.filter(p => !seen.has(p.id))); }
  if (SPACE.data && SPACE.data.sid === V.sid) paintSec('posts');
  if (SPACE.mine && SPACE.mine.sid === V.sid) paintInline('posts');
}
function spaceClick(t, ds){
  if (ds.space) {
    if (SPACE.data && SPACE.data.sid === ds.space && openSheet === $('#spsheet')) return true;
    if (openSheet === $('#sheet') && shId) { BACK.length = 0; BACK.push({item: shId}); }
    else if (openSheet === $('#spsheet') && SPACE.data) { if (BACK.length > 5) BACK.shift(); BACK.push({space: SPACE.data.mine ? '' : SPACE.data.sid}); }
    else BACK.length = 0;
    buzz(); openSpace(ds.space); return true;
  }
  if (t.id === 'mebtn' && HOST === 'site') { buzz(); setPage('people'); window.scrollTo(0, 0); return true; }     // your page is the first thing on People (10/11)
  if (t.id === 'mebtn' || ds.myspace != null) { BACK.length = 0; buzz(); openSpace(null); return true; }
  if (ds.spnudge != null) { BACK.length = 0; buzz(); openSpace(null, {edit: true}); return true; }
  if (ds.sppreview != null) { BACK.length = 0; buzz(); openSpace(null, {preview: true}); return true; }
  if (ds.splight) { lightbox(ds.splight); return true; }
  /*cvn: a person's videos (item 8): play one in its box, stop it, show them all*/
  if (ds.spvid) { const k = (t.closest('#ppl-sp') ? 'i' : 's') + ds.spvid; VID.on = VID.on === k ? '' : k; paintSec('videos'); paintInline('videos'); buzz();
    const b = document.querySelector('.sp-vd.on .sp-act'); if (b) b.focus({preventScroll: true}); return true; }
  if (ds.spvids) { VID.all[ds.spvids] = !VID.all[ds.spvids]; paintSec('videos'); paintInline('videos'); buzz(); return true; }
  if (ds.sproom) { SPACE.room = ds.sproom; paintSec('rooms'); paintInline('rooms'); buzz(); return true; }
  if (ds.spframes) { XTRA.all[ds.spframes] = !XTRA.all[ds.spframes]; paintSec('frames'); paintInline('frames'); buzz(); return true; }
  if (ds.spcity && SPACE.draft) { const v = SPACE.draft.city === ds.spcity ? '' : ds.spcity; spSet('city', v, 'details'); pressed('data-spcity', v); buzz(); return true; }
  if (ds.spsign && SPACE.draft) { const v = SPACE.draft.sign === ds.spsign ? '' : ds.spsign; spSet('sign', v, 'details'); pressed('data-spsign', v); buzz(); return true; }
  if (ds.sppick && SPACE.draft) {
    const k = ds.sppick, a = (SPACE.draft[k] || []).slice(), i = a.indexOf(ds.v);
    if (i >= 0) a.splice(i, 1); else { if (a.length >= 5) { toast('Five is the ceiling. Take one off first.'); return true; } if (!ds.v) return true; a.push(ds.v); }
    spSet(k, a, 'details'); renderEditor(); buzz(); return true;
  }
  if (ds.sppicrm != null && SPACE.draft) {
    const i = +ds.sppicrm, old = SPACE.draft.pics[i];
    if (old && old.indexOf('/public/spaces/') > 0) SPACE.trash.push(old.split('/public/spaces/')[1]);
    SPACE.draft.pics.splice(i, 1); spSet('pics', SPACE.draft.pics, 'pics'); renderEditor(); return true;
  }
  if (ds.sppicup != null && SPACE.draft) { const i = +ds.sppicup, a = SPACE.draft.pics; if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; spSet('pics', a, 'pics'); renderEditor(); } return true; }
  if (ds.spedit != null) { spEditOpen(); return true; }
  if (ds.spdone != null) { spEditClose(); return true; }
  if (ds.spmine != null) { spAsThem(); return true; }
  if (ds.spetab) { SPACE.tab = ds.spetab; SPACE.peek = false; renderEditor(); const b = $('#spe-body'); if (b) b.scrollTop = 0; return true; }
  if (ds.sppeek != null) { SPACE.peek = !SPACE.peek; renderEditor(); return true; }
  if (t.id === 'spe-st') { if (ds.spretry) spSave(); return true; }
  if (ds.spskin) { const S = SKINS[ds.spskin]; if (!S) return true;
    const fk = ds.spskin === 'classic' ? 'verdana' : 'skin';     // 2006 picked ON PURPOSE carries its own font, or it would read as a page nobody dressed (see dressed())
    Object.assign(SPACE.draft, {bg: '', box: '', ink: '', hot: '', pattern: S.pat, font: fk}); spSet('skin', ds.spskin, 'theme'); pressed('data-spskin', ds.spskin); pressed('data-sppat', S.pat); pressed('data-spfont', fk); renderEditor(); buzz(); return true; }
  if (ds.spcolreset != null) { Object.assign(SPACE.draft, {bg: '', box: '', ink: ''}); spSet('hot', '', 'theme'); paintSec('hdr'); renderEditor(); return true; }
  if (ds.sppat) { spSet('pattern', ds.sppat, 'theme'); pressed('data-sppat', ds.sppat); buzz(); return true; }
  if (ds.spfont) { spSet('font', ds.spfont, 'theme'); pressed('data-spfont', ds.spfont); buzz(); return true; }
  if (ds.spfall) { spSet('fall', ds.spfall, 'fall'); pressed('data-spfall', ds.spfall); buzz(); return true; }
  if (ds.spmood) { const v = SPACE.draft.mood_e === ds.spmood ? '' : ds.spmood; spSet('mood_e', v, 'hdr'); pressed('data-spmood', v); buzz(); return true; }
  if (ds.sprm) {
    const k = ds.sprm, old = SPACE.draft[k];
    if ((k === 'pic' || k === 'wallpaper') && old && old.indexOf('/public/spaces/') > 0) SPACE.trash.push(old.split('/public/spaces/')[1]);
    if (k === 'pic') { SPACE.draft.picTouched = true; cardTrash(old); }
    if (k === 'song') SPACE.draft.songTouched = true;
    spSet(k, k === 'song' ? '' : null, k === 'pic' ? 'hdr' : k === 'song' ? 'song' : 'theme');
    if (k === 'song') SPACE.playing = null;
    renderEditor(); return true;
  }
  if (ds.sp8add) { const p = (SPACE.people || []).find(x => x.sid === ds.sp8add); if (p && SPACE.draft.top8.length < 8) { SPACE.draft.top8.push({s: p.sid, n: p.name, p: p.pic}); SPACE.q = ''; spSet('top8', SPACE.draft.top8, 'top8'); renderEditor(); buzz(); toast(`${firstName(p.name)} is in your Top 8`); } return true; }
  if (ds.sp8rm) { SPACE.draft.top8.splice(+ds.sp8rm, 1); spSet('top8', SPACE.draft.top8, 'top8'); renderEditor(); return true; }
  if (ds.sp8up) { const i = +ds.sp8up, a = SPACE.draft.top8; if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; spSet('top8', a, 'top8'); renderEditor(); } return true; }
  if (ds.spcopy) { const url = (D.meta.public_url || location.href.split('#')[0]) + '#s-' + ds.spcopy; try { navigator.clipboard.writeText(url).then(() => toast('Link copied. Members only.'), () => toast(url)); } catch(err){ toast(url); } return true; }
  if (ds.sptop) { toggleTop8(ds.sptop); return true; }
  if (ds.spplay) { SPACE.playing = ds.spplay; paintSec('song'); paintInline('song'); buzz(); return true; }
  if (ds.spolder != null) { olderPosts(t); return true; }
  // block whoever wrote this on your page (044 dm_block_author): no page comments, no comments on your posts, no messages, either way
  if (ds.spblock) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to block'; return true; }
    (async () => {
      try { await OTP.blockAuthor('space_post', ds.spblock); } catch(err){ toast((err && err.message) || 'That did not save.'); return; }
      buzz(); toast("Blocked. They can't write on your page, comment on your posts or message you.", 3600);
      refreshPosts(SPACE.mine ? SPACE.mine.sid : undefined); frLoad();
    })();
    return true;
  }
  if (ds.spdel) { const own = t.closest('#ppl-sp') && SPACE.mine ? SPACE.mine.sid : undefined; (async () => { const r = await db().rpc('wall_space_unpost', {p_id: +ds.spdel}); if (r.error || !r.data) { toast('Could not delete that.'); return; } refreshPosts(own); })(); return true; }
  if (ds.spreset) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to reset it'; return true; }
    // the reset deletes the row; its pictures sit in that member's own folder of the public spaces bucket (039 lets a page hold only its
    // own files), so they come off too, or a picture pulled for being out of line would still load from its old link
    const V0 = SPACE.cache[ds.spreset] || (SPACE.data && SPACE.data.sid === ds.spreset ? SPACE.data : null);
    // a posting member's pic is their card photo too (044): the reset never takes it
    const files = V0 ? [...new Set([V0.kind !== 'member' ? null : V0.pic, V0.look && V0.look.wallpaper].concat(Array.isArray(V0.pics) ? V0.pics : []).map(u => String(u || ''))
      .filter(u => u.indexOf('/public/spaces/') > 0).map(u => u.split('/public/spaces/')[1]).filter(k => /^[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/.test(k)))] : [];
    (async () => { const r = await db().rpc('wall_space_reset', {p_sid: ds.spreset}); if (r.error) { toast('Could not reset it.'); return; }
      if (files.length) { try { db().storage.from('spaces').remove(files).catch(() => {}); } catch(e){} }
      delete SPACE.cache[ds.spreset]; toast('Back to the house colors.'); openSpace(ds.spreset); })();
    return true;
  }
  return false;
}
document.addEventListener('input', e => {
  const t = e.target; if (!t.closest || !t.closest('#sp-edit') || !SPACE.draft) return;
  if (t.dataset.spf) {
    const k = t.dataset.spf; spSet(k, t.value, SPF_PAINT[k] || 'hdr');
    const n = document.querySelector(`#sp-edit [data-cnt="${k}"]`); if (n) n.textContent = `${t.value.length}/${LIMITS[k] || 300}`;
  }
  if (t.dataset.spcol && isHex(t.value)) spSet(t.dataset.spcol, t.value.toLowerCase(), 'theme');
  if (t.dataset.spsong != null) {
    const id = spotifyId(t.value), st = $('#spe-songst');
    if (id) { if (id !== SPACE.draft.song) { SPACE.playing = null; SPACE.draft.songTouched = true; spSet('song', id, 'song'); } if (st) st.textContent = songSay(SPACE.draft, 'set'); }
    else if (st) st.textContent = t.value.trim() ? 'That is not a Spotify song link yet. Use Share, then Copy Song Link.' : songSay(SPACE.draft, 'empty');
  }
  if (t.id === 'spe-q') { SPACE.q = t.value; const ul = $('#spe-ppl'); if (ul) ul.innerHTML = pplHTML(); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('#sp-edit') || !SPACE.draft) return;
  if (t.dataset.spsw) { const k = t.dataset.spsw; spSet(k, t.checked, k === 'marquee' ? 'hdr' : k === 'tile' ? 'theme' : null); if (k === 'sparkle') SPACE.sparkle = t.checked && !reduced(); }
  if (t.dataset.spup) { const f = t.files && t.files[0]; t.value = ''; spUpload(t.dataset.spup, f); }
  if (t.id === 'sp-show') {
    const want = t.checked;
    db().rpc('wall_set_show', {p_show: want}).then(r => { if (r.error) { toast('That did not save.'); t.checked = !want; return; }
      SOC.me.show_name = want; if (SPACE.data) SPACE.data.open = want; if (SPACE.mine) SPACE.mine.open = want; paintSec('net');
      toast(want ? 'Members can see you again' : 'Hidden: no space, no name on going lists'); refreshTally(); });
  }
});
document.addEventListener('submit', async e => {
  const f = e.target;
  if (f.id === 'dm-form') { e.preventDefault(); dmSend(f); return; }
  if (f.id !== 'sp-form' && f.id !== 'pp-form') return;
  e.preventDefault();
  const ta = f.querySelector('textarea'), body = (ta.value || '').trim(); if (!body) return;
  const btn = f.querySelector('button'); btn.disabled = true;
  let r; try { r = await db().rpc('wall_space_post', {p_sid: f.dataset.sid, p_body: body}); } catch(err){ r = {error: err}; }
  btn.disabled = false;
  if (r.error) { toast(/slow down/i.test((r.error && r.error.message) || '') ? 'Slow down, try again in a bit.' : 'That did not post. Try again.'); return; }
  ta.value = ''; buzz(); refreshPosts(f.dataset.sid);
});
/* who's here (his ask 10/3: "how can people find their page?" / "yes add both"): a row of faces in the Crypt, newest pages
   first, each ringed in that person's own color; and a one-time card for members who never touched theirs */
const HERE = {list: null, t: 0};
async function hereStart(){
  if (!SOC.on) return;
  let r; try { r = await db().rpc('wall_here'); } catch(e){ r = {error: e}; }
  if (r.error || !Array.isArray(r.data)) { try { r = await db().rpc('wall_space_people'); } catch(e){ r = {error: e}; } }   // before migration-031: same faces, no rings
  if (r.error || !Array.isArray(r.data)) return;
  HERE.list = r.data;
  if (PAGE === 'people') { const g = $('#ppl-grid'), n = $('#ppl-n'); if (g) g.innerHTML = pplGridHTML(); if (n) n.textContent = `${HERE.list.length + (SPACE.mine ? 1 : 0)} in the Coven`; }
}
function ringOf(p){
  if (!p.skin) return '';
  let c = spTheme({skin: p.skin, hot: p.hot || ''}, true).hot, n = 0;
  while (contrast(c, '#0a0a0d') < 3.2 && n++ < 8) c = mix(c, '#ffffff', .2);
  return c;
}
let PEOPLE_Q = '';
function pplTile(p){
  const ring = ringOf(p), nw = !!(p.updated && new Date(p.updated).getTime() > Date.now() - 864e5);
  return `<button type="button" class="hf${nw ? ' new' : ''}" data-space="${esc(p.sid)}" aria-label="${esc(p.name)}'s page${nw ? ', updated today' : ''}"><span class="hf-p"${ring ? ` style="--r:${ring}"` : ''}>${p.pic ? `<img src="${esc(thumb(p.pic))}" alt="" loading="lazy" decoding="async">` : `<span class="hf-i">${esc(initials(p.name))}</span>`}${p.mood_e ? `<span class="hf-m" aria-hidden="true">${esc(p.mood_e)}</span>` : ''}</span><span class="hf-n">${esc(firstName(p.name))}</span></button>`;
}
function pplGridHTML(){
  const L = HERE.list, q = PEOPLE_Q.trim().toLowerCase();
  if (L == null) return '<p class="c-empty">Loading people…</p>';
  const f = q ? L.filter(p => String(p.name || '').toLowerCase().includes(q)) : L;
  return f.map(pplTile).join('') || `<p class="c-empty">${q ? 'Nobody by that name.' : 'Nobody else is showing yet.'}</p>`;
}
/* W2 (his call 5): the card ask lives here, on Kin, with a picker. Somebody already on the roster picks their seat so the desk hands
   them the right one (044: the door gives a roster seat out only when the desk names it). The list is every roster.json and
   creators.json card nobody holds and the house has not kept; it hides itself when nothing is left. */
function askCards(){
  if (!SEATS.list || !SEATS.held) return null;
  return SEATS.list.filter(x => !SEATS.held.has(x.slug));
}
function askCardsPaint(){
  const sel = $('#ask-card'), L = askCards(); if (!sel || !L) return;
  const keep = sel.value;
  sel.innerHTML = `<option value="">No card yet, I'm new</option>${L.map(x => `<option value="${esc(x.slug)}">${esc(x.name)}</option>`).join('')}`;
  if (keep && L.some(x => x.slug === keep)) sel.value = keep;
  const f = $('#ask-form'); if (f) f.querySelectorAll('[data-askpick]').forEach(x => { x.hidden = !L.length; });
}
function cardAskHTML(){ return ''; }      /*cvn: the card ask box is gone (11/13): nothing draws it*/
/* the People tab (10/11, his ask: "first thing people should be able to see when they click people is their page"):
   your own page, inline and in your colors, then Who's here, then the desk for him */
function renderPeople(){
  if (PAGE !== 'people') return;
  const L = HERE.list || [], me = SPACE.mine;
  let h = '';
  if (me) {
    h += `<div class="dayhead ppl-h"><h2>Your page</h2><span>${me.fresh ? 'not dressed yet' : me.open ? 'members see this' : 'hidden'}</span></div>`;
    /* THE KIN JUMP BAR (10/14, his "update the UI and UX" on Kin): the tab is long (your page, messages, friends, who's here),
       so the four doors sit in one sticky row with their counts; a tap scrolls to that part or opens the editor */
    const dmN = DM.unread || 0, askN = (typeof FR !== 'undefined' && FR.asks) ? FR.asks.length : 0, hereN = L.length + 1;
    h += `<nav class="kin-jump" aria-label="On this page">
      <button type="button" data-jumpedit><img src="../assets/cathedral/w/mine.webp" alt="" width="22" height="22" decoding="async">Edit page</button>
      <button type="button" data-jump="#dm-people"><img src="../assets/cathedral/w/people.webp" alt="" width="22" height="22" decoding="async">Whispers${dmN ? `<b>${dmN}</b>` : ''}</button>
      <button type="button" data-jump="#fr-people"><img src="../assets/cathedral/w/going.webp" alt="" width="22" height="22" decoding="async">Kindred${askN ? `<b>${askN}</b>` : ''}</button>
      <button type="button" data-jump="#ppl-q"><img src="../assets/cathedral/w/all.webp" alt="" width="22" height="22" decoding="async">Who's here<small>${hereN}</small></button>
    </nav>`;
    if (!me.open) h += `<p class="ppl-note">Hidden right now: only you see this page. Turn on <b>Show me in the Coven</b> (Edit, then Me) and members can open it from your name.</p>`;
    h += pplSpaceHTML();
  } else if (SOC.on) {
    h += `<div class="dayhead ppl-h"><h2>Your page</h2><span>opening…</span></div>
      <section class="ppl-sp sp" id="ppl-sp" aria-label="Your page"><div class="sp-page"><div class="sp-col"><section class="sp-box sp-hdr"><h2 class="sp-name">Opening your page…</h2></section></div></div></section>`;
  }
  if (me) h += dmPeopleHTML();
  if (me) h += frPeopleHTML();
  /*cvn: the card ask box is not offered any more (11/13)*/
  h += `<div class="dayhead"><h2>Who's here</h2><span id="ppl-n">${L.length + (me ? 1 : 0)} in the Coven</span></div>
    <input type="search" class="ppl-q" id="ppl-q" placeholder="Find someone" value="${esc(PEOPLE_Q)}" autocomplete="off" aria-label="Find someone">
    <div class="ppl-grid" id="ppl-grid">${pplGridHTML()}</div>`;
  if (SOC.me && SOC.me.admin) h += `<section class="admin" id="admin"><p class="c-empty">Opening the desk…</p></section>`;
  $('#day').innerHTML = h; pplTheme(); settleImages($('#day'));
  if (me) spExtra(me);
  if (SOC.me && SOC.me.admin) renderAdmin();
}

/* ---------- members talk (10/11, his ask: "a messaging system so members can talk to each other") ----------
   One thread per pair, plain text, members only (migration 040). The page keeps the inbox in DM.inbox; the sheet is the inbox
   or one conversation; the thread view polls while it is open, the badge once a minute. Blocks answer the same both ways. */
const DM = {inbox: null, unread: 0, view: 'inbox', t: null, thread: null, sid: null, poll: null, menu: false, sending: false, loaded: false};
const dmSay = m => /not taking/i.test(m) ? 'They are not taking messages.' : /fifteen/i.test(m) ? 'Fifteen new conversations a day is the ceiling.' : /slow down/i.test(m) ? 'Slow down, try again in a bit.' : /nobody there/i.test(m) ? 'Nobody there to write to.' : /600/.test(m) ? 'Say something, 600 letters max.' : 'That did not send. Try again.';
function dmBadge(){
  const b = $('#dmbadge'), btn = $('#dmbtn');
  if (btn) btn.hidden = !SOC.on;
  if (b) { b.textContent = DM.unread > 99 ? '99+' : String(DM.unread); b.hidden = !DM.unread; }
  renderTabs();
}
async function dmInboxLoad(){
  if (!SOC.on) return;
  let r; try { r = await db().rpc('dm_inbox'); } catch(e){ r = {error: e}; }
  if (r.error || !Array.isArray(r.data)) { if (!DM.loaded) { DM.inbox = DM.inbox || []; } return; }     // before migration 040: an empty block, no badge
  const open = openSheet === $('#dmsheet') && DM.view === 'inbox', was = open ? dmInboxHTML() : '';
  DM.inbox = r.data; DM.loaded = true; DM.unread = r.data.reduce((n, x) => n + (+x.unread || 0), 0);
  dmBadge(); dmPeoplePaint();
  if (open && openSheet === $('#dmsheet') && DM.view === 'inbox' && dmInboxHTML() !== was) dmPaint(false, true);     // the 20 s poll: same rows, no repaint; new rows, same scroll
}
function dmStart(){ if (!SOC.on) return; dmBadge(); dmInboxLoad(); }
const dmRowHTML = x => `<button type="button" class="dm-row${x.unread ? ' new' : ''}" data-dmopen="${x.thread}">${avatar(x.who && x.who.pic, x.who && x.who.name, 'dm-av')}<span class="dm-t"><b>${esc(x.who ? x.who.name : 'Member')}</b><small>${x.last_mine ? 'You: ' : ''}${esc(x.last_line || '')}${x.reported ? ' · reported' : ''}</small></span><span class="dm-r"><time>${esc(ago(x.last_at))}</time>${x.unread ? `<i>${x.unread}</i>` : ''}</span></button>`;
function dmPeopleHTML(){
  const L = DM.inbox, n = DM.unread;
  const rows = L === null ? '<p class="c-empty">Loading…</p>' : !L.length ? '<p class="c-empty">Nothing yet. Open somebody\'s page and tap Message. Only the two of you see it.</p>' : L.slice(0, 3).map(dmRowHTML).join('');
  return `<div class="dayhead"><h2>Whispers</h2><span id="dm-n">${n ? n + ' unread' : L && L.length ? L.length + (L.length === 1 ? ' conversation' : ' conversations') : ''}</span></div>
    <div class="dm-list" id="dm-people">${rows}</div>${L && L.length > 3 ? '<button type="button" class="more" data-dminbox>All whispers →</button>' : ''}`;
}
function dmPeoplePaint(){
  const box = $('#dm-people'); if (!box) return;
  const L = DM.inbox || [];
  box.innerHTML = L.length ? L.slice(0, 3).map(dmRowHTML).join('') : '<p class="c-empty">Nothing yet. Open somebody\'s page and tap Message. Only the two of you see it.</p>';
  const n = $('#dm-n'); if (n) n.textContent = DM.unread ? DM.unread + ' unread' : L.length ? L.length + (L.length === 1 ? ' conversation' : ' conversations') : '';
  settleImages(box);
}
function dmInboxHTML(){
  const L = DM.inbox;
  return `<div class="dm-body"><div class="dm-h"><h2 id="dm-t">Whispers</h2><span>${DM.unread ? DM.unread + ' unread' : 'members only'}</span></div>
    <div class="dm-list">${L === null ? '<p class="c-empty">Loading…</p>' : !L.length ? '<p class="c-empty dm-empty">Nothing yet. Open somebody\'s page and tap Message.</p>' : L.map(dmRowHTML).join('')}</div></div>`;
}
function dmThreadHTML(){
  const T = DM.t;
  const back = '<button type="button" class="dm-back" data-dmback aria-label="All whispers, your messages">←</button>';
  if (!T) return `<div class="dm-body"><div class="dm-top">${back}<b id="dm-t">Opening…</b><span></span></div></div>`;
  if (T.gone) return `<div class="dm-body"><div class="dm-top">${back}<b id="dm-t">Not here</b><span></span></div><p class="c-empty dm-empty">That conversation is gone, or they are not a member anymore.</p></div>`;
  const W = T.with || {};
  const kind = W.kind === 'desk' ? 'The Desk' : W.kind === 'card' ? 'Member' : 'Member';      /*cvn: one kind of person*/
  const top = `<div class="dm-top">${back}<button type="button" class="dm-who" data-space="${esc(W.sid)}">${avatar(W.pic, W.name, 'dm-av')}<span><b id="dm-t">${esc(W.name)}</b><small>${kind}${T.reported ? ' · reported' : ''}</small></span></button><button type="button" class="dm-dots" data-dmmenu aria-label="More" aria-expanded="${DM.menu}">⋯</button></div>
    ${DM.menu ? `<div class="dm-menu">${T.thread ? `<button type="button" data-dmreport="${T.thread}"${T.reported ? ' disabled' : ''}>${T.reported ? 'Reported to the desk' : 'Report to the desk'}</button><button type="button" data-dmhide="${T.thread}">Hide this conversation</button>` : ''}<button type="button" class="${T.blocked ? '' : 'bad'}" data-dmblock="${esc(W.sid)}" data-on="${T.blocked ? '0' : '1'}">${T.blocked ? 'Unblock' : 'Block'}</button></div>` : ''}`;
  const comp = T.closed ? `<p class="dm-closed">${T.blocked ? 'You blocked them. Unblock to write.' : 'They are not taking messages.'}</p>`
    : `<form class="dm-form" id="dm-form"><textarea id="dm-body" maxlength="600" rows="1" placeholder="Write to ${esc(firstName(W.name))}" aria-label="Your message"></textarea><button type="submit" class="primary"${DM.sending ? ' disabled' : ''}>Send</button></form>`;
  return `<div class="dm-body">${top}<div class="dm-msgs" id="dm-msgs">${dmMsgsHTML(T)}</div>${comp}</div>`;
}
function dmMsgsHTML(T){
  const W = T.with || {};
  const msgs = (T.msgs || []).length ? T.msgs.map(m => `<div class="dm-m${m.mine ? ' mine' : ''}${m.del ? ' del' : ''}" data-id="${m.id}"><p>${m.del ? (m.desk ? 'removed by the desk' : 'message deleted') : esc(m.b)}</p><small>${esc(ago(m.t))}${m.mine && !m.del ? ` · <button type="button" class="dm-x" data-dmdel="${m.id}">delete</button>` : ''}</small></div>`).join('')
    : `<p class="c-empty dm-empty">${T.thread ? 'Nothing here yet.' : `Say hi to ${esc(firstName(W.name))}. Only the two of you see this.`}</p>`;
  const more = T.more && T.msgs && T.msgs.length ? `<button type="button" class="more" data-dmmore="${T.msgs[0].id}">Older messages</button>` : '';
  return more + msgs;
}
// what decides the header and the composer: when only messages change, the poll leaves those alone
const dmFrame = T => T ? JSON.stringify([T.thread, T.blocked, T.closed, T.reported, T.with && T.with.sid, T.with && T.with.name, T.with && T.with.pic, T.with && T.with.kind]) : '';
function dmPaint(toEnd, keep){
  const sc = $('#dm-scroll'); if (!sc) return;
  const old = $('#dm-body'), draft = DM.view === 'thread' ? ((old || {}).value || '') : '', typing = !!old && document.activeElement === old;
  const top = sc.scrollTop;
  sc.innerHTML = DM.view === 'inbox' ? dmInboxHTML() : dmThreadHTML();
  settleImages(sc);
  if (DM.view === 'thread') { const ta = $('#dm-body'); if (ta && draft) ta.value = draft; if (ta && typing) ta.focus({preventScroll: true}); if (toEnd) sc.scrollTop = sc.scrollHeight; else if (keep) sc.scrollTop = top; }
  else sc.scrollTop = keep ? top : 0;
}
function dmPollStart(){
  clearInterval(DM.poll);
  DM.poll = setInterval(async () => {
    if (openSheet !== $('#dmsheet') || document.hidden) return;
    if (DM.view === 'inbox') { await dmInboxLoad(); return; }
    if (!DM.thread) return;
    let r; try { r = await db().rpc('dm_thread', {p_thread: DM.thread, p_sid: null, p_before: null}); } catch(e){ return; }
    if (r.error || !r.data || DM.view !== 'thread' || r.data.thread !== DM.thread) return;
    const was = DM.t || {}, old = was.msgs || [];
    const last = old.length ? old[old.length - 1].id : 0;
    const nu = (r.data.msgs || []).some(m => m.id > last && !m.mine);
    // the poll brings the newest page (60): pages loaded with Older messages stay, and so does their own "more"
    const page = r.data.msgs || [], first = page.length ? page[0].id : Infinity, kept = old.filter(m => m.id < first);
    const top = page.length ? page[page.length - 1].id : 0, sent = page.length ? old.filter(m => m.mine && m.id > top) : [];     // sent while this poll was in the air
    const T = Object.assign({}, r.data, {msgs: kept.concat(page, sent)});
    if (kept.length) T.more = was.more;
    const sc = $('#dm-scroll'), box = $('#dm-msgs');
    const frame = dmFrame(was) !== dmFrame(T), html = dmMsgsHTML(T), same = !!was.msgs && dmMsgsHTML(was) === html;
    DM.t = T;
    if (frame || !box || !sc) dmPaint(nu, true);
    else if (!same) {            // only the messages changed: the composer, its draft and the keyboard stay put
      const atEnd = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 40, y = sc.scrollTop;
      box.innerHTML = html;
      sc.scrollTop = nu || atEnd ? sc.scrollHeight : y;
    }
    if (nu) dmMarkRead();
  }, DM.view === 'inbox' ? 20000 : 12000);
}
function dmMarkRead(){
  if (!DM.thread) return;
  db().rpc('dm_read', {p_thread: DM.thread}).catch(() => {});
  const row = (DM.inbox || []).find(x => x.thread === DM.thread);
  if (row && row.unread) { DM.unread = Math.max(0, DM.unread - row.unread); row.unread = 0; dmBadge(); dmPeoplePaint(); }
}
async function dmOpenInbox(){
  DM.view = 'inbox'; DM.menu = false; DM.t = null; DM.thread = null; DM.sid = null;
  if (openSheet !== $('#dmsheet')) showSheet($('#dmsheet'));
  dmPaint(); dmInboxLoad(); dmPollStart();
}
async function dmOpenThread(o){
  DM.view = 'thread'; DM.menu = false; DM.t = null; DM.thread = o.thread || null; DM.sid = o.sid || null;
  if (openSheet !== $('#dmsheet')) showSheet($('#dmsheet'));
  dmPaint();
  let r; try { r = await db().rpc('dm_thread', {p_thread: DM.thread, p_sid: DM.sid, p_before: null}); } catch(e){ r = {error: e}; }
  if (DM.view !== 'thread') return;
  if (r.error || !r.data) { DM.t = {gone: true}; dmPaint(); return; }
  DM.t = r.data; DM.thread = r.data.thread; dmPaint(true);
  if (DM.thread && r.data.msgs.some(m => !m.mine)) dmMarkRead();
  dmPollStart();
  const ta = $('#dm-body'); if (ta && !matchMedia('(pointer: coarse)').matches) ta.focus({preventScroll: true});
}
async function dmSend(f){
  const ta = f.querySelector('textarea'), body = (ta.value || '').trim(); if (!body || DM.sending) return;
  const sid = DM.t && DM.t.with && DM.t.with.sid; if (!sid) return;
  DM.sending = true; const btn = f.querySelector('button'); if (btn) btn.disabled = true;
  let r; try { r = await db().rpc('dm_send', {p_sid: sid, p_body: body}); } catch(e){ r = {error: e}; }
  DM.sending = false; if (btn) btn.disabled = false;
  if (r.error || !r.data) { toast(dmSay((r.error && r.error.message) || '')); return; }
  ta.value = '';
  if (DM.t && DM.t.with && DM.t.with.sid === sid) {
    DM.thread = r.data.thread; DM.t.thread = r.data.thread;
    DM.t.msgs = (DM.t.msgs || []).concat([{id: r.data.message, mine: true, b: body, t: new Date().toISOString(), del: false}]);
    dmPaint(true);
  }
  buzz(); dmInboxLoad();
}
function dmClosed(){ clearInterval(DM.poll); DM.poll = null; DM.menu = false; DM.view = 'inbox'; DM.t = null; DM.thread = null; if (SOC.on) dmInboxLoad(); }
function dmClick(t, ds){
  if (t.id === 'dmbtn' || ds.dminbox != null) { BACK.length = 0; buzz(); dmOpenInbox(); return true; }
  if (ds.dm) {
    if (!SOC.on) { toast('Whispers open for members'); return true; }
    if (openSheet === $('#spsheet') && SPACE.data && !SPACE.data.mine) { BACK.length = 0; BACK.push({space: SPACE.data.sid}); } else BACK.length = 0;
    buzz(); dmOpenThread({sid: ds.dm}); return true;
  }
  if (ds.dmopen) { buzz(); dmOpenThread({thread: +ds.dmopen}); return true; }
  if (ds.dmback != null) { buzz(); dmOpenInbox(); return true; }
  if (ds.dmmenu != null) { DM.menu = !DM.menu; dmPaint(); return true; }
  if (ds.dmmore) {
    (async () => { const r = await db().rpc('dm_thread', {p_thread: DM.thread, p_sid: null, p_before: +ds.dmmore}); if (r.error || !r.data || !DM.t) return;
      DM.t.msgs = (r.data.msgs || []).concat(DM.t.msgs || []); DM.t.more = r.data.more; dmPaint(false); })();
    return true;
  }
  if (ds.dmdel) {
    (async () => { const r = await db().rpc('dm_delete', {p_id: +ds.dmdel}); if (r.error || !r.data) { toast('Could not take that back.'); return; }
      const m = (DM.t && DM.t.msgs || []).find(x => x.id === +ds.dmdel); if (m) { m.del = true; m.b = null; } dmPaint(false); dmInboxLoad(); })();
    return true;
  }
  if (ds.dmblock) {
    const on = ds.on === '1';
    if (on && t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to block'; return true; }
    (async () => { const r = await db().rpc('dm_block', {p_sid: ds.dmblock, p_on: on}); if (r.error) { toast('That did not save.'); return; }
      if (DM.t) { DM.t.blocked = on; DM.t.closed = on || DM.t.closed && !on ? on : DM.t.closed; if (!on) DM.t.closed = false; }
      DM.menu = false; toast(on ? 'Blocked. No more messages either way.' : 'Unblocked.'); dmPaint(false); })();
    return true;
  }
  if (ds.dmreport) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to report it to the desk'; return true; }
    (async () => { const r = await db().rpc('dm_report', {p_thread: +ds.dmreport, p_note: null}); if (r.error || !r.data) { toast('That did not send.'); return; }
      if (DM.t) DM.t.reported = true; DM.menu = false; toast('Reported. The desk will read it.'); dmPaint(false); dmInboxLoad(); })();
    return true;
  }
  if (ds.dmhide) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to hide it from your inbox'; return true; }
    (async () => { const r = await db().rpc('dm_hide', {p_thread: +ds.dmhide}); if (r.error || !r.data) { toast('Could not do that.'); return; }
      toast('Gone from your inbox. Their next message brings it back.'); await dmInboxLoad(); dmOpenInbox(); })();
    return true;
  }
  if (ds.dmdeskclose) {
    (async () => { const r = await db().rpc('dm_desk_close', {p_thread: +ds.dmdeskclose}); if (r.error) { toast('Could not close it.'); return; } toast('Closed.'); renderAdmin(); })();
    return true;
  }
  return false;
}
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && e.target && e.target.id === 'dm-body' && !matchMedia('(pointer: coarse)').matches) { e.preventDefault(); const f = $('#dm-form'); if (f) dmSend(f); }
});

/* ---------- kin (10/11, his ask: "a friends list / page"): you ask, they accept (migration 041) ----------
   FR.list = my friends, FR.asks = asks waiting on me (both once a minute and after anything changes); a page carries its own
   `friend` state, count and first twelve faces (wall_space). #frsheet is a whole list: mine with asks on top and Remove, or
   somebody else's. Before 041 runs the calls fail quietly: no block on Kin, no button on pages. */
const FR = {list: null, asks: null, loaded: false, q: '', sheetFor: null, sheetList: null, sheetName: '', blocked: [], showBlocked: false};
async function frLoad(){
  if (!SOC.on) return;
  const c = db(); if (!c) return;
  // W2 (044): who you blocked, so Kin can say so and undo it (an old database answers nothing and the line stays away)
  const bl = (window.OTP && typeof OTP.blockedList === 'function') ? OTP.blockedList().catch(() => null) : Promise.resolve(null);
  let a, l, b; try { [a, l, b] = await Promise.all([c.rpc('friend_asks'), c.rpc('friends_list', {p_sid: null}), bl]); } catch(e){ return; }
  if (Array.isArray(b)) FR.blocked = b;
  if (!a || !l || a.error || l.error) { if (!FR.loaded) { FR.asks = FR.asks || []; FR.list = FR.list || []; } frPeoplePaint(); return; }
  FR.asks = a.data || []; FR.list = l.data || []; FR.loaded = true;
  renderTabs(); frPeoplePaint();
}
function frStart(){ if (SOC.on) frLoad(); }
async function refreshMine(){
  let r; try { r = await db().rpc('wall_space', {p_sid: null}); } catch(e){ return; }
  if (r && r.data) { SPACE.mine = r.data; paintMe(); paintInlineAll(); if (SPACE.data && SPACE.data.mine) { SPACE.data = r.data; if (openSheet === $('#spsheet') && !SPACE.edit) spPaintAll(); } }
}
function frBtn(V){
  const st = V.friend || 'none', s = esc(V.sid);
  if (st === 'self') return '';
  if (st === 'friends') return `<button type="button" class="sp-act" data-fr="${s}" data-st="friends" aria-pressed="true">✓ Kindred</button>`;
  if (st === 'asked') return `<button type="button" class="sp-act" data-fr="${s}" data-st="asked">Requested</button>`;
  if (st === 'pending') return `<button type="button" class="sp-act big" data-fr="${s}" data-st="pending">✓ Accept as kindred</button>`;
  return `<button type="button" class="sp-act" data-fr="${s}" data-st="none">＋ Add to kindred</button>`;
}
const frFace = p => `<button type="button" class="hf" data-space="${esc(p.sid)}" aria-label="${esc(p.name)}'s page"><span class="hf-p">${p.pic ? `<img src="${esc(thumb(p.pic))}" alt="" loading="lazy" decoding="async">` : `<span class="hf-i">${esc(initials(p.name))}</span>`}</span><span class="hf-n">${esc(firstName(p.name))}</span></button>`;
const frAskRow = p => `<div class="fr-ask">${avatar(p.pic, p.name, 'dm-av')}<span class="dm-t"><button type="button" class="c-name" data-space="${esc(p.sid)}">${esc(p.name)}</button><small>wants to be kindred · ${esc(ago(p.created_at))} ago</small></span><span class="fr-acts"><button type="button" class="primary" data-frans="${esc(p.sid)}" data-yes="1">Accept</button><button type="button" data-frans="${esc(p.sid)}" data-yes="0">Ignore</button></span></div>`;
function frBlockedHTML(){
  const B = FR.blocked || []; if (!B.length) return '';
  return `<p class="fr-bl" id="fr-bl">You blocked ${B.length} · <button type="button" data-blockedsee>${FR.showBlocked ? 'Hide them' : 'See them'}</button></p>`
    + (FR.showBlocked ? `<div class="fr-list">${B.map(p => `<div class="fr-row">${avatar(p.pic, p.name, 'dm-av')}<span class="dm-t"><b>${esc(p.name || 'Member')}</b>${p.since ? `<small>blocked ${esc(ago(p.since))} ago</small>` : ''}</span><button type="button" class="fr-rm" data-unblock="${esc(p.sid)}">Unblock</button></div>`).join('')}</div>` : '');
}
function frPeopleInner(){
  const L = FR.list, A = FR.asks || [];
  if (L === null) return '<p class="c-empty">Loading…</p>';
  return (A.length ? `<div class="fr-list">${A.map(frAskRow).join('')}</div>` : '')
    + (L.length ? `<div class="ppl-grid fr-grid" id="fr-grid">${L.slice(0, 12).map(frFace).join('')}</div>` : (A.length ? '' : '<p class="c-empty">No kindred yet. Open somebody\'s page and tap Add to kindred.</p>'))
    + (L.length ? `<button type="button" class="more" data-frall="">${L.length > 12 ? `All ${L.length} kindred` : 'My kindred'} →</button>` : '')
    + frBlockedHTML();
}
const frCount = () => { const L = FR.list || [], A = FR.asks || []; const n = L.length; return `${A.length ? A.length + (A.length === 1 ? ' ask' : ' asks') + ' · ' : ''}${n} kindred`; };
function frPeopleHTML(){
  return `<div class="dayhead"><h2>Kindred</h2><span id="fr-n">${frCount()}</span></div><div id="fr-people">${frPeopleInner()}</div>`;
}
function frPeoplePaint(){ const box = $('#fr-people'); if (!box) return; box.innerHTML = frPeopleInner(); const n = $('#fr-n'); if (n) n.textContent = frCount(); settleImages(box); }
function frRowsHTML(){
  const mine = FR.sheetFor === '', L = FR.sheetList, q = FR.q.trim().toLowerCase();
  if (L === null) return '<p class="c-empty">Loading…</p>';
  const rows = L.filter(p => !q || String(p.name || '').toLowerCase().includes(q)).map(p => `<div class="fr-row">${avatar(p.pic, p.name, 'dm-av')}<span class="dm-t"><button type="button" class="c-name" data-space="${esc(p.sid)}">${esc(p.name)}</button><small>${p.kind === 'desk' ? 'The Desk' : p.kind === 'card' ? 'Member' : 'Member'}${p.since ? ` · since ${esc(new Date(p.since).toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: TZ}))}` : ''}${p.open === false ? ' · hidden' : ''}</small></span>${mine ? `<button type="button" class="fr-rm" data-frrm="${esc(p.sid)}">Remove</button>` : '<span></span>'}</div>`).join('');
  return rows || `<p class="c-empty">${q ? 'Nobody by that name.' : mine ? 'No kindred yet. Open somebody\'s page and tap Add to kindred.' : 'Nobody to show.'}</p>`;
}
function frSheetPaint(){
  const sc = $('#fr-scroll'); if (!sc) return;
  const mine = FR.sheetFor === '', L = FR.sheetList, A = mine ? (FR.asks || []) : [];
  sc.innerHTML = `<div class="dm-body"><div class="dm-h"><h2 id="fr-t">${mine ? 'My kindred' : esc(FR.sheetName) + "'s kindred"}</h2><span>${L ? L.length : ''}</span></div>
    ${A.length ? `<div class="fr-list">${A.map(frAskRow).join('')}</div>` : ''}
    <input type="search" class="fr-q" id="fr-q" placeholder="Find a friend" value="${esc(FR.q)}" autocomplete="off" aria-label="Find a friend">
    <div class="fr-list" id="fr-rows">${frRowsHTML()}</div></div>`;
  settleImages(sc);
}
async function frOpen(sid){
  FR.sheetFor = sid || ''; FR.sheetList = null; FR.q = '';
  FR.sheetName = sid ? firstName((SPACE.data && SPACE.data.sid === sid && SPACE.data.name) || (SPACE.cache[sid] && SPACE.cache[sid].name) || 'Their') : '';
  if (openSheet === $('#spsheet') && SPACE.data && !SPACE.data.mine) { BACK.length = 0; BACK.push({space: SPACE.data.sid}); } else BACK.length = 0;
  if (openSheet !== $('#frsheet')) showSheet($('#frsheet'));
  frSheetPaint();
  let r; try { r = await db().rpc('friends_list', {p_sid: sid || null}); } catch(e){ r = {error: e}; }
  if (FR.sheetFor !== (sid || '')) return;
  FR.sheetList = (r && !r.error && Array.isArray(r.data)) ? r.data : [];
  if (!sid) FR.list = FR.sheetList;
  frSheetPaint();
}
const frSay = m => /not taking/i.test(m) ? 'They are not taking requests.' : /thirty/i.test(m) ? 'Thirty asks a day is the ceiling.' : /nobody/i.test(m) ? 'Nobody there.' : 'That did not save.';
function frSet(sid, st){ [SPACE.data, SPACE.cache[sid]].forEach(V => { if (V && V.sid === sid) V.friend = st; }); }
function frClick(t, ds){
  if (ds.fr) {
    const st = ds.st, sid = ds.fr;
    if (!SOC.on) { toast('Kindred is for members'); return true; }
    if ((st === 'friends' || st === 'asked') && t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = st === 'friends' ? 'Tap again to remove from kindred' : 'Tap again to take it back'; return true; }
    (async () => {
      const fn = st === 'none' ? 'friend_ask' : st === 'pending' ? 'friend_answer' : 'friend_remove';
      let r; try { r = await db().rpc(fn, st === 'pending' ? {p_sid: sid, p_yes: true} : {p_sid: sid}); } catch(e){ r = {error: e}; }
      if (!r || r.error) { toast(frSay((r && r.error && r.error.message) || '')); return; }
      const nu = r.data || 'none';
      frSet(sid, nu);
      [SPACE.data, SPACE.cache[sid]].forEach(V => { if (V && V.sid === sid) { if (nu === 'friends' && st !== 'friends') V.friends_n = (+V.friends_n || 0) + 1; if (st === 'friends' && nu === 'none') V.friends_n = Math.max(0, (+V.friends_n || 0) - 1); } });
      if (SPACE.data && SPACE.data.sid === sid) { paintSec('contact'); paintSec('hdr'); }
      buzz(); toast(nu === 'friends' ? 'Kindred.' : nu === 'asked' ? 'Asked. They will see it on Kindred.' : 'Done.');
      await frLoad(); refreshMine();
    })();
    return true;
  }
  if (ds.frans) {
    const yes = ds.yes === '1', sid = ds.frans;
    (async () => {
      let r; try { r = await db().rpc('friend_answer', {p_sid: sid, p_yes: yes}); } catch(e){ r = {error: e}; }
      if (!r || r.error) { toast('That did not save.'); return; }
      FR.asks = (FR.asks || []).filter(p => p.sid !== sid); frSet(sid, r.data || 'none');
      buzz(); toast(yes ? 'Kindred.' : 'Ignored.');
      await frLoad(); refreshMine();
      if (openSheet === $('#frsheet') && FR.sheetFor === '') { FR.sheetList = FR.list; frSheetPaint(); }
      if (SPACE.data && SPACE.data.sid === sid) paintSec('contact');
    })();
    return true;
  }
  if (ds.frall != null) { if (!SOC.on) { toast('Kindred is for members'); return true; } buzz(); frOpen(ds.frall); return true; }
  if (ds.blockedsee != null) { FR.showBlocked = !FR.showBlocked; frPeoplePaint(); return true; }
  if (ds.unblock) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to unblock'; return true; }
    (async () => {
      try { await OTP.unblock(ds.unblock); } catch(err){ toast('That did not save.'); return; }
      FR.blocked = (FR.blocked || []).filter(p => p.sid !== ds.unblock); if (!FR.blocked.length) FR.showBlocked = false;
      buzz(); toast("Unblocked. Friends and Top 8 don't come back on their own.", 3600); frPeoplePaint(); frLoad();
    })();
    return true;
  }
  if (ds.frrm) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again'; return true; }
    (async () => {
      let r; try { r = await db().rpc('friend_remove', {p_sid: ds.frrm}); } catch(e){ r = {error: e}; }
      if (!r || r.error) { toast('That did not save.'); return; }
      frSet(ds.frrm, 'none'); FR.sheetList = (FR.sheetList || []).filter(p => p.sid !== ds.frrm); frSheetPaint(); toast('Done.');
      await frLoad(); refreshMine();
    })();
    return true;
  }
  return false;
}

/* ---------- the desk (his asks 10/3): card yes/no, flyer sources, reported chats ----------
   W2 (his call 3, "the board is the control room"): everyone and every control live on /board/ now. The Crypt keeps what is
   quick from the phone: the card asks (THE one card rule), flyer sources, reported chats, the flyers he changed, and one badge. */
const DESK = {pending: 0, wait: null, people: null, sources: null};
// THE one badge: desk_waiting's total (045). Before 045 (PGRST202) desk.js adds up the old counts; an older page's own sum is the last resort.
async function deskCounts(){
  if (!SOC.me || !SOC.me.admin) return;
  try {
    if (window.OTP && typeof OTP.deskWaiting === 'function') { DESK.wait = await OTP.deskWaiting(); DESK.pending = +DESK.wait.total || 0; renderTabs(); paintDeskMore(); return; }
    const [r, d] = await Promise.all([db().rpc('wall_desk_counts'), db().rpc('dm_desk_count').then(x => x, () => ({}))]); const c = r.data && r.data[0]; if (c) { DESK.pending = (c.asks || 0) + (c.sources || 0) + ((d && +d.data) || 0); renderTabs(); }
  } catch(e){}
}
const srcLink = x => x.kind === 'ig' ? `https://www.instagram.com/${encodeURIComponent(x.source)}/` : (/^https?:\/\//i.test(x.source) ? x.source : '');
const srcName = x => x.kind === 'ig' ? '@' + x.source : x.source;
/* the house's roster seats (content/roster.json and creators.json), once per page: the card picker on Kin, and the desk's second
   tap when an ask names one (044: the card door hands a roster seat out only when the desk names it) */
const SEATS = {list: null, busy: null, held: null, heldBusy: null};
const slugOf = v => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const RESERVED = ['vamppsych', 'the-desk', 'desk', 'otp', 'admin', '0ff-the-print', 'off-the-print', 'theprint'];      // 002's reserved_slugs
function seatsLoad(){
  if (SEATS.list) return Promise.resolve(SEATS.list);
  if (!SEATS.busy) SEATS.busy = (async () => {
    const get = f => fetch(siteUrl('content/' + f), {cache: 'no-cache'}).then(r => r.ok ? r.json() : null, () => null).catch(() => null);
    const [ro, cr] = await Promise.all([get('roster.json'), get('creators.json')]);
    const out = [], seen = new Set();
    [ro, cr].forEach(j => (j && Array.isArray(j.items) ? j.items : []).forEach(x => { const s = slugOf(x && (x.card_slug || x.name)); if (s && !seen.has(s)) { seen.add(s); out.push({slug: s, name: String((x && x.name) || s)}); } }));
    if (ro) SEATS.list = out;                    // a roster that did not load is asked for again next time
    SEATS.busy = null; return out;
  })();
  return SEATS.busy;
}
const seatName = slug => { const x = (SEATS.list || []).find(p => p.slug === slug); return x ? x.name : ''; };
// held = somebody's card (the public cards view) or a dark seat (a banned, closed or demoted holder keeps the slug), plus the house's
function heldLoad(){
  if (SEATS.held) return Promise.resolve(SEATS.held);
  if (!SEATS.heldBusy) SEATS.heldBusy = (async () => {
    const held = new Set(RESERVED);
    const [cards, dark] = await Promise.all([
      (async () => { try { return window.OTP && OTP.cards ? await OTP.cards() : []; } catch(e){ return []; } })(),
      (async () => { try { return window.OTP && OTP.darkSeats ? await OTP.darkSeats() : []; } catch(e){ return []; } })()]);
    (Array.isArray(cards) ? cards : []).forEach(c => { if (c && c.card_slug) held.add(String(c.card_slug).toLowerCase()); });
    (Array.isArray(dark) ? dark : []).forEach(x => { if (typeof x === 'string') held.add(x.toLowerCase()); });
    SEATS.held = held; SEATS.heldBusy = null; return held;
  })();
  return SEATS.heldBusy;
}
function paintDeskMore(){
  const el = $('#adm-more'), w = DESK.wait; if (!el || !w) return;
  const n = Math.max(0, (+w.total || 0) - (+w.asks || 0) - (+w.sources || 0));
  el.hidden = !n; el.innerHTML = n ? `Plus <b>${n}</b> more on the board: rooms, picks, comments, stories, reports.` : '';
}
async function renderAdmin(){
  if (!SOC.me || !SOC.me.admin || !$('#admin')) return;
  const c = db(), safe = q => q.then(r => r, e => ({error: e}));
  const [a, ppl, src, rp] = await Promise.all([safe(c.rpc('wall_admin')), safe(c.rpc('wall_desk_people')), safe(c.rpc('wall_source_queue')), safe(c.rpc('dm_desk_reports')), seatsLoad()]);
  const reps = Array.isArray(rp.data) ? rp.data : [];
  const box = $('#admin'); if (!box) return;                     // left the page meanwhile
  const A = a.data && a.data[0];
  DESK.people = ppl.error ? null : (ppl.data || []);           // kept for the Ban on a reported chat (it knows the user id behind a page)
  DESK.sources = src.error ? null : (src.data || []);
  const asks = (DESK.people || []).filter(p => p.card_ask === 'asked' && !p.banned && !p.closed && p.kind === 'member' && !p.denied);
  const waitSrc = (DESK.sources || []).filter(x => x.status === 'pending');
  const doneSrc = (DESK.sources || []).filter(x => x.status !== 'pending');
  const want = p => /^[a-z0-9][a-z0-9-]{0,59}$/.test(p.card_want || '') ? p.card_want : '';
  const askRow = p => `<div class="adm-ask"><div><b>${esc(p.name)}</b> ${p.ig ? `<a href="https://www.instagram.com/${esc(p.ig)}/" target="_blank" rel="noopener">@${esc(p.ig)}</a>` : ''}<small>asked to post video, stories, songs and dates · ${esc(agoTxt(p.card_ask_at))}</small>${p.card_note ? `<p>"${esc(p.card_note)}"</p>` : ''}${want(p) ? `<span class="adm-want">Wants: ${esc(want(p))}</span>` : ''}</div>
    <div class="adm-acts"><button type="button" class="primary" data-cardyes="${esc(p.user_id)}" data-n="${esc(p.name)}"${want(p) ? ` data-want="${esc(want(p))}"` : ''}>Let them post</button><button type="button" class="btn" data-cardno="${esc(p.user_id)}">No</button><a class="btn" href="${esc(siteUrl('board/#members/' + p.sid))}">Manage</a></div></div>`;
  const srcRow = x => { const u = srcLink(x); return `<div class="adm-ask"><div><b>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(srcName(x))}</a>` : esc(srcName(x))}</b><small>flyer source · from ${esc(x.by_name)} · ${esc(ago(x.created_at))} ago</small>${x.note ? `<p>"${esc(x.note)}"</p>` : ''}</div>
    <div class="adm-acts"><button type="button" class="primary" data-srcyes="${x.id}">Add to the sweep</button><button type="button" class="btn" data-srcno="${x.id}">No</button></div></div>`; };
  // a reported chat: Ban either of them (not the desk), Remove one message; both of them then see "removed by the desk"
  const bySid = sid => (DESK.people || []).find(p => p.sid === sid) || null;
  const banBtn = w => { const p = w && bySid(w.sid); if (!p || p.kind === 'desk') return '';
    return p.banned ? `<button type="button" class="btn" data-unban="${esc(p.user_id)}">Unban ${esc(firstName(p.name))}</button>`
      : `<button type="button" class="btn bad" data-ban="${esc(p.user_id)}">Ban ${esc(firstName(p.name))}</button>`; };
  // 044: the desk reads every line, even one taken back; removed = taken back by its writer or removed by the desk (one flag)
  const msgRow = (x, m) => `<p class="adm-msg"><span><b>${esc(m.from === x.a.sid ? x.a.name : x.b.name)}:</b> ${m.b == null ? '<i>deleted</i>' : esc(m.b)}${m.removed ? ' <i>(taken back or removed)</i>' : ''}</span>${!m.removed && m.b != null ? `<button type="button" data-dmrm="${+m.id}">Remove</button>` : ''}</p>`;
  const fixes = FIX.rows.slice().sort((x, y) => String(y.updated_at || '').localeCompare(String(x.updated_at || '')));
  const FSTATE = {hidden: 'Taken down', cancelled: 'Cancelled', postponed: 'Postponed', on: 'Back on', built: 'Fixed'};
  const fixRow = r => { const P = r.patch || {}, id = FIX.at[r.event_id], open = id && BY[id];
    const notes = [P.t ? 'time ' + P.t : '', P.vf ? 'at ' + P.vf : '', P.dn ? `"${P.dn}"` : ''].filter(Boolean).join(' · ');
    return `<div class="adm-fix"><b>${esc(r.label || 'A flyer')}</b><small>${esc(dayLabel(r.on_date))} · ${esc(FSTATE[r.state] || r.state)}${notes ? ' · ' + esc(notes) : ''}${id ? '' : ' · not on this week\'s page'} · ${esc(agoTxt(r.updated_at))}</small>
      <div class="adm-acts">${open ? `<button type="button" data-open="${esc(id)}">Open</button>` : ''}<button type="button" data-dfundo="${esc(r.event_id)}">Put it back</button></div></div>`; };
  box.innerHTML = `<p class="soc-h">The desk <em>only you see this</em></p>
    <p class="adm-n">The desk lives on the board now. Everyone, every control.</p>
    <a class="adm-board" href="${esc(siteUrl('board/#members'))}">Open the board</a>
    ${A ? `<p class="adm-n">${A.casual} casual ${A.casual === 1 ? 'member' : 'members'} · ${A.card_holders} who can post</p>` : ''}
    <div class="adm-sec"><p class="adm-h">Waiting on you <b>${asks.length + waitSrc.length}</b></p>
      ${asks.map(askRow).join('')}${waitSrc.map(srcRow).join('')}${asks.length + waitSrc.length ? '' : '<p class="c-empty">Nothing waiting.</p>'}
      <p class="adm-n" id="adm-more" hidden></p></div>
    ${reps.length ? `<div class="adm-sec"><p class="adm-h">Reported conversations <b>${reps.length}</b></p>${reps.map(x => `<div class="adm-ask"><div><b>${esc(x.a.name)}</b> and <b>${esc(x.b.name)}</b><small>reported by ${esc(x.by ? x.by.name : 'somebody')} · ${esc(agoTxt(x.at))}</small>${x.note ? `<p>"${esc(x.note)}"</p>` : ''}
      <details class="adm-dm"><summary>Read it (${x.msgs.length})</summary>${x.msgs.map(m => msgRow(x, m)).join('')}<p class="adm-hint">Both of them see "removed by the desk".</p></details></div>
      <div class="adm-acts"><button type="button" class="btn" data-dmdeskclose="${x.thread}">Close the report</button><button type="button" class="btn" data-space="${esc(x.a.sid)}">${esc(firstName(x.a.name))}'s page</button><button type="button" class="btn" data-space="${esc(x.b.sid)}">${esc(firstName(x.b.name))}'s page</button>${banBtn(x.a)}${banBtn(x.b)}</div></div>`).join('')}</div>` : ''}
    <details class="adm-sec"><summary class="adm-h">Flyers you changed <b>${fixes.length}</b></summary>${fixes.map(fixRow).join('') || '<p class="c-empty">Nothing yet. Open a flyer and the desk box is at the bottom.</p>'}</details>
    ${doneSrc.length ? `<details class="adm-sec"><summary class="adm-h">Flyer sources <b>${doneSrc.filter(x => x.status === 'approved').length}</b></summary><ol class="adm-ppl">${doneSrc.map(x => { const u = srcLink(x);
      return `<li><div class="adm-who"><b>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(srcName(x))}</a>` : esc(srcName(x))}</b><span class="adm-src-st ${x.status}">${x.status === 'approved' ? `in the sweep · ${x.found} found` : 'said no'}</span><small>from ${esc(x.by_name)}</small></div><div class="adm-acts"><button type="button" data-srcundo="${x.id}">Undo</button></div></li>`; }).join('')}</ol></details>` : ''}`;
  paintDeskMore(); deskCounts();
}

/* ---------- suggest a flyer source (his ask 10/3): members suggest, the desk decides, the sweep reports back ---------- */
const SUG = {mine: null, loading: false, ok: false};
function sugMineHTML(){
  const L = SUG.mine; if (!L || !L.length) return '';
  return '<li class="sug-h">Your suggestions</li>' + L.map(x => `<li><b>${esc(srcName(x))}</b><span class="sug-st ${esc(x.status)}">${x.status === 'approved' ? (x.found ? `Added · ${x.found} flyer${x.found === 1 ? '' : 's'} found` : 'Added to the sweep') : x.status === 'denied' ? 'Not added' : 'Waiting on the desk'}${x.status === 'pending' && x.id != null ? ` <button type="button" class="sug-back" data-srcback="${+x.id}">Take back</button>` : ''}</span></li>`).join('');
}
async function loadSugMine(){
  if (SUG.loading || !SOC.on) return; SUG.loading = true;
  try { const r = await db().rpc('wall_source_mine'); if (!r.error) { SUG.mine = r.data || []; SUG.ok = true; } } catch(e){}
  SUG.loading = false;
  const ol = $('#sug-mine'), box = $('#sug'); if (ol) ol.innerHTML = sugMineHTML(); if (box && SUG.ok) box.hidden = false;
}
function suggestHTML(){
  if (!(HOST === 'site' && SOC.on)) return '';
  if (SUG.mine === null) setTimeout(loadSugMine, 0);
  return `<section class="sug" id="sug" aria-label="Suggest a flyer source"${SUG.ok ? '' : ' hidden'}><p class="soc-h">Missing a flyer? <em>tell us a page that posts them</em></p>
    <form class="sug-f" id="sug-form"><input id="sug-src" maxlength="200" placeholder="@account or a link" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="An Instagram account or a link">
      <input id="sug-note" maxlength="280" placeholder="What do they post? (optional)" autocomplete="off" aria-label="What do they post">
      <button type="submit" class="primary">Suggest it</button></form>
    <ol class="sug-mine" id="sug-mine">${sugMineHTML()}</ol></section>`;
}
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { Q = t.value; if (!Q.trim()) QAUTO = ''; clearTimeout(qT); qT = setTimeout(paintAll, 140); const x = $('.srch-x'); if (x) x.hidden = !searching(); }
  if (t.id === 'calq') { Q = t.value; if (!Q.trim()) QAUTO = ''; clearTimeout(qT); qT = setTimeout(calSearchPaint, 140); }
  if (t.id === 'nq') { NL.q = t.value; clearTimeout(qT); qT = setTimeout(nlPaint, 120); }
  if (t.id === 'pkq') { PKL.q = t.value; clearTimeout(qT); qT = setTimeout(pkPaint, 120); }
  if (t.id === 'ppl-q') { PEOPLE_Q = t.value; const g = $('#ppl-grid'); if (g) g.innerHTML = pplGridHTML(); }
  if (t.id === 'fr-q') { FR.q = t.value; const rows = $('#fr-rows'); if (rows) { rows.innerHTML = frRowsHTML(); settleImages(rows); } }
});
document.addEventListener('submit', async e => {
  const f = e.target;
  if (f.id === 'mf-form') { e.preventDefault(); mineSubmit(); return; }
  if (f.id === 'sug-form') {
    e.preventDefault();
    const src = ($('#sug-src').value || '').trim(), note = ($('#sug-note').value || '').trim(); if (!src) { $('#sug-src').focus(); return; }
    const btn = f.querySelector('button'); btn.disabled = true;
    let r; try { r = await db().rpc('wall_source_suggest', {p_source: src, p_note: note}); } catch(err){ r = {error: err}; }
    btn.disabled = false;
    if (r.error) { const m = (r.error && r.error.message) || ''; toast(/slow down/i.test(m) ? 'Slow down, try again tomorrow.' : /account or a link/i.test(m) ? 'Put an @account or a link.' : 'That did not send. Try again.'); return; }
    const d = r.data || {};
    toast(d.dup ? (d.status === 'approved' ? 'Already in the sweep. Thanks.' : d.status === 'denied' ? 'The desk already passed on that one.' : 'Already suggested. The desk will look.') : 'Sent. The desk will look at it.');
    $('#sug-src').value = ''; $('#sug-note').value = ''; buzz(); loadSugMine();
  }
  if (f.id === 'ask-form') {
    e.preventDefault();
    const btn = f.querySelector('button[type="submit"]'), say = t => { const m = $('#ask-msg'); if (m) m.textContent = t || ''; };
    const sel = $('#ask-card'), pick = sel && !sel.hidden ? sel.value : '';
    btn.disabled = true; say('');
    let got;
    try { got = await OTP.cardAsk(($('#ask-note').value || '').trim(), pick); }
    catch(err){ btn.disabled = false; say((err && err.message) || 'That did not send. Try again.'); return; }
    btn.disabled = false;
    // somebody holds that card (or the house does): the form stays, so they can pick No card yet or say why
    if (got === 'held') { say('That card already has a holder. Pick No card yet, or say why in the note.'); SEATS.held = null; heldLoad().then(askCardsPaint, () => {}); return; }
    if (SOC.me) SOC.me.card_ask = got === 'asked' ? 'asked' : SOC.me.card_ask;
    if (got === 'denied' && SOC.me) SOC.me.card_denied = true;
    toast(got === 'asked' ? 'Asked. The desk will take a look.' : got === 'holder' ? 'You already have a card.' : 'Not right now.');
    buzz(); renderPeople();
  }
});
function spTick(){
  if (++HERE.t % 10 === 0 && SOC.on && !document.hidden) hereStart();     // the row refreshes every 10 minutes
  if ($('#ppl-sp') && SPACE.mine && isNight() !== PPL.night) pplTheme();
  if (SOC.on && !document.hidden && openSheet !== $('#dmsheet')) { dmInboxLoad(); frLoad(); }     // the badges, once a minute
  if (openSheet !== $('#spsheet') || !SPACE.data) return;
  if (isNight() === SPACE.night) return;
  const V = viewNow(); if (V) paintTheme(V.look);
  if (SPACE.edit) renderEditor();
}
if (darkQ.addEventListener) darkQ.addEventListener('change', spTick); else if (darkQ.addListener) darkQ.addListener(spTick);
let spkT = 0;
function sparkleAt(x, y){
  const s = $('#spsheet'); if (!SPACE.sparkle || openSheet !== s) return;
  const now = performance.now(); if (now - spkT < 34) return; spkT = now;
  if (s.querySelectorAll('.sp-spk').length > 26) return;
  const r = s.getBoundingClientRect(), T = SPACE.T || {};
  const i = document.createElement('i'); i.className = 'sp-spk'; i.textContent = Math.random() < .5 ? '✦' : '✧';
  i.style.left = (x - r.left) + 'px'; i.style.top = (y - r.top) + 'px';
  i.style.color = [T.hot, T.label, T.head, '#ffffff'][Math.floor(Math.random() * 4)] || '#ffffff';
  i.addEventListener('animationend', () => i.remove());
  s.appendChild(i);
}
$('#spsheet').addEventListener('pointermove', e => sparkleAt(e.clientX, e.clientY), {passive:true});
$('#spsheet').addEventListener('pointerdown', e => { if (!SPACE.sparkle) return; for (let k = 0; k < 4; k++) setTimeout(() => sparkleAt(e.clientX + Math.random() * 36 - 18, e.clientY + Math.random() * 36 - 18), k * 40); }, {passive:true});

/* ---------- add to calendar (his ask 10/2): one tap, a reminder an hour before ---------- */
function ctToUTC(dateStr, min){
  const base = Date.UTC(+dateStr.slice(0,4), +dateStr.slice(5,7) - 1, +dateStr.slice(8,10));
  const want = dayNum(dateStr) * 1440 + min;
  for (const off of [5, 6]) {
    const dt = new Date(base + (min + off * 60) * 60000);
    const p = {}; fmtParts.formatToParts(dt).forEach(x => p[x.type] = x.value);
    if (dayNum(`${p.year}-${p.month}-${p.day}`) * 1440 + ((+p.hour) % 24) * 60 + (+p.minute) === want) return dt;
  }
  return new Date(base + (min + 300) * 60000);
}
const icsStamp = dt => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsEsc = v => String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = line => { const out = []; let r = line; while (r.length > 73) { out.push(r.slice(0, 73)); r = ' ' + r.slice(73); } out.push(r); return out.join('\r\n'); };
function vevent(it){
  const L = ['BEGIN:VEVENT', 'UID:' + it.id + '@0fftheprint.com', 'DTSTAMP:' + icsStamp(new Date())];
  if (it.s != null) L.push('DTSTART:' + icsStamp(ctToUTC(it.d, it.s)), 'DTEND:' + icsStamp(ctToUTC(it.d, it.e != null ? it.e : it.s + 180)));
  else L.push('DTSTART;VALUE=DATE:' + it.d.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + isoOf(dayNum(it.d) + 1).replace(/-/g, ''));
  const post = (it.ln || []).find(l => l[0] === 'Flyer' || l[0] === 'Info');
  const dm = it.s != null ? homeDm(it) : null;
  const leaveBy = dm != null ? 'Leave by ' + hm(it.s - dm - 15) : '';
  L.push('SUMMARY:' + icsEsc(it.n), 'LOCATION:' + icsEsc([it.vf, it.c].filter(Boolean).join(', ')),
    'DESCRIPTION:' + icsEsc([it.t && 'When: ' + it.t, leaveBy && leaveBy + ' (' + driveTxt(dm) + ' from ' + homeName() + ', plus 15 to park)', it.cost && 'Cost: ' + it.cost, it.g && 'Ages: ' + it.g, it.l && 'Who: ' + it.l, it.no, post && post[2], !it.mine && ('THE COVEN: ' + D.meta.public_url + '#e-' + it.id)].filter(Boolean).join('\n')));
  if (post) L.push('URL:' + post[2]);
  // ten minutes before it is time to walk out, never less than an hour before the start; noon for a night with no time on the flyer
  L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(leaveBy ? leaveBy + ': ' + it.n : it.n), it.s != null ? `TRIGGER:-PT${Math.max(60, (dm || 0) + 25)}M` : 'TRIGGER;RELATED=START:PT12H', 'END:VALARM');
  if (dayNum(it.d) - dayNum(night) >= 2) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Tomorrow: ' + it.n + (it.mn ? '. Tickets sorted?' : '')), it.s != null ? 'TRIGGER:-P1D' : 'TRIGGER:-PT6H', 'END:VALARM');
  L.push('END:VEVENT');
  return L.map(fold).join('\r\n');
}
const icsText = list => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//0FF THE PRINT//CRYPT//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
  .concat(list.map(vevent), ['END:VCALENDAR']).join('\r\n') + '\r\n';
function gcal(it){
  const p = new URLSearchParams({action:'TEMPLATE', text:it.n, location:[it.vf, it.c].filter(Boolean).join(', '),
    details:[it.t, it.cost, D.meta.public_url + '#e-' + it.id].filter(Boolean).join('\n')});
  p.set('dates', it.s != null ? icsStamp(ctToUTC(it.d, it.s)) + '/' + icsStamp(ctToUTC(it.d, it.e != null ? it.e : it.s + 180))
    : it.d.replace(/-/g, '') + '/' + isoOf(dayNum(it.d) + 1).replace(/-/g, ''));
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}
function addToCalendar(list){
  if (!list.length) return;
  const text = icsText(list);
  buzz();
  // the offline worker answers /wall/cal.ics on the phone itself, so iPhone's own calendar sheet opens (also from the home screen)
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    const b = btoa(unescape(encodeURIComponent(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    location.href = 'cal.ics?d=' + b;
    return;
  }
  const url = URL.createObjectURL(new Blob([text], {type:'text/calendar;charset=utf-8'}));
  const a = document.createElement('a'); a.href = url; a.download = list.length > 1 ? 'my-night.ics' : 'the-wall.ics';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  toast('Opening your calendar');
}

/* ---------- the month ---------- */
function topVibe(list){
  const n = {};
  list.forEach(it => (it.vb || []).forEach((k, i) => { if (VB[k] && !['late', 'live', 'scene', 'culture'].includes(k)) n[k] = (n[k] || 0) + (i === 0 ? 1.5 : 1); }));
  const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  return k ? VB[k].e : '';
}
let calMonth = null, calAll = false;
const MONTHS = () => [...new Set(DAYS.map(d => d.k.slice(0, 7)))].sort();
function renderCal(ym){
  const months = MONTHS();
  if (!ym || !months.includes(ym)) ym = (cur || night).slice(0, 7);
  if (!months.includes(ym)) ym = months[0];
  calMonth = ym;
  const [y, m] = ym.split('-').map(Number);
  const startDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const nDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const byDay = {};
  ITEMS.forEach(it => { if (it.d.startsWith(ym)) (byDay[it.d] = byDay[it.d] || []).push(it); });
  const inData = new Set(DAYS.map(d => d.k));
  const counts = Object.values(byDay).map(l => l.length).sort((a, b) => a - b);
  const hi = counts.length ? counts[Math.floor(counts.length * .75)] : 0;
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push('<span class="cd blank"></span>');
  for (let dd = 1; dd <= nDays; dd++) {
    const k = `${ym}-${String(dd).padStart(2, '0')}`;
    const list = byDay[k] || [];
    if (!inData.has(k)) { cells.push(`<span class="cd off"><span class="cn">${dd}</span></span>`); continue; }
    const mineL = list.filter(it => going[it.id] || it.mine);
    if (calMine) {
      // MINE: only your nights light up, wearing the flyer you are going to (or a plain pink tile for your own)
      const mart = calArt(mineL);
      const mcls = ['cd', mart ? 'art' : '', mineL.length ? (mart ? 'yo' : 'own') : 'quiet', k < night ? 'past' : '', k === night ? 'tn' : '', k === cur ? 'sel' : ''].filter(Boolean).join(' ');
      const mlabel = `${new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', timeZone:'UTC'})}, ${mineL.length ? mineL.length + ' of yours' : 'nothing of yours'}`;
      cells.push(`<button type="button" class="${mcls}" data-calday="${k}" aria-label="${esc(mlabel)}">
        ${mart ? `<span class="cd-a" style="--c:${mart.bg || '#16151c'}" aria-hidden="true"><img src="${esc(mart.im)}" alt="" loading="lazy" decoding="async"></span>` : ''}
        <span class="cn">${dd}</span><span class="cc">${mineL.length ? (mineL.some(it => it.mine) ? '✎' : '') + mineL.length : ''}</span>${mineL.length ? '<i class="gg"></i>' : ''}</button>`);
      continue;
    }
    const areas = ['SA', 'SMTX', 'ATX', 'ROAD'].filter(a => list.some(it => it.a === a));
    const art = calArt(list);
    const cls = ['cd', art ? 'art' : '', k < night ? 'past' : '', k === night ? 'tn' : '', k === cur ? 'sel' : '', list.length && list.length >= hi ? 'hot' : ''].filter(Boolean).join(' ');
    const nMain = list.filter(it => it.mn).length;
    const label = `${new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', timeZone:'UTC'})}, ${list.length} events${nMain ? ', ' + nMain + ' main' : ''}`;
    cells.push(`<button type="button" class="${cls}" data-calday="${k}" aria-label="${esc(label)}">
      ${art ? `<span class="cd-a" style="--c:${art.bg || '#16151c'}" aria-hidden="true"><img src="${esc(art.im)}" alt="" loading="lazy" decoding="async"></span>` : ''}
      <span class="cn">${dd}</span><span class="cc">${list.length ? topVibe(list) + list.length : ''}</span>
      <span class="dots">${areas.map(a => `<i class="${a}"></i>`).join('')}</span>
      ${list.some(it => it.p) ? '<i class="st">★</i>' : ''}${list.some(it => it.mn) ? '<i class="mk">◆</i>' : ''}${mineL.length ? '<i class="gg"></i>' : ''}</button>`);
  }
  while (cells.length % 7) cells.push('<span class="cd blank"></span>');     // whole weeks: a short last row left the grid's gap colour showing as a block
  const mi = months.indexOf(ym);
  const name = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', {month:'long', timeZone:'UTC'});
  const from = night > `${ym}-00` ? night : `${ym}-01`;
  // one or two per night so the list covers the whole month: hand picks first, then the auto ones
  const perDay = {}, best = [];
  const inCity = it => F.area === 'all' || it.a === F.area;
  ITEMS.filter(it => it.d.startsWith(ym) && it.d >= from && it.p && !it.pp && inCity(it))
    .sort((a, b) => a.d.localeCompare(b.d) || ((a.pa ? 1 : 0) - (b.pa ? 1 : 0)) || ((a.s ?? 9999) - (b.s ?? 9999)))
    .forEach(it => {
      const cap = (D.meta.deep_end && it.d <= D.meta.deep_end) ? 2 : 1;
      if ((perDay[it.d] || 0) < cap) { perDay[it.d] = (perDay[it.d] || 0) + 1; best.push(it); }
    });
  const short = k => new Date(Date.UTC(+k.slice(0,4), +k.slice(5,7) - 1, +k.slice(8,10))).toLocaleDateString('en-US', {weekday:'short', day:'numeric', timeZone:'UTC'});
  if (PAGE !== 'month') return;
  // the big rooms this month, soonest first. Eight is a list; eighty is a wall of text, so the rest waits behind one tap.
  const A = absNow();
  const mains = ITEMS.filter(it => it.mn && it.d.startsWith(ym) && it.d >= from && !it.pp && inCity(it))
    .sort((a, b) => a.d.localeCompare(b.d) || ((a.s ?? 9999) - (b.s ?? 9999)));
  const shown = calAll ? mains : bigFirst(mains, 8);
  const cities = AREAS.filter(([k]) => k === 'all' || ITEMS.some(it => it.d.startsWith(ym) && it.a === k));
  order = shown.map(it => it.id).concat(best.map(it => it.id).filter(id => !shown.some(it => it.id === id)));
  const nMine = savedIds().filter(id => BY[id].d >= night).length;
  /* THE CALENDAR JUMP (10/14, his "update the UI and UX" on Calendar): tonight and the next four Fridays and Saturdays as chips
     with their counts, one tap opens that night, so the big nights are reachable without hunting the grid */
  const jumps = []; for (let i = 0; i < 16 && jumps.length < 5; i++) { const k = isoOf(dayNum(night) + i), dw = new Date(dayNum(k) * 86400000).getUTCDay(); if ((i === 0 || dw === 5 || dw === 6) && inData.has(k)) jumps.push(k); }
  const jump = jumps.length > 1 ? `<div class="cal-jump" role="group" aria-label="Jump to a night">${jumps.map(k => { const dt = new Date(dayNum(k) * 86400000), n = ITEMS.filter(it => it.d === k && !it.pp).length, g = ITEMS.filter(it => it.d === k && (going[it.id] || it.mine)).length;
    return `<button type="button" class="cj${k === night ? ' tn' : ''}${g ? ' has' : ''}" data-calday="${k}"><i>${k === night ? 'Tonight' : esc(dt.toLocaleDateString('en-US', {weekday:'short', timeZone:'UTC'}))}</i><b>${dt.getUTCDate()}</b><span>${n}${g ? ' · ' + g + ' yours' : ''}</span></button>`; }).join('')}</div>` : '';
  const mode = `<div class="seg calmode" role="group" aria-label="What the calendar shows"><button type="button" data-calmode="all" aria-pressed="${!calMine}">Everything</button><button type="button" data-calmode="mine" aria-pressed="${calMine}">Mine${nMine ? ` <small>${nMine}</small>` : ''}</button></div>`;
  let mineB = '';
  if (calMine) {
    const mm = ITEMS.filter(it => it.d.startsWith(ym) && it.d >= from && (going[it.id] || it.mine) && status(it, A).k !== 'done')
      .sort((a, b) => a.d.localeCompare(b.d) || ((a.s ?? 9999) - (b.s ?? 9999)));
    order = mm.map(it => it.id);
    const g = {}; mm.forEach(it => (g[it.d] = g[it.d] || []).push(it));
    mineB = `<div class="cal-mine"><div class="lbl"><span><b>Your ${esc(name)}</b> · ${mm.length}</span><button type="button" class="lnk" data-addmine="${from}">+ Add your own</button></div>
      ${mm.length ? Object.keys(g).map(k => `<section class="grp"><h3>${esc(dayLabel(k))} <i>${g[k].length}</i></h3>${g[k].map(it => rowCard(it, A)).join('')}</section>`).join('')
        : '<div class="empty">Nothing saved this month yet. Tap + on any flyer, or add your own.</div>'}
      ${HOST === 'site' && mm.length > 1 ? `<button type="button" class="btn cal-all" data-icsmonth="${ym}">${ICON.cal}Add all ${mm.length} to my phone's calendar</button>` : ''}</div>`;
  }
  // the Calendar's search box (10/13) sits above the month; while it has words the results stand in for the month
  const qOn = qWords();
  $('#day').innerHTML = calSearchBar() + `<div id="calres" class="calres"${qOn ? '' : ' hidden'}>${qOn ? searchHTML(A, true) : ''}</div><div id="calmain"${qOn ? ' hidden' : ''}>` + `<div class="cal${calMine ? ' mine' : ''}">
    <div class="cal-a">
      ${jump}
      ${mode}
      <div class="cal-h">
        <button type="button" data-calmonth="${months[mi - 1] || ''}" aria-label="Previous month" ${mi > 0 ? '' : 'disabled'}>${ICON.left}</button>
        <h2 id="cal-t">${esc(name)}</h2>
        <button type="button" data-calmonth="${months[mi + 1] || ''}" aria-label="Next month" ${mi < months.length - 1 ? '' : 'disabled'}>${ICON.right}</button>
      </div>
      <div class="cal-wd" aria-hidden="true">${['S','M','T','W','T','F','S'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cal-grid">${cells.join('')}</div>
      ${calMine ? `<div class="cal-legend"><span><i class="g"></i>you're going</span><span><b>✎</b> your own</span><span>tap a day to open it</span></div>`
        : `<div class="cal-legend"><span><i class="SA"></i>SA</span><span><i class="SMTX"></i>SMTX</span><span><i class="ATX"></i>ATX</span><span><b>★</b> best bet</span><span><b class="mk">◆</b> main event</span><span><i class="g"></i>you're going</span></div>`}
      <p class="cal-hint"><b>Hold</b> a day to peek at its flyers</p>
    </div>
    <div class="cal-b">${calMine ? mineB : `
      ${cities.length > 2 ? `<div class="seg city cal-city" role="group" aria-label="City">${cities.map(([k, l]) => `<button type="button" data-area="${k}" aria-pressed="${F.area === k}"><span>${l}</span></button>`).join('')}</div>` : ''}
      ${mains.length ? `<div class="cal-main"><h3>Main events <i>${mains.length}</i></h3>${shown.map(it => mainRow(it, A)).join('')}
        ${mains.length > shown.length || calAll ? `<button type="button" class="more" data-calall>${calAll ? 'Show fewer' : 'Show all ' + mains.length + ' main events'}</button>` : ''}</div>` : ''}
      ${best.length ? `<div class="cal-best"><h3>Best bets this month <i>${best.length}</i></h3>${best.map(it =>
        `<button type="button" class="cbest" data-open="${it.id}"><span class="dt">${esc(short(it.d))}</span><span class="nm">${vibeEm(it) ? `<i class="cb-e" aria-hidden="true">${vibeEm(it)}</i>` : ''}${esc(it.n)}</span>${cityChip(it)}</button>`).join('')}</div>` : ''}
      ${!mains.length && !best.length ? '<div class="empty">Nothing on the calendar for this month yet.</div>' : ''}`}
    </div>
  </div></div>`;
  if (qOn) settleImages($('#calres'));
}

/* ---------- the flyer calendar (10/7): each night wears its top flyer; hold a day to peek ----------
   Top = the one you are going to, then a hand pick, an auto pick, a main event, then the earliest with a flyer.
   With a city picked, that city's flyers come first. Data Saver phones keep the plain tiles. */
const SAVE_DATA = (() => { try { return !!(navigator.connection && navigator.connection.saveData); } catch(e){ return false; } })();
const flyerRank = it => (F.area !== 'all' && it.a !== F.area ? 10 : 0) + (going[it.id] ? 0 : it.p && !it.pa ? 1 : it.p ? 2 : it.mn ? 3 : 4);
const dayFlyers = list => list.filter(it => it.im && !it.pp).sort((a, b) => flyerRank(a) - flyerRank(b) || ((a.s ?? 9999) - (b.s ?? 9999)));
const calArt = list => SAVE_DATA ? null : (dayFlyers(list)[0] || null);
let PEEK = null;
function openPeek(k){
  const list = ITEMS.filter(it => it.d === k);
  if (!list.length) return;
  // a peek stays a peek: up to twelve flyers and a door to the rest; a night with no flyers at all lists its first eight by name
  const fl = dayFlyers(list).slice(0, 12);
  const restShown = fl.length ? [] : list.slice().sort((a, b) => ((a.pp ? 1 : 0) - (b.pp ? 1 : 0)) || ((a.s ?? 9999) - (b.s ?? 9999))).slice(0, 8);
  const more = list.length - fl.length;
  const nMain = list.filter(it => it.mn).length, nBest = list.filter(it => it.p).length;
  const d = dayOf(k), when = it => [it.s != null ? hm(it.s) : '', cityChip(it)].filter(Boolean).join(' ');
  // the whole day under the flyers, one line each, with its own filter (10/13: "All 118 on Sat"; the peek used to stop at twelve)
  if (PKL.k !== k) { PKL.k = k; PKL.q = ''; PKL.coop = false; }
  const flIds = fl.concat(restShown).map(it => it.id), R = pkRows(k), nCoop = list.filter(it => hix(it).diy).length;
  PEEK = {k, fl: flIds, ids: flIds.concat(R.ids.filter(id => !flIds.includes(id)))};
  order = PEEK.ids.slice();
  $('#pk-scroll').innerHTML = `<div class="pk">
    <div class="pk-h"><h2 id="pk-t">${esc(dayLabel(k))}</h2><small>${list.length} event${list.length === 1 ? '' : 's'}${nMain ? ' · ' + nMain + ' main' : ''}${nBest ? ' · ' + nBest + ' best bet' + (nBest === 1 ? '' : 's') : ''}</small></div>
    ${fl.length ? `<div class="pk-strip">${fl.map((it, i) => `<div class="pk-f" style="--i:${i};--c:${it.bg || '#16151c'}">
        <button type="button" class="pk-art" data-open="${it.id}" aria-label="${esc(it.n)}"><img src="${esc(it.im)}" alt="" loading="${i < 4 ? 'eager' : 'lazy'}" decoding="async">${it.p ? '<i class="pk-st" aria-hidden="true">★</i>' : ''}${it.mn ? '<i class="pk-mk" aria-hidden="true">◆</i>' : ''}</button>
        <div class="pk-m"><b>${esc(it.n)}</b><span>${when(it)}</span></div>
        ${goBtn(it)}
      </div>`).join('')}${more > 0 ? `<button type="button" class="pk-more" data-calday="${k}" style="--i:${fl.length}"><b>+${more}</b><span>more on ${esc(d ? d.short : 'this night')}</span><i aria-hidden="true">→</i></button>` : ''}</div>` : ''}
    ${list.length > restShown.length ? `<section class="pk-all" aria-label="All ${list.length} on ${esc(d ? d.short : k)}"><div class="lbl"><span><b>All ${list.length} on ${esc(d ? d.short + ' ' + d.num : k)}</b></span><em>time · name · place</em></div>
      ${nlTools('pkq', PKL.q, 'this day', 'data-pkcoop', nCoop, PKL.coop)}<div id="pk-rows">${R.html}</div></section>` : `<div class="pk-rest">${restShown.map(it => `<button type="button" class="pk-r" data-open="${it.id}"><span>${esc(it.n)}</span><small>${esc(it.pp ? 'Postponed' : it.s != null ? hm(it.s) : it.a)}</small></button>`).join('')}</div>`}
    <button type="button" class="primary pk-go" data-calday="${k}">Open ${esc(d ? d.short + ' ' + d.num : k)} · all ${list.length} →</button>
  </div>`;
  const sc = $('#pk-scroll'); if (sc) sc.scrollTop = 0;
  showSheet($('#pksheet'));
}
function pkClosed(){ PEEK = null; if (PAGE === 'month') renderCal(calMonth); }     // the going dots catch up, and the calendar's own flip order comes back
(function(){
  let tmr = 0, x0 = 0, y0 = 0, held = null, guard = 0;
  const HOLD = 380, stop = () => { if (tmr) { clearTimeout(tmr); tmr = 0; } document.querySelectorAll('.cd.press').forEach(c => c.classList.remove('press')); };
  document.addEventListener('pointerdown', e => {
    held = null;
    const c = e.target.closest && e.target.closest('.cal-grid button.cd[data-calday]');
    if (!c || (e.pointerType === 'mouse' && e.button !== 0)) return;
    stop(); x0 = e.clientX; y0 = e.clientY; c.classList.add('press');
    tmr = setTimeout(() => { tmr = 0; c.classList.remove('press'); held = c; guard = performance.now() + 10000; buzz(); openPeek(c.dataset.calday); }, HOLD);
  }, {passive:true});
  document.addEventListener('pointermove', e => { if (tmr && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); }, {passive:true});
  const lift = () => { stop(); guard = Math.min(guard, performance.now() + 450); };     // a hold's guard ends just after the finger lifts
  document.addEventListener('pointerup', lift); document.addEventListener('pointercancel', lift);
  window.addEventListener('scroll', () => { if (tmr) stop(); }, {passive:true});
  // the finger that opened the peek lifts over the scrim or the cell: that lift is not a tap
  document.addEventListener('click', e => {
    const t = e.target;
    if ((held && t.closest && t.closest('button.cd') === held) || (performance.now() < guard && !(t.closest && t.closest('#pksheet')))) { e.preventDefault(); e.stopImmediatePropagation(); }
    held = null;
  }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.cal-grid .cd')) e.preventDefault(); });
})();

function renderFilters(){
  const all = ITEMS.filter(it => it.d === cur && (AREA === 'all' || it.a === AREA));
  const vibes = VIBES.filter(([k]) => all.some(it => (it.vb || []).includes(k)));
  $('#fs-scroll').innerHTML = `<div class="fs-body">
    <h2 id="fs-t">Filter</h2>
    <div class="vibes">${vibes.map(([k, e, l]) => `<button type="button" class="vibe" data-vibe="${k}" aria-pressed="${F.vibes.includes(k)}"><span aria-hidden="true">${e}</span>${esc(l)}<small>${all.filter(it => (it.vb || []).includes(k)).length}</small></button>`).join('')}</div>
    <div><label class="sw"><span>Main events only</span><input type="checkbox" id="f-main" ${F.main ? 'checked' : ''}></label>
    <label class="sw"><span>Free only</span><input type="checkbox" id="f-free" ${F.free ? 'checked' : ''}></label>
    <label class="sw"><span>Show ones that already happened</span><input type="checkbox" id="f-ended" ${F.ended ? 'checked' : ''}></label></div>
    <div class="fs-acts"><button type="button" class="btn" data-reset>Clear</button><button type="button" class="primary" data-close>Show ${ITEMS.filter(it => it.d === cur && passes(it)).length} events</button></div>
  </div>`;
}
/* MY NIGHT IS A PLAN (10/4). One box per night they saved something for: the stops in time order, the drive between
   them, a warning when two do not fit, when to leave from where they start, a short list of what to sort before the
   door, and three buttons (remind me, send it, directions). Tonight is first and framed; later nights say how far off. */
function checkItems(stops){
  const out = [], paid = stops.filter(it => it.cost && !isFree(it));
  if (stops.some(it => it.mn) || paid.some(it => /ticket|presale|pre-sale|adv|online/i.test(it.cost))) out.push(['tix', 'Tickets']);
  out.push(['id', 'ID']);
  if (paid.some(it => /door|cover|cash|\$/i.test(it.cost))) out.push(['cash', 'Door money']);
  if (stops.some(it => it.a !== HOME) || stops.some(it => it.s != null && it.s >= 22 * 60)) out.push(['ride', 'Ride home']);
  return out;
}
function checklist(k, stops){
  const items = checkItems(stops), c = CHECK[k] || {};
  return `<div class="pl-check" role="group" aria-label="Before you go"><span class="pl-ck-h">Before you go · ${items.filter(([key]) => c[key]).length}/${items.length}</span>${items.map(([key, l]) =>
    `<button type="button" class="ck" data-ck="${k}|${key}" aria-pressed="${!!c[key]}">${esc(l)}</button>`).join('')}</div>`;
}
const liveStops = (k, A) => myStops(k).filter(it => { const x = status(it, A).k; return x !== 'done'; });
/* THE NIGHT CARD (10/14, his ask: "I want it to be more visual ... what's my night looking like ... you get a nice vibe off it").
   One poster per saved night: the first flyer as the bed, the night's vibes as the title, the stops as a hand of flyers, the
   numbers that matter (stops, cities, first stop, home by), Leave by. Tapping a flyer opens it. */
function nightVibes(stops){ const c = {}; stops.forEach(it => (it.vb || []).forEach(k => { if (VB[k]) c[k] = (c[k] || 0) + 1; })); return Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 3); }
function nightCard(k, A, first){
  const stops = myStops(k); if (!stops.length) return '';
  const d = dayOf(k), live = liveStops(k, A), next = live.find(it => status(it, A).k !== 'pp') || live[0];
  const bed = (next && next.im ? next : stops.find(it => it.im)) || null;
  const vb = nightVibes(stops);
  const title = vb.length ? vb.map(x => VB[x].l.replace(/ \+.*$/, '')).join(' · ') : (stops.length === 1 ? 'One stop' : stops.length + ' stops');
  const firstS = stops.find(it => it.s != null), last = stops.slice().reverse().find(it => it.s != null);
  const endM = last ? (last.e != null ? last.e : last.s + 150) + (driveMin(last.a, HOME) || 0) : null;
  const cities = [...new Set(stops.map(it => it.a === 'ROAD' ? (it.c || 'the road') : it.a))];
  const stats = [stops.length + (stops.length === 1 ? ' stop' : ' stops'), cities.length > 1 ? cities.length + ' cities' : cities[0] || '',
    firstS ? 'first ' + hm(firstS.s) : 'time on the flyer', legsWord(stops), endM != null && last.s != null ? 'home around ' + hm(endM) : ''].filter(Boolean).join(' · ');
  const firstUp = live.find(it => it.s != null && status(it, A).k !== 'pp');
  const L = firstUp ? leaveInfo(firstUp) : null;
  const far = k !== night && dayNum(k) !== dayNum(night) + 1;
  const strip = stops.map((it, i) => `<button type="button" class="nc-th${it.im ? '' : ' none'}${status(it, A).k === 'done' ? ' done' : ''}" style="--c:${it.bg || '#16151c'};--i:${i}" data-open="${it.id}" aria-label="${esc(it.n)}">${it.im ? img(it, '', false) : plateEm(it)}<span class="nc-t">${it.s != null ? hm(it.s) : 'TBA'}</span></button>`).join('');
  return `<section class="nc${first ? ' first' : ''}${k === night ? ' tn' : ''}" data-night="${k}" aria-label="${esc(dayLabel(k))}: ${esc(title)}">
    ${bed ? `<img class="nc-bed" src="${esc(bed.im)}" alt="" aria-hidden="true" decoding="async">` : ''}
    <div class="nc-in">
      <span class="nc-k">${esc(k === night ? 'Tonight' + (d ? ' · ' + d.long : '') : dayLabel(k))}${far ? ' · ' + esc(inDays(k)) : ''}</span>
      <h3 class="nc-h">${vb.length ? `<span class="nc-em" aria-hidden="true">${vb.map(x => VB[x].e).join('')}</span>` : ''}${esc(title)}</h3>
      <p class="nc-s">${esc(stats)}</p>
      <div class="nc-strip">${strip}</div>
      ${live.length ? `<div class="chips">${next && ['on', 'soon'].includes(status(next, A).k) ? whenChip(next, status(next, A)) : ''}${L && (!next || status(next, A).k !== 'on') ? leaveChip(L, A) : ''}${cities.length > 1 ? `<span class="ch">${esc(cities.join(' → '))}</span>` : ''}</div>` : ''}
    </div>
  </section>`;
}
/* ROUTE IN MAPS (10/28, the map plan step 2): two or more stops still ahead on a night make one link that sends the whole night to
   Maps in time order, from wherever the phone is (no starting point is sent). iPhone and iPad: Apple Maps (unified Maps URLs, iOS
   18.4+, a repeated waypoint per stop; an older iPhone, or one whose version does not read, gets Google). Everything else: Google
   Maps (3 waypoints at most in a phone browser, so 4 stops). Two stops in a row at one place are one Maps stop. A stop with no map
   link (a private place, your own row with no place) or past the cap stays out and is named under the buttons. */
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const APPLE_ROUTE = IS_IOS && (m => !!m && (+m[1] > 18 || (+m[1] === 18 && +m[2] >= 4)))(navigator.userAgent.match(/ OS (\d+)_(\d+)/) || navigator.userAgent.match(/Version\/(\d+)\.(\d+)/));
const mapsQ = it => { if (!it || !it.maps || it.pv) return ''; try { return new URL(it.maps).searchParams.get('query') || ''; } catch(e){ return ''; } };
function routeLink(stops, A){
  const ahead = stops.filter(it => { const x = status(it, A).k; return x !== 'done' && x !== 'pp' && !it.cx; });
  const go = ahead.filter(it => mapsQ(it));
  if (go.length < 2) return null;
  const cap = APPLE_ROUTE ? 10 : 4, pts = [], use = [];
  for (const it of go) { const q = mapsQ(it).replace(/\|/g, ' '); if (q !== pts[pts.length - 1]) { if (pts.length === cap) break; pts.push(q); } use.push(it); }
  if (pts.length < 2) return null;
  const dest = pts[pts.length - 1], way = pts.slice(0, -1);
  const href = APPLE_ROUTE
    ? 'https://maps.apple.com/directions?destination=' + encodeURIComponent(dest) + way.map(w => '&waypoint=' + encodeURIComponent(w)).join('') + '&mode=driving'
    : 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(dest) + '&waypoints=' + way.map(encodeURIComponent).join('%7C') + '&travelmode=driving';
  return {href, out: ahead.filter(it => !use.includes(it))};
}
function nightPlan(k, A, first){
  const stops = myStops(k), d = dayOf(k), up = k >= night && liveStops(k, A).length > 0;
  const li = []; let prev = null;
  stops.forEach(it => {
    const st = status(it, A);
    if (prev) {
      const L = legOf(prev, it);           // HONEST LEGS (10/29): every pair, inside a city too
      if (L) li.push(`<li class="drive-li"><div class="drive${L.walk ? ' walk' : ''}">↳ ${esc(legTxt(L))}</div></li>`);
      else if (prev.a !== it.a) li.push(`<li class="drive-li"><div class="drive">↳ ${esc(DRIVE[pairKey(prev.a, it.a)] || 'drive')}</div></li>`);
      if (up && prev.s != null && it.s != null) {
        const gap = it.s - prev.s, prevEnd = prev.e != null ? prev.e : prev.s + 120;
        if (gap <= 0) li.push('<li class="drive-li"><div class="drive warn">These two start at the same time. Pick one, or split the night.</div></li>');
        else if (L && gap < L.m + (L.walk ? 15 : 30)) li.push(`<li class="drive-li"><div class="drive warn">Tight: ${esc(legTight(L))} apart and only ${esc(driveTxt(gap))} between them.</div></li>`);
        else if (gap < 60 && it.s < prevEnd) li.push('<li class="drive-li"><div class="drive warn">These two overlap. Pick one, or split the night.</div></li>');
      }
    }
    const sub = (st.k === 'on' || st.k === 'soon' || st.k === 'done' || st.k === 'pp') ? st.t : (it.cost || '');
    li.push(`<li><button type="button" class="stop ${st.k}" data-open="${it.id}">
      <span class="t">${it.s != null ? hm(it.s) : 'TBA'}</span><span class="st-th${it.im ? '' : ' none'}" style="--c:${it.bg || '#16151c'}">${it.im ? img(it, '', false) : plateEm(it)}<span class="dot"></span></span>
      <span class="w">${esc(it.n)}<small>${esc([String(it.vs || '').replace(/\s*\([^)]*\)/g, '').trim(), distName(it), it.a === 'ROAD' ? it.c : it.a, sub].filter(Boolean).join(' · '))}</small></span><span class="go-ar" aria-hidden="true">›</span></button></li>`);
    prev = it;
  });
  const firstUp = stops.find(it => { const x = status(it, A).k; return it.s != null && x !== 'done' && x !== 'pp'; });
  const L = up ? leaveInfo(firstUp) : null;
  const far = k !== night && dayNum(k) !== dayNum(night) + 1;
  const head = `<div class="pl-h"><h3>${esc(dayLabel(k))}</h3><span>${esc(!up ? 'done' : far ? inDays(k) : (d ? d.long : k))}</span></div>`;
  const leave = !up ? '' : L ? `<p class="pl-leave">${leaveChip(L, A)}<span>${esc(driveTxt(L.dm))} from ${esc(homeName())} plus 15 to park. First stop ${hm(firstUp.s)}.</span></p>`
    : !firstUp && stops.some(it => it.s == null) ? '<p class="pl-leave"><span>No time on the flyer yet. Check the post before you drive.</span></p>' : '';
  const dirTo = [firstUp, ...stops].find(it => it && it.maps && !it.pv && !['done', 'pp'].includes(status(it, A).k)) || firstUp || stops[0];
  const rt = up ? routeLink(stops, A) : null;
  const acts = !up ? '' : `<div class="pl-acts">
      ${HOST === 'site' ? `<button type="button" class="btn" data-icsnight="${k}">${ICON.cal}Remind me</button>` : ''}
      <button type="button" class="btn" data-sharenight="${k}">Send the plan</button>
      ${(m => m ? `<button type="button" class="btn" data-mapto="${esc(m.a)}||${k}">See it on the map</button>` : '')(stops.find(it => legKey(it) && MAPD && MAPD.cities[it.a]))}
      ${rt ? `<a class="btn" href="${esc(rt.href)}" target="_blank" rel="noopener">Route in Maps</a>`
        : dirTo && dirTo.maps ? `<a class="btn" href="${esc(dirTo.maps)}" target="_blank" rel="noopener">Directions</a>` : ''}
    </div>${rt && rt.out.length ? `<p class="pl-out">Not in the route: ${esc(rt.out.map(it => it.n + (it.pv ? (it.wh ? ' (address not out yet)' : ' (address on the flyer)') : '')).join(', '))}.</p>` : ''}`;
  return `<section class="plan${first ? ' first' : ''}${up ? '' : ' past'}" data-night="${k}">${head}${leave}<ol class="route">${li.join('')}</ol>${up ? checklist(k, stops) : ''}${acts}</section>`;
}
function weekStrip(){
  const cells = [], A0 = absNow();
  for (let i = 0; i < 14; i++) {
    const k = isoOf(dayNum(night) + i), n = liveStops(k, A0).length, dt = new Date(dayNum(k) * 86400000);
    const dw = dt.toLocaleDateString('en-US', {weekday:'short', timeZone:'UTC'});
    cells.push(`<button type="button" class="wk${n ? ' has' : ''}${i === 0 ? ' tn' : ''}" data-wk="${k}" aria-label="${esc(dw)} ${dt.getUTCDate()}, ${n ? n + ' saved' : 'nothing saved'}"><i>${esc(dw.slice(0, 2))}</i><b>${dt.getUTCDate()}</b><span>${n || ''}</span></button>`);
  }
  return `<div class="wkstrip" aria-label="Your next two weeks">${cells.join('')}</div>`;
}
function sharePlan(k){
  const stops = myStops(k); if (!stops.length) return;
  const d = dayOf(k);
  const text = `${k === night ? 'Tonight' : (d ? d.long : k)}:\n` + stops.map(it => `${it.s != null ? hm(it.s) : 'TBA'}  ${it.n} @ ${it.vs}${it.cost ? ' (' + it.cost + ')' : ''}`).join('\n');
  const pub = stops.find(it => !it.mine);       // your own plans have no page in the Crypt to link to
  const url = (D.meta.public_url || location.href.split('#')[0]) + (pub ? '#e-' + pub.id : '');
  buzz();
  if (navigator.share) { navigator.share({text, url}).catch(() => {}); return; }
  try { navigator.clipboard.writeText(text + '\n' + url).then(() => toast('Plan copied. Paste it to whoever is coming.'), () => toast('Could not copy that.')); } catch(err){ toast('Could not copy that.'); }
}
let showPast = false;
function renderMine(){
  const A = absNow();
  if (PAGE !== 'mine') return;
  const ids = savedIds().sort((a, b) => (BY[a].d.localeCompare(BY[b].d)) || ((BY[a].s ?? 9999) - (BY[b].s ?? 9999)));
  const nights = [...new Set(ids.map(id => BY[id].d))];
  const up = nights.filter(k => k >= night && liveStops(k, A).length), past = nights.filter(k => !up.includes(k)).reverse();
  const upIds = ids.filter(id => up.includes(BY[id].d));
  order = upIds.slice();
  let h = `<div class="dayhead"><h2 id="mn-t">Your path</h2><span>${upIds.length} coming up</span></div><div class="mn-body">`;
  h += `<div class="home" role="group" aria-label="Where you leave from"><span>Leaving from</span><div class="seg">${HOMES.map(([a, l]) => `<button type="button" data-home="${a}" aria-pressed="${HOME === a}" aria-label="${esc(l)}">${a}</button>`).join('')}</div></div>`;
  if (!up.length) {
    const starts = ITEMS.filter(it => it.d === night && it.p && !it.pp && !going[it.id] && status(it, A).k !== 'done').sort(byStart(A)).slice(0, 4);
    h += `<section class="plan first empty-plan"><img class="mn-ico" src="../assets/cathedral/w/mine.webp" alt="" width="192" height="192" decoding="async"><div class="pl-h"><h3>Your night, empty</h3></div>
      <p class="pl-then">Tap <b>+</b> on any flyer and it lands here in time order, with when to leave and a reminder if you want one. Not in the Coven? Add your own.</p>
      <div class="pl-acts"><button type="button" class="primary" data-pickme>Pick one for me</button><button type="button" class="btn" data-page="tonight">See tonight</button><button type="button" class="btn" data-addmine="">+ Add your own</button></div></section>`;
    if (starts.length) { h += `<div class="lbl"><span><b>Start with one of these</b> · tonight</span><em>tap +</em></div><div class="rail">${starts.map(it => betCard(it, A)).join('')}</div>`; order = starts.map(it => it.id); }
  } else {
    h += weekStrip() + up.map((k, i) => nightCard(k, A, i === 0) + nightPlan(k, A, i === 0)).join('') + `<button type="button" class="more addmine" data-addmine="">Going somewhere that is not in the Coven? <b>Add your own</b></button>`;
    const live = upIds.filter(id => status(BY[id], A).k !== 'done');
    if (live.length > 1 && up.length > 1 && HOST === 'site') h += `<button type="button" class="btn cal-all" data-icsall>${ICON.cal}Add all ${live.length} to my calendar</button>`;
  }
  if (past.length) h += showPast ? past.map(k => nightPlan(k, A, false)).join('') : `<button type="button" class="more" id="showpast">Show ${past.length} ${past.length === 1 ? 'night' : 'nights'} that already happened</button>`;
  if (SOC.on) h += `<div class="mn-set">${SPACE.mine ? '<button type="button" class="btn mn-sp" data-page="people">My page →</button>' : ''}<a class="btn mn-sp" href="${esc(siteUrl('my/#account'))}">Your account →</a><label class="sw"><span>${SPACE.mine ? 'Show me in the Coven<small>your space and your name on going lists</small>' : 'Show me in the Coven<small>your page and your name on going lists</small>'}</span><input type="checkbox" id="m-show" ${SOC.me && SOC.me.show_name ? 'checked' : ''}></label></div>`;
  h += `</div>`;
  $('#day').innerHTML = h; settleImages($('#day'));
  hintMaybe();
}
/* the rail (wide screens): the plan and what is coming stay in view while the middle column changes */
const WIDE = matchMedia('(min-width:1080px)');
function renderSide(){
  const el = $('#side'); if (!el) return;
  if (!WIDE.matches) { if (el.firstChild) el.innerHTML = ''; return; }
  const A = absNow();
  const nights = [...new Set(savedIds().filter(id => BY[id].d >= night).map(id => BY[id].d))].sort().filter(k => liveStops(k, A).length);
  let h = '';
  if (PAGE !== 'mine') h += `<div class="side-h"><b>Your path</b>${nights.length ? '<button type="button" class="lnk" data-page="mine">Open →</button>' : ''}</div>` + (nights.length
    ? nights.slice(0, 2).map((k, i) => nightPlan(k, A, i === 0)).join('') + (nights.length > 2 ? `<button type="button" class="more" data-page="mine">${nights.length - 2} more ${nights.length - 2 === 1 ? 'night' : 'nights'} planned</button>` : '')
    : '<section class="plan first empty-plan"><p class="pl-then">Tap + on a flyer and your night builds here: time order, the drive, when to leave.</p><div class="pl-acts"><button type="button" class="primary" data-pickme>Pick one for me</button></div></section>');
  if (PAGE !== 'month') h += comingUp(night, 6);
  el.innerHTML = h;
}
WIDE.addEventListener('change', () => renderSide());
/* THE HOME SCREEN CARD USED TO SIT UNDER EVERY PAGE UNTIL SOMEBODY CLOSED IT, ON COMPUTERS TOO (10/4: "it's not spamming").
   Now: phones only, on My night only, only once something is saved (the page has earned it), once per visit, and after the
   third visit that shows it, it stops asking for good. Closing it still ends it at once. */
let hintCounted = false;
function hintMaybe(){
  if (HOST !== 'site' || PAGE !== 'mine') return;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  if (standalone || !phone || load('wall-hint-x', 0)) return;
  if (!savedIds().some(id => BY[id].d >= night)) return;
  const seen = load('wall-hint-n', 0);
  if (!hintCounted) { if (seen >= 3) return; save('wall-hint-n', seen + 1); hintCounted = true; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const hint = document.createElement('div'); hint.className = 'hint'; hint.id = 'hint';
  hint.innerHTML = `<div><b>Keep your plan one tap away</b><span>${ios ? 'Tap Share, then Add to Home Screen.' : 'Add the Coven to your home screen.'} It opens with no signal.</span></div>
    <button type="button" class="primary" id="install" hidden>Install</button><button type="button" class="hx" id="hint-x" aria-label="Dismiss">✕</button>`;
  const box = $('.mn-body'); if (box) box.appendChild(hint);
  if (window.__wallPrompt) $('#install').hidden = false;
}
function renderDock(){ renderTabs(); }

/* ---------- drag to close, swipe to flip ---------- */
function dragClose(sheet){
  let y0 = null, x0 = 0, t0 = 0, dy = 0, mode = null, sc = null;
  sheet.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('[data-nodrag]')) return;
    sc = sheet.querySelector('.scroll');
    const onGrab = !!e.target.closest('[data-grab]'), onArt = !!e.target.closest('.sh-art');
    if (!onGrab && !onArt && sc && sc.scrollTop > 0) return;
    y0 = e.clientY; x0 = e.clientX; t0 = performance.now(); dy = 0; mode = null;
  }, {passive:true});
  sheet.addEventListener('pointermove', e => {
    if (y0 == null) return;
    const ddx = e.clientX - x0, ddy = e.clientY - y0;
    if (!mode) {
      if (Math.abs(ddx) < 8 && Math.abs(ddy) < 8) return;
      mode = Math.abs(ddx) > Math.abs(ddy) * 1.3 && e.target.closest('.sh-art') ? 'x' : (ddy > 0 ? 'y' : 'none');
      if (mode === 'y' && sc && sc.scrollTop > 0 && !e.target.closest('[data-grab]')) mode = 'none';
      if (mode === 'y') sheet.classList.add('drag');
    }
    if (mode === 'y') { dy = Math.max(0, ddy); sheet.style.transform = `translateY(${dy}px)`; }
    if (mode === 'x') { const m = sheet.querySelector('.sh-art .main'); if (m) { m.style.transition = 'none'; m.style.transform = `translateX(${ddx * .6}px)`; } }
  }, {passive:true});
  const end = e => {
    if (y0 == null) return;
    const dt = Math.max(1, performance.now() - t0);
    if (mode === 'y') {
      sheet.classList.remove('drag');
      if (dy > 110 || dy / dt > .55) hideSheet(sheet); else sheet.style.transform = '';
    } else if (mode === 'x') {
      const ddx = (e.clientX || x0) - x0;
      const m = sheet.querySelector('.sh-art .main');
      if (Math.abs(ddx) > 56) flip(ddx < 0 ? 1 : -1);
      else if (m) { m.style.transition = ''; m.style.transform = ''; }
    }
    y0 = null; mode = null;
  };
  sheet.addEventListener('pointerup', end); sheet.addEventListener('pointercancel', end);
}

/* ---------- events ---------- */
function toggleGo(id, btn){
  const on = !going[id];
  if (on) going[id] = 1; else delete going[id];
  if (HOST === 'private') { const u = load('fw-ungoing', {}); if (on) delete u[id]; else u[id] = 1; save('fw-ungoing', u); }
  save(GKEY, going); buzz();
  // remember a mark taken off until the database has heard about it (also when this phone is offline or the member check has not landed)
  if (HOST === 'site') { const off = load(OKEY, {}); if (on) delete off[id]; else off[id] = 1; Object.keys(off).forEach(k => { if (!BY[k]) delete off[k]; }); save(OKEY, off); }
  document.querySelectorAll(`[data-go="${id}"]`).forEach(b => {
    b.setAttribute('aria-pressed', String(on));
    if (b.classList.contains('big')) b.innerHTML = on ? ICON.check + "You're going" : ICON.plus + "I'm going";
    else { b.innerHTML = on ? ICON.check : ICON.plus; b.setAttribute('aria-label', (on ? 'Going. Tap to undo' : 'Mark as going') + ': ' + (BY[id] ? BY[id].n : '')); }
    b.classList.remove('pop'); void b.offsetWidth; if (on) b.classList.add('pop');
  });
  renderDock();
  if (PAGE === 'mine') renderMine();
  if (PAGE === 'month') renderCal(calMonth);
  if (PAGE === 'all' && F.view === 'map' && MAPD && BY[id] && BY[id].d === cur && $('#mapv')) {
    // THE MAP: his night's gold circles, the loud line and the Your night list follow the mark at once; the row he came from stays put
    const a = document.querySelector(`#mapv [data-open="${id}"]`), y0 = a ? a.getBoundingClientRect().top : null;
    mvRepaint();
    const b = y0 != null && document.querySelector(`#mapv [data-open="${id}"]`);
    if (b) window.scrollBy(0, b.getBoundingClientRect().top - y0);
  }
  const slot = $('#planslot');
  if (slot && PAGE === 'tonight' && BY[id] && BY[id].d === cur) {
    // only the plan box is redrawn: the swipe rail keeps its place and the button they tapped is still the same button.
    // The box above just grew or shrank, so put that button back under the thumb instead of letting the page jump.
    const inPage = btn && btn.isConnected && !btn.closest('.sheet') && !btn.closest('#side');
    const y0 = inPage ? btn.getBoundingClientRect().top : null;
    slot.innerHTML = planCard(cur, absNow());
    if (y0 != null) window.scrollBy(0, btn.getBoundingClientRect().top - y0);
  }
  renderSide();
  const far = on && BY[id] && BY[id].d > goFar();
  if (far) toast('Saved for ' + dayLabel(BY[id].d) + ' on this phone. Going counts open 120 days out.', 3600);
  else if (on) toast(BY[id] && BY[id].d > night ? 'Saved for ' + dayLabel(BY[id].d) : 'Added to Your path');
  if (SOC.on && BY[id] && !far) {
    const c = db(), t = SOC.tally[id] = SOC.tally[id] || blankTally(id);
    t.going = Math.max(0, (t.going || 0) + (on ? 1 : -1)); paintChips(id);
    (on ? c.from('wall_going').upsert({event_id: id, day: BY[id].d}, {onConflict: 'user_id,event_id', ignoreDuplicates: true})
        : c.from('wall_going').delete().eq('event_id', id))
      .then(r => {
        if (r.error) { toast('Saved on this phone. The going count did not update.'); return; }
        const sy = new Set(load(SKEY, [])); if (on) sy.add(id); else sy.delete(id); save(SKEY, [...sy]);
        if (!on) { const o = load(OKEY, {}); delete o[id]; save(OKEY, o); }
        setTimeout(() => refreshTally([id]), 700);
      });
  }
}
document.addEventListener('click', e => {
  const t = e.target.closest('button, a'); if (!t) {
    if (e.target.id === 'scrim') hideSheet();
    return;
  }
  const ds = t.dataset;
  if (spaceClick(t, ds)) { e.preventDefault(); return; }
  if (dmClick(t, ds)) { e.preventDefault(); return; }
  if (frClick(t, ds)) { e.preventDefault(); return; }
  if (mvClick(t, ds)) { e.preventDefault(); return; }
  if (ds.addmine != null) { e.preventDefault(); if (openSheet && openSheet !== $('#mnsheet')) hideSheet(openSheet, true); mineForm(null, ds.addmine || cur); return; }
  if (ds.mine) { e.preventDefault(); mineForm(ds.mine); return; }
  if (ds.mfa) { e.preventDefault(); document.querySelectorAll('#mf-form [data-mfa]').forEach(b => b.setAttribute('aria-pressed', String(b === t))); return; }
  if (ds.mfdel != null) { e.preventDefault(); mineDelete(t); return; }
  if (ds.calmode) { calMine = ds.calmode === 'mine'; save('wall-cal-mine', calMine); buzz(); renderCal(calMonth); return; }
  if (ds.icsmonth) { const A = absNow(); addToCalendar(ITEMS.filter(it => it.d.startsWith(ds.icsmonth) && it.d >= night && (going[it.id] || it.mine) && status(it, A).k !== 'done')); return; }
  if (ds.qchip) { QF[ds.qchip] = !QF[ds.qchip]; t.setAttribute('aria-pressed', String(!!QF[ds.qchip])); buzz(); paintAll(); return; }
  if (ds.qclear != null) {               // the Calendar's X clears its words only: All's chips stay as they were set there
    Q = ''; QA = 'all'; QAUTO = ''; if (PAGE !== 'month') QF = {};
    const q = $('#q') || $('#calq'); if (q) { q.value = ''; q.focus({preventScroll:true}); }
    if (PAGE === 'month') calSearchPaint(); else { document.querySelectorAll('[data-qchip]').forEach(b => b.setAttribute('aria-pressed', 'false')); paintAll(); }
    return;
  }
  // find it fast (10/13): a city inside the search, Send it, the night list's chip and Show all, the peek's chip, a gone flyer's search, a newer build
  if (ds.qarea) { QA = ds.qarea; buzz(); qRepaint(); return; }
  if (ds.sendig) { e.preventDefault(); sendIg(ds.sendig, t); return; }
  if (ds.nlcoop != null) { NL.coop = !NL.coop; t.setAttribute('aria-pressed', String(NL.coop)); buzz(); nlPaint(); return; }
  if (ds.nlall != null) { NL.all = true; nlPaint(); return; }
  if (ds.pkcoop != null) { PKL.coop = !PKL.coop; t.setAttribute('aria-pressed', String(PKL.coop)); buzz(); pkPaint(); return; }
  if (ds.gosearch != null) { e.preventDefault(); openSearch(ds.gosearch); return; }
  if (ds.newbuild) { e.preventDefault(); try { sessionStorage.setItem('wall-b', ds.newbuild); } catch(err){} goBuild(ds.newbuild); return; }
  if (ds.newbx) { try { sessionStorage.setItem('wall-newb', ds.newbx); } catch(err){} const nb = $('#newb'); if (nb) nb.remove(); return; }
  if (t.id === 'srchbtn') { e.preventDefault(); openSearch(); return; }
  if (ds.go) { e.preventDefault(); toggleGo(ds.go, t); return; }
  if (ds.pickme != null) { e.preventDefault(); if (openSheet && openSheet !== $('#sheet')) hideSheet(openSheet, true); pickForMe(); return; }
  if (ds.roomsAll != null) { e.preventDefault(); F.area = 'all'; save(FKEY, F); openRooms(''); renderPage(false); return; }
  if (ds.fsf) { e.preventDefault(); FSF = ds.fsf; buzz(); renderFilm(); return; }
  if (ds.ftab) { e.preventDefault(); FTAB = ds.ftab; try { sessionStorage.setItem('wall-ftab', FTAB); } catch(e){} buzz(); renderFilm(); return; }
  if (ds.film) { e.preventDefault(); openFilm(ds.film); return; }
  if (ds.watch) { e.preventDefault(); toggleWatch(ds.watch); return; }
  if (ds.icsfilm) { e.preventDefault(); const f = FBY[ds.icsfilm]; if (f) addToCalendar([filmItem(f)]); return; }
  if (ds.rooms != null) { e.preventDefault(); openRooms(''); return; }
  if (ds.whoall != null) { e.preventDefault(); WHO_ALL = true; renderDay(false); return; }
  if (ds.room) { e.preventDefault(); openRooms(ds.room); return; }
  if (ds.open) { e.preventDefault(); PICK = null; BACK.length = 0; if (t.closest('#spsheet') && SPACE.data) BACK.push({space: SPACE.data.mine ? '' : SPACE.data.sid}); const pk = t.closest('#pksheet') && PEEK; if (pk) BACK.push({peek: pk.k}); if (t.closest('#rmsheet') && ROOMV != null) BACK.push({room: ROOMV}); if (openSheet && openSheet !== $('#sheet')) hideSheet(openSheet, true); if (pk) order = pk.ids.slice(); openItem(ds.open); return; }
  if (ds.flip) { e.preventDefault(); flip(+ds.flip); return; }
  if (ds.page) { buzz(); if (t.classList.contains('seeall')) SCROLL[ds.page] = 0; setPage(ds.page); return; }
  if (ds.cal != null && t.classList.contains('monthbtn')) { calMonth = cur.slice(0, 7); buzz(); setPage('month'); return; }
  if (ds.calmonth) { calAll = false; renderCal(ds.calmonth); return; }
  if (ds.calday) { if (openSheet) hideSheet(openSheet); if (ds.calday !== cur) { cur = ds.calday; planIx = 0; showDone = false; SCROLL.all = 0; } SCROLL.tonight = 0; setPage('tonight'); renderNights(); return; }   // the strip is drawn AFTER it is back on screen, or the picked night sits off its edge
  if (ds.day) { if (ds.day !== cur) { cur = ds.day; planIx = 0; showDone = false; SCROLL.tonight = SCROLL.all = 0; renderNights(); renderPage(true); scrollToTabs(); } return; }
  if (ds.plan != null && t.classList.contains('ptab')) { planIx = +ds.plan; renderDay(false); return; }
  if (ds.area) { F.area = ds.area; save(FKEY, F); renderPage(false); if (PAGE === 'all' && F.view === 'map') mvFollow(); return; }   // THE MAP: the new city's map comes into view
  if (ds.home) { HOME = ds.home; save('wall-home', HOME); buzz(); renderPage(false); return; }
  if (ds.ck) {
    const [k, key] = ds.ck.split('|'), c = CHECK[k] = CHECK[k] || {};
    if (c[key]) delete c[key]; else c[key] = 1;
    Object.keys(CHECK).forEach(x => { if (x < isoOf(dayNum(night) - 1) || !Object.keys(CHECK[x]).length) delete CHECK[x]; });     // old nights and empty ones do not pile up
    save('wall-check', CHECK); buzz();
    document.querySelectorAll(`[data-ck="${ds.ck}"]`).forEach(b => {
      b.setAttribute('aria-pressed', String(!!c[key]));
      const all = b.parentNode.querySelectorAll('.ck'), hd = b.parentNode.querySelector('.pl-ck-h');
      if (hd) hd.textContent = `Before you go · ${[...all].filter(x => x.getAttribute('aria-pressed') === 'true').length}/${all.length}`;
    });
    return;
  }
  if (ds.icsnight) { const A = absNow(); addToCalendar(myStops(ds.icsnight).filter(it => status(it, A).k !== 'done')); return; }
  if (ds.sharenight) { sharePlan(ds.sharenight); return; }
  if (ds.wk) {
    const k = ds.wk;
    if (myStops(k).length) { const sec = document.querySelector(`#day .plan[data-night="${k}"]`); if (sec) sec.scrollIntoView({block:'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); }
    else if (DAYKEYS.includes(k)) { cur = k; planIx = 0; showDone = false; SCROLL.tonight = 0; setPage('tonight'); renderNights(); }
    else toast('Nothing in the Coven for that night yet.');
    return;
  }
  if (t.id === 'showpast') { showPast = true; renderMine(); return; }
  if (ds.calall != null) { calAll = !calAll; renderCal(calMonth); return; }
  if (ds.showdone != null && PAGE === 'all') { showDone = true; renderDay(false); return; }
  if (ds.jump) { const el = document.querySelector(ds.jump); if (el) el.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}); return; }
  if (ds.jumpedit != null) { const b = document.querySelector('[data-spnudge]') || document.querySelector('[data-spedit]:not([hidden])'); if (b) b.click(); else { const el = $('#ppl-sp'); if (el) el.scrollIntoView({block: 'start'}); } return; }
  if (ds.unmain != null) { F.main = false; save(FKEY, F); renderDay(false); return; }
  if (ds.view) { F.view = ds.view; save(FKEY, F); renderDay(false); if (F.view === 'map') mvScrollTo(true, true); return; }
  if (t.id === 'fbtn') { renderFilters(); showSheet($('#fsheet')); return; }
  if (ds.vibe) { const i = F.vibes.indexOf(ds.vibe); if (i < 0) F.vibes.push(ds.vibe); else F.vibes.splice(i, 1); save(FKEY, F); renderFilters(); renderDay(false); if (PAGE === 'all' && F.view === 'map') MV.follow = true; return; }
  if (ds.vc) { const i = F.vibes.indexOf(ds.vc); if (i < 0) F.vibes.push(ds.vc); else F.vibes.splice(i, 1); save(FKEY, F); buzz(); renderDay(false); if (PAGE === 'all' && F.view === 'map') mvFollow(); return; }
  if (ds.vcclear != null) { F.vibes = []; save(FKEY, F); renderDay(false); if (PAGE === 'all' && F.view === 'map') mvFollow(); return; }
  if (ds.unvibe) { F.vibes = F.vibes.filter(v => v !== ds.unvibe); save(FKEY, F); renderDay(false); return; }
  if (ds.unfree != null) { F.free = false; save(FKEY, F); renderDay(false); return; }
  if (ds.reset != null) { F.vibes = []; F.free = false; F.main = false; F.area = 'all'; save(FKEY, F); if (openSheet === $('#fsheet')) renderFilters(); renderDay(false); if (PAGE === 'all' && F.view === 'map') { if (openSheet) MV.follow = true; else mvFollow(); } return; }
  if (t.id === 'showdone') { showDone = true; renderDay(false); return; }
  if (ds.copy) {
    const url = (D.meta.public_url || location.href.split('#')[0]) + '#e-' + ds.copy;
    const done = () => toast('Link copied');
    try { navigator.clipboard.writeText(url).then(done, () => toast(url)); } catch(err){ toast(url); }
    return;
  }
  // their own things, taken back (W2, his call 8): a card ask, a flyer source the desk has not looked at yet
  if (ds.unask != null) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to take it back'; return; }
    (async () => { try { await OTP.unaskCard(); } catch(err){ toast((err && err.message) || 'That did not go through.'); return; }
      if (SOC.me) SOC.me.card_ask = null; buzz(); toast('Taken back. Ask again any time.'); renderPeople(); })();
    return;
  }
  if (ds.srcback) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again'; return; }
    (async () => { let ok = false; try { ok = await OTP.withdrawSource(+ds.srcback); } catch(err){ toast((err && err.message) || 'That did not go through.'); return; }
      if (!ok) { toast('The desk already looked at that one.'); } else { buzz(); toast('Taken back.'); }
      SUG.mine = null; SUG.loading = false; loadSugMine(); })();
    return;
  }
  // the Crypt's own Log out (his call 7), for every role: the phone forgets the key and his fixes with the login
  if (ds.wallout != null) { (async () => { try { await OTP.signOut(); } catch(err){} setK(null); location.reload(); })(); return; }
  // tell the desk: open the chooser, pick why (Something else asks for a line first), or never mind
  if (ds.report) { if (!SOC.on) return; RP.open = ds.report + ':' + ds.target; RP.other = false; buzz(); rpPaint(ds.report); return; }
  if (ds.rpwhy) { if (ds.rpwhy === 'other') { RP.other = true; rpPaint(ds.kind); const n = $('#rp-note'); if (n) n.focus(); return; } rpSend(ds.kind, ds.target, ds.rpwhy, null); return; }
  if (ds.rpsend != null) { const n = $('#rp-note'); rpSend(ds.kind, ds.target, 'other', n ? n.value.trim() : ''); return; }
  if (ds.rpno != null) { const k = (RP.open || '').split(':')[0]; RP.open = null; RP.other = false; rpPaint(k); return; }
  // fix your own flyer comment in place (045 wall_comment_edit, no time limit)
  if (ds.cedit) { CED.id = +ds.cedit; CED.draft = null; CED.err = ''; paintSocialBox(shId, false); const ta = $('#ce-body'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } return; }
  if (ds.cecancel != null) { CED.id = null; CED.draft = null; CED.err = ''; paintSocialBox(shId, false); return; }
  // the desk's box on a flyer (his call 10)
  if (ds.dfstate && ds.fix) {
    const it = BY[ds.fix]; if (!it || t.getAttribute('aria-pressed') === 'true') return;
    const fx = FIX.of[ds.fix], P = fx ? fx.patch : {}, b = asBuilt(it);
    const k = ds.dfstate === 'on' ? (b.pp ? 'on' : 'built') : ds.dfstate;
    deskFix(ds.fix, k, P, k === 'cancelled' ? 'Cancelled. Members see the red chip now.' : k === 'postponed' ? 'Postponed.' : 'Back on.');
    return;
  }
  if (ds.dfdown) {
    if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again: it comes off for everyone'; return; }
    const fx = FIX.of[ds.dfdown]; deskFix(ds.dfdown, 'hidden', fx ? fx.patch : {}, 'Taken down. Put it back from The desk on Kindred.');
    return;
  }
  if (ds.dfundo) { deskUnfix(ds.dfundo); return; }
  if (ds.dfcancel != null) { const f = t.closest('form'), d = t.closest('details'); if (f) f.reset(); if (d) d.open = false; return; }
  if (ds.vote) { vote(shId, ds.vote); return; }
  if (ds.cdel) { (async () => { const r = await db().from('wall_comments').delete().eq('id', +ds.cdel); if (r.error) { toast('Could not delete that.'); return; } const t = SOC.tally[shId]; if (t && t.comments) t.comments--; paintChips(shId); paintSocialBox(shId, true); })(); return; }
  if (ds.chide) { (async () => { const r = await db().from('wall_comments').update({hidden: ds.h === '1'}).eq('id', +ds.chide); if (r.error) { toast('Could not change that.'); return; } paintSocialBox(shId, true); refreshTally(); })(); return; }
  // THE one card rule (044): Make posting member. An ask that names a card needs a second tap that says which (a roster seat by its name);
  // one with no card named is one tap, and the database picks it (their card, then one off their name).
  if (ds.cardyes) {
    const want = ds.want || '';
    if (want && t.dataset.sure !== '1') { const seat = seatName(want); t.dataset.sure = '1'; t.textContent = seat ? `Tap again: they get the roster seat ${seat}` : `Tap again: they get ${want}`; return; }
    t.disabled = true;
    (async () => { const args = {p_user: ds.cardyes, p_yes: true}; if (want) args.p_slug = want;
      const r = await db().rpc('wall_card_decide', args); t.disabled = false;
      if (r.error) { toast(/holds that card|already holds/i.test(r.error.message || '') ? 'Somebody already holds that seat.' : 'That did not go through.'); return; }
      toast(`${ds.n || 'They'} can post video, stories, songs and dates now.`, 5200); buzz(); renderAdmin(); hereStart(); })();
    return;
  }
  if (ds.cardno) { if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to say no'; return; } (async () => { const r = await db().rpc('wall_card_decide', {p_user: ds.cardno, p_yes: false}); if (r.error) { toast('That did not go through.'); return; } toast('Told no. They stay in the Coven.'); renderAdmin(); })(); return; }
  // a posting member banned here keeps their card and their posts on the timeline (033 take_author_ok): Revoke on /desk/ is what takes those down
  // THE one ban (044 desk_ban): off the Crypt and the whole site at once, and Unban puts it all back. Before 044, the old wall_ban.
  if (ds.ban) { if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again: off the Coven and the site'; return; } (async () => {
    let r = await db().rpc('desk_ban', {p_user: ds.ban, p_on: true});
    if (r.error && r.error.code === 'PGRST202') r = await db().rpc('wall_ban', {p_user: ds.ban, p_ban: true});
    if (r.error) { toast(/desk/i.test(r.error.message || '') && /banned/i.test(r.error.message || '') ? 'The desk can\'t be banned.' : 'That did not go through.'); return; }
    toast('Banned. Off the Coven and the site. Unban puts it all back.', 3600); buzz(); renderAdmin(); hereStart(); })(); return; }
  if (ds.unban) { (async () => {
    let r = await db().rpc('desk_ban', {p_user: ds.unban, p_on: false});
    if (r.error && r.error.code === 'PGRST202') r = await db().rpc('wall_ban', {p_user: ds.unban, p_ban: false});
    if (r.error) { toast('That did not go through.'); return; }
    toast(r.data === 'closed' ? 'Unbanned. Their account is still closed.' : 'Unbanned. They are back, with everything they had.'); renderAdmin(); hereStart(); })(); return; }
  // one message in a reported chat comes down (044 dm_desk_remove); both of them see "removed by the desk"
  if (ds.dmrm) { if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = 'Tap again to remove'; return; } (async () => {
    try { if (window.OTP && OTP.deskRemoveMessage) await OTP.deskRemoveMessage(+ds.dmrm); else { const r = await db().rpc('dm_desk_remove', {p_id: +ds.dmrm}); if (r.error || !r.data) throw new Error('no'); } }
    catch(err){ toast('That did not go through.'); return; }
    toast('Removed.'); buzz(); renderAdmin(); })(); return; }
  if (ds.srcyes || ds.srcno || ds.srcundo) { const id = +(ds.srcyes || ds.srcno || ds.srcundo), st = ds.srcyes ? 'approved' : ds.srcno ? 'denied' : 'pending'; (async () => { const r = await db().rpc('wall_source_decide', {p_id: id, p_status: st}); if (r.error) { toast('That did not go through.'); return; } toast(st === 'approved' ? 'Added. The Tuesday sweep checks it.' : st === 'denied' ? 'Not adding it.' : 'Back to waiting.'); renderAdmin(); })(); return; }
  if (ds.ics) { addToCalendar([BY[ds.ics]].filter(Boolean)); return; }
  if (ds.icsall != null) { const A = absNow(); addToCalendar(savedIds().map(id => BY[id]).filter(it => it && it.d >= night && status(it, A).k !== 'done').sort((a, b) => a.d.localeCompare(b.d) || ((a.s ?? 9999) - (b.s ?? 9999)))); return; }
  if (t.id === 'hint-x') { save('wall-hint-x', 1); const h = $('#hint'); if (h) h.remove(); return; }
  if (t.id === 'install') { if (window.__wallPrompt) { window.__wallPrompt.prompt(); window.__wallPrompt = null; } const h = $('#hint'); if (h) h.remove(); return; }
  if (ds.close != null) { hideSheet(); return; }
});
document.addEventListener('change', e => {
  if (e.target.id === 'f-free') { F.free = e.target.checked; save(FKEY, F); renderFilters(); renderDay(false); MV.follow = true; }
  if (e.target.id === 'f-main') { F.main = e.target.checked; save(FKEY, F); renderFilters(); renderDay(false); MV.follow = true; }
  if (e.target.id === 'm-show') {
    const want = e.target.checked;
    db().rpc('wall_set_show', {p_show: want}).then(r => { if (r.error) { toast('That did not save.'); e.target.checked = !want; return; } SOC.me.show_name = want; if (SPACE.mine) SPACE.mine.open = want; toast(want ? 'Members can see you again' : 'Hidden: no space, no name on going lists'); refreshTally(); });
  }
  if (e.target.id === 'f-ended') { F.ended = e.target.checked; save(FKEY, F); renderDay(false); MV.follow = true; }
});
document.addEventListener('keydown', e => {
  // "/" opens the search on a computer, unless you are already typing somewhere
  if (e.key === '/' && !openSheet && !e.metaKey && !e.ctrlKey && !(e.target.closest && e.target.closest('input, textarea, select, [contenteditable]'))) { e.preventDefault(); openSearch(); return; }
  if (!openSheet) return;
  if (e.key === 'Escape') hideSheet();
  if (openSheet === $('#sheet') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !(e.target.closest && e.target.closest('input, textarea, select'))) flip(e.key === 'ArrowRight' ? 1 : -1);   // not while typing a comment
});
function scrollToTabs(){
  const tabs = $('#nights'); const top = tabs.getBoundingClientRect().top + window.scrollY - 2;
  if (window.scrollY > top) window.scrollTo({top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}
['#sheet','#fsheet','#spsheet','#pksheet','#mnsheet','#fmsheet','#rmsheet','#dmsheet','#frsheet'].forEach(s => dragClose($(s)));   // every sheet that shows a grab bar (dm and fr scroll areas are data-nodrag: only the bar drags)
$('#scrim').addEventListener('click', () => hideSheet());

/* ---------- go ---------- */
// his fixes go on before anything is drawn: the phone's last live copy on the site (a member's login is saved here), else what
// the Tuesday build sealed in. A flyer he took down is never on screen, not even for the first frame.
applyFixes(HOST === 'site' && hasLogin() && load('wall-fix', null) ? load('wall-fix', []) : (D.fixes || []));
renderClock(); renderSub(); renderNights(); renderPage(false); mvLand();
/* ONE CALENDAR (10/4, "combine those two calendars"): the house's own dates used to be a second calendar on the
   homepage (the Run, the database's public `calendar` view: shows the desk and posting members typed in). They are read
   into this one when the wall opens. A date the sweep already has a flyer for only marks that flyer; a date it does not
   have becomes its own card, on a night of its own when it falls past the swept month. The last answer is kept on the
   phone, so the wall still has them with no signal. Ids are f + 9 hex like every other event, so going marks work. */
const normN = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const RUN_STOP = new Set(['tour', 'with', 'night', 'live', 'presents', 'fest', 'festival', 'show', 'party', 'after', 'weekend', 'official']);
const runWords = v => new Set((String(v || '').toLowerCase().match(/[a-z0-9$]{4,}/g) || []).filter(w => !RUN_STOP.has(w)));
const areaOf = c => { const x = String(c || '').toLowerCase();
  return /san antonio|helotes|selma|converse|live oak|schertz|boerne/.test(x) ? 'SA' : /san marcos|new braunfels|kyle|buda|seguin|wimberley|gruene/.test(x) ? 'SMTX'
    : /austin|del valle|cedar park|round rock|pflugerville|manor|bee cave|dripping springs/.test(x) ? 'ATX' : 'ROAD'; };
async function sha9(v){ const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(v)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 9); }
function addDay(k){
  if (DAYS.some(d => d.k === k)) return;
  const dt = new Date(dayNum(k) * 86400000), f = o => dt.toLocaleDateString('en-US', Object.assign({timeZone:'UTC'}, o));
  const sweepEnd = D.meta.sweep_end || (DAYS.filter(d => !d.far).slice(-1)[0] || {}).k || k;
  DAYS.push({k, short: f({weekday:'short'}), num: String(dt.getUTCDate()), md: `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}`, long: `${f({weekday:'short'})} ${f({month:'short'})} ${dt.getUTCDate()}`, plan: [], tip: '', far: k > sweepEnd ? 1 : 0});
  DAYS.sort((a, b) => a.k.localeCompare(b.k));
  DAYKEYS.length = 0; DAYS.forEach(d => DAYKEYS.push(d.k));
}
/* fresh = the Run's own answer, after the copy this phone kept went up: a row it already shows is rebuilt from the answer (a title, time or
   venue edited since), and a Run row the answer no longer has (taken down, or moved to a new date and so a new id) comes off. */
/* W2 (his call 6, the Run is the one place): a flyer the Run matches (its twin) is DECORATED, the build's way (wall_build_w2.py
   fold_run): it.o keeps what it had first, then the bigger mn, the Run's start time, its Info link, and it.rw (whose night, who put
   it up, the house). runMn: 2 = the house's own night (it typed it in and nobody else is credited), 1 = a show or a festival.
   A fresh pass puts every twin back from it.o first, so a Run row that came down takes its decoration with it. His fixes come
   off first and go back on last, in the same synchronous step (the build, then the Run, then the fixes). */
const runMn = r => (r.by === (D.meta.house || 'vamppsych') && !r.credit) ? 2 : (r.kind === 'show' || r.kind === 'festival') ? 1 : 0;
const RUN_RW = ['id', 'kind', 'by', 'by_name', 'credit', 'credit_name', 'house_status', 'event_slug', 'want_house', 'note'];
const runRw = r => { const o = {}; RUN_RW.forEach(k => { if (r[k] != null && r[k] !== '' && r[k] !== false) o[k] = r[k]; }); return o; };
async function mergeRun(rows, fresh){
  rows = (Array.isArray(rows) ? rows : []).filter(r => r && /^\d{4}-\d{2}-\d{2}$/.test(r.on_date || '') && String(r.title || '').trim() && r.on_date >= night);
  const ids = []; for (const r of rows) ids.push('f' + await sha9(r.on_date + '|run|' + r.id));      // the only wait: everything after it is one step
  fixUndo();
  let n = 0;
  const seen = new Set(), sig = x => JSON.stringify([x.n, x.t, x.vf, x.c, x.no, x.ln, x.mn || 0, x.rw || null]);
  const tsig = x => JSON.stringify([x.mn || 0, x.t || '', x.s ?? null, x.e ?? null, x.ln || [], x.rw || null]), was = {};
  if (fresh) ITEMS.forEach(it => { if (!it.o || it.run) return; was[it.id] = tsig(it);
    const o = it.o; if (o.mn == null) delete it.mn; else it.mn = o.mn; it.t = o.t || ''; it.s = o.s ?? null; it.e = o.e ?? null;
    it.ln = (o.ln || []).map(l => l.slice()); delete it.o; delete it.rw; });
  rows.forEach((r, ri) => {
    const big = r.kind === 'show' || r.kind === 'festival', mn = runMn(r);
    const key = normN(r.title).slice(0, 10), vkey = normN(r.venue).slice(0, 9), rw = runWords(r.title);
    const m = /^(\d{1,2}):(\d{2})/.exec(r.start_time || '');
    let st = m ? (+m[1]) * 60 + (+m[2]) : null;
    if (st != null && st < 300) st += 1440;                       // 12:30 in the morning belongs to the night before it
    const link = /^https:\/\/[^\s"'<>]+$/i.test(r.link || '') ? r.link : '';
    const twin = ITEMS.find(it => it.d === r.on_date && !it.run && (normN(it.n).slice(0, 10) === key || (key.length >= 6 && normN(it.n).includes(key))
      || (vkey.length >= 4 && normN(it.vf).startsWith(vkey) && [...runWords(it.n + ' ' + (it.l || ''))].some(w => rw.has(w)))));      // 4: "3|OAK" is 3oak
    if (twin) {
      if (!(twin.id in was)) was[twin.id] = tsig(twin);
      if (!twin.o) twin.o = {mn: twin.mn, t: twin.t || '', s: twin.s ?? null, e: twin.e ?? null, ln: (twin.ln || []).map(l => l.slice())};
      if (mn > (twin.mn || 0)) twin.mn = mn;
      if (st != null && st !== twin.s) { twin.s = st; twin.t = hm(st); if (twin.e != null && twin.e <= st) twin.e = null; }
      const L = twin.ln = twin.ln || [];
      if (link && !L.some(l => l && l[2] === link) && !L.some(l => l && l[0] === 'Info')) L.push(['Info', 'Web', link]);
      twin.rw = runRw(r);
      if (twin.pv) delete twin.rw.note;
      return;
    }
    const id = ids[ri];
    if (fresh) seen.add(id);
    const had = BY[id];
    if (had && !(fresh && had.run)) return;
    const it = {id, d: r.on_date, n: String(r.title).trim().slice(0, 140), t: st != null ? hm(st) : '', s: st, e: null, vf: String(r.venue || '').trim().slice(0, 120),
      c: String(r.city || '').slice(0, 60), a: areaOf(r.city), cost: '', g: '', v: 'show', l: '', no: String(r.note || '').slice(0, 400), p: false, pp: false, ac: '',
      ln: link ? [['Info', 'Web', link]] : [], vb: [big ? 'live' : 'scene'], run: 1, rw: runRw(r)};
    if (mn) it.mn = mn;
    hydrate({meta: D.meta, items: [it]});
    if (had) { if (sig(had) === sig(it)) return; const i = ITEMS.indexOf(had); if (i >= 0) ITEMS[i] = it; else ITEMS.push(it); BY[id] = it; n++; return; }
    ITEMS.push(it); BY[id] = it; addDay(it.d); n++;
  });
  Object.keys(was).forEach(id => { if (BY[id] && tsig(BY[id]) !== was[id]) n++; });
  if (fresh) for (let i = ITEMS.length - 1; i >= 0; i--) { const it = ITEMS[i]; if (it.run && !seen.has(it.id)) { ITEMS.splice(i, 1); delete BY[it.id]; n++; } }
  if (n) ITEMS.sort(byTime);
  qDirty();                       // a Run row renames, retimes or adds cards: the search index starts over
  applyFixes(FIX.rows);
  return n;
}
let runDone = false, runFresh = false;
async function runStart(){
  if (HOST !== 'site' || runDone) return; runDone = true;
  const paint = n => { if (!n) return; renderSub(); renderNights(); if (PAGE === 'people' || openSheet) { renderTabs(); renderSide(); } else renderPage(false); };   // People has boxes somebody may be typing in
  try { const kept = load('wall-run', []); if (Array.isArray(kept) && kept.length) paint(await mergeRun(kept)); } catch(e){}      // what the phone kept from last time, at once
  wantTry();
  try {
    if (!(window.OTP && OTP.configured && typeof OTP.calendar === 'function')) return;
    const got = await OTP.calendar(200, night);       // from the Crypt's night, not the phone's date: at 1 AM tonight's dates are still tonight
    if (!Array.isArray(got)) return;
    const rows = got.map(r => ({id: r.id, title: r.title, kind: r.kind, on_date: r.on_date, start_time: r.start_time, city: r.city, venue: r.venue, link: r.link, note: r.note,
      by: r.by || null, by_name: r.by_name || null, credit: r.credit || null, credit_name: r.credit_name || null, house_status: r.house_status || null, event_slug: r.event_slug || null}));
    save('wall-run', rows);
    paint(await mergeRun(rows, true)); runFresh = true;
  } catch(e){}
  finally { wantTry(true); }      // the Run is in (or failed): a #e- / #ig- link still waiting gets its answer now
}
/* the Run first, then the members' half: going marks sync by event id, and a mark on a Run date can only come down
   to this phone once that date is on the page. It gets two and a half seconds; a slow answer does not hold the rest up. */
SOCIAL = {start(){ const go = () => socialStart(), rp = runStart(); SOC.runP = Promise.resolve(rp).catch(() => {}); Promise.race([rp, new Promise(r => setTimeout(r, 2500))]).then(go, go); }};
if (location.hash === '#cal') { calMonth = night.slice(0, 7); setPage('month'); try { history.replaceState(history.state, '', location.pathname + location.search); } catch(e){} }
if (HOST === 'site') {
  // warm the next three nights' thumbnails while the phone is idle (skipped on Data Saver)
  const warm = () => {
    if (!navigator.serviceWorker || (navigator.connection && navigator.connection.saveData)) return;
    const end = isoOf(dayNum(night) + 2);
    const urls = ITEMS.filter(it => it.d >= night && it.d <= end && it.im).map(it => it.im);
    navigator.serviceWorker.ready.then(reg => reg.active && reg.active.postMessage({type:'warm', urls})).catch(() => {});
  };
  (window.requestIdleCallback || (f => setTimeout(f, 2500)))(warm);
}
// a shared link (#e-<flyer>, #ig-<post code>) is held until it lands, then tried again as the Run, the fixes and the @ list come in
wantSet(location.hash || ENTRY_HASH);
wantTry(HOST !== 'site');                         // his copy has everything already; the site waits for the Run (or eight seconds)
if (HOST === 'site') {
  setTimeout(() => wantTry(true), 8000);
  setTimeout(() => { if (WANT.done) freshNote(); }, 1500);      // a newer build than this saved copy: one quiet line, Load them
}
// a link tapped while the Crypt is already open (a DM, a comment, the address bar) changes only the hash
window.addEventListener('hashchange', e => {
  if (Date.now() - HIDE_AT < 900) return;         // closing a sheet steps back through history and the hash changes with it
  let h = location.hash; try { h = new URL(e.newURL).hash; } catch(err){}      // the popstate tidy-up may already have taken it off the address
  wantSet(h); wantTry(true);
});
setInterval(tick, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
/*cvn*/
/* ---------- THE COVEN'S CARDS (round 14, 11/12): a member's first screen is THE READING, Lena's table ----------
   Eight cards lie on it, each a door onto what already exists: THE SIGNS is Tonight (and All), THE STARS the Calendar,
   VISIONS Film, YOUR PATH My night, KINDRED Kin, WHISPERS the messages sheet, THE TAKE its own page, YOUR PALM your page.
   Nothing inside a page changes: a card page is the page itself with a frame round it, and YOUR HAND sits where the tab
   bar was. The back pill says Street on the table and Table everywhere else. It only starts on the site, once the page
   has opened for a member (a stranger never gets here), and only once its pictures have loaded: if they do not come, it
   says so on the console and the tab bar and the pages stay exactly as they were. */
(function covenCards(){
  const el = $('#cvn'), spread = $('#cvn-spread'), hand = $('#cvn-hand'), handIn = $('#cvn-hand-in'), plate = $('#cvn-plate'), snd = $('#cvn-snd'), wall = $('#wall'), pill = document.querySelector('.sk-back');
  if (!el || !spread || !hand || !handIn || !plate || !snd || !wall || HOST !== 'site') return;
  const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const html = document.documentElement;
  const under = ['.mast', '#nights', '#day', '#side', '.foot'].map(s => wall.querySelector(s)).filter(Boolean);
  const CARDS = [{"id": "signs", "name": "THE SIGNS", "line": "tonight's flyers", "say": "Tonight's flyers", "art": "../street/coven/signs.webp?v=c1bd29e7", "c": "#e23a56", "c2": "#e86178", "cd": "#832232"}, {"id": "stars", "name": "THE STARS", "line": "the month ahead", "say": "The month ahead", "art": "../street/coven/stars.webp?v=b1e89453", "c": "#343e94", "c2": "#5d65a9", "cd": "#1e2456"}, {"id": "visions", "name": "VISIONS", "line": "what's showing", "say": "What's showing", "art": "../street/coven/visions.webp?v=a23ad5ac", "c": "#7a3ea8", "c2": "#9565b9", "cd": "#472461"}, {"id": "path", "name": "YOUR PATH", "line": "your plan for the night", "say": "Your plan for the night", "art": "../street/coven/path.webp?v=267f9eb4", "c": "#268e84", "c2": "#51a59d", "cd": "#16524d"}, {"id": "kindred", "name": "KINDRED", "line": "your people", "say": "Your people", "art": "../street/coven/kindred.webp?v=cffc2f86", "c": "#e88a36", "c2": "#eda15e", "cd": "#87501f"}, {"id": "whispers", "name": "WHISPERS", "line": "your messages", "say": "Your messages", "art": "../street/coven/whispers.webp?v=79cf0696", "c": "#3c3c4e", "c2": "#636371", "cd": "#23232d", "sheet": "dm"}, {"id": "take", "name": "THE TAKE", "line": "the timeline", "say": "The timeline", "art": "../street/coven/take.webp?v=c15e1077", "c": "#ec6ea4", "c2": "#f08bb6", "cd": "#89405f", "href": "../take/"}, {"id": "palm", "name": "YOUR PALM", "line": "your page", "say": "Your page", "art": "../street/coven/palm.webp?v=c9b3976f", "c": "#c4963c", "c2": "#d0ab63", "cd": "#725723", "sheet": "sp"}], BYID = {}; CARDS.forEach(c => { BYID[c.id] = c; });
  const PAGE_OF = {signs: 'tonight', stars: 'month', visions: 'film', path: 'mine', kindred: 'people'};
  const CARD_OF = {tonight: 'signs', all: 'signs', month: 'stars', film: 'visions', mine: 'path', people: 'kindred'};
  const TURN = ['signs', 'stars', 'visions', 'path', 'kindred'];          // the cards that are pages: a swipe on the plate or the hand turns through these
  const LOGIN = {kindred: 1, whispers: 1, palm: 1};
  const SKINNED = ['visions', 'signs', 'stars', 'path', 'kindred', 'whispers', 'palm', 'sheets'];                              // the cards whose page inside wears the skin (coven_skin.css); the rest follow
  let view = 'card', hist = false, coming = false, quiet = false, lastId = 'signs', dealt = false, swiped = 0, anim = 0;
  const pill0 = pill ? {html: pill.innerHTML, href: pill.getAttribute('href'), label: pill.getAttribute('aria-label')} : null;

  /* the sound: the whole site's one switch (localStorage st-snd), on by default */
  const SND = 'st-snd';
  const sndOn = () => { try { return localStorage.getItem(SND) !== 'off'; } catch(e){ return true; } };
  let on = sndOn(), ac = null, out = null;
  function audio(){
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, at, dur, type, vol, f2){
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || .06, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .03);
  }
  const SFX = {
    pick(){ tone(880, 0, .07, 'triangle', .06, 1320); tone(1760, .05, .06, 'sine', .03); },
    hello(){ tone(1047, 0, .14, 'sine', .05); tone(1568, .07, .14, 'sine', .05); },
    deal(){ tone(1900, 0, .035, 'triangle', .035, 900); tone(230, .02, .05, 'square', .028); },          // a card laid on velvet
    flip(){ tone(620, 0, .05, 'triangle', .04, 1500); tone(2300, .05, .05, 'sine', .02); }                // a card turned over
  };
  function sfx(n){ if (!on || !SFX[n]) return; try { SFX[n](); } catch(e){ console.warn('coven cards: no sound on this phone', e); } }
  function sndPaint(){
    snd.setAttribute('aria-pressed', String(on));
    snd.setAttribute('aria-label', on ? 'Sound on. Tap to mute the whole site.' : 'Sound off. Tap to turn it on.');
    snd.querySelector('small').textContent = on ? 'On' : 'Off';
  }
  snd.addEventListener('click', () => {
    on = !on;
    try { localStorage.setItem(SND, on ? 'on' : 'off'); } catch(e){ console.warn('coven cards: the sound setting would not save', e); }
    sndPaint(); sfx('hello');
  });
  window.addEventListener('storage', e => { if (e.key === SND) { on = sndOn(); sndPaint(); } });
  sndPaint();

  /* the tonight and all keys: they were two keys of the tab bar, now they sit at the top of THE SIGNS */
  const ml = wall.querySelector('.mast-l'), sw = document.createElement('div');
  sw.className = 'cvn-sw'; sw.hidden = true; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'This night, or every night');
  sw.innerHTML = '<button type="button" data-page="tonight"></button><button type="button" data-page="all">All</button>';
  if (ml) ml.insertBefore(sw, ml.firstChild);
  sw.addEventListener('pointerdown', e => { if (e.target.closest('button')) sfx('pick'); });
  /* Whispers and Your palm are sheets: each gets its plate, shown only once the cards are up */
  [['#dmsheet', 'whispers'], ['#spsheet', 'palm']].forEach(([s, id]) => {
    const sh = $(s), c = BYID[id]; if (!sh || sh.querySelector('.cvn-splate')) return;
    const d = document.createElement('div'); d.className = 'cvn-splate'; d.setAttribute('aria-hidden', 'true');
    d.style.setProperty('--c', c.c); d.style.setProperty('--c2', c.c2);
    d.innerHTML = '<b>' + esc(c.name) + '</b><small>' + esc(c.line) + '</small><div class="cvn-px"></div>'; sh.insertBefore(d, sh.firstChild);
  });

  /* what the page already knows, on the cards: tonight's count, unread whispers, asks from kindred, nights on your path */
  const SAY = {signs: c => c + ' on tonight', whispers: c => c + ' unread', kindred: c => c + (c === 1 ? ' ask' : ' asks'), path: c => c + (c === 1 ? ' night saved' : ' nights saved')};
  function counts(){
    const A = absNow();
    return {signs: ITEMS.filter(it => it.d === night).length, whispers: DM.unread || 0, kindred: FR.asks ? FR.asks.length : 0,
      path: new Set(savedIds().filter(id => BY[id].d >= night && status(BY[id], A).k !== 'done').map(id => BY[id].d)).size};
  }
  const curCard = () => openSheet === $('#dmsheet') ? 'whispers' : (openSheet === $('#spsheet') && !SPACE.sid) ? 'palm' : CARD_OF[PAGE] || 'signs';
  function paint(){
    const n = counts();
    CARDS.forEach(c => { const v = n[c.id] || 0;
      document.querySelectorAll('[data-cvn-n="' + c.id + '"]').forEach(b => { b.textContent = v > 99 ? '99+' : String(v); b.hidden = !v; });
      document.querySelectorAll('[data-cvn="' + c.id + '"]').forEach(k => k.setAttribute('aria-label', c.name + '. ' + c.say + '.' + (v ? ' ' + SAY[c.id](v) + '.' : '')));
    });
    if (!(CVN.ok || coming)) return;
    const cur = view === 'table' && !openSheet ? null : curCard(), pc = BYID[CARD_OF[PAGE] || 'signs'];
    handIn.querySelectorAll('.cvn-hc').forEach(k => { const me = k.dataset.cvn === cur; if (me) k.setAttribute('aria-current', 'page'); else k.removeAttribute('aria-current'); k.tabIndex = me ? 0 : -1; });
    handIn.classList.toggle('ovf', handIn.scrollWidth > handIn.clientWidth + 1);
    if (plate.dataset.cvn !== pc.id) { plate.dataset.cvn = pc.id; plate.style.setProperty('--c', pc.c); plate.style.setProperty('--c2', pc.c2); $('#cvn-pn').textContent = pc.name; $('#cvn-pl').textContent = pc.line; const im = plate.querySelector('img'); if (im) im.src = pc.art; }
    fill(pc, n); sheetFill(n); fitPx();
    html.classList.toggle('cvn-sheet', !!openSheet && CVN.ok);
    if (CVN.ok) { const sk = SKINNED.includes(pc.id) && view === 'card'; html.classList.toggle('cvn-sk', sk); html.dataset.cvnCard = pc.id;
      html.classList.toggle('cvn-skw', SKINNED.includes('whispers')); html.classList.toggle('cvn-skp', SKINNED.includes('palm')); html.classList.toggle('cvn-sks', SKINNED.includes('sheets'));
      ['c', 'c2', 'cd'].forEach(k => html.style.setProperty('--cvn-' + (k === 'cd' ? 'd' : k), pc[k])); html.style.setProperty('--cvn-art', 'url(' + pc.art + ')'); }
    sw.hidden = pc.id !== 'signs';
    if (!sw.hidden) { const d = DAYS.find(x => x.k === cur0()); sw.firstChild.textContent = !d || d.k === night ? 'Tonight' : dayNum(d.k) === dayNum(night) + 1 ? 'Tomorrow' : d.short + ' ' + d.num;
      sw.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.page === PAGE))); }
    const sp = $('#spsheet'); if (sp) sp.classList.toggle('cvn-mine', !SPACE.sid);
    meCard(); cardsSay(n);
    if (!pill) return;
    const away = view === 'table' && !openSheet, word = away ? 'Street' : 'Table';
    if (pill.dataset.cvn !== word) {
      pill.dataset.cvn = word;
      pill.innerHTML = '<span aria-hidden="true">&lsaquo;</span>' + word;
      pill.setAttribute('href', away ? '../' : './');      // the street itself: a member's tap on the building there comes straight back in
      pill.setAttribute('aria-label', away ? 'Back to the street' : 'Back to the table. The Reading.');
    }
  }
  /* the plate's right side is never empty: what the page's old header said (its real numbers), or a seal of the card's drawing */
  const stat = (v, word, cls) => '<span class="cvn-st' + (cls ? ' ' + cls : '') + '"><b>' + (v > 999 ? '999+' : v) + '</b><small>' + esc(word) + '</small></span>';
  const word = (t, lbl, cls) => t ? '<span class="cvn-st' + (cls ? ' ' + cls : '') + '"><b class="w">' + esc(String(t).toUpperCase()) + '</b><small>' + esc(lbl) + '</small></span>' : '';
  const emb = pc => '<i class="cvn-emb" aria-hidden="true" style="--c:' + pc.c + ';--c2:' + pc.c2 + ';--cd:' + pc.cd + '"><img alt="" src="' + pc.art + '"></i>';
  /* the two sheets' plates carry something too: unread on WHISPERS, the member's own pic or initials on YOUR PALM */
  function sheetFill(n){
    const w = document.querySelector('#dmsheet .cvn-splate .cvn-px'), p = document.querySelector('#spsheet .cvn-splate .cvn-px'), me = SPACE.mine;
    if (w) { const h = n.whispers ? stat(n.whispers, 'unread', 'solo') : emb(BYID.whispers); if (w.dataset.h !== h) { w.dataset.h = h; w.innerHTML = h; } }
    if (p) { const h = me ? '<span class="cvn-me-ph">' + (me.pic ? '<img alt="" src="' + esc(thumb(me.pic)) + '">' : '<b aria-hidden="true">' + esc(initials(me.name || me.ig)) + '</b>') + '</span>' : emb(BYID.palm); if (p.dataset.h !== h) { p.dataset.h = h; p.innerHTML = h; } }
  }
  /* the plate's words are never cut (11/14: TONIGHT read TONIG at 411). A chip's word or number never gives way (coven_skin.css);
     a chip whose word and label do not fit the plate's right side loses its label; a chip after the first that still does not
     fit goes (what it says is on the page right under the plate). Measured on every paint, so a turned phone is measured again */
  function fitPx(){
    document.querySelectorAll('.cvn-px').forEach(px => {
      const st = [...px.querySelectorAll('.cvn-st')]; st.forEach(s => s.classList.remove('nolabel', 'gone'));
      if (!px.getClientRects().length) return;
      const over = s => { const r = s.getBoundingClientRect(), k = s.offsetWidth ? r.width / s.offsetWidth : 1, end = r.right - parseFloat(getComputedStyle(s).paddingRight) * k;
        return [...s.children].some(c => c.getClientRects().length && c.getBoundingClientRect().right > end + .05 * k); };
      st.forEach((s, i) => { if (over(s)) s.classList.add('nolabel'); if (i && over(s)) s.classList.add('gone'); });
    });
  }
  function fill(pc, n){
    const A = absNow(), v = n[pc.id] || 0; let h = '';
    if (pc.id === 'visions') { const now = (FILM.now || []).length, sc = screensFrom(A).length, soon = (FILM.soon || []).length;
      h = stat(now, 'out now', 'lead') + stat(sc, sc === 1 ? 'screening' : 'screenings') + stat(soon, 'coming'); }
    else if (pc.id === 'signs') { const d = DAYS.find(x => x.k === cur), on = ITEMS.filter(it => it.d === cur).length;
      h = stat(on, cur === night ? 'on tonight' : 'on ' + (d ? d.short + ' ' + d.num : 'that night'), 'lead') + (SKINNED.includes('signs') ? word(PAGE === 'all' ? 'every night' : !d || d.k === night ? 'tonight' : dayNum(d.k) === dayNum(night) + 1 ? 'tomorrow' : d.short + ' ' + d.num, 'you are on') : ''); }
    else if (pc.id === 'stars' && SKINNED.includes('stars')) { const mon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], m = /^\d{4}-(\d\d)/.exec(String(typeof calMonth === 'undefined' ? '' : calMonth)) || /^\d{4}-(\d\d)/.exec(night);
      const big = ITEMS.filter(it => it.mn && it.d >= night && !it.pp).sort((x, y) => x.d.localeCompare(y.d))[0], bd = big && dayOf(big.d);
      h = word(m ? mon[+m[1] - 1] : '', 'the month', 'lead') + (big ? word(big.d === night ? 'TONIGHT' : bd ? bd.short + ' ' + bd.num : big.d.slice(5).replace('-', '.'), 'next big night') : ''); }
    else if (pc.id === 'path' && SKINNED.includes('path')) { const up = [...new Set(savedIds().filter(id => BY[id].d >= night && status(BY[id], A).k !== 'done').map(id => BY[id].d))].sort(), nd = up[0] && dayOf(up[0]);
      h = up.length ? stat(up.length, up.length === 1 ? 'night saved' : 'nights saved', 'lead') + word(up[0] === night ? 'TONIGHT' : nd ? nd.short + ' ' + nd.num : up[0].slice(5).replace('-', '.'), 'the next one') : emb(pc); }
    else if (pc.id === 'kindred' && SKINNED.includes('kindred')) { const kin = FR.list ? FR.list.length : 0, asks = FR.asks ? FR.asks.length : 0;
      h = kin || asks ? stat(kin, 'kin', 'lead') + (asks ? stat(asks, asks === 1 ? 'ask' : 'asks') : '') : emb(pc); }
    else if (v) h = stat(v, SAY[pc.id](v).replace(/^\d+\s*/, ''), 'solo');
    else h = emb(pc);
    const px = $('#cvn-px'); if (px.dataset.h !== h) { px.dataset.h = h; px.innerHTML = h; }
  }
  /* THE MEMBER'S OWN CARD, top of the Reading: their pic (or their initials in the sunburst), their @ on the nameplate,
     MEMBER SINCE when the page's own data carries the day they joined (wall_space's since, the one a profile already shows),
     and their sigil. The words for the date line are here, one place. */
  const SINCE_WORDS = 'MEMBER SINCE';
  const ONE_SIGIL = null;                                  // null: each member gets one of the six, always the same one (by their id). 0 to 5: one sigil for everybody
  const meBox = $('#cvn-me'), meName = $('#cvn-at');
  function fitName(){
    if (!meName || !meBox || meBox.hidden) return;
    meName.style.fontSize = ''; meName.classList.remove('two'); let em = 1.5; const floor = 11 / (parseFloat(getComputedStyle(meBox).fontSize) || 15);      // never under 11 px
    /* too wide: by the whole numbers, or by the fraction of a px they hide (11/14: "@kurlyt..." where the two numbers were equal).
       The fraction: the name's width as the plate holds it against its width when nothing holds it (the same measure both times). */
    const wide = () => { if (meName.scrollWidth > meName.clientWidth + .5) return true; const held = meName.getBoundingClientRect().width; meName.style.flexShrink = '0'; meName.style.maxWidth = 'none'; const free = meName.getBoundingClientRect().width; meName.style.flexShrink = ''; meName.style.maxWidth = ''; return free > held + .02; };
    while (em - .05 >= floor && wide()) { em -= .05; meName.style.fontSize = em.toFixed(2) + 'em'; }
    if (wide()) meName.classList.add('two');      // a very long handle: two lines at the floor, still whole
  }
  function meCard(){
    const me = SPACE.mine; if (!meBox) return;
    if (!me) { meBox.hidden = true; return; }
    const who = me.ig ? '@' + me.ig : me.name || 'Member', sig = [who, me.pic || '', me.since || '', me.sid || ''].join('|');
    if (meBox.dataset.sig !== sig) {
      meBox.dataset.sig = sig; meBox.hidden = false; meName.textContent = who;
      const ph = $('#cvn-me-ph'); ph.className = 'cvn-me-ph' + (me.pic ? ' pic' : '');
      ph.innerHTML = me.pic ? '<img alt="" decoding="async" src="' + esc(thumb(me.pic)) + '">' : '<b aria-hidden="true">' + esc(initials(me.name || me.ig)) + '</b>';
      const im = ph.querySelector('img'); if (im) im.addEventListener('error', () => { ph.className = 'cvn-me-ph'; ph.innerHTML = '<b aria-hidden="true">' + esc(initials(me.name || me.ig)) + '</b>'; }, {once: true});
      let since = ''; if (me.since) { const d = new Date(me.since); if (!isNaN(d)) { const p = new Intl.DateTimeFormat('en-US', {timeZone: TZ, month: '2-digit', day: '2-digit', year: '2-digit'}).formatToParts(d).reduce((o, x) => { o[x.type] = x.value; return o; }, {}); since = SINCE_WORDS + ' ' + p.month + '.' + p.day + '.' + p.year; } }
      $('#cvn-me-since').textContent = since;
      let h = 0; for (const ch of String(me.sid || who)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      $('#cvn-me-sig').style.setProperty('--k', String(ONE_SIGIL != null ? ONE_SIGIL : h % 6));
      $('#cvn-me-open').setAttribute('aria-label', who + '. Your card' + (since ? ', ' + since.toLowerCase() : '') + '. Open your palm, your page.');
    }
    fitName();
    requestAnimationFrame(fitName);
  }
  /* what is really waiting, on the ribbon: the same numbers the cards carry; a part that is zero is dropped */
  function cardsSay(n){
    const say = $('#cvn-say'); if (!say) return;
    const parts = [n.signs ? n.signs + ' tonight' : '', n.whispers ? n.whispers + (n.whispers === 1 ? ' whisper' : ' whispers') : '', n.kindred ? n.kindred + (n.kindred === 1 ? ' ask' : ' asks') : '', n.path ? n.path + (n.path === 1 ? ' night saved' : ' nights saved') : ''].filter(Boolean);
    const h = '<b>THE CARDS SAY:</b>' + esc(parts.length ? parts.join(' \u00b7 ') : 'nothing waiting. Pick a card.');
    if (say.dataset.h !== h) { say.dataset.h = h; say.innerHTML = h; }
    say.classList.remove('nolabel'); if (say.scrollWidth > say.clientWidth + 1) say.classList.add('nolabel');      // one line: the label goes before anything wraps
  }
  /* the pic is theirs: one tap opens the page editor on the key that changes it (the feature that exists; nothing new is stored) */
  function setPic(){
    BACK.length = 0; openSpace(null, {edit: true}); let n = 0;
    const t = setInterval(() => {
      if (++n > 40 || openSheet !== $('#spsheet')) { clearInterval(t); return; }
      if ($('#sp-edit').hidden || !SPACE.draft) return;
      let inp = $('#sp-edit [data-spup="pic"]');
      for (const tab of ['me', 'look', 'details']) { if (inp) break; SPACE.tab = tab; SPACE.peek = false; renderEditor(); inp = $('#sp-edit [data-spup="pic"]'); }
      clearInterval(t); if (!inp) { console.error('coven cards: the picture key was not found in the page editor.'); return; }
      const lab = inp.closest('label') || inp; lab.scrollIntoView({block: 'center'}); lab.classList.add('cvn-here'); try { inp.focus({preventScroll: true}); } catch(e){}
    }, 120);
  }
  try { if (document.fonts) { document.fonts.ready.then(fitName); document.fonts.addEventListener('loadingdone', fitName); } } catch(e){}
  try { if (document.fonts) { document.fonts.ready.then(fitPx); document.fonts.addEventListener('loadingdone', fitPx); } } catch(e){}      // the plate's words are measured again once the letters' own face is in
  if (meBox) {
    meBox.addEventListener('pointerdown', e => { if (e.target.closest('button')) sfx('pick'); });
    $('#cvn-me-open').addEventListener('click', () => { buzz(); go('palm', 1); });
    $('#cvn-me-pic').addEventListener('click', () => { buzz(); member(setPic); });
  }
  /* 2.5D: the booth's layers shift a few px against each other, with the phone's tilt where it needs no permission, with the
     finger or the mouse otherwise. Slow. Not under Reduce Motion. */
  const headEl = $('#cvn-head'); let pxv = 0, pyv = 0, txv = 0, tyv = 0, praf = 0;
  function ptick(){ praf = 0; if (view !== 'table') return; pxv += (txv - pxv) * .07; pyv += (tyv - pyv) * .07; headEl.style.setProperty('--px', pxv.toFixed(3)); headEl.style.setProperty('--py', pyv.toFixed(3)); if (Math.abs(txv - pxv) > .004 || Math.abs(tyv - pyv) > .004) praf = requestAnimationFrame(ptick); }
  const aimAt = (x, y) => { txv = Math.max(-1, Math.min(1, x)); tyv = Math.max(-1, Math.min(1, y)); if (!praf && view === 'table') praf = requestAnimationFrame(ptick); };
  if (!RM && headEl) {
    el.addEventListener('pointermove', e => aimAt((e.clientX / window.innerWidth - .5) * 2, (e.clientY / window.innerHeight - .5) * 2));
    el.addEventListener('pointerdown', e => aimAt((e.clientX / window.innerWidth - .5) * 2, (e.clientY / window.innerHeight - .5) * 2));
    if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission !== 'function') window.addEventListener('deviceorientation', e => { if (view === 'table' && e.gamma != null && e.beta != null) aimAt(e.gamma / 24, (e.beta - 45) / 24); });
  }
  const cur0 = () => cur;                                  // the night the page is on (the Crypt's own cur)

  /* the table and a card */
  function deal(){
    if (dealt || !CVN.ok) return; dealt = true; if (RM) return;
    spread.classList.add('deal');
    CARDS.forEach((c, i) => setTimeout(() => { if (view === 'table') sfx('deal'); }, 24 * i + 30));
    setTimeout(() => spread.classList.remove('deal'), 24 * CARDS.length + 320);
  }
  function tableUp(focus){
    view = 'table'; el.hidden = false; html.classList.add('cvn-table');
    under.forEach(n => { n.inert = true; });
    try { sessionStorage.removeItem('cvn-view'); } catch(e){}
    paint(); deal();
    if (focus) { const k = spread.querySelector('[data-cvn="' + lastId + '"]'); if (k) k.focus({preventScroll: true}); }
  }
  function cardUp(push){
    view = 'card'; el.hidden = true; html.classList.remove('cvn-table');
    under.forEach(n => { n.inert = false; });
    try { sessionStorage.setItem('cvn-view', 'card'); } catch(e){}
    if (push && !hist) { try { history.pushState({cvn: 'card'}, ''); hist = true; } catch(e){} }
    paint();
  }
  /* Table: back to the Reading from wherever. The phone's own back key does the same from a card. */
  function back(){
    if (openSheet) hideSheet(openSheet);
    if (view !== 'card') { paint(); return; }
    if (hist) { hist = false; try { history.back(); } catch(e){} }
    tableUp(true);
  }
  window.addEventListener('popstate', () => {
    if (!CVN.ok || !hist || view !== 'card') return;
    const st = history.state;
    if (st && (st.cvn || st.sheet)) return;
    hist = false; tableUp(true);
  });
  if (pill) pill.addEventListener('click', e => {
    if (!(CVN.ok || coming)) return;                      // the cards are not up: the pill is the plain link it always was
    sfx('pick');
    if (view === 'table' && !openSheet) return;          // Street: a real link, out the door
    e.preventDefault(); back();
  });

  /* a place that needs the login checked (Kindred, Whispers, Your palm) waits a moment for it, then says so */
  function member(fn){
    if (SOC.on) { fn(); return; }
    toast('One second, checking your login', 1600);
    let n = 0;
    const t = setInterval(() => {
      if (SOC.on) { clearInterval(t); fn(); }
      else if (++n > 24) { clearInterval(t); toast(navigator.onLine === false ? 'That one needs a signal.' : 'Your login has not checked out yet. Try again in a moment.', 3200); }
    }, 250);
  }
  function flipIn(dir){
    if (RM) return;
    const c = dir < 0 ? 'cvn-in-l' : 'cvn-in-r';
    html.classList.remove('cvn-in-l', 'cvn-in-r', 'cvn-out-l', 'cvn-out-r'); void wall.offsetWidth; html.classList.add(c);
    clearTimeout(anim); anim = setTimeout(() => html.classList.remove(c), 380);
  }
  function show(id, dir){
    const p = PAGE_OF[id]; lastId = id;
    const run = () => {
      if (openSheet) hideSheet(openSheet);
      cardUp(true);
      quiet = true; try { setPage(p); } finally { quiet = false; }
      paint(); sfx('flip'); flipIn(dir || 1); tipShow(id);
    };
    if (!RM && view === 'card' && dir && !openSheet) { const o = dir < 0 ? 'cvn-out-r' : 'cvn-out-l'; html.classList.add(o); setTimeout(() => { html.classList.remove(o); run(); }, 130); }
    else run();
  }
  function go(id, dir){
    const c = BYID[id]; if (!c) return;
    const f = () => {
      if (c.sheet === 'dm') { lastId = id; BACK.length = 0; dmOpenInbox(); return; }
      if (c.sheet === 'sp') {
        if (openSheet === $('#spsheet') && !SPACE.sid) { hideSheet(openSheet); return; }
        if (view === 'card' && PAGE === 'people' && !openSheet) {
          const inl = $('#ppl-sp');
          if (inl) { lastId = id; inl.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block: 'start'}); const h = inl.querySelector('#pp-t, h2'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({preventScroll: true}); } catch(e){} } tipShow('palm'); return; }
        }
        lastId = id; BACK.length = 0; openSpace(null); return;
      }
      show(id, dir);
    };
    if (LOGIN[id]) member(f); else f();
  }
  /* the little name box over the hand: the lifted card's name and plain line, for a moment after a turn and while a key is on a card */
  const tip = $('#cvn-tip'); let tipT = 0;
  function tipShow(id, stay){
    const c = BYID[id], k = handIn.querySelector('[data-cvn="' + id + '"]'); if (!c || !k || !tip) return;
    tip.firstChild.textContent = c.name; tip.lastChild.textContent = c.line;
    const r = k.getBoundingClientRect(), w = tip.offsetWidth, x = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    tip.style.left = x + 'px'; tip.classList.add('on'); clearTimeout(tipT);
    if (!stay) tipT = setTimeout(() => tip.classList.remove('on'), 1300);
  }
  const tipOff = () => { if (tip.classList.contains('on') && !handIn.contains(document.activeElement)) { clearTimeout(tipT); tip.classList.remove('on'); } };
  window.addEventListener('pointerdown', tipOff, true); window.addEventListener('scroll', tipOff, {passive: true}); window.addEventListener('keydown', tipOff, true);
  handIn.addEventListener('focusin', e => { const k = e.target.closest('.cvn-hc'); if (k && k.matches(':focus-visible')) tipShow(k.dataset.cvn, true); });
  handIn.addEventListener('focusout', () => { clearTimeout(tipT); tip.classList.remove('on'); });
  /* a card on the table leans toward the finger */
  if (!RM) {
    const lean = e => { const k = e.target.closest && e.target.closest('.cvn-c'); if (!k) return; const r = k.getBoundingClientRect(); k.style.setProperty('--lx', Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2)).toFixed(2)); };
    spread.addEventListener('pointermove', lean); spread.addEventListener('pointerdown', lean);
  }
  const step = d => { const i = TURN.indexOf(CARD_OF[PAGE] || 'signs'); go(TURN[(i + d + TURN.length) % TURN.length], d); };

  /* the table: a card lifts off the velvet, then it is the page */
  spread.addEventListener('click', e => {
    const t = e.target.closest('.cvn-c'); if (!t) return;
    const id = t.dataset.cvn; lastId = id; sfx('pick'); buzz();
    if (t.tagName === 'A') {                              // The Take is a real link: the card lifts, then the door
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault(); t.classList.add('up');
      setTimeout(() => { t.classList.remove('up'); location.href = t.href; }, RM ? 0 : 170);
      return;
    }
    t.classList.add('up');
    setTimeout(() => { t.classList.remove('up'); go(id, 1); }, RM ? 0 : 170);
  });
  window.addEventListener('pageshow', e => { if (e.persisted) el.querySelectorAll('.cvn-c.up').forEach(k => k.classList.remove('up')); });
  /* the hand: tap a card to go to it; the one you are on goes back to its top */
  handIn.addEventListener('click', e => {
    const t = e.target.closest('.cvn-hc'); if (!t) return;
    if (Date.now() - swiped < 400) { e.preventDefault(); return; }
    const id = t.dataset.cvn; sfx('pick'); buzz();
    if (t.tagName === 'A') return;                        // The Take: a real link
    if (view === 'card' && id === curCard() && PAGE_OF[id]) { if (id === 'signs' && PAGE !== 'tonight') { quiet = true; try { setPage('tonight'); } finally { quiet = false; } } window.scrollTo(0, 0); return; }
    const a = TURN.indexOf(CARD_OF[PAGE] || 'signs'), b = TURN.indexOf(id);
    go(id, b < 0 || b > a ? 1 : -1);
  });
  handIn.addEventListener('keydown', e => {
    const ks = Array.from(handIn.querySelectorAll('.cvn-hc')), i = ks.indexOf(document.activeElement); if (i < 0) return;
    const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ks.length - 1 : -1;
    if (j < 0 || j >= ks.length || j === i) return;
    e.preventDefault(); ks[j].focus(); ks[j].scrollIntoView({block: 'nearest', inline: 'nearest'});
  });
  /* a sideways swipe on the title plate, or on the hand when all eight fit, turns to the next card. Never on the page itself:
     flyer rows and calendars inside already swipe sideways. */
  function swipeOn(node, ok){
    let x0 = null, y0 = 0, pid = null;
    node.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; x0 = e.clientX; y0 = e.clientY; pid = e.pointerId; });
    node.addEventListener('pointerup', e => {
      if (x0 === null || e.pointerId !== pid) return;
      const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) < 48 || Math.abs(dx) < 2 * Math.abs(dy) || !ok()) return;
      swiped = Date.now(); step(dx < 0 ? 1 : -1);
    });
    node.addEventListener('pointercancel', () => { x0 = null; });
  }
  swipeOn(plate, () => view === 'card' && !openSheet);
  swipeOn($('#cvn-cloth'), () => view === 'card' && !openSheet);
  swipeOn(handIn, () => view === 'card' && !openSheet && !handIn.classList.contains('ovf'));
  window.addEventListener('resize', () => { if (CVN.ok) { paint(); fitName(); } });

  /* the page's own code opened a tab (a link, a flyer's night, #me): that is a card */
  let restored = false;
  CVN.onPage = p => {
    if (view !== 'table' || quiet) return;
    // the one call that is not somebody going somewhere: the page putting Kin back because this tab was on it before the cards came up
    if (p === 'people' && PAGE0 === 'people' && !restored) { restored = true; return; }
    cardUp(true);
  };
  CVN.paint = paint;
  /* every press on a card page sounds, under the one switch */
  wall.addEventListener('pointerdown', e => { if (!CVN.ok || view !== 'card') return; const t = e.target.closest && e.target.closest('.mast button, #nights button, #day button, #day a[href], #day summary, #side button'); if (t && !t.disabled) sfx('pick'); }, true);
  document.addEventListener('pointerdown', e => { if (!CVN.ok) return; const t = e.target.closest && e.target.closest('.sp-videos button, .sp-videos a'); if (t) sfx('pick'); }, true);      // a member's videos: every key in the box sounds too

  /* start. A shared link (#e-, #s-, #ig-, #me, #cal) goes where it points; a reload inside a card stays in it; anything else
     opens on the Reading. The table shows at once, the cards are dealt when their pictures have loaded. */
  let kept = null; try { kept = sessionStorage.getItem('cvn-view'); } catch(e){}
  /* an address for "open on this card": wall/#c-stars (11/13, the Take page's hand uses it). The five page cards open as the
     page, with no table first, and the phone's own back key goes back where the link came from; WHISPERS and YOUR PALM are
     sheets and open over the table, the way their cards do. THE TAKE is its own page and has no address here. The address
     is tidied once it has been read, so a reload stays wherever you went next. */
  const cardAt = h => { const m = /^#c-([a-z]{3,12})$/i.exec(h || ''), id = m && m[1].toLowerCase(); return id && BYID[id] && !BYID[id].href ? id : null; };
  const wantCard = cardAt(ENTRY_HASH);
  function openAt(id, fresh){
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch(e){}
    if (!PAGE_OF[id] || !fresh) { go(id, 1); return; }          // a sheet, or a link tapped while this page was already open
    const land = () => { lastId = id; cardUp(false); quiet = true; try { setPage(PAGE_OF[id]); } finally { quiet = false; } window.scrollTo(0, 0); paint(); };
    if (LOGIN[id]) member(land); else land();
  }
  window.addEventListener('hashchange', e => { let h = location.hash; try { h = new URL(e.newURL).hash; } catch(err){} const id = cardAt(h); if (id) openAt(id, false); });
  const deep = /^#(e-|s-|ig-|me$|cal$)/i.test(ENTRY_HASH) || kept === 'card' || !!(wantCard && PAGE_OF[wantCard]);
  if (!deep) { coming = true; tableUp(false); }
  else { try { hist = !!(history.state && history.state.cvn === 'card'); } catch(e){} }
  if (wantCard) openAt(wantCard, true);
  const imgs = Array.from(document.querySelectorAll('#cvn img[data-src], #cvn-hand img[data-src]'));
  Promise.all(imgs.map(im => new Promise((ok, no) => {
    im.addEventListener('load', ok, {once: true}); im.addEventListener('error', () => no(new Error('did not load: ' + im.dataset.src)), {once: true});
    im.src = im.dataset.src;
    if (im.complete && im.naturalWidth > 0) ok();
  }))).then(() => {
    CVN.ok = true; coming = false; el.classList.add('ok'); html.classList.add('cvn-ok');
    document.querySelectorAll('.sp[data-bare="1"]').forEach(n => { n.dataset.skin = 'cards'; });      // a page nobody dressed, drawn before the cards were up: it wears the cards' look now
    renderTabs(); paint(); if (view === 'table') deal();
    /* the place is THE COVEN: the footer's word and the tab's title, for a member with the cards up (site text, nobody's own words) */
    try { const foot = wall.querySelector('.foot'); if (foot) { const tw = document.createTreeWalker(foot, NodeFilter.SHOW_TEXT); let nd; while ((nd = tw.nextNode())) if (/crypt/i.test(nd.nodeValue)) nd.nodeValue = nd.nodeValue.replace(/THE CRYPT|CRYPT/g, 'THE COVEN').replace(/the Crypt/g, 'the Coven').replace(/Crypt/g, 'Coven'); }
      document.title = document.title.replace(/THE CRYPT|CRYPT/g, 'THE COVEN').replace(/the Crypt/g, 'the Coven').replace(/Crypt/g, 'Coven'); } catch(e){ console.warn('coven cards: the footer kept its old word', e); }
  }, err => {
    console.error('coven cards: a picture did not load, so the tab bar and the pages stay as they were.', err);
    coming = false; html.classList.remove('cvn-sk', 'cvn-skw', 'cvn-skp', 'cvn-sks');
    if (view === 'table') { el.hidden = true; html.classList.remove('cvn-table'); under.forEach(n => { n.inert = false; }); view = 'card'; }
    if (pill && pill0) { pill.innerHTML = pill0.html; pill.setAttribute('href', pill0.href); pill.setAttribute('aria-label', pill0.label); delete pill.dataset.cvn; }
    try { sessionStorage.removeItem('cvn-view'); } catch(e){}
  });
})();
/*/cvn*/
}

/* ---------- the door: posting members only on the public page ----------
   The site is static, so the week's data ships sealed (AES-GCM) and the key lives in Supabase
   public.wall_keys behind RLS: approved posting members and the desk read it, nobody else does.
   A member's key is cached on their phone so the wall opens instantly; a background check
   drops it the moment their login stops being an approved one. */
const KKEY = 'wall-k';
const el = id => document.getElementById(id);
let SOCIAL = null;                 // app() fills this in; the door starts it once someone is in
let DOOR = {mode: null, payload: null};
/* THE DOOR IS AN INSTAGRAM (10/4, his call: "instead of a code lets do they can only make an account if they have an
   instagram. and 1 account per instagram"; asked how a handle gets proven he picked "trust the handle"). No member code.
   The database's wall_join() is the door (migration 035): it answers in / need / taken / slow.
   THE DOOR LOOKS FIRST (049, 10/29, his ask: "make sure they're real people"): a new handle answers 'wait' until the desk
   has looked at it on the board (LET IN / TURN AWAY). Turned away reads 'wait' too, forever (a no is never announced).
   LOOK AFTER (050, his call minutes later: "let them in first ... we'll do a vet afterwards"): the door is OPEN, so a new
   handle answers 'in' and the desk checks it after (KEEP / REMOVE on the board). 'wait' only comes back if the door is
   set to look first again, or for somebody turned away while it looked.
   igNorm reads a handle the way the database does: "@Ana.Reyes" and the pasted profile link are both ana.reyes. */
const igNorm = v => { const x = String(v || '').trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, '').replace(/[/?#].*$/, '').replace(/^@+/, ''); return /^[a-z0-9._]{1,30}$/.test(x) ? x : ''; };
const JOIN_SAYS = {
  need: 'Put your Instagram in. It is the way in.',
  taken: 'That Instagram already has an account. If it is yours, log in with that account. If not, use your own.',
  slow: 'Too many tries. Give it an hour.',
  closed: 'This account is closed.',            // 044: they closed it themselves (Open it back up), or the desk did ('shut')
  shut: 'This account is closed.'
};
// Log in goes to /join/ and comes back to the flyer, the page or the calendar they were sent (only those three shapes ride along)
const loginHref = () => '../join/?next=wall' + (/^#(e-[a-z0-9]{1,40}|s-[0-9a-f]{10}|cal|ig-[A-Za-z0-9_-]{5,40})$/i.test(ENTRY_HASH) ? '&h=' + encodeURIComponent(ENTRY_HASH.slice(1)) : '');
function lockToast(msg, ms){ const t = el('toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(lockToast.t); lockToast.t = setTimeout(() => t.classList.remove('on'), ms || 2600); }
function lock(kind, msg){
  const nights = el('nights'); if (nights) nights.hidden = true;
  const sb = el('srchbtn'); if (sb) sb.hidden = true;        // Search only works inside the open Crypt (its listener lives in app())
  const sub = el('sub'); if (sub) sub.innerHTML = '<b>Every flyer this week</b> · SA · SMTX · ATX';
  const fine = '<p class="lock-fine">One account per Instagram. Your @ shows on your page.</p>';
  let body = '';
  if (kind === 'out') {
    body = `<h2>Members only</h2>
      <p>Every flyer in San Antonio, San Marcos and Austin, one night at a time, and the main events coming up. Plan your night, see who's going, vote the vibe. Free. All it takes is a real Instagram. We look at every one, and fake ones get closed.</p>
      <form class="lock-form" id="join-form" novalidate>
        <div class="step" id="step-2">
          <label for="wall-ig">Your Instagram</label>
          <input id="wall-ig" name="ig" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="@handle" maxlength="80" required>
          <label for="wall-name">Your name <small>(shows when you mark going)</small></label>
          <input id="wall-name" name="name" autocomplete="nickname" maxlength="40" required>
          <label for="wall-email">Email</label>
          <input id="wall-email" name="email" type="email" autocomplete="email" autocapitalize="none" required>
          <label for="wall-pw">Password <small>(8+ characters)</small></label>
          <input id="wall-pw" name="pw" type="password" autocomplete="new-password" minlength="8" required>
          <label class="sw lock-sw"><span>Show me in the Coven<small>your page and your name on going lists</small></span><input type="checkbox" id="wall-show" checked></label>
          <button type="submit" class="primary lock-go" id="join-go">Join the Coven</button>
        </div>
        <p class="lock-msg" id="join-msg" role="alert"></p>
      </form>
      <a class="btn lock-alt" href="${esc2(loginHref())}">Already in? Log in</a>${fine}`;
  } else if (kind === 'ig') {
    body = `<h2>One more step</h2><p>${esc2(msg || "You're logged in. Put your Instagram in and the Coven opens.")}</p>
      <form class="lock-form" id="ig-form" novalidate>
        <label for="wall-ig2">Your Instagram</label>
        <input id="wall-ig2" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="@handle" maxlength="80" required>
        <button type="submit" class="primary lock-go" id="ig-go">Open the Coven</button>
        <p class="lock-msg" id="ig-msg" role="alert"></p>
      </form>
      <button type="button" class="btn lock-alt" id="wall-out">Log out</button>${fine}`;
  } else if (kind === 'ban') {
    // a banned account: wall_join refuses it before anything else (035), so the Instagram box would only promise a door that stays shut
    body = `<h2>The Coven is closed</h2><p>This account can't join the Coven.</p>
      <button type="button" class="btn lock-alt" id="wall-out">Log out</button>`;
  } else if (kind === 'closed') {
    // they closed it themselves (044 account_close): a hide, nothing deleted, so opening it again puts everything back
    body = `<h2>This account is closed</h2><p>You closed it. Nothing was deleted. Open it again and it all comes back.</p>
      <button type="button" class="primary lock-go" id="wall-reopen">Open it back up</button>
      <p class="lock-msg" id="reopen-msg" role="alert"></p>
      <button type="button" class="btn lock-alt" id="wall-out">Log out</button>`;
  } else if (kind === 'shut') {
    // closed by the desk: the same words as the ban lock, and it never says who
    body = `<h2>This account is closed</h2><p>Log out below.</p>
      <button type="button" class="btn lock-alt" id="wall-out">Log out</button>`;
  } else if (kind === 'door') {
    // 049: at the door until the desk has looked at their Instagram. Turned away reads exactly this (a no is never announced).
    body = `<h2>Waiting for a look</h2><p>Every Instagram gets looked at before the Coven opens. Yours is in line. Check back soon.</p>
      <button type="button" class="primary lock-go" id="wall-check">Check again</button>
      <p class="lock-msg" id="door-msg" role="alert"></p>
      <button type="button" class="btn lock-alt" id="wall-out">Log out</button>`;
  } else {
    const copy = {
      err:  ["Couldn't open it right now", 'That did not answer. Check your signal and try again.', 'Try again'],
      old:  ['Update your phone', 'The Coven needs a newer browser to open. Update iOS or Chrome, then try again.', 'Try again'],
      busy: ['Opening the Coven', 'Checking your login.', '']
    }[kind];
    body = `<h2>${copy[0]}</h2><p>${copy[1]}</p>${copy[2] ? `<button type="button" class="primary lock-go" onclick="location.reload()">${copy[2]}</button>` : ''}`;
  }
  el('day').innerHTML = `<section class="lock${kind === 'busy' ? ' busy' : ''}" aria-live="polite">
    <div class="lock-art" aria-hidden="true"></div><div class="lock-body">${body}</div></section>`;
  wireLock(kind);
}
const esc2 = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function wireLock(kind){
  if (kind === 'out') {
    const say = t => { el('join-msg').textContent = t || ''; };
    el('join-form').addEventListener('submit', async e => {
      e.preventDefault();
      const name = el('wall-name').value.trim(), ig = igNorm(el('wall-ig').value);
      const email = el('wall-email').value.trim(), pw = el('wall-pw').value, show = el('wall-show').checked;
      if (!ig) { say(el('wall-ig').value.trim() ? 'That does not look like an Instagram handle. Letters, numbers, dots and underscores.' : JOIN_SAYS.need); el('wall-ig').focus(); return; }
      if (!name) { say('Put a name in. It shows when you mark going.'); return; }
      if (!/^\S+@\S+\.\S+$/.test(email)) { say('That email does not look right.'); return; }
      if (pw.length < 8) { say('Use at least 8 characters for the password.'); return; }
      if (!window.OTP || !OTP.configured) { say('The door is not answering. Check your signal.'); return; }
      const go = el('join-go'); go.disabled = true; go.textContent = 'Joining...';
      try {
        // made: this form just made the login (a session came straight back). An email already in use signs in to the account it had,
        // with the name it had, so the name line below is only for a new login.
        let made = false;
        try { await OTP.signUp(email, pw, name, '', ig, 'wall'); made = !!(await signedIn()); }
        catch (err) {
          if (/already|registered|exists/i.test(err.message || '')) await OTP.signIn(email, pw);
          else throw err;
        }
        if (!made && !(await signedIn())) await OTP.signIn(email, pw);
        // a no at the door must not dead-end: the login exists now, so they land on the one box that fixes it
        const got = await joinAndOpen(ig, show, say);
        if (got === 'taken') lock('ig', "You're signed up, but that Instagram already has an account. If it is yours, log out and log in with that one. If not, put your own in.");
        else if (got === 'need') lock('ig');
        else if (got === 'closed' || got === 'shut' || got === 'door') lock(got);
        else if (got === 'open') {
          // the name guard hands a posting member's (or the house's) name back as something else: say what they are called now
          let now = null; try { const a = OTP.account ? await OTP.account() : null; now = a && a.name; } catch(e){}
          if (made && now && now.trim() !== name) lockToast(`That name is taken, so you're ${now} for now. Change it on Your account.`, 6000);
        }
      } catch (err) {
        say(/invalid login|credentials/i.test(err.message || '') ? 'That email already has an account. Use its password, or log in below.' : (err.message || 'That did not go through. Try again.'));
      } finally { go.disabled = false; go.textContent = 'Join the Coven'; }
    });
  }
  if (kind === 'ig') {
    const say = t => { el('ig-msg').textContent = t || ''; };
    el('ig-form').addEventListener('submit', async e => {
      e.preventDefault();
      const ig = igNorm(el('wall-ig2').value);
      if (!ig) { say(el('wall-ig2').value.trim() ? 'That does not look like an Instagram handle. Letters, numbers, dots and underscores.' : JOIN_SAYS.need); return; }
      const go = el('ig-go'); go.disabled = true;
      let got; try { got = await joinAndOpen(ig, true, say); } finally { go.disabled = false; }
      if (got === 'closed' || got === 'shut' || got === 'door') lock(got);
    });
  }
  if (kind === 'door') {
    // 049: Check again asks the door once more. Let in: the Crypt opens right here. Still waiting: one quiet line.
    const say = t => { el('door-msg').textContent = t || ''; };
    el('wall-check').addEventListener('click', async e => {
      const b = e.currentTarget; b.disabled = true; say('');
      let got; try { got = await joinAndOpen(null, true, say); } finally { b.disabled = false; }
      if (got === 'door') say("Still at the door. You'll get in once your Instagram has been looked at.");
      else if (got === 'closed' || got === 'shut') lock(got);
      else if (got === 'need' || got === 'taken') lock('ig');
    });
  }
  if (kind === 'closed') {
    const say = t => { el('reopen-msg').textContent = t || ''; };
    el('wall-reopen').addEventListener('click', async e => {
      const b = e.currentTarget; b.disabled = true; say('');
      let r = null;
      try { r = OTP.reopenMyAccount ? await OTP.reopenMyAccount() : (await OTP.sb().rpc('account_reopen')).data; } catch(err){ r = null; }
      b.disabled = false;
      if (r === 'shut') { lock('shut'); return; }
      if (r !== 'open') { say('That did not go through. Try again.'); return; }
      const got = await joinAndOpen(null, true, say);
      if (got === 'open') lockToast('Open again. Welcome back.');
      else if (got === 'closed' || got === 'shut' || got === 'door') lock(got);
      else if (got === 'need' || got === 'taken') lock('ig');
    });
  }
  if (kind === 'ig' || kind === 'ban' || kind === 'closed' || kind === 'shut' || kind === 'door') el('wall-out').addEventListener('click', async () => { try { await OTP.signOut(); } catch(e){} setK(null); location.reload(); });
}
/* the door. Returns open / taken / need / door / err, and says why in the box it was handed. */
async function joinAndOpen(ig, show, say){
  const c = OTP.sb();
  let r; try { r = await c.rpc('wall_join', {p_ig: ig || null}); } catch (e) { r = {error: e}; }
  if (r.error) { say(/can.t join/i.test(r.error.message || '') ? "This account can't join the Coven." : 'That did not answer. Try again in a second.'); return 'err'; }
  // 049: at the door. Their "Show me in the Crypt" pick is kept now (the database takes it while they wait).
  if (r.data === 'wait') {
    if (show === false) { try { await c.rpc('wall_set_show', {p_show: false}); } catch(e){} }
    return 'door';
  }
  if (r.data !== 'in') { say(JOIN_SAYS[r.data] || 'That did not go through. Try again.'); return ['taken', 'need', 'closed', 'shut'].includes(r.data) ? r.data : 'err'; }
  try { localStorage.removeItem('wall-code-pending'); } catch(e){}       // left behind by the page from before 10/4
  if (show === false) { try { await c.rpc('wall_set_show', {p_show: false}); } catch(e){} }
  const ok = await unlock();
  if (ok !== 'open' && ok !== 'reload') say(ok === 'old' ? 'Update your browser, then try again.' : 'You are in, but the Coven did not open. Pull to refresh.');
  return ok === 'open' ? 'open' : 'err';
}
function bytes(hex){ return new Uint8Array(hex.match(/../g).map(h => parseInt(h, 16))); }
function b64(x){ return Uint8Array.from(atob(x), c => c.charCodeAt(0)); }
async function unseal(sealed, hex){
  const key = await crypto.subtle.importKey('raw', bytes(hex), 'AES-GCM', false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:b64(sealed.iv)}, key, b64(sealed.ct));
  if (sealed.z === 'gzip') {
    if (typeof DecompressionStream === 'undefined') { const e = new Error('old browser'); e.old = true; throw e; }
    return JSON.parse(await new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  }
  return JSON.parse(new TextDecoder().decode(pt));
}
function getK(){ try { return localStorage.getItem(KKEY); } catch(e){ return null; } }
// the saved login (supabase-js keeps it as sb-<project>-auth-token). With none, this phone is signed out: the kept key must not open
// the Crypt for whoever holds it next, even for the second before the login check sends it to the lock. Offline members still have theirs.
function hasLogin(){ try { for (let i = 0; i < localStorage.length; i++) if (/^sb-[a-z0-9]+-auth-token$/.test(localStorage.key(i) || '')) return true; return false; } catch(e){ return true; } }
// no key = nobody in on this phone: his fixes (members only, migration 045) go with it
function setK(k){ try { if (k) localStorage.setItem(KKEY, k); else { localStorage.removeItem(KKEY); localStorage.removeItem('wall-fix'); } } catch(e){} }
let opened = false;
function openWall(D){ if (opened) return; opened = true; const n = el('nights'); if (n) n.hidden = false; const sb = el('srchbtn'); if (sb) sb.hidden = false; app(D); }
async function signedIn(){
  if (!window.OTP || !OTP.configured) return undefined;
  const c = OTP.sb(); if (!c) return undefined;
  const { data, error } = await c.auth.getUser();
  if (error && !/session/i.test(error.message || '')) throw error;
  return data && data.user ? data.user : null;
}
async function unlock(){
  const {mode, payload} = DOOR;
  try {
    if (mode === 'gated') {
      const r = await OTP.sb().rpc('is_wall_member');
      if (r.error) throw r.error;
      if (r.data !== true) return 'nokey';
      if (!opened) openWall(payload);
    } else {
      const r = await OTP.sb().from('wall_keys').select('k').eq('id', 'wall').maybeSingle();
      if (r.error) throw r.error;
      if (!r.data || !r.data.k) return 'nokey';
      if (!opened) {
        let got;
        try { got = await unseal(payload, r.data.k); }
        catch(e){
          // saved first (10/13): a page saved before the key was rotated cannot open with the new key. The network has the new one.
          let tried = null; try { tried = sessionStorage.getItem('wall-b-key'); } catch(x){ tried = '1'; }
          if (!(e && e.old) && !tried) { try { sessionStorage.setItem('wall-b-key', '1'); } catch(x){} const s = new URLSearchParams(location.search); s.set('b', String(Date.now())); location.replace(location.pathname + '?' + s.toString() + location.hash); return 'reload'; }
          throw e;
        }
        openWall(got);
      }
      setK(r.data.k);
    }
    if (SOCIAL) SOCIAL.start();
    return 'open';
  } catch(e){ return e && e.old ? 'old' : 'err'; }
}
/* INSTAGRAM'S OWN BROWSER (10/13): a Crypt link tapped inside Instagram or Facebook opens in their in-app view, which keeps no
   saved login, so a member lands on the lock every time. One line says so, with Copy link; hidden for the rest of the visit. */
function inApp(){
  const ua = navigator.userAgent || '';
  if (!/Instagram|FBAN|FBAV|FB_IAB|FBIOS|FB4A|FBMD|Messenger|Barcelona/i.test(ua) || el('inapp')) return;
  try { if (sessionStorage.getItem('wall-inapp-x')) return; } catch(e){}
  const ios = /iPhone|iPad|iPod/i.test(ua), app = /Instagram|Barcelona/i.test(ua) ? 'Instagram' : 'Facebook';
  const b = document.createElement('div'); b.className = 'inapp'; b.id = 'inapp'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Open this in your browser');
  b.innerHTML = `<p><b>Open in ${ios ? 'Safari' : 'Chrome'} to stay logged in.</b> ${app}'s browser forgets your login. Tap the &middot;&middot;&middot; menu and pick Open in ${ios ? 'external browser' : 'Chrome'}, or copy the link.</p>
    <div class="inapp-a"><button type="button" class="inapp-copy">Copy link</button><button type="button" class="inapp-x" aria-label="Hide this">✕</button></div>`;
  const w = el('wall'), at = el('nights');
  if (!w || !at) return;
  w.insertBefore(b, at);
  b.querySelector('.inapp-copy').addEventListener('click', () => {
    const u = location.href, done = () => lockToast('Link copied. Paste it in ' + (ios ? 'Safari.' : 'Chrome.'));
    try { navigator.clipboard.writeText(u).then(done, () => lockToast(u, 6000)); } catch(e){ lockToast(u, 6000); }
  });
  b.querySelector('.inapp-x').addEventListener('click', () => { try { sessionStorage.setItem('wall-inapp-x', '1'); } catch(e){} b.remove(); });
}
async function door(mode, payload){
  DOOR = {mode, payload};
  inApp();
  const cached = mode === 'sealed' ? (hasLogin() ? getK() : (setK(null), null)) : null;
  if (cached) {
    try { openWall(await unseal(payload, cached)); } catch(e){ if (e && e.old) { lock('old'); return; } setK(null); }
  }
  const afterScripts = () => new Promise(r => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r, {once:true}) : r());
  await afterScripts();
  if (!opened) lock('busy');
  let user;
  try { user = await signedIn(); } catch(e){ user = undefined; }
  if (user === undefined) { if (!opened) lock('err'); return; }      // offline or the backend hiccuped: keep what is open
  if (!user) { setK(null); if (opened) { location.reload(); return; } lock('out'); return; }
  const ok = await unlock();
  if (ok === 'open' || ok === 'reload') return;
  if (ok === 'nokey') {
    setK(null); if (opened) { location.reload(); return; }
    // Logged in, not in the Crypt. An account that already carries an Instagram (it knocked on /join/, say) walks
    // straight in; one with none is asked for it. A no here is quiet: the form says the rest.
    let got = null;
    try { const r = await OTP.sb().rpc('wall_join', {p_ig: null}); got = r.error ? (/can.t join/i.test(r.error.message || '') ? 'ban' : null) : r.data; } catch(e){}
    if (got === 'in' && (await unlock()) === 'open') return;
    // 049: 'wait' = at the door (the desk has not looked at their @ yet, or said no: the same lock either way)
    lock(got === 'ban' || got === 'closed' || got === 'shut' ? got : got === 'wait' ? 'door' : 'ig');
    return;
  }
  if (!opened) lock(ok === 'old' ? 'old' : 'err');
}

/* the offline worker: the page and the flyers open with no signal, Add to calendar opens the phone's own sheet.
   (These lines went missing in the 10/2 door rewrite; nobody who first opened the page after that got a worker.) */
if (el('wall') && el('wall').dataset.host === 'site' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__wallPrompt = e; const b = el('install'); if (b) b.hidden = false; });

/* 0TP EDGE DECOUPLED LOADER (Slice 2): fetches tiny manifest.json + external AES-256-GCM data.<build>.enc.json,
   caches the encrypted bundle in Cache API for instant offline reopen, and falls back seamlessly to local data.enc.json. */
async function bootRemote(cfg){
  const urls = [cfg.manifest, cfg.fallback_manifest].filter(Boolean);
  const CACHE_NAME = 'wall-data-v1';
  let man = null, base = '';
  for (const u of urls) {
    try {
      const r = await fetch(u + (u.includes('?') ? '&' : '?') + 't=' + Math.floor(Date.now() / 30000), {cache: 'no-store'});
      if (r.ok) {
        man = await r.json();
        base = u.replace(/[^/]+$/, '');
        break;
      }
    } catch (e) {}
  }
  const abs = (p, b) => /^https?:\/\//i.test(p) ? p : new URL(p, new URL(b || location.href, location.href)).href;
  let payload = null;
  if (man && man.data) {
    const dataUrl = abs(man.data, base);
    window.__WALL_MANIFEST__ = man;
    window.__WALL_MANIFEST_BASE__ = base;
    try {
      const c = 'caches' in window ? await caches.open(CACHE_NAME) : null;
      const hit = c ? await c.match(dataUrl) : null;
      if (hit) {
        payload = await hit.json();
      } else {
        const r = await fetch(dataUrl, {mode: 'cors'});
        if (r.ok) {
          if (c) { try { await c.put(dataUrl, r.clone()); } catch (e) {} }
          payload = await r.json();
        }
      }
    } catch (e) {}
  }
  if (!payload && cfg.fallback_data) {
    try {
      const r = await fetch(cfg.fallback_data, {cache: 'no-cache'});
      if (r.ok) payload = await r.json();
    } catch (e) {}
  }
  if (!payload && 'caches' in window) {
    try {
      const c = await caches.open(CACHE_NAME);
      const ks = await c.keys();
      if (ks.length) {
        const last = await c.match(ks[ks.length - 1]);
        if (last) payload = await last.json();
      }
    } catch (e) {}
  }
  if (payload) {
    if (man && man.img_base) window.__WALL_IMG_BASE__ = man.img_base;
    if (man && man.search) window.__WALL_SEARCH_URL__ = abs(man.search, base);
    door('sealed', payload);
  } else {
    lock('err');
  }
}

const plain = el('wall-data'), gated = el('wall-gated'), sealed = el('wall-sealed'), remote = el('wall-remote');
if (plain) app(JSON.parse(plain.textContent));
else if (remote) bootRemote(JSON.parse(remote.textContent));
else if (sealed) door('sealed', JSON.parse(sealed.textContent));
else if (gated) door('gated', JSON.parse(gated.textContent));
})();
