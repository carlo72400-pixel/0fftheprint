'use strict';
const $=s=>document.querySelector(s), key='otp-flight-v1', pad=n=>String(n).padStart(2,'0');
const refs={chart:'air_traffic/flight_info/aeronav/digital_products/aero_guide/',laanc:'uas/getting_started/laanc',weather:'air_traffic/publications/atpubs/aim_html/chap7_section_1.html',guide:'faq/where-can-i-find-study-materials-part-107-aeronautical-knowledge-test',aim:'air_traffic/publications/atpubs/aim_html/chap4_section_3.html',people:'uas/commercial_operators/operations_over_people'};
const all=days.flatMap(d=>d[3]), ids=days.map(d=>d[3].map(q=>all.indexOf(q)));
for(let i=1;i<=3;i++)days.push(['Practice test '+i,'test','60 questions • 120 minutes. The same study bank is shuffled each time. The clock continues if you leave. Unanswered questions count as missed. Answers appear after submission.']);
const state={focus:false,day:0,scores:{},miss:[],runs:{},pos:{},tab:0};
try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
function save(){
 state.result=result;
 try{localStorage.setItem(key,JSON.stringify(state));$('#save').textContent='Progress saved in this browser only.'}
 catch{$('#save').textContent='Storage unavailable. Keep this tab open to retain your progress.'}
}
const shuffle=a=>{let b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
let flipped=false, timer, result=state.result||null;
const btn=(label,action,cls='')=>'<button class="'+cls+'" data-act="'+action+'">'+label+'</button>';
const counter=(i,n)=>'<progress aria-label="Position" value="'+(i+1)+'" max="'+n+'"></progress>';
function heading(q){return '<h3>'+q[0]+'</h3>'}
function fact(q){return '<b>'+q[1]+'</b><p>'+q[4]+'</p>'}
function start(k,list){
 state.runs[k]={list:shuffle(list).map(id=>[id,shuffle([1,2,3])]),answers:[],i:0,end:k>=11?Date.now()+7200000:0};
}
function finish(k){
 const r=state.runs[k], wrong=[];
 r.list.forEach(([id],i)=>{
  state.miss=state.miss.filter(n=>n!==id);
  if(r.answers[i]!==1){state.miss.push(id);wrong.push(id)}
 });
 let score=(r.list.length-wrong.length)+'/'+r.list.length;
 if(k!=='review')state.scores[k]=score;
 result={score,wrong,k};delete state.runs[k];
}
function show(focus=true){
 clearInterval(timer);
 const d=state.day,t=state.tab,[name,ref,brief,qs]=days[d],exam=d>=11,k=t===3?'review':d;
 let html='',i=state.pos[d+'-'+t]||0;
 document.body.classList.toggle('focus',!!state.focus);
 $('#focus').setAttribute('aria-pressed',!!state.focus);
 $('#focus').textContent=state.focus?'Exit focus':'◎ Focus';
 $('#daynum').textContent='DAY '+pad(d+1)+' / 14';
 $('h1').textContent=name;
 let medal=0;
 try{medal=Number(JSON.parse(localStorage.getItem('otp-3d-v1'))?.best?.[d])||0}catch{}
 $('#practice').innerHTML=t===0&&!result&&!state.rest?'<div class="studygrid"><a class="flight" href="sim/?day='+(d+1)+'"><strong>✈　'+missions[d][0]+'</strong><span>'+(medal?'★ '+medal+'/3 · ':'')+'Fly in 3D →</span></a><a class="jump" href="#watchday">▶ Video</a></div>':'';
 $('#library').hidden=t!==0||!!result;
 $('#picker').innerHTML=$('#schedule').hidden?'All days ▾':'Close ×';
 $('nav').innerHTML=days.map(([n],j)=>btn('<small>'+pad(j+1)+'</small>'+n+'<b>'+(state.scores[j]?'✓ '+state.scores[j]:state.runs[j]?'••':'')+'</b>','day'+j,j===d?'active':'')).join('');
 $('#tabs').innerHTML=(exam?['Brief','Timed test']:['Learn','Cards','Quiz']).map((l,j)=>btn(l,'tab'+(exam&&j?2:j),t===(exam&&j?2:j)?'active':'')).join('');
 let url=refs[ref]?'https://www.faa.gov/'+refs[ref]:exam?'https://www.faa.gov/training_testing/testing/testing_matrix':'https://www.law.cornell.edu/cfr/text/14/'+ref;
 if(t===0&&!exam)url=reference(explanations[ids[d][i]][0].split(' ')[0])[1];
 $('#tools').innerHTML=btn('Review misses ('+state.miss.length+')','review')+'<a href="'+url+'" target="_blank" rel="noopener">Source ↗</a>';
 const tag='<div class="tag">DAY '+pad(d+1)+' / '+name+'</div>';
 if(state.rest && t===0 && !result && !exam){
  html='<div class="tag">Checkpoint</div><h2>'+i+' rules down.</h2><p>Your place is saved. Close the page for a break or pick up at rule '+(i+1)+' of '+qs.length+'.</p><div class="row">'+btn('← Back','prev')+btn('Keep going →','resume','primary')+'</div>';
 }else if(result){
  const {wrong,score,k:source}=result;
  html='<div class="tag">Session complete</div><h2>'+score+' correct</h2><p>'+(wrong.length?'Review the missed rules below.':'All clear on this round.')+'</p><div class="row">'+(wrong.length?btn('Retry misses','review','primary'):d<13?btn('Next day →','day'+(d+1),'primary'):'')+btn(source==='review'?'Back to lesson':'Try again',source==='review'?'tab0':'tab2')+'</div>'+(wrong.length?'<details><summary>See missed rules ('+wrong.length+')</summary>'+wrong.map(id=>'<div class="rule">'+heading(all[id])+fact(all[id])+'</div>').join('')+'</details>':'');
 }else if(t===0){
  html='<div class="tag">Day '+pad(d+1)+' / '+(exam?'Timed practice':'Lesson '+(i+1)+' of '+qs.length)+'</div><h2>'+name+'</h2>';
  if(exam)html+='<p>'+brief+'</p>'+btn(state.runs[d]?'Resume test':'Start timer →',state.runs[d]?'tab2':'begin','primary');
  else{
   const q=qs[i],first=d===0&&i===0,alt=first&&variant;
   const tower=d===1&&i<2;
   const title=tower?(variant?'Beside a 200 ft tower?':'Over open ground?'):first?(alt?'What if it’s just for fun?':'Free shot for a venue promo?'):q[0];
   const answer=tower?(variant?'600 ft AGL in this example.':'400 ft above ground level.'):first?(alt?'Recreational, if all conditions are met.':'Part 107 still applies.'):q[1];
   const why=tower?(variant?qs[1][4]:qs[0][4]):first?(alt?'Fly strictly for personal enjoyment and follow every recreational requirement, including TRUST.':'You’re helping a business promote a venue. The purpose of the flight matters, even when the shot is free.'):q[4];
   const end=Math.min(qs.length,3*Math.ceil((i+1)/3));
   html='<div class="row tag"><span>Rule '+(i+1)+' / '+qs.length+'</span><span>'+(i===end-1?'Last in this set':(end-i)+' left in set')+'</span></div>'+counter(i,qs.length)
    +'<div class="lesson">'+scene(d,i)+'<div class="copy"><h3>'+title+'</h3><div class="answer">'+answer+'</div><p>'+why+'</p>'
    +(d===0&&i===2?'<p>RPIC means remote pilot in command. An observer helps spot hazards.</p>':'')
    +'</div></div>'+explain(d,i)+'<div class="row actions">'+(i?btn('← Back','prev'):'')+btn(i===qs.length-1?'Practice cards →':i===end-1?'Finish set ✓':'Next rule →',i===qs.length-1?'tab1':'next','primary')+'</div>';
  }
 }else if(t===1){
  html=tag+counter(i,qs.length)+(flipped?scene(d,i):'')+btn('<small>'+(i+1)+' / '+qs.length+' · '+(flipped?'ANSWER':'TAP TO REVEAL')+'</small>'+(flipped?fact(qs[i]):heading(qs[i])),'flip').replace('<button','<button id="flip"')+'<div class="row">'+(i?btn('← Back','prev'):'')+btn(i===qs.length-1?'Take quiz →':'Next card →',i===qs.length-1?'tab2':'next','primary')+'</div>';
 }else if(exam&&t===2&&!state.runs[d]){
  html=tag+'<h3>Ready for two hours?</h3><p>'+brief+'</p>'+btn('Start timer →','begin','primary');
 }else if(k==='review'&&!state.miss.length){
  html='<h3>No missed questions yet.</h3><p>Missed questions collect here when you finish a quiz.</p>'+btn('Back to lesson','tab0','primary');
 }else{
  if(!state.runs[k])start(k,k==='review'?state.miss:exam?all.map((_,n)=>n):ids[d]);
  const r=state.runs[k],n=r.i,[id,options]=r.list[n],q=all[id],ans=r.answers[n],len=r.list.length;
  if(r.end&&Date.now()>=r.end){finish(k);return show()}
  html='<div class="row tag"><span>'+(t===3?'Review':r.end?'Timed practice':'Quiz')+' / '+(n+1)+' of '+len+'</span><span id="clock"></span></div>'+counter(n,len)+heading(q);
  html+=options.map((o,j)=>'<button class="choice '+(ans?(r.end?(ans===o?'primary':''):o===1?'yes':o===ans?'no':''):'')+'" data-act="answer'+o+'" '+(ans&&!r.end?'disabled':'')+'><b>'+'ABC'[j]+'</b>'+q[o]+'</button>').join('');
  if(ans){
   if(!r.end)html+='<p class="feedback" role="status"><b>'+(ans===1?'Correct. ':'Answer: '+q[1]+'. ')+'</b>'+q[4]+'</p>';
   html+='<p>'+btn(n===len-1?'See score':'Continue →','advance','primary')+'</p>';
  }
  if(r.end){
   const tick=()=>{let s=Math.ceil((r.end-Date.now())/1000);if(s<=0){finish(k);show()}else $('#clock').textContent=Math.floor(s/60)+':'+pad(s%60)};
   timer=setInterval(tick,500);
  }
 }
 if(t===0&&!result&&!state.rest)html+='<div class="practiceEnd" id="watchday"><small>PUT IT TO WORK · DAY '+pad(d+1)+'</small><div class="moreStudy"><a class="mission" href="sim/?day='+(d+1)+'"><small>3D FLIGHT ↗</small><b>'+missions[d][0]+'</b><span>'+missions[d][1]+' • Fly this day’s scenario</span></a>'+watch(d)+'</div><a class="classic" href="fly/">Original side-view missions ↗</a></div>';
 $('article').innerHTML=html;
 $('nav .active').setAttribute('aria-current','step');
 $('#tabs .active')?.setAttribute('aria-current','page');
 save();
 if(focus){$('article').focus({preventScroll:true});if($('article').getBoundingClientRect().top<0)$('article').scrollIntoView({block:'start'})}
 if(t===2||t===3){let next=$('[data-act=advance]');if(next&&next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:'end'})}
}
$('#picker').onclick=()=>{
 const el=$('#schedule');el.hidden=!el.hidden;$('#picker').setAttribute('aria-expanded',!el.hidden);
 $('#picker').textContent=el.hidden?'All days ▾':'Close ×';
};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 let a=b.dataset.act,d=state.day,t=state.tab,key=d+'-'+t,k=t===3?'review':d,r=state.runs[k];
 if(a==='focus'){state.focus=!state.focus;$('#schedule').hidden=true;$('#picker').setAttribute('aria-expanded','false');return show(false)}
 if(a.startsWith('view')){variant=+a.slice(4);show(false);document.querySelector('[data-act="'+a+'"]').focus({preventScroll:true});return}
 variant=0;state.rest=false;
 result=null;flipped=a==='flip'?!flipped:false;
 if(a.startsWith('day')){state.day=+a.slice(3);state.tab=0;$('#schedule').hidden=true;$('#picker').setAttribute('aria-expanded','false')}
 if(a.startsWith('tab'))state.tab=+a.slice(3);
 if(a==='begin'){start(d,all.map((_,n)=>n));state.tab=2}
 if(a==='review')state.tab=3;
 if(a==='next'||a==='prev')state.pos[key]=(state.pos[key]||0)+(a==='next'?1:-1);
 if(t===0&&a==='next'&&state.pos[key]%3===0)state.rest=true;
 if(state.day===1)variant=+(state.pos[state.day+'-'+state.tab]===1);
 if(a.startsWith('answer'))r.answers[r.i]=+a.slice(6);
 if(a==='advance'){if(++r.i===r.list.length)finish(k)}
 show();
});
const returnDay=Number(new URLSearchParams(location.search).get('day'));
if(Number.isInteger(returnDay)&&returnDay>=1&&returnDay<=14){
 state.day=returnDay-1;state.tab=0;state.rest=false;result=null;
 history.replaceState(null,'',location.pathname);
}
$('#videos').innerHTML=films.map((f,i)=>'<div><small>DAY '+pad(i+1)+' · '+days[i][0]+'</small>'+watch(i)+'</div>').join('');
variant=+(state.day===1&&state.pos[state.day+'-'+state.tab]===1);
show(false);
