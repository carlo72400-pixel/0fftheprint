const uid=()=>crypto.randomUUID();
const groups=['Projects','Routines','Goals','Finances','Someday','Archive'];
const builtins={'Video edit':['Ingest footage','Organize selects','Rough cut','Color grade','Sound design','Export','Publish'],'Client shoot':['Confirm location','Book gear','Shoot','Deliver selects'],Blank:[]};
const init=s=>s.studio??={projects:[],lists:{Ideas:[],Routines:[],Goals:[],Finances:[],Someday:[]},hours:[10,18]};
const closed=p=>p.steps.length>0&&p.steps.every(t=>t.done);
const summary=p=>p.steps.filter(t=>t.done).length+'/'+p.steps.length;
const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const hours=n=>n%60?(Math.floor(n/60)?Math.floor(n/60)+'h ':'')+n%60+'m':n/60+'h';
const dateLabel=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const weekday=d=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'});
export function repeat(state,today,shift){
  let changed=false;
  for(const r of state.studio?.lists.Routines||[]){
    for(let i=0;i<7;i++){
      const date=shift(today,i);
      if(date<r.date||date<=r.through||r.done)continue;
      if(r.type==='Weekly'&&weekday(date)!==weekday(r.date))continue;
      if(r.type==='Weekdays'&&['Sat','Sun'].includes(weekday(date)))continue;
      state.added.push({id:uid(),title:r.name,category:'Personal',daily:true,flexible:true,date,priority:2,minutes:r.minutes,steps:[{title:r.name,t:'04:00',end:'04:00'}]});
      r.through=date;
      changed=true;
    }
  }
  return changed;
}
function allowed(p,i,done){
  return done?(!p.steps[i].dep||!!p.steps[i-1]?.done):!(p.steps[i+1]?.dep&&p.steps[i+1].done);
}
export function checkStep(state,key,done,feedback){
  for(const p of state.studio?.projects||[]){
    const i=p.steps.findIndex(t=>t.id===key);
    if(i<0)continue;
    if(!allowed(p,i,done)){feedback.textContent=done?'Finish the previous objective first.':'Undo the dependent objective first.';return false}
    p.steps[i].done=done;
    return true;
  }
  return true;
}
export function studio({view,state,items,save,render,escape:e,at,dateOf,shift,when,timeFormat,feedback,ledger}){
  const db=init(state),projects=db.projects,lists=db.lists;
  const templates={...builtins,...db.templates};
  const today=dateOf(Date.now()),dates=Array.from({length:7},(_,i)=>shift(today,i));
  const root=document.createElement('div');
  root.className='studio';
  view.append(root);
  const $=id=>root.querySelector('#'+id);
  const tag=(name,txt,cls='')=>'<button type="button" class="'+cls+'" data-cmd="'+name+'">'+e(txt)+'</button>';
  const link=(x)=>'<a href="'+e(x)+'" rel="noreferrer" target="_blank">Open reference ↗</a>';
  const opts=(names,v)=>names.map(n=>'<option '+(n===v?'selected':'')+'>'+e(n)+'</option>').join('');
  const pin='<img class="pin" alt="" src="../tunnels/real/prop_chrome_pin.webp">';
  const planned=t=>items.find(x=>x.quest.objective===t.id&&!x.done&&x.end>Date.now());
  function schedule(){
    const now=Date.now(), parts=[],jobs=[],miss=[];
    const fixed=items.filter(x=>!x.quest.flexible);
    const days=dates.map(date=>{
      const start=at(date,'00:00'),end=at(shift(date,1),'00:00');
      const events=fixed.filter(x=>x.start<end&&x.end>start);
      const free=[];
      for(let m=db.hours[0]*60;m<db.hours[1]*60;m+=15){
        const a=at(date,clock(m)),b=at(date,clock(m+15));
        if(a<now||b-a!==900000||fixed.some(x=>x.start-Number(x.quest.leave||0)*60000<b&&x.end>a))continue;
        free.push(m);
      }
      const reserve=items.filter(x=>x.quest.flexible&&!x.done&&x.end>now&&x.quest.date===date).reduce((n,x)=>n+Math.ceil((x.quest.minutes||15)/15),0);
      free.splice(Math.max(0,free.length-reserve),reserve);
      return {date,events,free,total:free.length*15};
    });
    const rank=p=>new Map([['Critical',5],['Urgent',5],['High',4],['Main quest',3],['Side quest',1],['Low',1]]).get(p.priority)||2;
    for(const p of projects)for(const [i,t] of p.steps.entries()){
      if(!p.archived&&!t.done&&!planned(t)&&t.due<=dates[6])jobs.push({p,t,i});
    }
    jobs.sort((a,b)=>a.t.due.localeCompare(b.t.due)||rank(b.p)-rank(a.p));
    const pending=new Set(jobs);
    while(pending.size){
      const j=[...pending].find(({p,i,t})=>!t.dep||![...pending].some(x=>x.t===p.steps[i-1]))||[...pending][0];
      pending.delete(j);
      const {p,t,i}=j,prev=t.dep?p.steps[i-1]:null;
      const after=prev&&!prev.done?(planned(prev)?.end||parts.find(x=>x.t===prev)?.finish||Infinity):now;
      let placed=false;
      for(const d of days){
        if(d.date>t.due)break;
        const count=t.minutes/15;
        const index=d.free.findIndex((m,k)=>d.free[k+count-1]===m+t.minutes-15&&at(d.date,clock(m))>=after);
        if(index<0)continue;
        const start=d.free[index];
        parts.push({p,t,date:d.date,start,finish:at(d.date,clock(start+t.minutes))});
        d.free.splice(index,count);placed=true;break;
      }
      if(!placed)miss.push(t);
    }
    parts.sort((a,b)=>a.finish-a.t.minutes*60000-(b.finish-b.t.minutes*60000));
    return {days,parts,miss,total:days.reduce((n,d)=>n+d.total,0),load:jobs.reduce((n,j)=>n+j.t.minutes,0)};
  }
  let selected=0,zoom=1,x=0,y=0,drawer=null;
  const model=schedule();
  const pins=[...projects.filter(p=>!p.archived&&!closed(p)),...projects.filter(p=>!p.archived&&closed(p))].slice(0,3);
  const tile=(i,cls,placeholder,content)=>{
    const p=pins[i];
    return '<button class="'+cls+'" data-cmd="'+(p?'project:'+projects.indexOf(p):'create:'+i)+'">'+content+'<b>'+e(p?.name||placeholder)+'</b><small>'+(p?summary(p)+' · '+dateLabel(p.due):'＋ START HERE')+'</small>'+(i!==1?pin:'')+(p&&closed(p)?'<span class="stamp">CLOSED</span>':'')+'</button>';
  };
  const brief=model.miss.length?model.miss.length+' objectives won’t fit before their deadlines. Review the gaps before adding more.':model.load?hours(model.load)+' to place, '+hours(model.total)+' available. Start with '+model.parts[0].t.name+'.':'You have '+hours(model.total)+' available over seven days. Pin a project to break it into work sessions.';
  root.innerHTML=`<section class="surface"><section class="mast"><b>After Hours</b><span>${dateLabel(today)} / ${dateLabel(dates[6])}</span></section>
  <section class="hero"><h1>PLAN</h1><img src="../craft/img/prop-clapper.webp" alt="">${tag('create:0','＋ PROJECT')}</section>
  <div class="tools"><b>01 / THE WALL</b>${tag('minus','−')}${tag('fit','RESET')}${tag('plus','＋')}</div>
  <div id="wall"><div id="board"><svg viewBox="0 0 370 334"><path d="M114 12L286 47L250 225L94 263L114 12M113 12L250 225" stroke="#ee1848" stroke-width="2" fill="none"/></svg>
  ${tile(0,'print','Video edit','<span class="photo"><img alt="" src="'+e(pins[0]?.cover||'../tunnels/stills/crowd-wall.webp')+'"></span>')}
  ${tile(1,'note','New idea','<small>NOTES / 02</small>')}
  ${tile(2,'folder','Client shoot','<em>FILE / 03</em>')}
  <button id="idea" data-cmd="group:Ideas"><img src="../tunnels/real/prop_hi8_cassette.webp" alt="">IDEA VAULT ↗</button></div></div>
  <div class="advice"><b>◆ ALUCARD / WEEKLY BRIEF</b><p>${e(brief)}</p></div>
  <div class="line"><h2>This week</h2>${tag('proposal','Plan my week ↗','cta')}</div>
  <div id="week"></div><div id="detail"></div>
  <div class="line"><h2>Filing cabinet</h2><span class="weekname">The Collector</span></div>
  <div id="cabinet">${groups.map(g=>'<button data-cmd="group:'+g+'"><span>'+g+'</span></button>').join('')}</div>
  <section class="foot"><span>ZOOM + DRAG / TAP A FILE</span>${tag('group:Ideas','Ideas ↗')}</section>
  </section><dialog><div class="line"><h2 id="title"></h2>${tag('close','✕')}</div><div id="content"></div><p id="error" role="status"></p></dialog>`;
  view.insertAdjacentHTML('beforeend','<details class="ledger" data-group="ledger"><summary>All quests · filters & history</summary>'+ledger.replace('<h2>Plan</h2>','')+'</details>');
  const dlg=root.querySelector('dialog');
  function day(i){
    selected=i;
    $('week').innerHTML=model.days.map((d,j)=>'<button data-cmd="day:'+j+'" class="'+(i===j?'selected':d.total<=60?'busy':'')+'">'+weekday(d.date)+'<strong>'+hours(d.total)+'</strong></button>').join('');
    const d=model.days[i];
    $('detail').textContent=dateLabel(d.date)+' · '+(d.events.map(v=>timeFormat.format(v.start)+' '+v.step.title).join(' / ')||'No bookings')+' · hours shown are free';
  }
  day(0);
  function position(){
    const k=$('wall').clientWidth/370;
    x=Math.min(0,Math.max(370*k*(1-zoom),x));y=Math.min(0,Math.max(334*k*(1-zoom),y));
    $('board').style.transform='translate('+x+'px,'+y+'px) scale('+k*zoom+')';
  }
  const observer=new ResizeObserver(()=>{if(!root.isConnected)observer.disconnect();else position()});
  observer.observe($('wall'));position();
  let drag,block=false;
  $('wall').ondragstart=()=>false;
  $('wall').onpointerdown=ev=>{drag=[ev.clientX,ev.clientY,x,y];block=false};
  $('wall').onpointermove=ev=>{
    if(!drag||!ev.buttons)return;
    const dx=ev.clientX-drag[0],dy=ev.clientY-drag[1];
    if(Math.abs(dx)+Math.abs(dy)>7){block=true;x=drag[2]+dx;y=drag[3]+dy;position()}
  };
  $('wall').onpointerup=$('wall').onpointercancel=()=>drag=null;
  function show(title,html){
    $('title').textContent=title;$('content').innerHTML=html;$('error').textContent='';
    if(!dlg.open)dlg.showModal();
    dlg.scrollTop=0;
  }
  dlg.onclose=()=>drawer?.classList.remove('open');
  const error=msg=>{$('error').textContent=msg};
  let saving=false;
  async function commit(after){
    if(saving)return;
    saving=true;
    const name=typeof after==='string'?after:'';
    repeat(state,today,shift);
    try{
      await save();
      if(!root.isConnected)return;
      dlg.close();render();
      if(name)view.querySelector(".studio")?.openFile(name);
    }catch{error('Not synced. Reload and unlock again.')}
    finally{saving=false}
  }
  function proposal(){
    const {parts,miss}=model;
    show('Proposed week',`<p class="ink">Nothing moves until you approve.</p>
    <p>Central time. Holds, travel reminders and daily task estimates reserve time. Each objective needs one continuous opening.</p>
    <form data-form="hours"><div class="line"><label>Start hour<input type="number" name="from" min="0" max="22" value="${db.hours[0]}" required></label><label>End hour<input type="number" name="to" min="1" max="23" value="${db.hours[1]}" required></label><button>Update</button></div></form>
    ${parts.map(a=>'<div class="item"><b>'+dateLabel(a.date)+'<small>'+clock(a.start)+' / '+clock(a.start+a.t.minutes)+'</small></b><span>'+e(a.t.name)+'<small>'+e(a.p.name)+'</small></span></div>').join('')}
    ${miss.map(t=>'<p>Unscheduled · '+e(t.name)+' / due '+dateLabel(t.due)+'</p>').join('')}
    ${parts.length?tag('approve','Approve '+parts.length+' blocks','cta'):'<p>No blocks ready to book. Add objectives due in the next seven days or adjust your hours.</p>'}
    ${tag('group:Projects','Review projects','alt')}`);
  }
  function editor(i,source=''){
    const p=projects[i];
    show(p?'Case settings':'New project',`<form data-form="project" data-i="${i}">
    <label>Title<input name="name" maxlength="80" required value="${e(p?.name||source)}"></label>
    ${p?'':'<label>Template<select name="template">'+opts(Object.keys(templates),['Video edit','Blank','Client shoot'][seed])+'</select></label>'}
    <label>Deadline<input type="date" required name="due" value="${p?.due||dates[6]}"></label>
    <label>Priority or custom label<input name="priority" list="ranks" maxlength="32" value="${e(p?.priority||'Main quest')}"></label>
    <datalist id="ranks">${opts(['Critical','Urgent','Main quest','High','Normal','Low','Side quest'])}</datalist>
    <label>Reference link<input name="url" type="url" placeholder="https://" maxlength="800" value="${e(p?.url||'')}"></label>
    <label>Cover photo<input type="file" name="cover" accept="image/jpeg,image/png,image/webp"></label>
    <label>Attachments<input type="file" name="files" multiple></label>
    <small>Images are compressed. Use links for large files. 600 KB shared attachment budget.</small>
    <button class="cta">Save project</button></form>`);
  }
  function project(i){
    const p=projects[i];
    if(!p)return;
    dlg.classList.add('fold');
    show(p.name,`<p class="ink">${e(p.priority)} / ${dateLabel(p.due)} / ${summary(p)}</p>
      <progress max="${p.steps.length||1}" value="${p.steps.filter(t=>t.done).length}"></progress>
      ${p.cover?'<img class="thumb" alt="" src="'+e(p.cover)+'">':''}
      ${p.steps.map((t,j)=>{
        const block=planned(t);
        return '<div class="item"><input aria-label="Toggle objective '+(j+1)+'" type="checkbox" data-cmd="tick:'+i+':'+j+'" '+(t.done?'checked ':'')+(allowed(p,j,!t.done)?'':'disabled')+'><span>'+e(t.name)+'<small>'+t.minutes+'m · '+dateLabel(t.due)+(t.dep&&!p.steps[j-1]?.done?' · Waiting':'')+'</small>'+(block?'<small>Booked '+when(block.start)+'</small>':'')+'</span>'+(t.done?'<i>DONE</i>':'')+tag('step:'+i+':'+j,'Edit')+'</div>'
      }).join('')}
      ${tag('step:'+i+':'+p.steps.length,'＋ Objective','alt')}
      ${p.url?link(p.url):''}
      ${p.files.map((f,j)=>'<div class="item"><a download="'+e(f.name)+'" href="'+e(f.data)+'">'+e(f.name)+'</a>'+tag('unlink:'+i+':'+j,'Remove')+'</div>').join('')}
      ${tag('edit:'+i,'Edit dates, priority & references','drawer')}
      ${p.steps.length?tag('template:'+i,'Save workflow as template','drawer'):''}
      ${tag('pin:'+i,'Pin to front','drawer')}
      ${tag('archive:'+i,p.archived?'Restore project':'Archive project','drawer')}
      ${tag('proposal','Plan my week ↗','cta')}`);
  }
  function step(i,j){
    const p=projects[i],t=p.steps[j];
    show('Objective',`<form data-form="step" data-i="${i}" data-j="${j}">
    <label>Task<input name="name" required maxlength="90" value="${e(t?.name||'')}"></label>
    <label>Minutes<input name="minutes" type="number" min="15" step="15" max="720" value="${t?.minutes||60}" required></label>
    <label>Deadline<input type="date" name="due" required value="${t?.due||p.due}"></label>
    ${j?'<label><input type="checkbox" name="dep" '+(t?.dep?'checked':'')+'> Wait for '+e(p.steps[j-1].name)+'</label>':''}
    ${t&&planned(t)?'<p>Existing time stays booked. Remove it from Calendar first to reschedule.</p>':''}
    <button class="cta">Save objective</button></form>`);
  }
  function group(g){
    const archive=g==='Archive';
    if(archive||g==='Projects'){
      const cards=projects.map((p,i)=>({p,i})).filter(({p})=>archive?(p.archived||closed(p)):!p.archived);
      const expired=items.filter(x=>!x.done&&x.end<=Date.now()).reverse();
      show(g,(archive?'<p class="ink">The Collector</p><p>“I kept the unfinished ones. Even the ones you called final_final.”</p>':'')+
        cards.map(({p,i})=>tag('project:'+i,p.name+' · '+(closed(p)?'CLOSED':summary(p)),'drawer')).join('')+
        (archive?'<h3>Expired quests</h3>'+expired.map((x,i)=>'<div class="item"><span>'+e(x.step.title)+'<small>'+when(x.start)+'</small></span>'+tag('revive:'+items.indexOf(x),'Revive')+'</div>').join('')+tag('history','All quest history','alt'):tag('create:0','＋ Project','cta')));
      return;
    }
    const list=lists[g],cash=g==='Finances',routine=g==='Routines',goal=g==='Goals';
    const types=cash?['Received','Outstanding','Bill','Savings']:routine?['Daily','Weekdays','Weekly']:goal?['Monthly','Yearly','Long term']:[];
    const currency=x=>x.toLocaleString('en-US',{style:'currency',currency:'USD'});
    show(g,(cash?types.map(k=>'<div class="item">'+k+'<b>'+currency(list.filter(x=>x.type===k&&!x.done).reduce((n,x)=>n+x.amount,0))+'</b></div>').join(''):'')+
      list.map((v,j)=>'<div class="item"><span>'+e(v.name)+'<small>'+e([v.type,v.date,cash?currency(v.amount):'',v.done?(routine?'Paused':'Filed'):''].filter(Boolean).join(' · '))+'</small></span>'+
      (cash&&v.type==='Outstanding'?tag('paid:'+j,'Paid'):!cash&&!routine?tag('promote:'+g+':'+j,'Project ↗'):'')+
      tag('file:'+g+':'+j,v.done?'Restore':routine?'Pause':'File')+'</div>').join('')+
      '<form data-form="list" data-g="'+g+'"><label>New entry<input name="name" required maxlength="120"></label>'+
      (types.length?'<label>Type<select name="type">'+opts(types)+'</select></label><label>Date<input type="date" name="date" required value="'+today+'"></label>':'')+
      (cash?'<label>Amount in USD<input name="amount" required type="number" min=".01" step=".01" max="99999999"></label>':'')+
      (routine?'<label>Minutes<input name="minutes" type="number" min="1" max="720" value="15" required></label><small>Adds daily tasks seven days ahead on open. Pause stops future additions. Already scheduled tasks stay.</small>':'')+
      '<button class="cta">＋ Add</button></form>');
  }
  const fileData=async(f,cover=false)=>{
    if(f.size>20000000)throw Error();
    if(['image/jpeg','image/png','image/webp'].includes(f.type)){
      const img=await createImageBitmap(f),c=document.createElement('canvas');
      const scale=Math.min(1,900/Math.max(img.width,img.height));
      c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
      return c.toDataURL('image/jpeg',.75);
    }
    if(cover||f.size>600000)throw Error();
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=reject;
      reader.readAsDataURL(new Blob([f],{type:'application/octet-stream'}));
    });
  };
  let seed=0;
  const objective=(name,due,dep)=>({id:uid(),name,due,dep,minutes:60,done:false});
  root.onsubmit=async ev=>{
    ev.preventDefault();ev.stopPropagation();
    if(saving)return;
    const form=ev.target,{form:mode,i,j,g}=form.dataset,f=new FormData(form),name=f.get('name')?.trim(),due=f.get('due');
    if(mode!=='hours'&&!name)return error('Enter a name.');
    if(mode==='hours'){
      if(+f.get('from')>=+f.get('to'))return error('End must be later than start.');
      db.hours=[+f.get('from'),+f.get('to')];return commit('proposal');
    }
    if(mode==='list'){
      lists[g].push({name,type:f.get('type'),date:f.get('date'),amount:+f.get('amount'),minutes:+f.get('minutes'),done:false});
      return commit('group:'+g);
    }
    if(mode==='step'){
      const p=projects[i],t=p.steps[j]||objective(name,due,false);
      if(f.has('dep')&&t.done&&!p.steps[j-1]?.done)return error('Finish the previous step first.');
      Object.assign(t,{name,due,minutes:+f.get('minutes'),dep:f.has('dep')});
      if(due>p.due)p.due=due;
      p.steps[j]=t;
      return commit('project:'+i);
    }
    if(mode==='project'){
      const url=f.get('url').trim();
      if(url&&!/^https?:\/\//i.test(url))return error('Use an http or https reference.');
      const old=projects[i],p=old?structuredClone(old):{id:uid(),steps:templates[f.get('template')].map((n,j)=>typeof n==='string'?objective(n,due,j>0):{...objective(n.name,due,n.dep),minutes:n.minutes}),files:[]};
      Object.assign(p,{name,priority:f.get('priority').trim()||'Normal',url,due});
      for(const t of p.steps)if(t.due===old?.due||t.due>due)t.due=due;
      try{
        form.querySelector('button').disabled=true;
        if(f.get('cover').size)p.cover=await fileData(f.get('cover'),true);
        for(const file of f.getAll('files'))if(file.size)p.files.push({name:file.name,data:await fileData(file)});
        const all=projects.filter(x=>x!==old).concat(p);
        if(all.reduce((n,x)=>n+(x.cover?.length||0)+x.files.reduce((v,z)=>v+z.data.length,0),0)>800000)throw Error();
      }catch{return error('File unsupported or over budget. Try a smaller image or use a link.')}
      finally{form.querySelector('button').disabled=false}
      if(!form.isConnected||!dlg.open)return;
      if(old)projects[i]=p;else projects.unshift(p);
      return commit('project:'+(old?i:0));
    }
  };
  root.onclick=ev=>{
    const b=ev.target.closest('[data-cmd]');
    if(!b||saving)return;
    if(block&&b.closest('#board')){block=false;return}
    const [cmd,i,j]=b.dataset.cmd.split(':'),p=projects[i];
    if(['plus','minus','fit'].includes(cmd)){
      const old=zoom;zoom=cmd==='fit'?1:Math.min(3,Math.max(1,zoom+(cmd==='plus'?.4:-.4)));
      x=(x-180)*zoom/old+180;y=(y-160)*zoom/old+160;position();return;
    }
    dlg.classList.remove('fold');
    if(cmd==='close')return dlg.close();
    if(cmd==='day')return day(+i);
    if(cmd==='create'){seed=+i;return editor(-1)}
    if(cmd==='project')return project(i);
    if(cmd==='edit')return editor(i);
    if(cmd==='step')return step(i,+j);
    if(cmd==='group'){
      if(b.closest('#cabinet')){drawer=b;drawer.classList.add('open')}
      return group(i);
    }
    if(cmd==='template'){
      db.templates??={};
      const key='Custom · '+p.name;
      if(db.templates[key]&&!confirm('Replace this saved template?'))return;
      db.templates[key]=p.steps.map(({name,minutes,dep})=>({name,minutes,dep}));
      return commit('group:Projects');
    }
    if(cmd==='pin'){projects.splice(+i,1);projects.unshift(p);return commit()}
    if(cmd==='archive'){
      if(!p.archived&&p.steps.some(planned)&&!confirm('Archive this project? Existing calendar blocks will stay.'))return;
      p.archived=!p.archived;return commit();
    }
    if(cmd==='unlink'){p.files.splice(+j,1);return commit('project:'+i)}
    if(cmd==='promote'){seed=1;return editor(-1,lists[i][j].name)}
    if(cmd==='file'){const v=lists[i][j];v.done=!v.done;return commit('group:'+i)}
    if(cmd==='paid'){lists.Finances[i].type='Received';return commit('group:Finances')}
    if(cmd==='history'){dlg.close();const folder=view.querySelector('.ledger');folder.open=true;folder.scrollIntoView();return}
    if(cmd==='revive'){
      dlg.close();
      const button=document.createElement('button');button.dataset.action='reschedule';button.dataset.id=items[i].id;root.append(button);button.click();return;
    }
    if(cmd==='tick'){
      const t=p.steps[j];
      if(!allowed(p,+j,!t.done))return;
      t.done=!t.done;
      for(const x of items.filter(x=>x.quest.objective===t.id)){
        if(t.done&&x.end>Date.now())state.ticks[x.id]=true;
        if(!t.done)delete state.ticks[x.id];
      }
      return commit('project:'+i);
    }
    if(cmd==='proposal')return proposal();
    if(cmd==='approve'){
      if(today!==dateOf(Date.now())){dlg.close();render();feedback.textContent='New day. Review your updated week.';return}
      if(+dlg.querySelector('[name=from]').value!==db.hours[0]||+dlg.querySelector('[name=to]').value!==db.hours[1])return error('Update your hours before approving.');

      if(model.parts.some(a=>at(a.date,clock(a.start))<=Date.now())){dlg.close();render();feedback.textContent='Time moved on. Review a fresh proposal.';return}
      for(const a of model.parts){
        const title=a.t.name+' · '+a.p.name;
        state.added.push({id:uid(),objective:a.t.id,date:a.date,title,category:'Creative',flexible:false,steps:[{title,t:clock(a.start),end:clock(a.start+a.t.minutes),line:'Project · '+a.p.name}]});
      }
      commit().then(()=>{if(!root.isConnected)feedback.textContent='Work blocks saved to Calendar.'});
    }
  };
  root.openFile=command=>{
    const [cmd,i]=command.split(':');
    if(cmd==='project')project(i);
    else if(cmd==='group')group(i);
    else if(cmd==='proposal')proposal();
  };
}
