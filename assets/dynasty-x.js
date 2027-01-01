/* The franchise owns progression. The rink receives a frozen lineup and returns actual match events. */
(()=>{
'use strict';
let active=null;
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shell=document.createElement('div');shell.id='dxSetup';shell.className='dx-overlay';shell.hidden=true;shell.setAttribute('role','dialog');shell.setAttribute('aria-modal','true');document.body.append(shell);
const arena=document.createElement('div');arena.id='dxArena';arena.hidden=true;arena.innerHTML='<div class="dx-arena-bar"><div><b>ICE DYNASTY X</b><span id="dxFixture"></span></div><button class="dx-exit" id="dxExit">Save &amp; return to main game</button></div><div class="dx-frame-host" id="dxFrameHost"></div>';document.body.append(arena);
const schedule=window.dxLeagueSchedule, names=()=>Object.keys(TEAMS),nextFixture=()=>schedule.fixture(state,names());
makeLeagueSlate=()=>schedule.slate(state,names());
function renderSchedule(){
 const anchor=$('lastGame');if(!anchor)return;let box=$('dxSchedule');if(!box){box=document.createElement('div');box.id='dxSchedule';box.className='notice';anchor.before(box);}
 if(!state.userTeam||state.phase!=='regular'||state.seasonGames>=82){box.hidden=true;return;}
 box.hidden=false;const first=state.seasonGames,rounds=schedule.calendar(state,names()),rows=rounds.slice(first).map((r,i)=>{const f=r.find(p=>p.includes(state.userTeam));if(!f)return '';return '<div style="display:flex;justify-content:space-between;gap:12px;padding:6px 0"><b>Game '+(first+i+1)+'</b><span>'+esc(f[0]===state.userTeam?'HOME vs '+f[1]:'AWAY at '+f[0])+'</span></div>';});
 box.innerHTML='<b>UPCOMING SCHEDULE · '+esc(state.year)+'</b><div style="margin-top:6px">'+(rows[0]||'')+'</div><details style="margin-top:6px"><summary style="cursor:pointer">View remaining fixtures</summary>'+rows.slice(1).join('')+'</details>';
}
const previousStandings=renderStandings;renderStandings=function(...args){const r=previousStandings(...args);renderSchedule();return r;};
function closeSetup(){shell.hidden=true;}
function setup(manager=false){
 manager=manager===true;
 if(active)return;
 if(state.phase!=='regular'){toast('3D league games are available in the regular season. Playoffs remain in the simulator.');return;}
 if(state.seasonGames>=82){toast('The regular season is complete.');return;}
 if(!state.userTeam){startTutorial(true);return;}
 const fixture=nextFixture(),own=state.userTeam;if(!fixture){toast('No scheduled game is available.');return;}
 const opp=fixture.find(n=>n!==own);
 if(TEAMS[opp]==='EXP'&&TEAMS[own]!=='EXP'){toast('This legacy expansion opponent is available in simulation.');return;}
 renderSchedule();
 shell.innerHTML='<div class="dx-dialog"><button class="dx-close" id="dxCancel" aria-label="Close">×</button><div class="dx-label">ON THE ICE</div><h2>Make every shift count.</h2><p>Your actual collected cards take the ice. Finish a three-period match to record its score, earn coins and advance the league.</p><div class="dx-config"><label>YOUR FRANCHISE<b style="display:block;padding:12px 0;color:#fff">'+esc(own)+'</b></label><label>SCHEDULED OPPONENT<b style="display:block;padding:12px 0;color:#fff">'+esc(opp)+' · '+(fixture[0]===own?'HOME':'AWAY')+'</b></label><label>ROLE<select id="dxRole"><option value="skater">Skater</option><option value="goalie">Goaltender</option><option value="manager">Manager / Coach (watch AI)</option></select></label><label>DIFFICULTY<select id="dxDifficulty"><option value="rookie">Rookie</option><option value="pro" selected>Pro</option><option value="allstar">All-Star</option><option value="hell">HELL · Expert AI</option><option value="nomercy">NO MERCY · Extreme AI</option></select></label><label>PERIOD LENGTH<select id="dxPeriod"><option value="60">1 minute</option><option value="120">2 minutes</option><option value="180">3 minutes</option></select></label><label>GRAPHICS<select id="dxQuality"><option value="performance">Performance · 1080p</option><option value="high" selected>High · reflections</option><option value="ultra">Ultra · 4K target</option></select></label></div><div class="dx-lineup" id="dxLineup"></div><div class="dx-controls"><span><b>W A S D</b> Skate / position</span><span><b>MOUSE</b> Position &amp; swing the blade</span><span><b>WHEEL</b> Blade pitch</span><span><b>RIGHT DRAG</b> Turn view</span><span><b>G / H</b> Goalie glove / blocker</span><span><b>C</b> Camera</span><span><b>ESC</b> Pause</span></div><button class="dx-launch" id="dxLaunch">PLAY FRANCHISE MATCH <span>→</span></button><button class="dx-secondary" id="dxSim">Simulate instead</button></div>';
 shell.hidden=false;$('dxCancel').onclick=closeSetup;$('dxSim').onclick=()=>{closeSetup();oneGame(true);};
 const summarize=()=>{const eligible=(state.roster||[]).filter(p=>!window.franchiseDynasty||window.franchiseDynasty.available(p,state.userTeam));const avg=eligible.length?Math.round(eligible.reduce((a,p)=>a+p.ovr,0)/eligible.length):'—';$('dxLineup').innerHTML='<b>'+eligible.length+' dressed cards</b><span>'+avg+' AVG OVR · Vacant slots use reserve players ≤ 80 OVR</span>';};summarize();
 if(manager){$('dxRole').value='manager';$('dxLaunch').textContent='WATCH SCHEDULED GAME';} $('dxRole').onchange=()=>{$('dxLaunch').textContent=$('dxRole').value==='manager'?'WATCH SCHEDULED GAME':'PLAY FRANCHISE MATCH →';};$('dxLaunch').onclick=launch;
}
function clubFor(team){if(TEAMS[team]!=='EXP')return null;const x=state.dynasty?.expansion;if(!x)return null;return {...(window.dxClubs?.activeClub()||x.club||{city:x.name,name:'',short:'EXP',color:x.color,dark:'#141a2e',accent:'#e0f1ff'}),enabled:true};}
function rinkCode(team,opponent){if(TEAMS[team]!=='EXP')return TEAMS[team];const codes=Object.values(TEAMS).filter(c=>c!=='EXP'),preferred=clubFor(team)?.baseTeam;const code=codes[preferred]||codes[0];return code!==TEAMS[opponent]?code:codes.find(c=>c!==TEAMS[opponent]);}
function launch(){
 const fixture=nextFixture(),home=state.userTeam;if(!fixture||!home||state.phase!=='regular')return;
 const away=fixture.find(n=>n!==home);if(!away||TEAMS[away]==='EXP')return;
 if(!state.roster?.length)buildOwnedLineup();
 const teams=[home,away],rosters=teams.map(t=>gamecastRoster(t));
 const token=crypto.randomUUID?.()||String(Date.now())+Math.random();
 const config={token,teams,fixture:[...fixture],gameIndex:state.seasonGames,homeCode:rinkCode(home,away),awayCode:TEAMS[away],club:clubFor(home),rosters,role:$('dxRole').value,difficulty:$('dxDifficulty').value,periodLength:+$('dxPeriod').value,quality:$('dxQuality').value,chemistry:getChem(),day:state.seasonDay,year:state.year};
 openArena(config);
}
function openArena(config,onResult=null){
 if(active)return false;
 const fixture=config.fixture;
 active={config,onResult,settled:false};closeSetup();arena.hidden=false;arena.classList.toggle('dx-tutorial-arena',!!config.tutorial);document.body.classList.add('dx-in-arena');
 $('dxExit').textContent=config.tutorial?'Return to tutorial':'Save & return to main game';
 $('dxFixture').textContent=fixture[1]+' @ '+fixture[0]+' · '+(config.tutorial?'Guided practice · ':config.training?'Training · ':config.development?'Affiliate · ':config.career?'Be a Pro · ':'')+'Game '+(config.gameIndex+1);
 const frame=document.createElement('iframe');frame.id='dxRinkFrame';frame.title='Ice Dynasty X first-person hockey';frame.allow='fullscreen; autoplay';frame.setAttribute('allowfullscreen','');frame.src='./rink/index.html?dynasty=1&v=nomercy1';$('dxFrameHost').replaceChildren(frame);active.frame=frame;frame.addEventListener('load',()=>frame.contentWindow.postMessage({type:'DX_INIT',config},location.origin));return true;
}
window.dxOpenTutorial=(role,onDone)=>{
 if(active||!state.userTeam)return false;
 const own=state.userTeam,opp=nextFixture()?.find(n=>n!==own&&TEAMS[n]!=='EXP')||Object.keys(TEAMS).find(n=>n!==own&&TEAMS[n]!=='EXP');
 if(!opp)return false;return openArena({token:crypto.randomUUID?.()||String(Date.now())+Math.random(),tutorial:true,training:true,role:role==='goalie'?'goalie':'skater',difficulty:'rookie',quality:'high',periodLength:120,gameIndex:state.seasonGames,fixture:[own,opp],teams:[own,opp],homeCode:rinkCode(own,opp),awayCode:TEAMS[opp],club:clubFor(own),rosters:[gamecastRoster(own),gamecastRoster(opp)]},onDone);
};
window.dxOpenCareer=(config,onResult)=>openArena({...config,token:crypto.randomUUID?.()||String(Date.now())+Math.random(),career:true},onResult);
function closeArena(force=false){
 if(!active)return;if(!active.config.tutorial&&!active.settled&&!force&&!confirm('Leave this unfinished match? No result or progress will be recorded.'))return;
 $('dxFrameHost').replaceChildren();arena.hidden=true;document.body.classList.remove('dx-in-arena');active=null;
}
function saveAndReturnArena(){
 if(!active)return false;
 if(active.config.tutorial){closeArena(true);return true;}
 if(!active.settled&&!confirm('Leave this unfinished match? Your existing club and career progress will be saved, but the unfinished match will not count.'))return false;
 try{writeCheckpoint(checkpoint);refreshSaveButtons();}catch(e){toast('Save failed. Your game is still open; check browser storage and try again.');return false;}
 closeArena(true);show('home');toast('Progress saved · Back in the main game.');return true;
}
$('dxExit').onclick=saveAndReturnArena;
window.addEventListener('message',e=>{
 if(!active||e.origin!==location.origin||e.source!==active.frame?.contentWindow)return;
 const msg=e.data;if(!msg||typeof msg!=='object')return;
 if(msg.type==='DX_READY'){active.frame.contentWindow.postMessage({type:'DX_INIT',config:active.config},location.origin);return;}
 if(msg.token!==active.config.token)return;
 if(msg.type==='DX_TUTORIAL_DONE'&&active.config.tutorial){const done=active.onResult;closeArena(true);done?.();return;}
 if(msg.type==='DX_SAVE_RETURN'){saveAndReturnArena();return;}
 if(msg.type==='DX_EXIT'){const settled=active.settled,career=active.config.career;closeArena(settled);if(settled)show(career?'beapro':'season');return;}
 if(msg.type==='DX_RESULT'&&!active.config.tutorial)settle(msg);
});
function settle(msg){
 if(active.settled)return;const c=active.config;
 if(c.career){
  const r=msg.result;if(!r||!Array.isArray(r.score)||r.score.length!==2||r.score.some(n=>!Number.isInteger(n)||n<0||n>200)||(!c.training&&r.score[0]===r.score[1])||!r.personal||(c.training&&!r.drill))return;
  if(active.onResult?.(r,c)!==true)return;
  active.settled=true;active.frame.contentWindow.postMessage({type:'DX_ACK',token:c.token},location.origin);toast(c.training?'Training recorded.':c.development?'Development recorded.':'Career game recorded.');return;
 }
 if(c.year!==state.year||c.day!==state.seasonDay||c.gameIndex!==state.seasonGames||c.teams[0]!==state.userTeam||state.phase!=='regular'||JSON.stringify(c.fixture)!==JSON.stringify(nextFixture()))return;
 const result=msg.result;if(!result||!Array.isArray(result.score)||result.score.length!==2||result.score.some(x=>!Number.isInteger(x)||x<0||x>200)||result.score[0]===result.score[1])return;
 const [home,away]=c.fixture,hg=result.score[c.teams.indexOf(home)],ag=result.score[c.teams.indexOf(away)],events=(Array.isArray(result.events)?result.events:[]).slice(0,1800).filter(e=>[0,1].includes(e.team)&&typeof e.type==='string').map((e,i)=>{
  const team=c.teams[e.team];const sec=Math.max(0,Math.min(3999,Math.round(Number(e.sec)||0))),time=sec>=3600?'OT '+Math.floor((sec-3600)/60)+':'+String(sec%60).padStart(2,'0'):'Minute '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  const primary=esc(e.primary||''),secondary=esc(e.secondary||'');return {sec,seq:i,time,type:e.type,team,primary:e.primary||null,secondary:e.secondary||null,goalie:e.goalie||null,assists:(e.assists||[]).slice(0,2),penaltyMinutes:e.penaltyMinutes||0,text:(primary?primary+' — ':'')+esc(e.text||e.type)+(secondary?' · '+secondary:'')};
 });
 if(events.filter(e=>e.type==='goal'&&e.team===home).length!==hg||events.filter(e=>e.type==='goal'&&e.team===away).length!==ag){toast('Match event log did not match the final score. Result not recorded.');return;}
 events.sort((a,b)=>a.sec-b.sec||a.seq-b.seq);events.push({type:'final',sec:9999,time:'FINAL',team:hg>ag?home:away,text:esc(home)+' '+hg+' — '+ag+' '+esc(away)});
 const game={home,away,hg,ag,ot:!!result.overtime,competition:'regular',events,gamecastRoster:[c.rosters[c.teams.indexOf(home)],c.rosters[c.teams.indexOf(away)]],playedIn3D:true,actualStats:result.stats};
 const oldScore=generateScore,oldEvents=buildGameEvents;
 // The original full league-day path keeps standings, news, rewards and the 82-game season synchronized.
 try{
  generateScore=(h,a)=>h===home&&a===away?game:oldScore(h,a);
  buildGameEvents=g=>g===game?events:oldEvents(g);
  oneGame(false);active.settled=true;active.frame.contentWindow.postMessage({type:'DX_ACK',token:c.token},location.origin);
  toast('3D match recorded. Your franchise standings and card career stats are updated.');
 }finally{generateScore=oldScore;buildGameEvents=oldEvents;}
}
const backHome=()=>{closeArena(true);show('season');};
window.dxQuickStart=()=>{if(window.openQuickLineup)window.openQuickLineup();else window.dxLaunchRink('./rink/?v=save-return1&quick=1');};window.dxOpen=setup;window.dxOpenManager=()=>setup(true);window.dxClose=closeArena;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!shell.hidden)closeSetup();});
const h=document.querySelector('#home .hero-main .buttons');if(h){const b=document.createElement('button');b.className='btn dx-play';b.innerHTML='PLAY SCHEDULED GAME IN 3D <span>↗</span>';b.onclick=setup;h.prepend(b);const quick=h.querySelector('[onclick="quickPlay()"]');if(quick)quick.textContent='SIMULATE GAME';}
const season=document.querySelector('#season .buttons');if(season){const b=document.createElement('button');b.className='btn dx-play';b.textContent='PLAY NEXT GAME IN 3D';b.onclick=setup;season.prepend(b);}
const intro=document.querySelector('.hero-copy h1');if(intro)intro.innerHTML='Build your dynasty.<br><span>Own the ice.</span>';
const desc=document.querySelector('.hero-copy p');if(desc)desc.textContent='Collect the stars. Build your lines. Take control of every shift in live 3D hockey.';
const nav=document.querySelector('#tabs');if(nav){const b=document.createElement('button');b.className='tab dx-tab';b.textContent='QUICK 3D';b.onclick=window.dxQuickStart;nav.append(b);}
const logo=document.querySelector('.brand');if(logo)logo.innerHTML='ICE <b>DYNASTY</b> <em>X</em>';
const sub=document.querySelector('.brandLockup .sub');if(sub)sub.textContent='Franchise · Arena · Ultimate Team';
const checkpoint='ice.dx.manual.v1',returnCheckpoint='ice.dx.return.v1';
function snapshotRun(){
 writeCurrentSlot(true);
 const tutorial=$('tutorial')?.classList.contains('show');
 return {data:state,time:Date.now(),tutorial:tutorial?{utt:typeof UTT==='object'?UTT:null,session:typeof tutSession==='object'?tutSession:null}:null};
}
function writeCheckpoint(key,extra={}){
 const slot={...snapshotRun(),...extra};localStorage.setItem(key,JSON.stringify(slot));return slot;
}
function refreshSaveButtons(){showSlot();document.querySelectorAll('.dx-resume').forEach(b=>b.hidden=false);}
window.dxLaunchRink=url=>{
 try{
  const target=new URL(url,location.href);
  if(target.origin!==location.origin||!target.pathname.includes('/rink/'))throw Error('Invalid arena');
  const token=crypto.randomUUID?.()||String(Date.now())+Math.random();
  writeCheckpoint(returnCheckpoint,{token});
  target.searchParams.set('returnRun',token);
  location.href=target.href;return true;
 }catch(e){toast('Could not save your progress before opening the arena. Check browser storage.');return false;}
};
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
 if(localStorage.getItem(checkpoint)&&!confirm('Replace your saved franchise on this browser?'))return;
 writeCheckpoint(checkpoint);
 showSlot();button.textContent='SAVED ✓';
 document.querySelectorAll('.dx-resume').forEach(b=>b.hidden=false);
 setTimeout(()=>button.textContent='SAVE GAME',2200);
 }catch{alert('Could not save. Check browser storage space and permissions.')}
}
function resume(slot=null,returning=false){
 try{
 if(!slot||!slot.data)slot=JSON.parse(localStorage.getItem(checkpoint));
 if(!slot?.data?.collection)throw Error();
 window.franchiseDynasty?.beforeReset();
 window.packCinema?.cancel();
 replaceLiveState(slot.data);
 liveGameToken++;liveGame=null;lineupTapSelection=null;
 window.franchiseDynasty?.init();
 refreshAllV6();window.__introCleared=true;
 $('startScreen').classList.remove('show','leaving');
 $('tutorial')?.classList.remove('show');show('home');
 if(slot.tutorial){startTutorial(true);if(slot.tutorial.utt&&typeof UTT==='object')Object.assign(UTT,slot.tutorial.utt,{practiceRunning:false});if(slot.tutorial.session&&typeof tutSession==='object')Object.assign(tutSession,slot.tutorial.session,{practiceRunning:false});renderUltimateTutorial();}
 if(returning){$('studioSkip')?.click();toast('Progress saved · Back in the main game.');}else toast('Franchise loaded · '+new Date(slot.time).toLocaleString());
 return true;
 }catch{alert('Unable to load the saved game on this browser.');return false;}
}
function toolRow(withSave){
 const row=document.createElement('div');
 row.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:10px 0;width:100%';
 function add(label,click,color='#92e8ff'){
 const b=document.createElement('button');b.type='button';b.textContent=label;
 b.style.cssText='cursor:pointer;background:#081828;color:'+color+';border:1px solid currentColor;border-radius:9px;padding:11px 14px;font:800 12px system-ui;letter-spacing:.04em';
 b.onclick=()=>click(b);row.append(b);return b;
 }
 add('QUICK 3D ARENA',()=>window.dxQuickStart(),'#79f1ca');
 add('BE A PRO 3D',()=>window.openBapCareer?.(),'#79f1ca');
 for(const [id,label] of [['arena','ARENA CUSTOMIZER'],['team','TEAM BUILDER']]){
 const b=add(label,()=>window.dxLaunchRink('./rink/?v=save-return1&edit='+id));
 b.title='Opens the 3D editor after saving your run. Save your design there, then return.';
 }
 add('PHYSICS PRACTICE',()=>window.dxLaunchRink('./rink/?v=save-return1&practice=1'),'#ffd681');
 if(withSave)add('SAVE GAME',saveRun,'#cefa54');
 return row;
}
const start=$('startSaveButton')||document.querySelector('.startButtons button:last-child');
if(start){
 const row=toolRow(true);
 const b=document.createElement('button');b.className='startSecondary dx-resume';b.textContent='RESUME SAVE';b.onclick=()=>resume();
 b.hidden=true;try{b.hidden=!localStorage.getItem(checkpoint)}catch{}
 row.append(b);start.parentElement.after(row);
 if(start.id==='startSaveButton')start.remove();
}
if(h)h.before(toolRow(true));renderSchedule();
if(nav){
 const saveBtn=document.createElement('button');saveBtn.className='tab dx-tab';saveBtn.textContent='SAVE GAME';saveBtn.onclick=()=>saveRun(saveBtn);nav.prepend(saveBtn);
}
// Restore only an explicit arena return; ordinary entry still starts a fresh run.
window.addEventListener('DOMContentLoaded',()=>{
 const url=new URL(location.href),token=url.searchParams.get('returnRun'),manual=url.searchParams.get('resume')==='1';
 if(!token&&!manual)return;
 try{
  const slot=JSON.parse(localStorage.getItem(token?returnCheckpoint:checkpoint)||'null');
  if(!slot?.data?.collection||(token&&slot.token!==token)){if(token)toast('No matching arena save found. Use Resume Save if available.');return;}
  if(!resume(slot,true))return;
  if(token){
   // Never overwrite a real saved franchise with a blank practice entry.
   if(state.userTeam||state.collection.length||state.bap?.created){writeCheckpoint(checkpoint);refreshSaveButtons();}
   localStorage.removeItem(returnCheckpoint);
  }
  url.searchParams.delete('returnRun');url.searchParams.delete('resume');history.replaceState(null,'',url);
 }catch(e){toast('Could not restore or save the run. Your checkpoint was kept where possible.');}
},{once:true});
})();





