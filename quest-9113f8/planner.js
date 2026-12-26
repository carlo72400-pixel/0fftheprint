import {studio, repeat, checkStep} from './studio.js?v=room29';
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
const categories = ['Work','Shoot','Going Out','Money','School','Creative','Personal','Travel','Events','Jobs'];
const category = q => q.category || ({work:'Work', trip:'Travel', show:'Events', maybe:'Events', call:'Jobs'})[q.kind] || 'Personal';
function at(date, time) {
  const wall = Date.parse(date + 'T' + time + ':00Z');
  const offset = offsetFormat.formatToParts(wall).find(part => part.type === 'timeZoneName').value.slice(3);
  const guess=Date.parse(date+'T'+time+':00'+offset);
  const local=offsetFormat.formatToParts(guess).find(part=>part.type==='timeZoneName').value.slice(3);
  return Date.parse(date+'T'+time+':00'+local);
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
function apple(){
  return (localStorage.getItem('quest-map') || (/iPhone|iPad|Macintosh/.test(navigator.userAgent)?'apple':'google'))==='apple';
}
function directions(destination, stops=[]) {
  if(apple()&&!stops.length) return 'https://maps.apple.com/?daddr='+encodeURIComponent(destination);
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
      const end = quest.daily ? at(nextDay(date),'04:00') : step.end ? at(step.end < step.t ? nextDay(date) : date,step.end) : null;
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

export function alarms(config,state){
  return timeline([...config.quests,...state.added],state)
    .filter(x=>x.quest.leave&&!x.done&&!x.quest.hold&&!x.quest.flexible)
    .map(x=>({at:x.start-Number(x.quest.leave)*minute,until:x.start+minute}));
}
export function start(config, state, crew, save) {
  const view = document.getElementById('view');
  const soundButton = document.getElementById('sound');
  const feedback = document.getElementById('feedback');
  let page = 'calendar';
  let filter = 'All';
  let day = dateOf(Date.now());
  let month = dateOf(Date.now()).slice(0,7);
  let items = [];
  let focus = null;

  let timeBoundary = Infinity;
  let audio;
  let selectedMap = null;
  const tags=[...new Set([...categories,...state.added.map(q=>q.category).filter(Boolean)])];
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
  const taskDate = now => now<at(dateOf(now),'04:00')?shift(dateOf(now),-1):dateOf(now);
  const departure=x=>x.start-Number(x.quest.leave||0)*minute;
  const tentative=x=>x.quest.hold||x.quest.kind==='maybe';
  const duration=x=>Math.max(1,Number(x.quest.minutes)||25);
  const remainingBlock=(block,now)=>block.until?Math.max(0,Math.ceil((block.until-now)/1000)):block.left;
  const clockText=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  const phaseAt=now=>{
    const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit'}).format(now));
    return hour<6?3:hour<12?0:hour<17?1:hour<20?2:3;
  };
  let phaseOverride=null,deskMinute=0,completedBlock=null;
  function briefing(now){
    deskMinute=Math.floor(now/minute);
    const today=dateOf(now), date=taskDate(now), yesterday=shift(date,-1), tomorrow=nextDay(today);
    const phase=phaseOverride??phaseAt(now);
    const events=items.filter(x=>!x.quest.flexible);
    const schedule=events.filter(x=>x.start<at(tomorrow,'00:00')&&x.end>at(today,'00:00'));
    const upcoming=events.filter(x=>!tentative(x)&&!x.done&&x.end>now).sort((a,b)=>departure(a)-departure(b));
    const active=upcoming.find(x=>x.start<=now)||upcoming.find(x=>departure(x)<=now);
    const next=active||upcoming[0];
    const gap=next?Math.max(0,departure(next)-now):Infinity;
    const tasks=items.filter(x=>x.quest.flexible&&(x.quest.date===date||x.start<=now&&x.end>now&&!x.done));
    const fits=x=>duration(x)*minute<=Math.min(gap,x.end-now);
    tasks.sort((a,b)=>Number(a.done)-Number(b.done)||Number(fits(b))-Number(fits(a))||Number(b.started)-Number(a.started)||b.quest.priority-a.quest.priority||a.end-b.end);
    const open=tasks.filter(x=>!x.done&&x.end>now);
    const running=state.block&&open.find(x=>x.id===state.block.id);
    const chosen=open.find(x=>x.id===focus);
    const pick=chosen||running||active||open.find(fits)||next||open[0];
    const task=pick?.quest.flexible;
    const block=running&&running===pick?state.block:null;
    const seconds=block?remainingBlock(block,now):task?duration(pick)*60:0;
    const title=pick?escape(pick.step.title):'All clear';
    const deadline=next?(next.quest.leave?'Leave ':'Starts ')+when(departure(next)):'';
    const note=active?(active.start>now?'Time to leave for ':'On the clock · ')+escape(active.step.title):
      next?(next.quest.leave?'Leave in ':'Next booking in ')+remaining(gap):'No fixed bookings ahead.';
    const voice=task?(note+(next?'. ':' ')+(fits(pick)?title+' fits. '+(gap<1440*minute?remaining(gap-duration(pick)*minute)+' to spare.':'One thing at a time.'):'Watch the clock. This one runs past your available time.')):
      pick?note+(active?'':'. '+(open.length?'No full task fits before then.':'Your board is clear.')):'No outstanding work here. I checked twice.';
    const ticker=(upcoming.slice(0,4).map(x=>when(x.start)+'　'+escape(x.step.title)).join('　／　')||'NO UPCOMING BOOKINGS')+'　✦　'+open.length+' OPEN TASKS　　　';
    const count=tasks.filter(x=>x.done).length;
    const recap=items.filter(x=>x.quest.flexible&&x.quest.date===yesterday);
    const preview=events.find(x=>dateOf(x.start)===tomorrow&&!x.done);
    const lead=task?escape(category(pick.quest))+' · '+duration(pick)+' MIN · '+(pick.quest.daily?'4 AM CUTOFF':escape(when(pick.end))):pick?escape(when(pick.start)):'Ready for a new task';
    return `<div class="desk phase${phase}">
      <div class="mast"><b>After Hours</b><span>${dayFormat.format(now)}</span>${action('light',['Dawn','Day','Dusk','Night'][phase]+' ↻')}</div>
      <section id="tv"><div class="line"><span class="live">● LIVE</span><span>CH 66.6</span><a class="weather" href="https://open-meteo.com/" target="_blank" rel="noreferrer">${escape(weather)}</a></div>
      <div class="line"><h1>NOW</h1><div class="clock"><span id="deskTime">${timeFormat.format(now).split(' ')[0]}</span><small>${timeFormat.format(now).split(' ')[1]}　CT</small></div></div>
      <div class="ticker"><div>${ticker}${ticker}</div></div></section>
      <section class="brief">${bat.replace('data-action="bat"','data-action="pandesal"')}<b>◆ ALUCARD / BRIEFING</b><p>${voice}</p></section>
      <section id="job"><b>01 / ${task?'MAIN OBJECTIVE':active?'ON DECK':'UP NEXT'}</b>
      <h2>${title}</h2><div id="desc">${lead}</div>
      <div class="controls">${task?'<span id="blockTime">'+clockText(seconds)+'</span>'+action('timer',block?.until&&seconds?'Ⅱ Pause':block&&seconds?'▶ Resume':'▶ Focus',pick.id):pick?action('page','Calendar','calendar'):action('quickFocus','+ Task')}
      ${pick?action('done','✓ Done',pick.id):action('page','Plan','plan')}</div>
      ${pick?'<details data-group="objective"><summary>Details & routes</summary>'+details(pick)+'</details>':''}</section>
      <article class="paper"><div class="line"><h3>Call sheet</h3><small>${deadline}</small></div>
      ${schedule.map(x=>`<div class="entry ${x.done?'finished':''}"><time>${timeFormat.format(x.start)}</time><details data-group="${escape(x.id)}"><summary>${escape(x.step.title)}<small>${escape(category(x.quest))}${tentative(x)?' · Hold':''}${clashes(x)?' · Conflict':''}</small></summary>${details(x)}${manage(x)}</details>${action(x.done?'undo':'done',x.done?'Done':'□',x.id)}</div>`).join('')||'<p>No bookings today.</p>'}
      <div class="line" id="tasksHead"><h3>Daily tasks</h3><small>${count} / ${tasks.length} DONE</small></div>
      <progress max="${tasks.length||1}" value="${count}"></progress>
      ${date!==today?'<small>Late shift · '+dayFormat.format(at(date,'12:00'))+' until 4 AM</small>':''}
      ${tasks.map(x=>`<div class="entry ${x.done?'finished':''}">${action(x.done?'undo':'done',x.done?'☑':'□',x.id)}<span>${escape(x.step.title)}</span>${x.done?action('undo','Done',x.id):x.end<=now?action('reschedule','Extend',x.id):action('pick',duration(x)+'m ↗',x.id)}</div>`).join('')}
      <form id="quick"><input name="capture" aria-label="Quick task" placeholder="Quick capture…" maxlength="100" required autocomplete="off"><select name="lengthM" aria-label="Minutes">${[5,10,15,25,45,60,90].map(n=>'<option '+(n===25?'selected':'')+' value="'+n+'">'+n+'m</option>').join('')}</select><button aria-label="Add task">+</button></form>
      </article>
      <section class="prints"><button data-action="photos" aria-label="Flip photo prints"><i></i><i></i></button><div><b>Tomorrow ↗</b><p>${preview?timeFormat.format(preview.start)+' · '+escape(preview.step.title)+(tentative(preview)?' (hold)':''):'No bookings yet.'}</p></div></section>
      <div class="bottom"><button data-action="cassette" id="cass" aria-label="Play Static’s tape"><img src="../tunnels/real/prop_hi8_cassette.webp" alt=""></button><small>04 AM<br>CUTOFF</small>${action('recap','Daily recap')}</div>
      <dialog id="deskNote"><h3></h3><p></p>${action('dismiss','Close ×')}</dialog>
      <template id="summary">${dayFormat.format(at(yesterday,'12:00'))} closed at 4 AM. ${recap.filter(x=>x.done).length} stamped, ${recap.filter(x=>!x.done&&x.end<=now).length} expired. This shift has ${count} stamped and ${open.length} open.</template>
    </div>`;
  }
  function deskNote(title,message){
    const el=view.querySelector('#deskNote');
    el.querySelector('h3').textContent=title;
    el.querySelector('p').textContent=message;
    el.showModal();
  }
  function ledger(now) {
    const choices = ['All','Expired','Done',...tags];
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
  const shift = (date,n) => new Date(Date.parse(date+'T12:00Z')+86400000*n).toISOString().slice(0,10);
  const sunday = date => shift(date,-new Date(date+'T12:00Z').getUTCDay());
  let weekly=false, lastMonth='', draft=null, editing=false, fixedDefault=false;
  let weather='San Antonio', updated=0, currentDate=dateOf(Date.now());
  async function forecast(){
    updated=Date.now();
    try {
      const response=await fetch('https://api.open-meteo.com/v1/forecast?latitude=29.42&longitude=-98.49&current=temperature_2m,weather_code&temperature_unit=fahrenheit',{credentials:'omit',referrerPolicy:'no-referrer'});
      const {temperature_2m:t,weather_code:c}=(await response.json()).current;
      if(Number.isFinite(t)) weather='SATX '+Math.round(t)+'°F · '+(c>=95?'Storm':c>=80?'Showers':c>=71?'Snow':c>=51?'Rain':c>=45?'Fog':c>=3?'Cloudy':c?'Fair':'Clear');
    } catch {}
    const el=view.querySelector('.weather');
    if(el) el.textContent=weather;
  }
  const clashes = x => !x.quest.flexible && items.some(y=>x!==y && !y.quest.flexible && x.start<y.end && y.start<x.end);
  const symbols={
    Shoot:'M2 7H7L9 4H15L17 7H22V20H2Z M16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13',
    Work:'M2 7H22V20H2Z M8 7V4H16V7 M2 12H22 M12 11V15',
    School:'M2 5Q8 3 12 6Q17 3 22 5V20Q17 18 12 21Q7 18 2 20Z M12 6V21',
    'Going Out':'M2 5H22V10Q17 12 22 14V19H2V14Q7 12 2 10Z M15 5V19',
    Personal:'M8 2H16L21 9L16 22H8L3 9Z M12 6V16 M9 10H15'
  };
  const icon=c=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+(Object.hasOwn(symbols,c)?symbols[c]:symbols['Going Out'])+'"/></svg>';
  const bat = '<button class="bat" data-action="bat" aria-label="Pandesal" title="Pandesal"><svg viewBox="0 0 104 60" aria-hidden="true"><path fill="#18091d" stroke="#c6a6ff" stroke-width="2" d="M42 26Q20 2 2 13Q17 18 12 36Q24 27 29 45Q40 38 49 53L57 53Q66 37 76 44Q82 25 93 36Q87 18 102 13Q84 1 62 26L65 5L54 16H48L36 5Z"/><path fill="#bb1445" d="M17 15L37 28L31 36ZM87 15L67 28L73 36Z"/><g fill="#ff719d"><circle cx="45" cy="28" r="3"/><circle cx="59" cy="28" r="3"/></g><path fill="white" d="M47 34h4l-2 5zm6 0h4l-2 5z"/></svg></button>';
  let lens='All';
  function calendar(now) {
    const today=dateOf(now), week=sunday(today), first=month+'-01';
    const label=new Date(first+'T12:00Z').toLocaleString('en-US',{month:'long',timeZone:'UTC'});
    const start=weekly?sunday(day):sunday(first);
    const stop=weekly?shift(start,7):shift(sunday(shift(nextMonth(first,1),-1)),7);
    const number=Number(month.slice(5));
    const photos=['w01-night-tunnel','w02-night-diner','w03-night-mural','w04-night-pinkwall','w05-night-lights','w07-arcade-claw','w08-arcade-300','w09-arcade-racers','w2-night-037','w2-night-150','w2-night-164','w2-night-221'];
    const dates=new Map();
    const visible=items.filter(x=>lens==='All'||category(x.quest)===lens);
    for(const x of visible){
      const a=dateOf(x.start), b=x.quest.flexible?a:dateOf(x.end-1);
      for(let k=a;k<=b;k=nextDay(k)){
        if(!dates.has(k)) dates.set(k,[]);
        dates.get(k).push(x);
      }
    }
    const entries=visible.filter(x=>x.start<at(nextMonth(first,1),'00:00') && (x.quest.flexible?x.start:x.end-1)>=at(first,'00:00'));
    let html='<div class="cover m'+number+(lastMonth!==month?' reveal':'')+'"><img alt="" src="../assets/grid/work/'+photos[number-1]+'.jpg"><div class="broadcast"><a class="weather" href="https://open-meteo.com/" target="_blank" rel="noreferrer">'+weather+'</a><time id="local"></time></div><i>After Hours</i><h1>'+label+ '</h1>'+bat+'<b>'+month.slice(0,4)+'</b></div>';
    lastMonth=month;
    html+='<div class="strip">'+action('month','‹','-1')+action('today','Today')+action('month','›','1')+'<select aria-label="Category filter" id="lens">'+['All',...tags].map(c=>'<option'+(lens===c?' selected':'')+'>'+escape(c)+'</option>').join('')+'</select>'+action('switch',weekly?'Month ↗':'Week ↗')+'</div>';
    html+='<div class="grid">'+['SU','MO','TU','WE','TH','FR','SA'].map(x=>'<small>'+x+'</small>').join('');
    for(let k=start;k<stop;k=nextDay(k)){
      const group=dates.get(k)||[], events=group.filter(x=>!x.quest.flexible), open=group.filter(x=>x.quest.flexible&&!x.done&&x.end>now).length;
      const cat=events.length?category(events[0].quest):'';
      const tag=events.length>1?events.length+' EVT':(cat==='Going Out'?'OUT':cat==='Personal'?'PERS':cat.slice(0,5));
      html+='<button data-action="day" data-id="'+k+'" aria-label="'+k+' · '+events.length+' events, '+open+' tasks" aria-pressed="'+(k===day)+'" class="'+(k.slice(0,7)!==month?'outside ':'')+(k>=week&&k<shift(week,7)?'thisweek ':'')+(k===today?'today ':'')+(events.length?'booked':'')+'"><b>'+Number(k.slice(-2))+'</b><em>'+escape(tag)+'</em><small>'+(open?'□ '+open:'')+(events.some(clashes)?' !':'')+'</small></button>';
    }
    const group=dates.get(day)||[], events=group.filter(x=>!x.quest.flexible), tasks=group.filter(x=>x.quest.flexible);
    html+='</div><div class="totals">'+month.slice(5)+' / '+entries.filter(x=>!x.quest.flexible).length+' EVENTS · '+entries.filter(x=>x.quest.hold).length+' HOLDS · '+entries.filter(x=>x.quest.flexible&&!x.done&&x.end>now).length+' OPEN TASKS</div>';
    html+='<div class="strip"><h2>'+dayFormat.format(at(day,'12:00'))+'</h2>'+action('new','+ Event','event')+'</div>';
    for(const x of events){
      const q=x.quest, c=category(q);
      html+='<article class="slot"><aside>'+timeFormat.format(x.start)+'<br>'+timeFormat.format(x.end)+(dateOf(x.start)!==dateOf(x.end)?'<br>OVERNIGHT':'')+'</aside><section><small>'+icon(c)+escape(c)+(q.hold?' · Tentative':'')+(x.done?' · Done':'')+'</small><h3>'+escape(x.step.title)+'</h3>';
      if(x.step.go) html+=link(directions(x.step.go,x.step.stops),(q.venue?q.venue+' · ':'')+x.step.go+' ↗');
      if(clashes(x)) html+='<div class="alert">! Time conflict</div>';
      html+='<details data-group="'+escape(x.id)+'"><summary>Details</summary>'+details(x)+'<div class="row">'+controls(x,now)+manage(x)+'</div></details></section></article>';
    }
    if(!events.length) html+='<p class="quiet">No bookings.</p>';
    html+='<div class="strip"><h2>Daily tasks</h2>'+action('new','+ Task','task')+'</div>';
    if(day===today&&now<at(today,'04:00')&&items.some(x=>x.quest.daily&&!x.done&&dateOf(x.start)===shift(today,-1)&&x.end>now))
      html+=action('day','Yesterday · open until 4 AM',shift(today,-1));
    for(const x of tasks){
      const expired=!x.done&&x.end<=now;
      html+='<div class="todo">'+(expired?action('reschedule','Extend',x.id):action(x.done?'undo':'done',x.done?'✓':'□',x.id))+'<details data-group="'+escape(x.id)+'"><summary class="'+(x.done?'checked':'')+'">'+escape(x.step.title)+'<small>'+escape(category(x.quest))+(expired?' · Expired':'')+'</small></summary>'+details(x)+manage(x)+'</details></div>';
    }
    if(!tasks.length) html+='<p class="quiet">No tasks yet.</p>';
    return html+'<footer>04:00 AM TASK CUTOFF · CENTRAL TIME<br>Private sync · Weather by <a href="https://open-meteo.com/" rel="noreferrer" target="_blank">Open-Meteo</a><br>'+action('maps','Directions · '+(apple()?'Apple':'Google')+' Maps ↻')+'</footer>';
  }
  function manage(x){
    return action('copy','Copy',x.id)+(state.added.includes(x.quest)?action('edit','Edit',x.id)+(x.quest.hold?action('confirm','Confirm',x.id):'')+action('remove','Remove',x.id):'');
  }
  function nextMonth(date,n){
    const d=new Date(date+'T12:00Z');
    d.setUTCMonth(d.getUTCMonth()+n,1);
    return d.toISOString().slice(0,10);
  }
  function crewList() {
    if (!crew) return '<h2>Crew</h2><p>Open your original crew link in this browser and unlock the log to restore contacts.</p>';
    return '<h2>Crew</h2>' + [...crew.people].sort((a,b) => a.rank-b.rank).map(p =>
      '<article class="card"><h3>' + escape(p.name) + '</h3><p>' + escape(p.role) + ' · ' + escape(p.boss) +
      '</p><p>' + escape(p.textFor) + '</p>' + contacts(p) + '</article>').join('');
  }
  function addForm(now) {
    const date=draft&&!editing?shift(day,1):draft?.quest.date||day;
    const venues=quests().filter(q=>q.venue).reverse();
    return '<h2>'+(editing?'Edit':'New')+' entry</h2><form id="add"><label>Objective<input name="title" required maxlength="120" autocomplete="off"></label>' +
      '<label>Category<select name="category">' + tags.map(c => '<option>' + escape(c) + '</option>').join('') + '</select></label><label>Or new category<input maxlength="24" name="custom"></label>' +
      '<div class="fields"><label>Date<input type="date" name="date" required value="' + date + '"></label>' +
      '<label id="end-time">Ends<input type="time" name="due" required value="23:59"></label></div>' +
      '<label><input type="checkbox" name="fixed"> Event or shift (untick for a daily task)</label><label id="hold"><input type="checkbox" name="hold"> Tentative hold</label><label id="leave">Leave reminder · minutes before<input type="number" min="0" max="1440" name="leave"></label>' +
      '<label id="start-time" hidden>Start time<input type="time" name="start" value="09:00"></label>' +
      '<div class="fields"><label>Minutes<input type="number" name="minutes" min="1" max="1440" value="15" required></label>' +
      '<label>Priority<select name="priority"><option value="2">Normal</option><option value="3">High</option><option value="1">Low</option></select></label></div>' +
      '<label>Notes<textarea name="line" maxlength="500"></textarea></label><label>Venue<input name="venue" maxlength="100" list="venues"></label><datalist id="venues">'+[...new Set(venues.map(q=>q.venue))].map(v=>'<option value="'+escape(v)+'"></option>').join('')+'</datalist><label>Address<input name="go" maxlength="180"></label>' +
      '<button class="primary">Save</button></form>'+action('page','Cancel','calendar')+'';
  }
  function render() {
    const now = Date.now();
    const quick=view.querySelector('#quick');
    const capture=quick?.elements.capture.value;
    const typing=quick?.contains(document.activeElement);
    const opened = [...view.querySelectorAll('details[open]')].map(el => el.dataset.group);
    if(repeat(state,dateOf(now),shift))save().catch(()=>{});
    items = timeline(quests(),state);
    timeBoundary = Math.min(Infinity, ...items.flatMap(x => [x.start,x.end]).filter(ms => ms > now));
    view.className = page==='plan'?'room':page==='calendar'?'vespers':page === 'now' ? 'mission' : '';
    view.replaceChildren();
    if(page==='plan') studio({view,state,items,save,render,escape,at,dateOf,shift,when,timeFormat,feedback,ledger:ledger(now)});
    else view.innerHTML = ({now:briefing,calendar,crew:crewList,add:addForm})[page](now);
    document.querySelectorAll('nav button').forEach(button => button.setAttribute('aria-current',button.dataset.page === page));
    view.querySelectorAll('details').forEach(el => { if (opened.includes(el.dataset.group)) el.open = true; });
    if(page==='now'&&quick){
      const f=view.querySelector('#quick');
      f.elements.capture.value=capture;
      f.elements.lengthM.value=quick.elements.lengthM.value;
      if(typing)f.elements.capture.focus({preventScroll:true});
    }
    if(page==='calendar') view.querySelector('#lens').onchange=e=>{lens=e.target.value;render();};
    if (page === 'add') {
      const form = view.querySelector('form');
      const f=form.elements;
      f.fixed.checked=fixedDefault;
      f.venue.oninput=()=>{
        const q=quests().reverse().find(q=>q.venue&&q.venue===f.venue.value);
        if(q) f.go.value=q.steps[0].go||'';
      };
      if(draft){
        const {step,quest}=draft;
        for(const [key,v] of Object.entries({title:step.title,category:category(quest),venue:quest.venue,go:step.go,line:step.line,start:step.t,due:step.end,minutes:quest.minutes||15,priority:quest.priority||2,leave:quest.leave})) if(v!=null) f[key].value=v;
        f.hold.checked=!!quest.hold;
      }
      f.fixed.onchange = () => {
        const fixed = form.elements.fixed.checked;
        view.querySelector('#start-time').hidden = !fixed;
        for(const key of ['end-time','hold','leave']) view.querySelector('#'+key).hidden=!fixed;
        f.due.disabled=!fixed;
        form.elements.start.required = fixed;
        form.elements.minutes.disabled = fixed;
        form.elements.priority.disabled = fixed;
      };
      f.fixed.onchange();
    }
    tick();
  }
  const notified=new Set();
  function tick() {
    const stamp=Date.now();
    for(const x of items){
      if(!x.done&&!x.quest.hold&&x.quest.leave&&!notified.has(x.id)&&stamp>=x.start-Number(x.quest.leave)*minute&&stamp<x.start+minute){
        notified.add(x.id);feedback.textContent='Time to leave · '+x.step.title;sound();
      }
    }
    if(page==='plan'&&view.querySelector('dialog[open]'))return;
    if(dateOf(stamp)!==currentDate && page!=='add'){
      if(day===currentDate){ day=dateOf(stamp); month=day.slice(0,7); }
      currentDate=dateOf(stamp);
      render();return;
    }
    if(page==='now'){
      if(stamp-updated>1800000)forecast();
      const block=state.block, display=view.querySelector('#blockTime');
      if(block?.until&&display){
        const seconds=remainingBlock(block,stamp);
        display.textContent=clockText(seconds);
        if(!seconds&&completedBlock!==block.until){
          completedBlock=block.until;
          sound();feedback.textContent='Focus complete. Stamp the task or start another block.';
          render();return;
        }
      }
      if(Math.floor(stamp/minute)!==deskMinute&&!view.querySelector('dialog[open]')&&!view.querySelector('#quick').contains(document.activeElement)){
        render();return;
      }
    }
    if(page==='calendar'){
      const clock=view.querySelector('#local');
      if(clock) clock.textContent=timeFormat.format(stamp)+' CT';
      if(stamp-updated>1800000) forecast();
    }
    const now = Date.now();
    if (page !== 'add' && now >= timeBoundary) {
      if (page === 'now' && focus && items.some(x => !x.done && !x.quest.flexible && x.start <= now && x.end > now)) focus = null;
      render();
      return;
    }
  }
  function navigate(destination) {
    page = destination;
    focus = null;
    selectedMap = null;
    filter = 'All';
    feedback.textContent = '';
    if(page==='calendar') month=day.slice(0,7);
    render();
    window.scrollTo(0,0);
  }
  document.querySelectorAll('nav button').forEach(button => {
    button.onclick = () => { draft=null; editing=false; fixedDefault=false; if(button.dataset.page==='calendar'){day=dateOf(Date.now());} navigate(button.dataset.page); };
  });
  let touch;
  view.addEventListener('touchstart', event => { touch = event.touches[0]; }, {passive:true});
  view.addEventListener('touchend', event => {
    if(page==='plan'&&event.target.closest('.studio'))return;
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
    if(event.target.id==='quick'){
      const title=input.get('capture').trim();
      if(!title)return;
      state.added.push({id:crypto.randomUUID(),title,date:taskDate(Date.now()),daily:true,flexible:true,category:'Personal',priority:2,minutes:Number(input.get('lengthM')),steps:[{title,t:'04:00',end:'04:00'}]});
      event.target.reset();render();sound();save().catch(()=>{});return;
    }
    const title = input.get('title').trim();
    const date = input.get('date');
    const end = input.get('due')||'04:00';
    const fixed = input.has('fixed');
    const start = fixed ? input.get('start') : '04:00';
    const due = at(!fixed||end<start?nextDay(date):date,end);
    if (!title || due <= Date.now() || (fixed && start===end)) {
      feedback.textContent = 'Enter an objective and a future deadline after the start time.';
      return;
    }
    const quest = {
      id:editing?draft.quest.id:crypto.randomUUID(), title, date, daily:!fixed, hold:fixed&&input.has('hold'),
      leave:fixed?input.get('leave'):null, venue:input.get('venue').trim(), category:input.get('custom').trim()||input.get('category'), flexible:!fixed,
      minutes:Number(input.get('minutes')), priority:Number(input.get('priority')),
      steps:[{title,t:start,end,line:input.get('line').trim(),go:input.get('go').trim()}]
    };
    if(!tags.includes(quest.category)) tags.push(quest.category);
    if(editing){
      if(draft.quest.objective)quest.objective=draft.quest.objective;
      state.added[state.added.indexOf(draft.quest)]=quest;
      if(draft.done) state.ticks[timeline([quest],state)[0].id]=true;
      delete state.extended[draft.id];
    }else state.added.push(quest);
    day=date;
    lens='All';
    draft=null;editing=false;
    sound();
    navigate('calendar');
    save().then(() => { feedback.textContent = 'Saved and synced.'; }).catch(() => {});
  };
  view.onclick = event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const {action:command,id} = button.dataset;
    if(command==='quickFocus'){view.querySelector('#quick input').focus();return;}
    if(command==='dismiss'){view.querySelector('dialog').close();return;}
    if(command==='recap')return deskNote('Shift recap',view.querySelector('#summary').content.textContent);
    if(command==='cassette'){sound();return deskNote('Tape 01 / Static','If Alucard says he recorded over my show, ask him why he kept the commercials.');}
    if(command==='pandesal')return deskNote('Pandesal','His Infernal Majesty, Keeper of the Eternal Night, has claimed the warm spot behind the television.');
    if(command==='photos'){button.classList.toggle('flipped');return;}
    if(command==='light'){
      const auto=phaseAt(Date.now()),n=((phaseOverride??auto)+1)%4;
      phaseOverride=n===auto?null:n;
    }
    if(command==='pick'){
      if(state.block&&state.block.id!==id){
        if(remainingBlock(state.block,Date.now())>0&&!confirm('Switch tasks and reset your focus timer?'))return;
        state.block=null;save().catch(()=>{});
      }
      focus=id;render();view.querySelector('#job').scrollIntoView({block:'center'});return;
    }
    if(command==='timer'){
      const b=state.block,now=Date.now(),left=b?.id===id?remainingBlock(b,now):0;
      state.block=left&&b.until?{id,left}:{id,until:now+(left||duration(itemById(id))*60)*1000};
      sound();save().catch(()=>{});
    }
    if(['done','undo'].includes(command)){
      const q=itemById(id)?.quest;
      if(q?.objective&&!checkStep(state,q.objective,command==='done',feedback))return;
    }
    if(command==='done'&&state.block?.id===id)state.block=null;
    if (command === 'page') return navigate(id);
    if (command === 'later') return navigate('now');
    if (command === 'filter') filter = id;
    if (command === 'map') selectedMap = selectedMap === id ? null : id;
    if(command==='bat'){button.classList.toggle('awake');return;}
    if(command==='day'){day=id;month=day.slice(0,7);}
    if(command==='today'){lens='All';day=dateOf(Date.now());month=day.slice(0,7);}
    if(command==='switch') weekly=!weekly;
    if(command==='maps') localStorage.setItem('quest-map',apple()?'google':'apple');
    if(command==='month'){
      day=weekly?shift(day,Number(id)*7):nextMonth(month+'-01',Number(id));
      month=day.slice(0,7);
    }
    if(['new','copy','edit','reschedule'].includes(command)){
      draft=command==='new'?null:itemById(id);
      editing=command==='edit'||(command==='reschedule'&&state.added.includes(draft.quest));
      fixedDefault=draft?!draft.quest.flexible:id==='event';
      navigate('add');
      if(command==='reschedule') view.querySelector('[name=date]').value=dateOf(Date.now());
      return;
    }
    if(command==='confirm'||command==='remove'){
      const q=itemById(id).quest;
      if(command==='remove'){
        if(!window.confirm('Remove this entry?')) return;
        state.added=state.added.filter(x=>x!==q);
      }else q.hold=false;
      save().catch(()=>{});
    }
    if(command==='done'){
      const stamp=document.createElement('output');
      stamp.className='stamped';stamp.textContent='✓ DONE';
      document.getElementById('brief').append(stamp);
      setTimeout(()=>stamp.remove(),950);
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
    if(command==='extend'&&itemById(id).quest.daily){
      draft=itemById(id); editing=true; fixedDefault=false;
      navigate('add');view.querySelector('[name=date]').value=dateOf(Date.now());return;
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
  return ()=>{
    for(const q of state.added)if(q.category&&!tags.includes(q.category))tags.push(q.category);
    render();
  };
}
