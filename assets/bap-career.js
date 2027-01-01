/* Integrated player career: one calendar and one progression record for all play styles. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),num=(n,max=1000)=>clamp(Math.round(Number(n)||0),0,max);
const nhl=()=>Object.keys(TEAMS).filter(t=>TEAMS[t]!=='EXP');
const index=b=>(b.season-1)*82+b.games;
const original={render:renderBeAPro,create:createBeAPro,start:startBapGame,sim:simBapGame,finish:finishBapGame};
function career(b=state.bap){
 if(!b.xCareer)b.xCareer={number:26,morale:65,energy:90,fans:250,trainingAt:-1,interviewAt:-1,history:[],seasons:[],played:0,objectives:0};
 const c=b.xCareer;c.history??=[];c.seasons??=[];c.cash??=0;c.developmentRemaining??=0;c.trainingWins??=0;c.storyAt??=-1;c.trophies??=[];return c;
}
function fixtures(b=state.bap){
 const c=career(b),teams=nhl();if(!teams.includes(b.team))teams.push(b.team);
 const key=b.season+':'+b.team+':'+teams.join('|');
 if(c.calendarKey!==key||c.fixtures?.length!==82){c.calendarKey=key;c.fixtures=window.dxLeagueSchedule.createCalendar(teams,'PRO-'+b.season,b.team).map(r=>r.find(p=>p.includes(b.team)));}
 return c.fixtures;
}
function next(b=state.bap){return fixtures(b)[b.games]||null;}
bapTeamOpponent=()=>next()?.find(n=>n!==state.bap.team)||nhl().find(n=>n!==state.bap.team);
function objective(b){
 const options=b.position==='G'?[['saves',5,'Make 5 saves'],['goalsAgainst',2,'Allow no more than 2 goals','max'],['win',1,'Win the game'],['saves',8,'Make 8 saves']]:b.position==='D'?[['hits',2,'Deliver 2 clean checks'],['shots',2,'Get 2 shots on goal'],['assists',1,'Set up a teammate'],['win',1,'Help win the game']]:[['shots',2,'Get 2 shots on goal'],['goals',1,'Score a goal'],['assists',1,'Set up a teammate'],['hits',2,'Deliver 2 clean checks'],['win',1,'Help win the game']];
 const [key,count,text,comparison]=options[index(b)%options.length];return {key,count,text,comparison};
}
const achieved=(g,o)=>o.comparison==='max'?g[o.key]<=o.count:Number(g[o.key])>=o.count;
function ready(b){return b.created&&!b.currentGame&&b.contractYears>0&&!career(b).draftPending&&!career(b).retired&&!career(b).developmentRemaining;}
function commit(){save();renderBeAPro();}
function act(type){
 const b=state.bap,c=career(b);if(!ready(b)||c.trainingAt===index(b))return;
 c.trainingAt=index(b);
 if(type==='rest'){c.energy=clamp(c.energy+25,0,100);c.morale=clamp(c.morale+4,0,100);b.feed.push('Recovery day: energy restored.');}
 else {const skill=type==='offense'?(b.position==='G'?'reflexes':'shot'):(b.position==='G'?'positioning':'defense');b.skills[skill]=Math.min(99,(b.skills[skill]||b.ovr)+1);b.xp+=18;c.energy=clamp(c.energy-12,0,100);b.feed.push('Training: +1 '+skill+', +18 XP.');}
 commit();
}
const interviews=[
 {question:'The coach asks what you need to do to earn more ice time.',choices:[['Earn every shift',4,3,25],['Play for the fans',0,5,120],['Demand a bigger role',-5,8,60]]},
 {question:'A reporter asks who deserves credit for the team’s recent performances.',choices:[['Credit your linemates',3,4,35],['Promise a big game',1,6,100],['Keep your focus private',1,-1,0]]},
 {question:'Your teammates are organizing an optional skate.',choices:[['Support the room',3,4,40],['Focus on personal improvement',0,7,25],['Stay out of the headlines',1,0,0]]},
 {question:'The local media wants to know what motivates you.',choices:[['Winning as a group',4,2,40],['Becoming a star',-2,7,140],['Improving one day at a time',2,3,20]]}
];
function interview(i){
 const b=state.bap,c=career(b),n=index(b);if(!ready(b)||n%4||c.interviewAt===n)return;
 const choice=interviews[Math.floor(n/4)%interviews.length].choices[i];if(!choice)return;
 c.interviewAt=n;b.coachTrust=clamp(b.coachTrust+choice[1],0,100);c.morale=clamp(c.morale+choice[2],0,100);c.fans+=choice[3];b.feed.push('Media: '+choice[0]+' · coach '+(choice[1]>=0?'+':'')+choice[1]+' · fans +'+choice[3]);commit();
}
function sign(years){
 const b=state.bap;if(b.contractYears>0||b.currentGame||![1,3].includes(years))return;b.contractYears=years;b.salary=+(b.salary*(years===3?1.12:1.02)).toFixed(2);b.feed.push('Signed a '+years+'-year extension with '+b.team+' · $'+b.salary.toFixed(2)+'M AAV.');commit();
}
function begin3D(kind="season"){
 if(typeof kind!=="string")kind="season";const b=state.bap,c0=career(b);if(kind==="development"?(!c0.developmentRemaining||c0.draftPending||c0.retired||b.currentGame):!ready(b))return;if(kind==="training"&&c0.trainingAt===index(b))return;const c=career(b),fixture=next(b),opp=fixture?.find(n=>n!==b.team);if(!opp||!nhl().includes(b.team)||!nhl().includes(opp)){toast('This fixture is available in simulation only.');return;}
 const o=objective(b),goalie=b.position==='G';
 const profile={name:b.name,number:c.number,position:b.position,hand:b.handed==='Left'?'L':'R',ovr:b.ovr,style:b.archetype.includes('Power')?'power':b.archetype.includes('Sniper')?'sniper':'balanced',helmet:c.equipment?.helmet||'#101b30',stick:c.equipment?.stick||'#202b36',pads:c.equipment?.pads||'#edf6fc'};
 const attributes={skating:b.skills.skating??b.skills.reflexes??b.ovr,shot:b.skills.shot??b.skills.puckhandling??b.ovr,defense:b.skills.defense??b.skills.positioning??b.ovr,physical:b.skills.physical??b.skills.rebound??b.ovr};
 const line=goalie?1:b.coachTrust>=88?1:b.coachTrust>=72?2:b.coachTrust>=55?3:4;
 const config={career:true,gameIndex:b.games,year:b.season,teams:[b.team,opp],fixture:[...fixture],homeCode:TEAMS[b.team],awayCode:TEAMS[opp],rosters:[[],[]],role:goalie?'goalie':'skater',difficulty:c.difficulty||$('bapDifficulty')?.value||'pro',periodLength:c.periodLength||Number($('bapPeriod')?.value)||120,quality:'high',profile,pro:{attributes,trust:b.coachTrust,line,morale:c.morale,chemistry:clamp(40+c.morale*.4,0,100),hurt:c.energy<35,energy:c.energy/100,objective:o}};
 if(kind==="training"){config.training=true;config.drillType=$("legendDrill")?.value||(goalie?"goaliePractice":"shooting");config.profile.position=goalie?"G":"C";}if(kind==="development")config.development=true;window.dxOpenCareer(config,kind==="season"?record3D:recordExtra);
}
function recordExtra(r,cfg){
 const b=state.bap,c=career(b);if(cfg.year!==b.season||cfg.gameIndex!==b.games||cfg.teams[0]!==b.team||c.retired)return false;
 if(cfg.training){if(!r.drill||c.trainingAt===index(b))return false;c.trainingAt=index(b);const successes=num(r.drill.success,100);c.trainingWins+=successes;b.xp+=15+successes*5;c.energy=clamp(c.energy-8,0,100);b.feed.push('On-ice drill: '+successes+' successes. +'+(15+successes*5)+' XP.');}
 else if(cfg.development&&c.developmentRemaining){development(r.score[0]>r.score[1]);return true;}else return false;
 commit();return true;
}
function development(win){const b=state.bap,c=career(b);if(!c.developmentRemaining||c.draftPending||c.retired)return;c.developmentRemaining--;b.xp+=win?55:30;b.coachTrust=clamp(b.coachTrust+(win?5:2),0,100);b.ovr=Math.min(99,b.ovr+1);b.feed.push(c.developmentRemaining?'Affiliate scrimmage finished · '+c.developmentRemaining+' remaining.':'Your affiliate development is complete. NHL call-up confirmed!');commit();}
function awardCareer(b,c){const medals=[['First victory',c.history.some(r=>r.win)],['Ten games',c.history.length>=10],['Goal scorer',c.history.reduce((a,r)=>a+r.goals,0)>=10],['Crease master',c.history.reduce((a,r)=>a+r.saves,0)>=100],['Coach favorite',c.objectives>=5],['Training star',c.trainingWins>=10],['Full season',c.seasons.length>=1]];for(const [name,met] of medals)if(met&&!c.trophies.includes(name))c.trophies.push(name);}
function record3D(r,cfg){
 const b=state.bap,fixture=next(b);
 if(!ready(b)||cfg.year!==b.season||cfg.gameIndex!==b.games||cfg.teams[0]!==b.team||JSON.stringify(fixture)!==JSON.stringify(cfg.fixture))return false;
 const p=r.personal,teamScore=r.score[0],oppScore=r.score[1],goalie=b.position==='G',win=teamScore>oppScore;
 const g={mode:'3d',opponent:cfg.teams[1],done:true,teamScore,oppScore,win,goals:Math.min(teamScore,num(p.goals)),assists:Math.min(teamScore,num(p.assists)),hits:num(p.hits),shots:num(p.shots),saves:goalie?num(p.saves):0,goalsAgainst:goalie?oppScore:0,penalties:num(p.penalties),blocks:num(p.blocks),plusMinus:clamp(Math.round(Number(p.plusMinus)||0),-100,100),ice:num(p.ice,2000),overtime:!!r.overtime,feed:[]};
 g.shotsAgainst=g.saves+g.goalsAgainst;
 if(goalie){
  const pct=g.shotsAgainst?g.saves/g.shotsAgainst:0;g.trust=clamp((win?2:0)+(g.shotsAgainst?(pct-.75)*18:0)-g.goalsAgainst*.3,-5,8);
  g.xp=28+g.saves*3+(win?12:0);g.summary=g.saves+' saves · '+g.goalsAgainst+' GA · '+(win?'WIN':'LOSS');
 }else{
  g.trust=clamp(g.goals*3+g.assists*2+g.shots*.45+g.hits*.45+g.blocks*.5-g.penalties*.75+(win?1:-1),-6,10);
  g.xp=25+g.goals*18+g.assists*12+g.hits*3+g.shots*2+g.blocks*2;g.summary=g.goals+' G · '+g.assists+' A · '+g.shots+' shots · '+g.hits+' hits · '+(win?'WIN':'LOSS');
 }
 b.currentGame=g;finishBapGame();return true;
}
function complete(){
 const b=state.bap,g=b.currentGame;if(!g?.done)return;
 const c=career(b),o=objective(b),success=achieved(g,o),season=b.season,game=b.games+1,oldPlus=b.plusMinus;
 g.xp=(g.xp||0)+(success?25:0);g.trust=(g.trust||0)+(success?3:0)+(c.energy<30?-2:0);
 if(success){c.objectives++;b.feed.push('Coach objective achieved: '+o.text+' · +25 XP, +3 trust.');}
 c.energy=clamp(c.energy-(g.mode==='3d'?13:9)+8,0,100);c.morale=clamp(c.morale+(g.win?4:-3)+(success?3:0),0,100);c.fans+=g.win?65:20;c.fans+=(g.goals||0)*50+(g.assists||0)*30;c.played+=(g.mode==='3d'?1:0);
 const row={season,game,opponent:g.opponent,mode:g.mode,win:g.win,score:[g.teamScore,g.oppScore],goals:g.goals||0,assists:g.assists||0,hits:g.hits||0,shots:g.shots||0,saves:g.saves||0,goalsAgainst:g.goalsAgainst||0,blocks:g.blocks||0,penalties:g.penalties||0,objective:success};
 c.history.push(row);
 if(game===82)c.seasons.push({season,team:b.team,games:game,goals:b.goals+row.goals,assists:b.assists+row.assists,saves:b.saves+row.saves,wins:b.position==='G'?b.wins+Number(g.win):c.history.filter(r=>r.season===season&&r.win).length});
 c.cash+=Math.round((b.salary||.95)*1000000/82)+(c.sponsor?5000+(g.win?2500:0):0);awardCareer(b,c);
 original.finish();if(b.season!==season&&c.tradeRequest){b.feed.push('Offseason trade: '+b.team+' → '+c.tradeRequest);b.team=c.tradeRequest;c.tradeRequest=null;c.calendarKey=null;}
 if(g.mode==='3d'&&b.position!=='G'&&b.season===season)b.plusMinus=oldPlus+g.plusMinus;
 commit();
}
finishBapGame=complete;
startBapGame=function(){if(ready(state.bap))original.start();};
simBapGame=function(){if(ready(state.bap))original.sim();};
bapPractice=()=>act('offense');
window.openBapCareer=()=>{window.__introCleared=true;$('startScreen')?.classList.remove('show','leaving');$('tutorial')?.classList.remove('show');$('modeSelect')?.classList.remove('show');show('beapro');renderBeAPro();};
createBeAPro=function(){
 const number=num($('bapNumber')?.value??26,99);const name=$('bapName');if(name)name.value=name.value.replace(/[<>&]/g,'');const team=$('bapTeam');if(team?.value&&TEAMS[team.value]==='EXP')team.value='';
 original.create();if(state.bap.created){const c=career();c.number=number;c.draftPending=true;c.draftPick=state.bap.path==="Late-Round Grinder"?125+Math.floor(Math.random()*70):15+Math.floor(Math.random()*40);c.developmentRemaining=state.bap.path==="Late-Round Grinder"?3:state.bap.path==="Draft Prospect"?0:2;commit();}
};
function metric(label,value,color){return '<div><small>'+label+'</small><b>'+value+'</b><i style="--val:'+value+'%;--meter:'+color+'"></i></div>';}
renderBeAPro=function(){
 original.render();const b=state.bap,el=$('bapContent');if(!el)return;
 if(!b.created){const form=el.querySelector('.bapForm');if(form){const number=document.createElement('label');number.innerHTML='Jersey number<input id="bapNumber" type="number" min="0" max="99" value="26">';form.insertBefore(number,form.querySelector('.notice'));const team=$('bapTeam');if(team)for(const option of Array.from(team.options))if(TEAMS[option.value]==='EXP')option.remove();const notice=form.querySelector('.notice');if(notice)notice.textContent='Your career supports live 3D hockey, shift decisions and full simulation. All three follow the same schedule.';}return;}
 const c=career(b),f=next(b),opp=f?.find(t=>t!==b.team)||'TBD',o=objective(b),n=index(b),readyNow=ready(b),last=c.history.at(-1);
 const panel=el.querySelector('.bapModeChoice')?.parentElement||el.querySelector('.shiftPanel')?.parentElement;
 if(panel){
  const title=panel.querySelector('h3');if(title)title.textContent='Game '+(b.games+1)+' · '+(f?.[0]===b.team?'Home vs ':'Away at ')+opp;
  if(!b.currentGame){
   const card=document.createElement('div');card.className='pro3d-card';
   card.innerHTML='<div class="pro-kicker">LIVE CAREER MATCH</div><h3>Take the ice as '+esc(b.name)+' #'+c.number+'</h3><p><b>'+esc(b.team)+'</b> '+(f?.[0]===b.team?'vs':'at')+' <b>'+esc(opp)+'</b> · '+esc(b.position)+' · Player lock</p><div class="pro-options"><label>Difficulty<select id="bapDifficulty"><option value="rookie">Rookie</option><option selected value="pro">Pro</option><option value="allstar">All-Star</option><option value="hell">HELL · Expert AI</option><option value="nomercy">NO MERCY · Extreme AI</option></select></label><label>Period length<select id="bapPeriod"><option value="60">1 min</option><option value="120" selected>2 min</option><option value="180">3 min</option></select></label></div><button class="btn green" id="bapPlay3D" '+(!readyNow?'disabled':'')+'>▶ PLAY NEXT GAME IN 3D</button><p class="pro-note">Real goals, assists, saves and other actions build your career. Only finished matches count.</p>';
   panel.querySelector('.bapModeChoice')?.before(card);$('bapPlay3D').onclick=begin3D;$('bapDifficulty').value=c.difficulty||'pro';$('bapPeriod').value=String(c.periodLength||120);$('bapDifficulty').onchange=e=>c.difficulty=e.target.value;$('bapPeriod').onchange=e=>c.periodLength=Number(e.target.value);
   panel.querySelector('.careerActions')?.remove();if(!readyNow)panel.querySelectorAll('.bapModeChoice button').forEach(btn=>btn.disabled=true);
  }
 }
 const dash=el.querySelector('.bapDash');if(!dash)return;
 const extra=document.createElement('div');extra.className='panel pro-career-panel';
 const media=interviews[Math.floor(n/4)%interviews.length],offDay=readyNow&&c.trainingAt!==n,canInterview=readyNow&&n%4===0&&c.interviewAt!==n;
 extra.innerHTML='<div class="pro-heading"><div><div class="small">LOCKER ROOM</div><h3>Game-day preparation</h3></div><span class="phaseBadge">'+c.fans.toLocaleString()+' fans</span></div><div class="pro-meters">'+metric('ENERGY',Math.round(c.energy),'#79e8ff')+metric('MORALE',Math.round(c.morale),'#ffb35a')+'</div><div class="pro-objective"><b>Coach objective</b><p>'+esc(o.text)+' · +25 XP / +3 trust</p></div>'+(b.contractYears===0?'<div class="pro-objective"><b>Contract expired</b><p>Select a contract extension to continue.</p><button class="btn" data-sign="1">1 year</button> <button class="btn green" data-sign="3">3 years</button></div>':'')+'<div class="pro-heading"><h3>Training & recovery</h3><small>'+ (c.trainingAt===n?'Complete for this game':'Choose one per game')+'</small></div><div class="pro-decisions"><button data-act="offense" '+(offDay?'':'disabled')+'><b>'+(b.position==='G'?'Reaction drills':'Shooting drills')+'</b><small>+1 skill · +18 XP · −12 energy</small></button><button data-act="defense" '+(offDay?'':'disabled')+'><b>'+(b.position==='G'?'Crease positioning':'Defensive drills')+'</b><small>+1 skill · +18 XP · −12 energy</small></button><button data-act="rest" '+(offDay?'':'disabled')+'><b>Recovery day</b><small>+25 energy · +4 morale</small></button></div>'+(canInterview?'<div class="pro-media"><h3>Media availability</h3><p>'+esc(media.question)+'</p><div class="pro-decisions">'+media.choices.map((v,i)=>'<button data-interview="'+i+'"><b>'+esc(v[0])+'</b><small>Trust '+(v[1]>=0?'+':'')+v[1]+' · Fans +'+v[3]+'</small></button>').join('')+'</div></div>':'')+'<details class="pro-calendar"><summary>Career schedule · upcoming games</summary>'+fixtures(b).slice(b.games,b.games+10).map((pair,i)=>pair?'<div><b>Game '+(b.games+i+1)+'</b><span>'+esc(pair[0]===b.team?'HOME vs '+pair[1]:'AWAY at '+pair[0])+'</span></div>':'').join('')+'</details><details class="pro-calendar"><summary>Career records · '+c.played+' live games · '+c.objectives+' objectives</summary>'+(last?c.history.slice(-8).reverse().map(r=>'<div><span>Y'+r.season+' G'+r.game+' · '+esc(r.opponent)+' <small>'+esc(r.mode)+'</small></span><b>'+ (r.win?'W ':'L ')+r.score.join('–')+'</b></div>').join(''):'<p>No completed games yet.</p>')+c.seasons.map(r=>'<div><b>Season '+r.season+'</b><span>'+r.games+' GP · '+(b.position==='G'?r.wins+' W / '+r.saves+' saves':r.goals+' G / '+r.assists+' A')+'</span></div>').join('')+'</details>';
 const block=document.createElement('div');block.className='pro-legend';awardCareer(b,c);
 const story=[['Your captain invites you to a team meeting.',['Rally the room','Focus on practice','Ask the coach for advice']],['Your agent has arranged a community appearance.',['Meet the fans','Work on your game','Rest before the game']],['A teammate is struggling to find form.',['Offer encouragement','Lead by example','Discuss tactics with coach']]][Math.floor(n/5)%3];
 block.innerHTML='<h3>Career journey</h3>'+(c.draftPending?'<div class="pro-objective"><b>NHL Draft Night · Pick #'+c.draftPick+'</b><p>'+esc(b.team)+' selects '+esc(b.name)+'! Sign your entry contract to begin.</p><button class="btn green" data-legend="draft">Reveal & sign contract</button></div>':'')+(c.developmentRemaining&&!c.draftPending?'<div class="pro-objective"><b>Affiliate development · '+c.developmentRemaining+' scrimmages remaining</b><p>Earn your call-up without advancing NHL standings.</p><button class="btn green" data-legend="dev">Play 3D affiliate scrimmage</button> <button class="btn" data-legend="devsim">Simulate scrimmage</button></div>':'')+
 '<div class="pro-decisions"><button data-legend="room"><b>Visit 3D locker room</b><small>Explore the room and interact with stations</small></button><button data-legend="training" '+(offDay?'':'disabled')+'><b>On-ice training</b><small>Complete a live skill drill for XP</small></button></div><select id="legendDrill">'+(b.position==='G'?'<option value="goaliePractice">Goalie practice</option>':'<option value="shooting">Shooting</option><option value="passing">Passing</option><option value="skating">Skating</option>')+'</select>'+
 (readyNow&&n%5===0&&c.storyAt!==n?'<div class="pro-media"><h3>Career story</h3><p>'+esc(story[0])+'</p><div class="pro-decisions">'+story[1].map((v,i)=>'<button data-story="'+i+'">'+esc(v)+'</button>').join('')+'</div></div>':'')+
 '<h3>Agent & endorsements</h3><div class="pro-objective"><b>Career earnings: $'+Math.round(c.cash).toLocaleString()+'</b><p>Fictional salary and sponsorship income · '+(c.sponsor?'Ice Gear sponsor active':'Unlock sponsorship at 500 fans')+'</p><button class="btn" data-legend="sponsor" '+(c.fans>=500&&!c.sponsor&&!c.retired?'':'disabled')+'>Sign endorsement</button><p>Request an offseason move. Your current NHL schedule remains locked.</p><select id="legendTrade">'+nhl().filter(t=>t!==b.team).map(t=>'<option>'+esc(t)+'</option>').join('')+'</select> <button class="btn" data-legend="trade" '+(readyNow?'':'disabled')+'>Request trade</button><p>'+esc(c.tradeRequest?'Requested: '+c.tradeRequest:'No trade requested')+'</p></div>'+
 '<h3>Personal trophy room</h3><div class="pro-decisions">'+['First victory','Ten games','Goal scorer','Crease master','Coach favorite','Training star','Full season'].map(t=>'<div class="pro-objective"><b>'+(c.trophies.includes(t)?'🏆 ':'🔒 ')+t+'</b></div>').join('')+'</div><h3>Career Hall of Fame</h3><p>'+((state.legendHall||[]).map(h=>esc(h.name)+' · '+h.games+' GP · '+h.goals+' G · '+h.saves+' SV').join('<br>')||'Retired careers appear here.')+'</p><button class="btn" data-legend="retire" '+(c.history.length>=10&&readyNow?'':'disabled')+'>Retire career</button> '+(c.retired?'<button class="btn green" data-legend="new">Start new career</button>':'');
 extra.append(block);block.querySelectorAll('[data-legend]').forEach(btn=>btn.onclick=()=>{switch(btn.dataset.legend){case 'draft':c.draftPending=false;b.feed.push('Drafted #'+c.draftPick+' by '+b.team+'.');commit();break;case 'dev':begin3D('development');break;case 'devsim':development(Math.random()<.55);break;case 'training':begin3D('training');break;case 'room':import('./locker-room.mjs?v=legacy25').then(m=>m.openLocker({team:b.team,name:b.name,number:c.number},station=>{if(station==='training')begin3D('training');else if(station==='coach')act('offense');else if(station==='captain'){if(c.captainAt!==n){c.captainAt=n;c.morale=clamp(c.morale+3,0,100);b.feed.push('Captain: keep the team focused. +3 morale.');commit();}else toast('You already spoke to the captain today.');}else if(station==='equipment'){const dlg=document.createElement('dialog');dlg.style.cssText='background:#15253b;color:#fff;border:1px solid #68d8ef;padding:24px;max-width:90vw;border-radius:12px';dlg.innerHTML='<h2>Equipment locker</h2><label>Helmet <input type="color" id="legacy-helmet"></label> <label>Stick <input type="color" id="legacy-stick"></label> <label>Pads <input type="color" id="legacy-pads"></label><p><button class="btn" id="legacy-equipment-save">Save equipment</button> <button class="btn" id="legacy-equipment-close">Cancel</button></p>';document.body.append(dlg);const eq=c.equipment||{};dlg.querySelector('#legacy-helmet').value=eq.helmet||'#101b30';dlg.querySelector('#legacy-stick').value=eq.stick||'#202b36';dlg.querySelector('#legacy-pads').value=eq.pads||'#edf6fc';dlg.querySelector('#legacy-equipment-close').onclick=()=>dlg.close();dlg.querySelector('#legacy-equipment-save').onclick=()=>{c.equipment={helmet:dlg.querySelector('#legacy-helmet').value,stick:dlg.querySelector('#legacy-stick').value,pads:dlg.querySelector('#legacy-pads').value};dlg.close();commit();};dlg.onclose=()=>dlg.remove();dlg.showModal();}else block.scrollIntoView({behavior:'smooth'});})).catch(()=>toast('3D locker unavailable. Use the career controls below.'));break;case 'sponsor':if(c.fans>=500){c.sponsor=true;commit();}break;case 'trade':c.tradeRequest=$('legendTrade')?.value;commit();break;case 'retire':if(c.history.length>=10&&confirm('Retire this career permanently?')){c.retired=true;(state.legendHall??=[]).push({name:b.name,games:c.history.length,goals:c.history.reduce((a,r)=>a+r.goals,0),saves:c.history.reduce((a,r)=>a+r.saves,0)});commit();}break;case 'new':if(c.retired){state.bap=freshBapState();commit();}break;}});
 block.querySelectorAll('[data-story]').forEach(btn=>btn.onclick=()=>{if(c.storyAt===n)return;const i=+btn.dataset.story;c.storyAt=n;c.morale=clamp(c.morale+[6,3,2][i],0,100);c.energy=clamp(c.energy+[0,-5,8][i],0,100);b.coachTrust=clamp(b.coachTrust+[2,3,1][i],0,100);c.fans+=[100,20,40][i];b.feed.push('Career decision: '+story[1][i]);commit();});
 dash.firstElementChild.append(extra);
 extra.querySelectorAll('[data-act]').forEach(btn=>btn.onclick=()=>act(btn.dataset.act));extra.querySelectorAll('[data-interview]').forEach(btn=>btn.onclick=()=>interview(+btn.dataset.interview));extra.querySelectorAll('[data-sign]').forEach(btn=>btn.onclick=()=>sign(+btn.dataset.sign));
};
renderBeAPro();
})();


