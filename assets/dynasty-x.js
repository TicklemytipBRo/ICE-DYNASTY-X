/* The franchise owns progression. The rink receives a frozen lineup and returns actual match events. */
(()=>{
'use strict';
let active=null;
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shell=document.createElement('div');shell.id='dxSetup';shell.className='dx-overlay';shell.hidden=true;shell.setAttribute('role','dialog');shell.setAttribute('aria-modal','true');document.body.append(shell);
const arena=document.createElement('div');arena.id='dxArena';arena.hidden=true;arena.innerHTML='<div class="dx-arena-bar"><div><b>ICE DYNASTY X</b><span id="dxFixture"></span></div><button class="dx-exit" id="dxExit">Return to franchise</button></div><div class="dx-frame-host" id="dxFrameHost"></div>';document.body.append(arena);
function closeSetup(){shell.hidden=true;}
function setup(){
 if(active)return;
 if(state.phase!=='regular'){toast('3D league games are available in the regular season. Playoffs remain in the simulator.');return;}
 if(state.seasonGames>=82){toast('The regular season is complete.');return;}
 const names=Object.keys(TEAMS),own=state.userTeam||'Edmonton Oilers',rival=state.clubPulse?.rival||'Calgary Flames';
 const opp=rival===own?names.find(x=>x!==own):rival;
 shell.innerHTML='<div class="dx-dialog"><button class="dx-close" id="dxCancel" aria-label="Close">×</button><div class="dx-label">ON THE ICE</div><h2>Make every shift count.</h2><p>Your actual collected cards take the ice. Finish a three-period match to record its score, earn coins and advance the league.</p><div class="dx-config"><label>YOUR FRANCHISE<select id="dxHome">'+names.map(n=>'<option '+(n===own?'selected ':'')+'value="'+esc(n)+'">'+esc(n)+'</option>').join('')+'</select></label><label>OPPONENT<select id="dxAway">'+names.map(n=>'<option '+(n===opp?'selected ':'')+'value="'+esc(n)+'">'+esc(n)+'</option>').join('')+'</select></label><label>ROLE<select id="dxRole"><option value="skater">Skater</option><option value="goalie">Goaltender</option></select></label><label>DIFFICULTY<select id="dxDifficulty"><option value="rookie">Rookie</option><option value="pro" selected>Pro</option><option value="allstar">All-Star</option></select></label><label>PERIOD LENGTH<select id="dxPeriod"><option value="60">1 minute</option><option value="120">2 minutes</option><option value="180">3 minutes</option></select></label><label>GRAPHICS<select id="dxQuality"><option value="performance">Performance · 1080p</option><option value="high" selected>High · reflections</option><option value="ultra">Ultra · 4K target</option></select></label></div><div class="dx-lineup" id="dxLineup"></div><div class="dx-controls"><span><b>W A S D</b> Skate / position</span><span><b>MOUSE</b> Position &amp; swing the blade</span><span><b>WHEEL</b> Blade pitch</span><span><b>RIGHT DRAG</b> Turn view</span><span><b>G / H</b> Goalie glove / blocker</span><span><b>C</b> Camera</span><span><b>ESC</b> Pause</span></div><button class="dx-launch" id="dxLaunch">PLAY FRANCHISE MATCH <span>→</span></button><button class="dx-secondary" id="dxSim">Simulate instead</button></div>';
 $('dxLaunch').before(toolRow(false));shell.hidden=false;$('dxHome').disabled=!!state.userTeam;$('dxCancel').onclick=closeSetup;$('dxSim').onclick=()=>{closeSetup();oneGame(true);};
 const summarize=()=>{const eligible=(state.roster||[]).filter(p=>!window.franchiseDynasty||window.franchiseDynasty.available(p,state.userTeam));const avg=eligible.length?Math.round(eligible.reduce((a,p)=>a+p.ovr,0)/eligible.length):'—';$('dxLineup').innerHTML='<b>'+eligible.length+' dressed cards</b><span>'+avg+' AVG OVR · Vacant slots use reserve players ≤ 80 OVR</span>';};summarize();
 $('dxLaunch').onclick=launch;
}
function launch(){
 let home=$('dxHome').value,away=$('dxAway').value;if(home===away){toast('Choose a different opponent.');return;}
 if(!state.userTeam){state.userTeam=home;applyTeamTheme();state.clubPulse.rival=chooseRivalV6(home);save();}
 if(!state.roster?.length)buildOwnedLineup();
 const teams=[home,away],rosters=teams.map(t=>gamecastRoster(t));
 const token=crypto.randomUUID?.()||String(Date.now())+Math.random();
 const config={token,teams,homeCode:TEAMS[home],awayCode:TEAMS[away],rosters,role:$('dxRole').value,difficulty:$('dxDifficulty').value,periodLength:+$('dxPeriod').value,quality:$('dxQuality').value,chemistry:getChem(),day:state.seasonDay,year:state.year};
 active={config,settled:false};closeSetup();arena.hidden=false;document.body.classList.add('dx-in-arena');
 $('dxFixture').textContent=TEAMS[home]+' vs '+TEAMS[away]+' · Game '+(state.seasonGames+1);
 const frame=document.createElement('iframe');frame.id='dxRinkFrame';frame.title='Ice Dynasty X first-person hockey';frame.allow='fullscreen; autoplay';frame.setAttribute('allowfullscreen','');frame.src='./rink/index.html?dynasty=1&v=shift360';$('dxFrameHost').replaceChildren(frame);active.frame=frame;frame.addEventListener('load',()=>frame.contentWindow.postMessage({type:'DX_INIT',config},location.origin));
}
function closeArena(force=false){
 if(!active)return;if(!active.settled&&!force&&!confirm('Leave this unfinished match? No result or coins will be recorded.'))return;
 $('dxFrameHost').replaceChildren();arena.hidden=true;document.body.classList.remove('dx-in-arena');active=null;
}
$('dxExit').onclick=()=>{const settled=active?.settled;closeArena();if(settled)show('season');};
window.addEventListener('message',e=>{
 if(!active||e.origin!==location.origin||e.source!==active.frame?.contentWindow)return;
 const msg=e.data;if(!msg||typeof msg!=='object')return;
 if(msg.type==='DX_READY'){active.frame.contentWindow.postMessage({type:'DX_INIT',config:active.config},location.origin);return;}
 if(msg.token!==active.config.token)return;
 if(msg.type==='DX_EXIT'){const settled=active.settled;closeArena(settled);if(settled)show('season');return;}
 if(msg.type==='DX_RESULT')settle(msg);
});
function settle(msg){
 if(active.settled)return;const c=active.config;
 if(c.year!==state.year||c.day!==state.seasonDay||c.teams[0]!==state.userTeam||state.phase!=='regular')return;
 const result=msg.result;if(!result||!Array.isArray(result.score)||result.score.length!==2||result.score.some(x=>!Number.isInteger(x)||x<0||x>200)||result.score[0]===result.score[1])return;
 const [home,away]=c.teams,[hg,ag]=result.score,events=(Array.isArray(result.events)?result.events:[]).slice(0,1800).filter(e=>[0,1].includes(e.team)&&typeof e.type==='string').map((e,i)=>{
  const team=c.teams[e.team];const sec=Math.max(0,Math.min(3999,Math.round(Number(e.sec)||0))),time=sec>=3600?'OT '+Math.floor((sec-3600)/60)+':'+String(sec%60).padStart(2,'0'):'Minute '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  const primary=esc(e.primary||''),secondary=esc(e.secondary||'');return {sec,seq:i,time,type:e.type,team,primary:e.primary||null,secondary:e.secondary||null,goalie:e.goalie||null,assists:(e.assists||[]).slice(0,2),penaltyMinutes:e.penaltyMinutes||0,text:(primary?primary+' — ':'')+esc(e.text||e.type)+(secondary?' · '+secondary:'')};
 });
 if(events.filter(e=>e.type==='goal'&&e.team===home).length!==hg||events.filter(e=>e.type==='goal'&&e.team===away).length!==ag){toast('Match event log did not match the final score. Result not recorded.');return;}
 events.sort((a,b)=>a.sec-b.sec||a.seq-b.seq);events.push({type:'final',sec:9999,time:'FINAL',team:hg>ag?home:away,text:esc(home)+' '+hg+' — '+ag+' '+esc(away)});
 const game={home,away,hg,ag,ot:!!result.overtime,competition:'regular',events,gamecastRoster:c.rosters,playedIn3D:true,actualStats:result.stats};
 const oldSlate=makeLeagueSlate,oldScore=generateScore,oldEvents=buildGameEvents;
 // The original full league-day path keeps standings, news, rewards and the 82-game season synchronized.
 try{
  makeLeagueSlate=()=>{const rest=shuffle(Object.keys(TEAMS).filter(x=>x!==home&&x!==away));return [[home,away],...Array.from({length:rest.length/2},(_,i)=>[rest[i*2],rest[i*2+1]])];};
  generateScore=(h,a)=>h===home&&a===away?game:oldScore(h,a);
  buildGameEvents=g=>g===game?events:oldEvents(g);
  oneGame(false);active.settled=true;active.frame.contentWindow.postMessage({type:'DX_ACK',token:c.token},location.origin);
  toast('3D match recorded. Your franchise standings and card career stats are updated.');
 }finally{makeLeagueSlate=oldSlate;generateScore=oldScore;buildGameEvents=oldEvents;}
}
const backHome=()=>{closeArena(true);show('season');};
window.dxQuickStart=()=>{resetFreshRun();refreshAllV6();window.__introCleared=true;document.getElementById('startScreen')?.classList.remove('show','leaving');document.getElementById('tutorial')?.classList.remove('show');show('home');setup();};window.dxOpen=setup;window.dxClose=closeArena;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!shell.hidden)closeSetup();});
const h=document.querySelector('#home .hero-main .buttons');if(h){const b=document.createElement('button');b.className='btn dx-play';b.innerHTML='PLAY 3D MATCH <span>↗</span>';b.onclick=setup;h.prepend(b);const quick=h.querySelector('[onclick="quickPlay()"]');if(quick)quick.textContent='SIMULATE GAME';}
const season=document.querySelector('#season .buttons');if(season){const b=document.createElement('button');b.className='btn dx-play';b.textContent='PLAY NEXT GAME IN 3D';b.onclick=setup;season.prepend(b);}
const intro=document.querySelector('.hero-copy h1');if(intro)intro.innerHTML='Build your dynasty.<br><span>Own the ice.</span>';
const desc=document.querySelector('.hero-copy p');if(desc)desc.textContent='Collect the stars. Build your lines. Take control of every shift in live 3D hockey.';
const nav=document.querySelector('#tabs');if(nav){const b=document.createElement('button');b.className='tab dx-tab';b.textContent='PLAY 3D';b.onclick=setup;nav.append(b);}
const logo=document.querySelector('.brand');if(logo)logo.innerHTML='ICE <b>DYNASTY</b> <em>X</em>';
const sub=document.querySelector('.brandLockup .sub');if(sub)sub.textContent='Franchise · Arena · Ultimate Team';
const checkpoint='ice.dx.manual.v1';
function showSlot(){
 const label=$('startSaveLabel');
 if(!label)return;
 let saved=false;
 try{saved=!!localStorage.getItem(checkpoint)}catch{}
 label.textContent=saved?'SAVE AVAILABLE • RESUME SAVE':'FRESH RUN • MANUAL SAVE';
}
const drawStart=renderStartScreen;
renderStartScreen=function(...args){drawStart(...args);showSlot()};
showSlot();
function saveRun(button){
 try{
 writeCurrentSlot(true);
 if(localStorage.getItem(checkpoint)&&!confirm('Replace your saved franchise on this browser?'))return;
 localStorage.setItem(checkpoint,JSON.stringify({data:state,time:Date.now()}));
 showSlot();button.textContent='SAVED ✓';
 document.querySelectorAll('.dx-resume').forEach(b=>b.hidden=false);
 setTimeout(()=>button.textContent='SAVE GAME',2200);
 }catch{alert('Could not save. Check browser storage space and permissions.')}
}
function resume(){
 try{
 const slot=JSON.parse(localStorage.getItem(checkpoint));
 if(!slot?.data?.collection)throw Error();
 window.franchiseDynasty?.beforeReset();
 window.packCinema?.cancel();
 replaceLiveState(slot.data);
 liveGameToken++;liveGame=null;lineupTapSelection=null;
 window.franchiseDynasty?.init();
 refreshAllV6();window.__introCleared=true;
 $('startScreen').classList.remove('show','leaving');
 $('tutorial')?.classList.remove('show');show('home');
 toast('Franchise loaded · '+new Date(slot.time).toLocaleString());
 }catch{alert('Unable to load the saved game on this browser.')}
}
function toolRow(withSave){
 const row=document.createElement('div');
 row.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:10px 0;width:100%';
 function add(label,click,color='#92e8ff'){
 const b=document.createElement('button');b.type='button';b.textContent=label;
 b.style.cssText='cursor:pointer;background:#081828;color:'+color+';border:1px solid currentColor;border-radius:9px;padding:11px 14px;font:800 12px system-ui;letter-spacing:.04em';
 b.onclick=()=>click(b);row.append(b);return b;
 }
 add('3D ARENA',()=>window.open('./rink/?v=shift360','_blank','noopener'),'#79f1ca');
 add('BE A PRO 3D',()=>window.open('./rink/?v=shift360&career=1','_blank','noopener'),'#79f1ca');
 for(const [id,label] of [['arena','ARENA CUSTOMIZER'],['team','TEAM BUILDER']]){
 const b=add(label,()=>window.open('./rink/?v=shift360&edit='+id,'_blank','noopener'));
 b.title='Opens Quick Match in a new tab. Save your design there.';
 }
 add('PHYSICS PRACTICE',()=>window.open('./rink/?v=shift360&practice=1','_blank','noopener'),'#ffd681');
 if(withSave)add('SAVE GAME',saveRun,'#cefa54');
 return row;
}
const start=$('startSaveButton')||document.querySelector('.startButtons button:last-child');
if(start){
 const row=toolRow(true);
 const b=document.createElement('button');b.className='startSecondary dx-resume';b.textContent='RESUME SAVE';b.onclick=resume;
 b.hidden=true;try{b.hidden=!localStorage.getItem(checkpoint)}catch{}
 row.append(b);start.parentElement.after(row);
 if(start.id==='startSaveButton')start.remove();
}
if(h)h.before(toolRow(true));
if(nav){
 const saveBtn=document.createElement('button');saveBtn.className='tab dx-tab';saveBtn.textContent='SAVE GAME';saveBtn.onclick=()=>saveRun(saveBtn);nav.prepend(saveBtn);
}
})();
