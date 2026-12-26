const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[ch]);
const zone = 'America/Chicago';
const dateFormat = new Intl.DateTimeFormat('en-CA', {timeZone:zone, year:'numeric', month:'2-digit', day:'2-digit'});
const timeFormat = new Intl.DateTimeFormat('en-US', {timeZone:zone, hour:'numeric', minute:'2-digit'});
const dayFormat = new Intl.DateTimeFormat('en-US', {timeZone:zone, weekday:'short', month:'short', day:'numeric'});
const dateOf = ms => dateFormat.format(ms);
const when = ms => dayFormat.format(ms) + ' · ' + timeFormat.format(ms);
const offsetFormat = new Intl.DateTimeFormat('en-US', {timeZone:zone, timeZoneName:'longOffset'});
const minute = 60000;
const categories = ['Work','Money','School','Creative','Personal','Travel','Events','Jobs'];
const category = q => q.category || ({work:'Work', trip:'Travel', show:'Events', maybe:'Events', call:'Jobs'})[q.kind] || 'Personal';
function at(date, time) {
  const wall = Date.parse(date + 'T' + time + ':00Z');
  const offset = offsetFormat.formatToParts(wall).find(part => part.type === 'timeZoneName').value.slice(3);
  return Date.parse(date + 'T' + time + ':00' + offset);
}
function nextDay(date) {
  return new Date(Date.parse(date + 'T12:00:00Z') + 86400000).toISOString().slice(0,10);
}
function remaining(ms) {
  const minutes = Math.ceil(ms / minute);
  if (minutes > 1440) return Math.floor(minutes / 1440) + 'd ' + Math.floor(minutes % 1440 / 60) + 'h';
  if (minutes >= 60) return Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm';
  return Math.max(0,minutes) + ' min';
}
function link(url,label) {
  return '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + escape(label) + '</a>';
}
function action(name, label, id='') {
  return '<button data-action="' + name + '" data-id="' + escape(id) + '">' + escape(label) + '</button>';
}
function directions(destination, stops=[]) {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api','1');
  url.searchParams.set('travelmode','driving');
  url.searchParams.set('destination', destination);
  if (stops.length) url.searchParams.set('waypoints',stops.map(stop => stop.q).join('|'));
  return url.href;
}
function calendarUrl(item) {
  const url = new URL('https://calendar.google.com/calendar/render');
  const stamp = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g,'');
  url.searchParams.set('action','TEMPLATE');
  url.searchParams.set('text',item.step.title + ' · ' + item.quest.title);
  url.searchParams.set('dates',stamp(item.start) + '/' + stamp(item.end));
  if (item.step.go && item.step.go !== 'Home') url.searchParams.set('location',item.step.go);
  url.searchParams.set('details',item.step.line || '');
  return url.href;
}
function timeline(quests, state) {
  const items = [];
  for (const quest of quests) {
    const path = quest.paths?.find(p => p.id === state.paths[quest.id]) || quest.paths?.[0];
    const steps = [...(path?.steps || []), ...quest.steps];
    let date = quest.date;
    let previous = -1;
    const entries = steps.map(step => {
      const hour = Number(step.t.slice(0,2));
      if (hour < previous - 6) date = nextDay(date);
      previous = hour;
      const id = [quest.id,path?.id || '',step.t,step.title].join(':');
      const start = at(date,step.t);
      const end = step.end ? at(step.end < step.t ? nextDay(date) : date,step.end) : null;
      return {id,quest,step,start,end,done:!!state.ticks[id],started:!!state.started[id]};
    });
    entries.forEach((item,index) => {
      item.end = state.extended[item.id] || item.end || entries[index+1]?.start || item.start + 30 * minute;
      items.push(item);
    });
  }
  return items.sort((a,b) => a.start - b.start);
}
function recommend(items, now) {
  const open = items.filter(x => !x.done && x.end > now && x.quest.kind !== 'maybe');
  const active = open.filter(x => x.start <= now);
  const fixed = active.find(x => !x.quest.flexible);
  if (fixed) return [fixed, 'Scheduled now'];
  const upcoming = open.find(x => !x.quest.flexible && x.start > now);
  const free = (upcoming?.start ?? Infinity) - now;
  const fit = active.filter(x => x.quest.flexible && x.quest.minutes * minute <= Math.min(free,x.end-now))
    .sort((a,b) => Number(b.started) - Number(a.started) || b.quest.priority - a.quest.priority || a.end - b.end);
  if (fit[0]) return [fit[0], upcoming ? 'Fits before ' + when(upcoming.start) : 'Highest priority available'];
  if (upcoming) return [upcoming, 'Next scheduled quest'];
  return [open[0], 'Next quest'];
}

export function start(config, state, crew, save) {
  const view = document.getElementById('view');
  const soundButton = document.getElementById('sound');
  const feedback = document.getElementById('feedback');
  let page = 'now';
  let filter = 'All';
  let day = null;
  let month = dateOf(Date.now()).slice(0,7);
  let items = [];
  let focus = null;
  let displayed = null;
  let timeBoundary = Infinity;
  let audio;
  let selectedMap = null;
  const quests = () => [...config.quests, ...state.added];
  const itemById = id => items.find(item => item.id === id);
  const status = (x, now) => x.done ? 'Done' : x.end <= now ? 'Expired' : x.started ? 'In progress' : x.start > now ? 'Upcoming' : 'Ready';
  function sound() {
    soundButton.textContent = state.sound ? 'Sound on' : 'Sound off';
    if (!state.sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    const signal = audio.createOscillator();
    const gain = audio.createGain();
    signal.frequency.value = 740;
    gain.gain.setValueAtTime(0.06, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.09);
    signal.connect(gain).connect(audio.destination);
    signal.start();
    signal.stop(audio.currentTime + 0.1);
  }
  soundButton.textContent = state.sound ? 'Sound on' : 'Sound off';
  function contacts(person, questId) {
    const venue = crew.venue?.[questId];
    const message = "Hey " + person.name.split(' ')[0] + ", it's Gianni, Markey's PRN tech" + (venue ? ', on today at ' + venue : '') + '.';
    return '<div class="row">' + link('tel:' + person.phone,'Call') +
      (person.officeOnly ? '' : link('sms:' + person.phone + '?body=' + encodeURIComponent(message),'Text')) +
      (person.email ? link('mailto:' + person.email,'Email') : '') + '</div>';
  }
  function details(item) {
    const {step,quest,id} = item;
    const person = crew?.people.find(p => p.id === crew.dayOf[quest.id]);
    let html = step.line ? '<p>' + escape(step.line) + '</p>' : '';
    if (step.warn) html += '<p class="warn">' + escape(step.warn) + '</p>';
    html += '<div class="row route">';
    if (step.go) {
      html += link(directions(step.go,step.stops),'Go to Maps');
      if (step.go !== 'Home') html += action('map',selectedMap === id ? 'Hide map' : 'Preview map',id);
    }
    for (const extra of step.links || []) {
      if (/^https?:\/\//i.test(extra.url)) html += link(extra.url,extra.label);
    }
    html += link(calendarUrl(item),'Google Calendar') + '</div>';
    if (selectedMap === id && step.go) {
      html += '<iframe title="Map preview" referrerpolicy="no-referrer" src="https://maps.google.com/maps?q=' + encodeURIComponent(step.go) + '&amp;z=15&amp;output=embed"></iframe>';
    }
    for (const p of step.park || []) {
      html += '<p>' + link('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.q),(p.paid ? 'Paid · ' : 'Free · ') + p.name) + ' ' + escape(p.note) + '</p>';
    }
    if (person) html += '<p>' + escape(person.name) + ' · ' + escape(person.role) + '</p>' + contacts(person,quest.id);
    return html;
  }
  function controls(item, now) {
    if (item.done) return action('undo','Undo done',item.id);
    if (item.end <= now) return action('extend','Extend 30 min',item.id) + action('later','Keep expired',item.id);
    return (item.started || !item.quest.flexible ? '' : action('start','Start',item.id)) + action('done','Done',item.id);
  }
  function card(item, now) {
    return '<article class="card"><span class="label">' + escape(when(item.start)) + ' · ' + status(item,now) +
      '</span><h3>' + escape(item.step.title) + '</h3>' + details(item) + '<div class="row">' + controls(item,now) + '</div></article>';
  }
  function briefing(now) {
    const [pick, reason] = recommend(items,now);
    const item = itemById(focus) || pick;
    displayed = item;
    if (!item) return '<div class="folder"><h1>All clear</h1><p>Add a quest or review the plan.</p>' + action('page','Add quest','add') + action('page','Full plan','plan') + '</div>';
    const next = items.find(x => x !== item && !x.done && x.start >= item.start && x.end > now && x.quest.kind !== 'maybe');
    const timer = item.end <= now && !item.done ? '<span class="expired">Expired</span>' :
      '<img src="timer.jpg?v=336cc65" alt=""><span data-timer></span>';
    return '<div class="folder"><p class="kicker">' + escape(category(item.quest)) + ' / ' + escape(focus ? status(item,now) : reason) + '</p>' +
      '<h1>' + escape(item.step.title) + '</h1><div id="timer">' + timer + '</div>' +
      '<p>' + (item.quest.title === item.step.title ? '' : escape(item.quest.title) + ' · ') + (item.quest.flexible ? item.quest.minutes + ' min task' : escape(when(item.start))) + '</p>' +
      '<div class="row">' + controls(item,now) + '</div>' + details(item) +
      (next ? '<div class="next"><span class="label">Next up · ' + escape(when(next.start)) + '</span><h3>' + escape(next.step.title) + '</h3></div>' : '') +
      action('page','Full plan','plan') + '</div>';
  }
  function plan(now) {
    const choices = ['All','Expired','Done',...categories];
    let html = '<h2>Plan</h2><div class="row filters">' + choices.map(name =>
      '<button data-action="filter" data-id="' + name + '" aria-pressed="' + (name === filter) + '">' + name + '</button>').join('') + '</div>';
    let matches = 0;
    const groups = quests().sort((a,b) => a.date.localeCompare(b.date));
    if (filter === 'All') {
      const active = new Set(items.filter(x => !x.done && x.end > now).map(x => x.quest));
      groups.sort((a,b) => Number(active.has(b)) - Number(active.has(a)));
    }
    for (const quest of groups) {
      const group = items.filter(x => x.quest === quest);
      const visible = group.filter(x => filter === 'All' || filter === status(x,now) || category(quest) === filter);
      if (!visible.length) continue;
      matches++;
      const done = group.filter(x => x.done).length;
      html += '<details data-group="' + escape(quest.id) + '"' + (group.some(x => x.id === focus) ? ' open' : '') +
        '><summary>' + escape(quest.title) + ' · ' + done + '/' + group.length + ' done</summary><p>' + escape(quest.sub) + '</p>';
      if (quest.paths) {
        const chosen = state.paths[quest.id] || quest.paths[0].id;
        html += '<div class="row">' + quest.paths.map(path =>
          '<button data-action="path" data-id="' + escape(quest.id) + '" data-path="' + escape(path.id) + '" aria-pressed="' + (path.id === chosen) + '">' + escape(path.name) + '</button>').join('') + '</div>';
        html += '<p>' + escape(quest.paths.find(path => path.id === chosen)?.blurb) + '</p>';
      }
      const stops = [...new Set(group.map(x => x.step.go).filter(dest => dest && dest !== 'Home'))];
      if (stops.length > 1) {
        const url = new URL(directions(stops.at(-1),stops.slice(1,-1).map(q => ({q}))));
        url.searchParams.set('origin',stops[0]);
        html += link(url.href,'Full route');
      }
      html += visible.map(item => card(item,now)).join('');
      for (const tip of [...(quest.wx || []), ...(quest.tips || [])]) html += '<p>' + escape(tip) + '</p>';
      html += '</details>';
    }
    if (!matches) html += '<p>No matching quests.</p>';
    return html;
  }
  function calendar(now) {
    const first = new Date(month + '-01T00:00:00Z');
    const label = first.toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
    const count = new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
    let html = '<div class="month">' + action('month','Prev','-1') + '<h2>' + label + '</h2>' + action('month','Next','1') + '</div>';
    html += '<div class="calendar">' + ['S','M','T','W','T','F','S'].map(d => '<b>' + d + '</b>').join('');
    html += '<span></span>'.repeat(first.getUTCDay());
    for (let d = 1; d <= count; d++) {
      const date = month + '-' + String(d).padStart(2,'0');
      const total = items.filter(x => dateOf(x.start) === date).length;
      html += '<button class="' + (total ? 'has' : '') + '" aria-pressed="' + (date === day) +
        '" data-action="day" data-id="' + date + '">' + d + (total ? '<small>' + total + '</small>' : '') + '</button>';
    }
    html += '</div>';
    if (day) html += items.filter(x => dateOf(x.start) === day).map(x => card(x,now)).join('') || '<p>No quests that day.</p>';
    return html;
  }
  function crewList() {
    if (!crew) return '<h2>Crew</h2><p>Open your original crew link in this browser and unlock the log to restore contacts.</p>';
    return '<h2>Crew</h2>' + [...crew.people].sort((a,b) => a.rank-b.rank).map(p =>
      '<article class="card"><h3>' + escape(p.name) + '</h3><p>' + escape(p.role) + ' · ' + escape(p.boss) +
      '</p><p>' + escape(p.textFor) + '</p>' + contacts(p) + '</article>').join('');
  }
  function addForm(now) {
    return '<h2>Add quest</h2><form id="add"><label>Objective<input name="title" required maxlength="120" autocomplete="off"></label>' +
      '<label>Category<select name="category">' + categories.map(c => '<option>' + c + '</option>').join('') + '</select></label>' +
      '<div class="fields"><label>Date<input type="date" name="date" required value="' + dateOf(now) + '"></label>' +
      '<label>Deadline<input type="time" name="due" required value="23:59"></label></div>' +
      '<label><input type="checkbox" name="fixed"> Fixed appointment</label>' +
      '<label id="start-time" hidden>Start time<input type="time" name="start" value="09:00"></label>' +
      '<div class="fields"><label>Minutes<input type="number" name="minutes" min="1" max="1440" value="15" required></label>' +
      '<label>Priority<select name="priority"><option value="2">Normal</option><option value="3">High</option><option value="1">Low</option></select></label></div>' +
      '<label>Notes<textarea name="line" maxlength="500"></textarea></label><label>Destination<input name="go" maxlength="180"></label>' +
      '<button class="primary">Save quest</button></form>';
  }
  function render() {
    const now = Date.now();
    const opened = [...view.querySelectorAll('details[open]')].map(el => el.dataset.group);
    items = timeline(quests(),state);
    timeBoundary = Math.min(Infinity, ...items.flatMap(x => [x.start,x.end]).filter(ms => ms > now));
    view.className = page === 'now' ? 'mission' : '';
    view.innerHTML = ({now:briefing, plan, calendar, crew:crewList, add:addForm})[page](now);
    document.querySelectorAll('nav button').forEach(button => button.setAttribute('aria-current',button.dataset.page === page));
    view.querySelectorAll('details').forEach(el => { if (opened.includes(el.dataset.group)) el.open = true; });
    if (page === 'add') {
      const form = view.querySelector('form');
      form.elements.fixed.onchange = () => {
        const fixed = form.elements.fixed.checked;
        view.querySelector('#start-time').hidden = !fixed;
        form.elements.start.required = fixed;
        form.elements.minutes.disabled = fixed;
        form.elements.priority.disabled = fixed;
      };
    }
    tick();
  }
  function tick() {
    const now = Date.now();
    if (page === 'now' && displayed && !displayed.done && displayed.end <= now && view.querySelector('[data-timer]')) {
      focus = displayed.id;
      render();
      return;
    }
    if (page !== 'add' && now >= timeBoundary) {
      if (page === 'now' && focus && items.some(x => !x.done && !x.quest.flexible && x.start <= now && x.end > now)) focus = null;
      render();
      return;
    }
    const element = view.querySelector('[data-timer]');
    if (!element) return;
    const item = displayed;
    element.textContent = item.start > now ? 'Starts ' + when(item.start) :
      remaining(item.end-now) + ' left · ' + timeFormat.format(item.end);
  }
  function navigate(destination) {
    page = destination;
    focus = null;
    selectedMap = null;
    filter = 'All';
    feedback.textContent = '';
    if (page === 'calendar') day = dateOf(Date.now());
    render();
    window.scrollTo(0,0);
  }
  document.querySelectorAll('nav button').forEach(button => {
    button.onclick = () => navigate(button.dataset.page);
  });
  let touch;
  view.addEventListener('touchstart', event => { touch = event.touches[0]; }, {passive:true});
  view.addEventListener('touchend', event => {
    if (!touch || event.target.closest('button,a,input,select,textarea,iframe')) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) < 75 || Math.abs(dx) < Math.abs(dy) * 2) return;
    if (page === 'now' && dx < 0) navigate('plan');
    if (page === 'plan' && dx > 0) navigate('now');
  }, {passive:true});
  soundButton.onclick = () => {
    state.sound = !state.sound;
    sound();
    save().catch(() => {});
  };
  view.onsubmit = event => {
    event.preventDefault();
    const input = new FormData(event.target);
    const title = input.get('title').trim();
    const date = input.get('date');
    const end = input.get('due');
    const fixed = input.has('fixed');
    const start = fixed ? input.get('start') : '00:00';
    const due = at(date,end);
    if (!title || due <= Date.now() || start >= end) {
      feedback.textContent = 'Enter an objective and a future deadline after the start time.';
      return;
    }
    const quest = {
      id:crypto.randomUUID(), title, date, category:input.get('category'), flexible:!fixed,
      minutes:Number(input.get('minutes')), priority:Number(input.get('priority')),
      steps:[{title,t:start,end,line:input.get('line').trim(),go:input.get('go').trim()}]
    };
    state.added.push(quest);
    sound();
    navigate('now');
    save().then(() => { feedback.textContent = 'Quest saved on this device.'; }).catch(() => {});
  };
  view.onclick = event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const {action:command,id} = button.dataset;
    if (command === 'page') return navigate(id);
    if (command === 'later') return navigate('now');
    if (command === 'filter') filter = id;
    if (command === 'map') selectedMap = selectedMap === id ? null : id;
    if (command === 'day') day = id;
    if (command === 'month') {
      const first = new Date(month + '-01T00:00:00Z');
      first.setUTCMonth(first.getUTCMonth() + Number(id));
      month = first.toISOString().slice(0,7);
      day = null;
    }
    if (command === 'path') state.paths[id] = button.dataset.path;
    if (command === 'done') {
      state.ticks[id] = true;
      delete state.started[id];
      focus = null;
    }
    if (command === 'undo') delete state.ticks[id];
    if (command === 'start') {
      state.started[id] = true;
      focus = id;
    }
    if (command === 'extend') {
      state.extended[id] = Date.now() + 30 * minute;
      state.started[id] = true;
      focus = id;
      page = 'now';
    }
    if (['path','start','done','undo','extend'].includes(command)) {
      sound();
      save().catch(() => {});
    }
    render();
  };
  render();
  setInterval(tick, 1000);
}
