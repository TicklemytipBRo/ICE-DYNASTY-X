/* Manager operations use the same collection, fixtures and franchise economy. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const identity=p=>playerIdentityV6(p),owned=p=>state.collection.some(c=>identity(c)===identity(p));
const office=()=>state.managerOffice||(state.managerOffice={contracts:{},signings:[],year:0,agents:[]});
function pool(){
 const o=office();if(o.year!==state.year){o.year=state.year;o.agents=shuffle(PLAYERS.filter(p=>p.ovr>=74&&p.ovr<=91&&!owned(p)&&!window.franchiseDynasty?.retired(p))).slice(0,100).map(p=>p.id);}
 return o.agents.map(id=>PLAYERS.find(p=>p.id===id)).filter(p=>p&&!owned(p)&&!window.franchiseDynasty?.retired(p));
}
const fee=p=>Math.ceil((120+Math.pow(Math.max(0,p.ovr-72),1.8)*9)/25)*25;
function sign(id,years){
 const p=pool().find(p=>String(p.id)===String(id)),o=office();years=Number(years);
 if(!state.userTeam||!state.starterGranted||!p||![1,2,3].includes(years))return toast('Complete starter training and select an available player.');
 const cost=fee(p)*years;if(state.coins<cost)return toast('Not enough franchise coins.');
 state.coins-=cost;const card={...p,_cid:uid()};state.collection.push(card);
 o.contracts[identity(p)]={name:p.name,ovr:p.ovr,pos:p.pos,term:years,through:state.year+years-1,cost};
 o.signings.unshift({name:p.name,year:state.year,cost,term:years});o.agents=o.agents.filter(x=>x!==p.id);
 if(state.dynasty?.moves)state.dynasty.moves[identity(p)]=TEAMS[state.userTeam];
 addNews('trade',state.userTeam+' signs '+p.name,years+'-season simulated free-agent agreement · '+cost+' franchise coins.','FREE AGENCY');
 buildOwnedLineup();save();renderTeam();render();toast(p.name+' signed to your franchise.');
}
let filter='',pos='';
function render(){
 const el=$('manager');if(!el)return;
 const f=state.userTeam&&state.phase==='regular'?window.dxLeagueSchedule.fixture(state,Object.keys(TEAMS)):null;
 const o=office(),agents=pool().filter(p=>(!pos||p.pos===pos)&&(!filter||p.name.toLowerCase().includes(filter)||p.team.toLowerCase().includes(filter))).sort((a,b)=>b.ovr-a.ovr);
 el.innerHTML='<div class="mgr-hero panel"><div><div class="small">FRANCHISE · GENERAL MANAGER</div><h1>THE FRONT OFFICE</h1><p>Control your roster, watch the scheduled game from the broadcast desk, and challenge goals or penalties.</p><b>'+esc(state.userTeam||'Choose a franchise')+' · Year '+state.year+' · '+state.seasonGames+'/82</b></div><div class="mgr-game"><small>NEXT SCHEDULED GAME</small><strong>'+esc(f?f[1]+' @ '+f[0]:'No regular season fixture')+'</strong><button class="btn gold" id="mgr-watch" '+(!f||!state.starterGranted?'disabled':'')+'>WATCH / COACH IN 3D →</button><button class="btn secondary" id="mgr-trades">Trade negotiations</button><button class="btn secondary" id="mgr-lineup">Manage lineup</button></div></div><div class="mgr-layout"><section class="panel"><div class="section-title"><div><div class="small">SIMULATED LEAGUE MARKET</div><h2>Free agency</h2><p class="sub">Sign available players using franchise coins. These are fictional in-game availability and contracts, not real NHL free-agent status.</p></div><strong>'+state.coins.toLocaleString()+' coins</strong></div><div class="filters"><input id="mgr-search" placeholder="Search player or NHL club" value="'+esc(filter)+'"><select id="mgr-pos"><option value="">All positions</option>'+['C','LW','RW','D','G'].map(p=>'<option '+(pos===p?'selected':'')+'>'+p+'</option>').join('')+'</select></div><div class="mgr-agents">'+(agents.length?agents.slice(0,36).map(p=>'<article class="mgr-agent"><div class="mgr-agent-rating">'+p.ovr+'<small>OVR</small></div><img src="'+esc(portraitUrl(p))+'" alt="" loading="lazy"><div><b>'+esc(p.name)+'</b><small>'+esc(p.pos)+' · '+esc(p.team)+'</small><label>Contract <select data-term="'+p.id+'"><option value="1">1 year</option><option value="2">2 years</option><option value="3">3 years</option></select></label></div><button class="btn green" data-sign="'+p.id+'" '+(!state.userTeam||!state.starterGranted||state.coins<fee(p)?'disabled':'')+'>SIGN · '+fee(p)+'</button></article>').join(''):'<p class="notice">No matching players available.</p>')+'</div></section><aside class="panel"><div class="small">YOUR CLUB</div><h2>Contract ledger</h2><p class="sub">One-time signing fees. Signed cards join your collection and can be traded or assigned to lines. Contract terms are recorded for franchise history.</p>'+Object.values(o.contracts).map(c=>'<div class="mgr-contract"><b>'+esc(c.name)+' · '+c.ovr+' OVR</b><small>'+c.term+' season'+(c.term===1?'':'s')+' · through year '+c.through+' · '+c.cost+' coins</small></div>').join('')+(!Object.keys(o.contracts).length?'<p class="notice">No free agents signed yet.</p>':'')+'<h3>Coach challenges</h3><p class="sub">During a goal or penalty stoppage, challenge the call or let it stand. The referee reviews privately, skates to center ice, then announces the official decision. An overturned call is removed from the match record.</p></aside></div>';
 $('mgr-watch').onclick=()=>window.dxOpenManager?.();$('mgr-trades').onclick=()=>{show('dynasty');window.franchiseDynasty?.go('office');};$('mgr-lineup').onclick=()=>show('team');
 $('mgr-search').oninput=e=>{const caret=e.target.selectionStart;filter=e.target.value.toLowerCase();render();$('mgr-search').focus();$('mgr-search').setSelectionRange(caret,caret);};$('mgr-pos').onchange=e=>{pos=e.target.value;render();};
 el.querySelectorAll('[data-term]').forEach(s=>s.onchange=()=>{const p=agents.find(p=>String(p.id)===s.dataset.term),b=el.querySelector('[data-sign="'+s.dataset.term+'"]');if(p&&b){const cost=fee(p)*Number(s.value);b.textContent='SIGN · '+cost;b.disabled=state.coins<cost||!state.starterGranted||!state.userTeam;}});
 el.querySelectorAll('[data-sign]').forEach(b=>b.onclick=()=>sign(b.dataset.sign,el.querySelector('[data-term="'+b.dataset.sign+'"]').value));
}
function open(){if(!state.userTeam||!state.starterGranted){startTutorial(true);return;}$('modeSelect')?.classList.remove('show');show('manager');}
const p=document.createElement('section');p.className='page';p.id='manager';$('home').after(p);
const oldShow=show;show=function(id){oldShow(id);if(id==='manager')render();};
const card=document.createElement('button');card.className='btn gold mgr-mode';card.textContent='🏒 FRANCHISE MANAGER / COACH →';card.onclick=open;$('modeSelect')?.querySelector('.modeCards')?.after(card);
for(const anchor of [document.querySelector('#home .hero-main .buttons'),document.querySelector('#season .buttons')])if(anchor){const b=document.createElement('button');b.className='btn gold';b.textContent='MANAGER / COACH';b.onclick=open;anchor.prepend(b);}
window.openManagerOffice=open;
})();
