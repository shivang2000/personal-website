// Draws a learning path and syncs its ticks. Used by learn.html and learn-fde.html.
// S: stages {t title, y why, w when, legs:[{a: left lane, o: right lane}], b: closing task}.
// L: the page's own wording. L.id prefixes the closing tasks' tick ids.
// All pages share one list of ticks, so ids must be unique across pages.
function learnPath(S,L){
const $=i=>document.getElementById(i),e=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
let done=new Set,saved=new Set,loaded=false,failed=false,edit=false;
const all=[];
S.forEach((s,i)=>{s.items=[];s.legs.forEach(l=>[[l.a,0],[l.o,1]].forEach(([g,out])=>(g||[]).forEach(x=>{x.out=out;x.s=i;x.id??=x.u;s.items.push(x)})));s.make={id:`${L.id}-${i+1}`,t:s.b,s:i,mk:1};s.items.push(s.make);all.push(...s.items)});
let no=0;all.forEach(x=>{if(!x.mk)x.no=++no});
const len=m=>m>=60?(m/60)+' hr':m+' min',mins=a=>a.reduce((n,x)=>n+(x.m||0),0),hrs=a=>{const h=Math.round(mins(a)/30)/2;return h?h+' hr':''};
const meta=x=>[x.k,x.m?len(x.m):'',x.n||''].filter(Boolean).join(' · ');
const li=x=>`<li data-id="${e(x.id)}"><label class="tick"><input type="checkbox" id="s${x.no}" aria-label="Done: ${e(x.t)}"></label><div class="txt">${x.u?`<a href="${e(x.u)}" target="_blank" rel="noopener">${x.no}. ${e(x.t)}</a>`:`<b>${x.no}. ${e(x.t)}</b>`}<small>${e(meta(x))}</small></div></li>`;
const ar=(d,cl)=>`<svg class="d" viewBox="0 0 76 26" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><svg class="m" viewBox="0 0 22 26" aria-hidden="true"><path d="${cl}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const goOut=ar('M3 13H72M62 4l10 9-10 9','M4 2v14h15M13 10l6 6-6 6'),goBack=ar('M73 3V13H4M14 4L4 13l10 9','M18 2v14H3M9 10l-6 6 6 6');
$('path').innerHTML=S.map((s,i)=>`<section class="band stage" id="stage-${i+1}"><div class="in"><div class="head"><h2>${i+1}. ${e(s.t)}</h2><span data-c="${i}"></span></div><p class="why">${e(s.y)}</p>${s.legs.map((l,j)=>{
 const nx=s.legs[j+1]?.a?.[0],A1=l.a?`<div class="lane aca"><h3>${L.a}</h3><ol>${l.a.map(li).join('')}</ol></div>`:'',O1=l.o?`<div class="lane ext"><h3>${L.o}</h3><ol>${l.o.map(li).join('')}</ol></div>`:'';
 return A1&&O1?`<div class="leg">${A1}<div class="mid"><div>${goOut}<span>${L.out} ${l.o[0].no}</span></div><div class="back">${goBack}<span>${nx?L.back+' '+nx.no:L.end}</span></div></div>${O1}</div>`:`<div class="leg solo">${A1||O1}</div>`}).join('')}
<div class="make" data-id="${s.make.id}"><label class="tick"><input type="checkbox" id="${s.make.id}" aria-label="${L.tick} ${i+1}"></label><div class="txt"><b>${L.make}</b>${e(s.b)}</div></div></div></section>`).join('');
$('sum').textContent=L.sum(all.filter(x=>!x.out&&!x.mk),all.filter(x=>x.out),mins);

function draw(){const m=$('map'),ol=m.querySelector('ol');if(!ol)return;const W1=m.clientWidth,n=W1>760?5:W1>470?3:2;ol.style.gridTemplateColumns=`repeat(${n},minmax(0,1fr))`;
 [...ol.children].forEach((x,i)=>{const y=Math.floor(i/n),k=i%n;x.style.gridRow=y+1;x.style.gridColumn=(y%2?n-1-k:k)+1});
 const b=m.getBoundingClientRect(),p=[...ol.querySelectorAll('i')].map(x=>{const q=x.getBoundingClientRect();return[q.left-b.left+q.width/2,q.top-b.top+q.height/2]});
 let d='M'+p[0];for(let i=1;i<p.length;i++){const[a,y]=p[i-1],[x,z]=p[i];if(Math.abs(y-z)<4)d+=`L${x} ${z}`;else{const o=(a>W1/2?1:-1)*W1/n*.62;d+=`C${a+o} ${y} ${x+o} ${z} ${x} ${z}`}}
 m.querySelector('path').setAttribute('d',d)}
function paint(){const cur=loaded?all.find(x=>!done.has(x.id)):null;
 // Redrawing replaces the focused link or button, so find its replacement afterwards.
 const f=document.activeElement,again=$('next').contains(f)?(f.id==='mark'?'#mark':'#next a'):$('map').contains(f)?`#map a[href="${f.getAttribute('href')}"]`:'';
 document.querySelectorAll('[data-id]').forEach(x=>{const on=done.has(x.dataset.id);x.classList.toggle('done',on);x.classList.toggle('cur',!!cur&&x.dataset.id===cur.id);const c=x.querySelector('input');c.checked=on;c.disabled=!edit});
 S.forEach((s,i)=>{const q=s.items.filter(x=>done.has(x.id)).length;document.querySelector(`[data-c="${i}"]`).textContent=[loaded&&`${q} of ${s.items.length} done`,s.w,hrs(s.items)&&hrs(s.items)+' '+L.hrs].filter(Boolean).join(' · ')});
 $('map').innerHTML='<svg aria-hidden="true"><path fill="none" stroke="#8fc3c7" stroke-width="4"/></svg><ol>'+S.map((s,i)=>{const q=s.items.filter(x=>done.has(x.id)).length;return`<li><a href="#stage-${i+1}" class="${q===s.items.length?'full':cur&&cur.s===i?'now':''}"><i>${i+1}</i><span>${e(s.t)}<span>${loaded?`${q} of ${s.items.length}`:''}</span></span></a></li>`}).join('')+'</ol>';draw();
 $('reset').hidden=!edit;$('next').innerHTML=!loaded?(failed?'<strong>Your ticks didn\'t load</strong><small>Your next step appears here once they do. The links below still work.</small>':'<strong>Finding your next step</strong><small>It appears here once your ticks load.</small>'):cur?`<small>${all.some(x=>done.has(x.id))?'Next up':'Start here'}, stage ${cur.s+1}: ${e(S[cur.s].t)}</small><strong>${cur.mk?L.next:cur.no+'. '}${e(cur.t)}</strong><small>${e(cur.mk?'Do this before the next stage':[cur.out?L.o:L.a,meta(cur)].filter(Boolean).join(' · '))}</small><div class="row">${!cur.u?`<a class="btn" href="#stage-${cur.s+1}">See the stage</a>`:`<a class="btn" href="${e(cur.u)}" target="_blank" rel="noopener">Open</a>`}${edit?'<button class="btn alt" type="button" id="mark">Mark done</button>':''}</div>`:'<strong>Path complete</strong><small>Every step is ticked.</small>';if(again)document.querySelector(again)?.focus({preventScroll:true})}
// Every request goes through one queue, so an older reply can never overwrite a newer tick.
let queue=Promise.resolve(),waiting=0;
const say=(t,o={})=>{$('msg').textContent=t;$('unlock').hidden=!o.unlock;$('retry').hidden=!o.retry};
const VIEW='View only. Enter the passcode to tick steps on this device.';
// A failed save can happen far down the page, so its message is pinned until dismissed or the next change.
const fail=(t,o)=>{say(t,o);$('warn').textContent=t;$('bar').hidden=false};
async function call(method,body){const res=await fetch('/learn/ticks',{method,body:body&&JSON.stringify(body),headers:{'content-type':'application/json'},signal:AbortSignal.timeout(15000)});
 const d=await res.json().catch(()=>({}));if(!res.ok)throw Object.assign(new Error(d.error||'The site didn\'t answer.'),{status:res.status});
 if(method!=='POST'&&!Array.isArray(d.ticks))throw new Error('unreadable reply');return d}
const settle=()=>{if(!waiting)done=new Set(saved);paint()};
const take=d=>{loaded=true;failed=false;edit=d.canEdit;saved=new Set(d.ticks);settle()};
const why=x=>x.status?x.message:'Check your connection.';
function load(){return queue=queue.then(async()=>{try{take(await call('GET'));if(!waiting)edit?say('Ticks are up to date.'):say(VIEW,{unlock:true})}catch(x){failed=true;paint();if(!waiting)say((loaded?'Couldn\'t refresh, so this may be out of date. ':'Couldn\'t load your ticks. ')+why(x),{retry:true})}})}
function change(add,remove){if(!waiting)$('bar').hidden=true;add=add.filter(i=>!done.has(i));remove=remove.filter(i=>done.has(i));if(!add.length&&!remove.length)return;
 add.forEach(i=>done.add(i));remove.forEach(i=>done.delete(i));waiting++;say('Saving…');paint();
 queue=queue.then(async()=>{let x;try{const d=await call('PATCH',{add,remove});waiting--;take(d)}catch(e){x=e;waiting--}
  if(x?.status===401){edit=false;settle();return fail('Not saved: the passcode changed. Enter the new one at the top.',{unlock:true})}
  // The save may have gone through with only the reply lost, so look before saying it failed.
  if(x){try{take(await call('GET'))}catch{settle();return fail('Couldn\'t confirm that change, so this shows your last saved ticks. '+why(x),{retry:true})}
   if(add.some(i=>!saved.has(i))||remove.some(i=>saved.has(i)))return fail('Not saved, so that change is undone. '+why(x),{retry:true})}
  if(!waiting&&$('bar').hidden)say('Saved.')})}
$('dismiss').addEventListener('click',()=>{$('bar').hidden=true});
$('path').addEventListener('change',v=>{const id=v.target.closest('[data-id]').dataset.id;v.target.checked?change([id],[]):change([],[id])});
// detail > 1 is the rest of a double-click, which would otherwise tick the following step too.
$('next').addEventListener('click',v=>{if(v.target.id==='mark'&&v.detail<2)change([all.find(x=>!done.has(x.id)).id],[])});
$('retry').addEventListener('click',()=>{$('bar').hidden=true;failed=false;paint();say('Loading ticks…');load()});
$('unlock').addEventListener('submit',async v=>{v.preventDefault();$('go').disabled=true;try{await call('POST',{passcode:$('passcode').value});$('passcode').value='';await load()}catch(x){say(x.status?x.message:'Couldn\'t check the passcode. Check your connection.',{unlock:true})}$('go').disabled=false});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!waiting)load()});
const clear0='<button type="button" id="clear">Clear my ticks</button>';
$('reset').addEventListener('click',v=>{const i=v.target.id;if(i==='clear')$('reset').innerHTML='<button type="button" id="yes">Yes, clear every tick</button> <button type="button" id="keep">Keep them</button>',$('keep').focus();else if(i==='yes'||i==='keep'){if(i==='yes')change([],all.map(x=>x.id));$('reset').innerHTML=clear0;$('clear').focus()}});
paint();load();const ro=new ResizeObserver(draw);ro.observe($('map'));document.fonts?.ready.then(draw);
}
