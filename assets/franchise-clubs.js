/* Shared custom club profiles + franchise onboarding. No season state is stored by the profile library. */
(function(){
'use strict';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=(v,max=30)=>String(v??'').replace(/[<>&"'\x00-\x1f]/g,'').trim().slice(0,max);
const color=(v,d)=>/^#[0-9a-f]{6}$/i.test(v)?v:d;
const photo=v=>typeof v==='string'&&v.length<550000&&/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v)?v:'';
const choose=(v,list,d)=>list.includes(v)?v:d;
const cap=(n,min,max,d)=>Number.isFinite(+n)?Math.max(min,Math.min(max,+n)):d;
const DEFAULT={city:'North Bay',name:'Guardians',short:'NBG',arena:'Glasswater Arena',color:'#1263b5',dark:'#09203d',accent:'#74edff',pack:'glacier',jersey:'stripe',sponsor:'FROST FUEL',chant:'Let’s go!',rosterNames:[],baseTeam:0,lineup:{},crest:'shield',socks:'#ffffff',pants:'#09203d',helmet:'#09203d',pads:'#e6edf0',numberColor:'#ffffff',gloves:'#09203d',stick:'#303333',tape:'#ffffff',visorTint:'#bcefff',iceGloss:.82,glass:1,enabled:true};
let memory=[];
function normalize(raw={}){
 const c={...DEFAULT};for(const k of ['city','name','arena','sponsor','chant'])c[k]=text(raw[k]??c[k],k==='arena'?45:30);
 c.short=text(raw.short||c.short,3).toUpperCase().replace(/[^A-Z0-9]/g,'')||'CLB';c.id=text(raw.id||('club-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)),80);
 for(const k of ['color','dark','accent','socks','pants','helmet','pads','numberColor','gloves','stick','tape','visorTint'])c[k]=color(raw[k],c[k]);
 c.photo=photo(raw.photo);c.crest=choose(raw.crest,['circle','diamond','star','shield'],'shield');c.jersey=choose(raw.jersey,['stripe','classic','chevron','hoops','pinstripe','shoulder'],'stripe');c.pack=choose(raw.pack,['glacier','inferno','aurora','storm','ocean','gold','neon','forest','crimson','arctic','cosmic','steel'],'glacier');
 if(Array.isArray(raw.rosterNames))c.rosterNames=raw.rosterNames.slice(0,50).map(x=>text(x,50));if(raw.lineup&&typeof raw.lineup==='object')for(const [k,v] of Object.entries(raw.lineup))if(/^[A-Z0-9-]{1,12}$/.test(k)&&Number.isSafeInteger(+v))c.lineup[k]=+v;c.pattern=choose(raw.pattern,['Solid','Racing bands','Split shaft'],'Solid');c.baseTeam=Math.round(cap(raw.baseTeam,0,31,0));c.iceGloss=cap(raw.iceGloss,0,1,.82);c.glass=cap(raw.glass,0,2,1);
 if(raw.studio&&typeof raw.studio==='object'){const s=raw.studio;c.studio={seat:color(s.seat,c.color),frame:color(s.frame,c.dark),glass:color(s.glass,'#cbe6ff'),orientation:cap(s.orientation,-35,35,0),rotation:cap(s.rotation,-180,180,0),opacity:cap(s.opacity,0,45,12),screen:choose(s.screen,['Scoreboard','Compact','Off'],'Scoreboard'),ads:text(s.ads,170),center:choose(s.center,['Home logo','Upload','Blank'],'Home logo'),photo:photo(s.photo)};}
 if(raw.horn&&typeof raw.horn==='object'){const h=raw.horn;c.horn={pitch:cap(h.pitch,75,190,120),bursts:Math.round(cap(h.bursts,1,4,2)),volume:cap(h.volume,0,100,75)};}
 if(raw.mascot&&typeof raw.mascot==='object'){const m=raw.mascot;c.mascot={species:text(m.species,20),name:text(m.name,18),fur:color(m.fur,c.accent),outfit:choose(m.outfit,['Home','Away','Alternate'],'Home'),mood:choose(m.mood,['Friendly','Hype','Chill'],'Hype')};}
 return c;
}
function profiles(){
 let saved=[];try{saved=JSON.parse(localStorage.getItem('rink26.clubs')||'[]');if(!Array.isArray(saved))saved=[];const current=JSON.parse(localStorage.getItem('rink26.club')||'null');if(current?.id&&!saved.some(c=>c.id===current.id))saved.push(current);}catch{}
 const merged=new Map([...memory,...saved].filter(c=>c&&typeof c==='object').map(c=>{const n=normalize(c);return [n.id,n]}));return [...merged.values()].filter(c=>c.city&&c.name).slice(0,40);
}
function saveProfile(raw){const c=normalize(raw),list=profiles().filter(p=>p.id!==c.id);list.push(c);memory=list;try{localStorage.setItem('rink26.clubs',JSON.stringify(list));}catch{toast('Club design saved for this session only: browser storage is full.');}return c;}
const full=c=>[c.city,c.name].filter(Boolean).join(' ');
function clubLogo(c){if(c.photo)return c.photo;const shape=c.crest==='circle'?'<circle cx="50" cy="50" r="43"/>':c.crest==='diamond'?'<path d="M50 5 95 50 50 95 5 50Z"/>':c.crest==='star'?'<path d="M50 4 63 34 96 36 70 58 80 92 50 74 20 92 30 58 4 36 37 34Z"/>':'<path d="M12 10H88V56Q80 82 50 96Q20 82 12 56Z"/>';return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="'+c.color+'" stroke="'+c.accent+'" stroke-width="5">'+shape+'</g><text x="50" y="60" text-anchor="middle" font-family="Arial" font-size="26" font-weight="900" fill="'+c.numberColor+'">'+c.short+'</text></svg>');}
function activeClub(){const x=state.dynasty?.expansion;return x?normalize({...{city:x.name,name:'',short:'EXP',color:x.color},...x.club,id:x.club?.id||'expansion-'+x.name}):null;}
function logo(team){if(TEAMS[team]==='EXP'){const c=activeClub();if(c)return clubLogo(c);}return 'https://assets.nhle.com/logos/nhl/svg/'+(TEAMS[team]||(Object.values(TEAMS).includes(team)?team:'NHL'))+'_light.svg';}
function unlocked(){return window.franchiseDynasty?.franchiseUnlocked()===true||!state.userTeam&&state.seasonGames===0&&state.phase==='regular';}
function wheel(selected,kind='tutorial'){
 const c=activeClub(),items=Object.keys(TEAMS).filter(t=>TEAMS[t]!=='EXP').map(t=>({name:t,id:t,code:TEAMS[t],img:logo(t),color:TEAMTHEMES[TEAMS[t]]?.[0]||'#527a9f',custom:false}));
 const all=profiles();if(c&&!all.some(v=>v.id===c.id))all.push(c);for(const p of all)items.push({name:full(p),id:p.id,code:p.short,img:clubLogo(p),color:p.color,custom:true});
 const locked=!unlocked()&&!!state.userTeam;
 return '<div class="dx-club-wheel" data-kind="'+kind+'"><div class="dx-wheel-top"><b>SELECT YOUR FRANCHISE</b><span>'+items.length+' clubs · '+(locked?'Season locked':'Scroll or use the arrows')+'</span></div><div class="dx-wheel-row"><button type="button" class="dx-wheel-arrow" data-wheel-dir="-1" aria-label="Previous logos">‹</button><div class="dx-wheel-track" tabindex="0" aria-label="Franchise logo wheel">'+items.map(t=>'<button type="button" class="dx-logo-tile '+(selected===t.name?'selected':'')+'" '+(locked&&selected!==t.name?'disabled':'')+' data-'+(t.custom?'profile':'team')+'="'+esc(t.id)+'" style="--club-color:'+t.color+'"><img alt="" src="'+esc(t.img)+'" loading="lazy"><strong>'+esc(t.code)+'</strong><span>'+esc(t.name)+'</span>'+(t.custom?'<small>CUSTOM CLUB</small>':'')+'</button>').join('')+'<button type="button" class="dx-logo-tile dx-plus-tile" data-create aria-label="Create or import a custom club"><span class="dx-plus">+</span><strong>Create club</strong><span>New team / import</span></button></div><button type="button" class="dx-wheel-arrow" data-wheel-dir="1" aria-label="Next logos">›</button></div><div class="dx-wheel-current">'+(selected?'<img src="'+esc(logo(selected))+'" alt=""><div><b>'+esc(selected)+'</b><small>'+ (TEAMS[selected]==='EXP'?'Custom expansion franchise':'NHL franchise')+'</small></div>':'<span>Choose a logo to preview the team theme.</span>')+'<button type="button" class="btn secondary" data-create>+ Custom team</button></div></div>';
}
function bindWheels(root=document){for(const box of root.querySelectorAll('.dx-club-wheel')){if(box.dataset.bound)continue;box.dataset.bound='1';const track=box.querySelector('.dx-wheel-track');const tile=track.querySelector('.selected');if(tile)track.scrollLeft=tile.offsetLeft-track.offsetLeft-track.clientWidth/2+tile.offsetWidth/2;
 box.querySelectorAll('[data-wheel-dir]').forEach(b=>b.onclick=()=>track.scrollBy({left:Number(b.dataset.wheelDir)*Math.max(160,track.clientWidth*.72),behavior:'smooth'}));
 track.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&((e.deltaY>0&&track.scrollLeft<track.scrollWidth-track.clientWidth-1)||(e.deltaY<0&&track.scrollLeft>1))){e.preventDefault();track.scrollLeft+=e.deltaY;}},{passive:false});
 box.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const kind=box.dataset.kind;if(b.hasAttribute('data-create'))openBuilder(kind);else if(b.dataset.team)selectNHL(b.dataset.team,kind);else if(b.dataset.profile){const p=profiles().find(x=>x.id===b.dataset.profile)||activeClub();if(p)selectCustom(p,kind);}};
 }}
function selectNHL(name,kind){if(!TEAMS[name]||TEAMS[name]==='EXP')return;if(state.userTeam!==name){if(!unlocked())return toast('Franchise is locked until a new run.');if(!window.franchiseDynasty?.clearExpansion())return toast('Custom club already committed to this run.');state.userTeam=name;state.clubPulse=freshClubPulse();state.clubPulse.rival=chooseRivalV6(name);delete state.dxCalendar;applyTeamTheme();save();renderTeam();renderClubPulse();}if(kind==='tutorial'){tutTeam=name;tutSession.team=true;renderTutorial();}else toast(name+' selected.');}
function selectCustom(p,kind){p=normalize(p);if(state.userTeam!==full(p)||state.dynasty?.expansion?.club?.id!==p.id){if(!unlocked())return toast('Franchise is locked until a new run. Your design is saved.');if(!window.franchiseDynasty?.activateExpansionClub(p))return;}if(kind==='tutorial'){tutTeam=state.userTeam;tutSession.team=true;renderTutorial();}else{renderTeam();toast(state.userTeam+' selected for your season.');}}
let dialog=null,draft=null,source='tutorial';
function openBuilder(kind,existing=null){
 source=kind;draft=normalize(existing||{...DEFAULT,id:'club-'+Date.now()});if(dialog)dialog.remove();dialog=document.createElement('div');dialog.className='dx-club-dialog';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');document.body.append(dialog);drawBuilder();
}
function drawBuilder(){
 const c=draft,list=profiles();
 dialog.innerHTML='<section class="dx-club-sheet"><header><div><small>FRANCHISE CREATOR</small><h2>Build your club</h2></div><button type="button" class="btn secondary" data-close aria-label="Close">×</button></header><div class="dx-design-grid"><aside><div class="dx-crest-preview" style="--club-color:'+c.color+'"><img id="dx-crest-preview" src="'+esc(clubLogo(c))+'" alt="Your club logo"><h3 id="dx-club-name">'+esc(full(c))+'</h3><span id="dx-club-arena">'+esc(c.arena)+'</span></div><label>Saved design<select id="dx-profile-select"><option value="">New / current design</option>'+list.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===c.id?'selected':'')+'>'+esc(full(p))+'</option>').join('')+'</select></label><button type="button" class="btn secondary" id="dx-new-club">New club</button> <button type="button" class="btn secondary" id="dx-import-club">Import .json</button><input hidden type="file" id="dx-club-file" accept=".json,application/json"><p class="sub">Clubs saved in the 3D Team Builder appear here automatically. You can also import a DX1 club file.</p></aside><div class="dx-club-fields">'+[['city','City'],['name','Team name'],['short','Abbreviation'],['arena','Arena name']].map(([k,l])=>'<label>'+l+'<input data-field="'+k+'" value="'+esc(c[k])+'" maxlength="'+(k==='short'?3:30)+'"></label>').join('')+[['color','Primary jersey'],['dark','Secondary jersey'],['accent','Accent'],['helmet','Helmet'],['pants','Pants'],['stick','Stick'],['pads','Goalie pads'],['numberColor','Jersey numbers']].map(([k,l])=>'<label>'+l+'<input type="color" data-field="'+k+'" value="'+c[k]+'"></label>').join('')+'<label>Badge shape<select data-field="crest">'+['shield','circle','diamond','star'].map(v=>'<option '+(v===c.crest?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Logo image<input id="dx-club-logo" type="file" accept="image/png,image/jpeg,image/webp"><button class="btn secondary" id="dx-logo-reset" type="button">Remove uploaded logo</button></label></div></div><p class="notice">Your design joins the league as the 33rd club. Your franchise cards remain your actual lineup — imported Quick Match rosters do not grant free high-rated cards.</p><div class="buttons"><button class="btn secondary" id="dx-save-design">Save design</button><button class="btn gold" id="dx-use-club" '+(!unlocked()?'disabled':'')+'>Save &amp; use in season</button><button class="btn secondary" id="dx-full-editor">Open full 3D builder</button></div><p class="sub" id="dx-builder-status" aria-live="polite"></p></section>';
 dialog.querySelector('[data-close]').onclick=closeBuilder;dialog.querySelectorAll('[data-field]').forEach(el=>el.oninput=()=>{draft[el.dataset.field]=el.value;preview();});$('dx-profile-select').onchange=e=>{const p=profiles().find(p=>p.id===e.target.value);if(p){draft=p;drawBuilder();}};$('dx-new-club').onclick=()=>{draft=normalize({...DEFAULT,id:'club-'+Date.now()});drawBuilder();};
 $('dx-logo-reset').onclick=()=>{draft.photo='';preview();};$('dx-club-logo').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>15*1024*1024||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('Choose a PNG, JPEG or WebP under 15 MB.');const b=await createImageBitmap(f),canvas=document.createElement('canvas'),s=Math.min(1,360/Math.max(b.width,b.height));canvas.width=Math.max(1,Math.round(b.width*s));canvas.height=Math.max(1,Math.round(b.height*s));canvas.getContext('2d').drawImage(b,0,0,canvas.width,canvas.height);b.close();draft.photo=canvas.toDataURL('image/webp',.85);preview();}catch(err){$('dx-builder-status').textContent=err.message;}};
 $('dx-import-club').onclick=()=>$('dx-club-file').click();$('dx-club-file').onchange=async e=>{try{const f=e.target.files?.[0];if(!f||f.size>1500000)throw Error('Choose a DX1 club JSON under 1.5 MB.');const raw=JSON.parse(await f.text());if(raw.format!=='DX1'||!raw.club?.name)throw Error('Invalid DX1 club export.');draft=normalize({...raw.club,studio:raw.club.studio||raw.arena});drawBuilder();}catch(err){$('dx-builder-status').textContent=err.message;}};
 $('dx-save-design').onclick=()=>{if(!valid())return;draft=saveProfile(draft);drawBuilder();$('dx-builder-status').textContent='Design saved. You can choose it in future runs.';};$('dx-use-club').onclick=()=>{if(!valid())return;const p=saveProfile(draft);closeBuilder();selectCustom(p,source);};$('dx-full-editor').onclick=()=>{if(!valid())return;const p=saveProfile(draft);try{localStorage.setItem('rink26.club',JSON.stringify(p));}catch{}window.open('./rink/?v=clubwheel1&edit=team','_blank','noopener');$('dx-builder-status').textContent='Save in the 3D builder, then reopen this picker to refresh your designs.';};
 function valid(){const n=normalize(draft);if(!n.city||!n.name||!/^[\p{L}\p{N}][\p{L}\p{N} .-]{2,48}$/u.test(full(n))){$('dx-builder-status').textContent='Enter a city and team name using letters or numbers.';return false;}return true;}
}
function preview(){const c=normalize(draft);$('dx-crest-preview').src=clubLogo(c);$('dx-club-name').textContent=full(c);$('dx-club-arena').textContent=c.arena;}
function closeBuilder(){dialog?.remove();dialog=null;if(source==='tutorial'&&$('tutorial')?.classList.contains('show'))renderTutorial();else renderTeam();}
const keyDefaults={skater:{up:'W',down:'S',left:'A',right:'D',sprint:'Shift',stop:'B',check:'E',switch:'Q',line:'F',camera:'C',track:'K'},goalie:{up:'W',down:'S',left:'A',right:'D',butterfly:'Space',slideLeft:'Q',slideRight:'E',glove:'G',blocker:'H',freeze:'R',clear:'X',recenter:'Z',dive:'V',camera:'C',track:'K'}};
function key(role,k){let code;try{code=JSON.parse(localStorage.getItem('rink26.controls.v2')||'{}')[role]?.[k];}catch{}return esc(code?code.replace(/^Key/,'').replace('ShiftLeft','Shift').replace('ShiftRight','Shift').replace('Space','Space'):keyDefaults[role][k]);}
function lesson(role){const isG=role==='goalie',rows=isG?[[key(role,'up')+' '+key(role,'left')+' '+key(role,'down')+' '+key(role,'right'),'Move around the crease'],[key(role,'slideLeft')+' / '+key(role,'slideRight'),'Lateral slides · conserve stamina'],[key(role,'butterfly'),'Hold butterfly for low shots'],[key(role,'glove')+' / '+key(role,'blocker'),'Manual glove / blocker saves'],['Mouse + wheel','Position, rotate and swing your stick'],[key(role,'freeze')+' / '+key(role,'clear'),'Cover or sweep the free puck'],[key(role,'recenter')+' / '+key(role,'dive'),'Recenter / desperation dive']]:[[key(role,'up')+' '+key(role,'left')+' '+key(role,'down')+' '+key(role,'right'),'Skate independently of the stick'],[key(role,'sprint')+' / '+key(role,'stop'),'Accelerate / hockey stop'],['Mouse','Move and swing the blade; contact drives the free puck'],['Mouse wheel','Change blade angle and lift'],['Mouse flick','Shoot, pass or deke using timing and physical contact'],[key(role,'check')+' / '+key(role,'switch')+' / '+key(role,'line'),'Check, switch skater, change line']];
 rows.push(['Right-drag / '+key(role,'camera'),'Look around and switch camera'],[key(role,'track')+' / Esc','Puck follow (turns your player) / pause']);
 return '<div class="dx-lesson-grid">'+rows.map(([k,v])=>'<div><kbd>'+k+'</kbd><span>'+esc(v)+'</span></div>').join('')+'</div><div class="notice">Settings in the rink let you change mouse sensitivity, handedness, camera tilt and key bindings. The puck never attaches automatically.</div><div class="buttons"><button class="btn green" type="button" onclick="dxClubs.practice(\''+role+'\')">▶ Launch guided 3D '+(isG?'goalie':'skater')+' practice</button><button class="btn secondary" type="button" onclick="dxClubs.review(\''+role+'\')">'+(tutSession[role+'3d']?'✓ Reviewed':'I understand the controls')+'</button></div><p class="sub">Practice is optional and never affects franchise standings, coins or career stats.</p>';
}
function review(role){tutSession[role+'3d']=true;renderTutorial();}
function practice(role){if(!window.dxOpenTutorial?.(role,()=>review(role)))toast('Practice could not start. Review the controls and continue, or try again.');}
function basics(){return '<div class="dx-lesson-grid">'+[['PACKS','Use earned coins to improve your starter cards. Check each pack’s displayed odds.'],['LINEUP','Auto build or assign four forward lines, three defensive pairs and two goalies.'],['SEASON','Play only the scheduled opponent in 3D or simulate the game. Finished games advance the regular season.'],['DYNASTY HUB','Auction surplus cards, scout prospects, train and negotiate trades before the deadline.'],['BE A PRO','Create your own player, earn XP and complete live or simulated games.'],['SAVE','Use Save Game to keep a manual checkpoint; a fresh entry starts a new run. Custom designs stay available.']].map(([k,v])=>'<div><b>'+k+'</b><span>'+v+'</span></div>').join('')+'</div><button class="btn green" onclick="dxClubs.reviewBasics()">'+(tutSession.basics?'✓ Reviewed':'I understand these basics')+'</button>';}
function reviewBasics(){tutSession.basics=true;renderTutorial();}
window.dxClubs={wheel,bindWheels,logo,profiles,saveProfile,activeClub,openBuilder,lesson,review,practice,basics,reviewBasics};
// The final V6 training camp calls renderUltimateTutorial, not the legacy
// renderTutorial. Keep both call paths on the same active guide.
SIMPLE_TUT_STEPS.splice(6,0,
 {title:'Run Your Franchise',desc:'Learn the core modes, economy and save behavior before entering the season.',tips:['Only play the opponent on your schedule.','Custom clubs retain their designs across fresh runs.']},
 {title:'3D Skater Academy',desc:'Learn the independent stick and skating controls, then try a guided session if you want.',tips:['A puck moves only through physical contact.','Adjust your camera, mouse sensitivity and handedness in rink settings.']},
 {title:'3D Goalie Academy',desc:'Learn crease movement, stamina, butterfly, saves and free-puck stickhandling.',tips:['Practice lateral slides, recovery and tracking.','Practice never changes official career or season statistics.']}
);
// Four free, tutorial-only packs. The final pack supplies both goalies.
const STARTER_PACK_PLAN=[['C','W','W','D','D'],['C','W','W','D','D'],['C','W','W','D','D'],['C','W','W','G','G']];
const starterOpened=()=>state.starterGranted?4:Math.min(4,Math.max(0,Number(state.starterPackOpened)||0));
function starterMarkup(){
 const opened=starterOpened(),all=opened===4;
 return '<div class="dx-starter-head"><div><strong>80 OVR STARTER PACKS</strong><div class="sub">Tutorial exclusive · Free · No duplicates · 5 players per pack</div></div><b>'+opened+'/4 OPENED</b></div><div class="dx-starter-meter"><i style="width:'+(opened*25)+'%"></i></div><div class="dx-starter-packs">'+STARTER_PACK_PLAN.map((plan,i)=>{
 const goalie=i===3,done=i<opened,ready=i===opened;
 return '<button type="button" class="dx-starter-pack '+(goalie?'goalies ':'')+(done?'opened ':'')+(ready?'ready':'')+'" data-starter-pack="'+i+'" '+(!ready?'disabled':'')+'><span class="dx-starter-foil"><small>TRAINING CAMP</small><b>80</b><em>OVR MAX</em><strong>'+(goalie?'CREASE PACK':'STARTER PACK')+'</strong><small>5 NHL PLAYERS</small></span><span class="dx-starter-label">'+(done?'✓ OPENED':ready?'OPEN PACK '+(i+1):'PACK '+(i+1))+'</span><span class="dx-starter-roles">'+(goalie?'2 guaranteed goalies':'3 forwards · 2 defensemen')+'</span></button>';
 }).join('')+'</div><div class="dx-starter-foot"><b>'+opened*5+' / 20 starter cards opened</b><span>'+(all?'✓ Complete lineup ready!':'18 skaters and 2 goalies after all four packs')+'</span></div>';
}
function drawStarterPack(index){
 const used=new Set(state.collection.map(playerIdentityV6)),cards=[];
 const matches=(p,role)=>role==='W'?p.pos==='LW'||p.pos==='RW':p.pos===role;
 for(const role of STARTER_PACK_PLAN[index]){
  const pool=STARTER_POOL.filter(p=>matches(p,role)&&!used.has(playerIdentityV6(p))&&(!window.franchiseDynasty||!window.franchiseDynasty.retired(p)));
  const exact=pool.filter(p=>p.ovr===STARTER_MAX_OVR);
  const eligible=!cards.some(p=>p.ovr===STARTER_MAX_OVR)&&exact.length?exact:pool;
  if(!eligible.length)return null;
  const p={...eligible[Math.floor(Math.random()*eligible.length)],_cid:uid()};
  used.add(playerIdentityV6(p));cards.push(p);
 }
 return cards;
}
let tutorialPackActive=false;
function openStarterPack(index){
 if(UTT.step!==1||!$('tutorial')?.classList.contains('show')||!state.userTeam||index!==starterOpened()||index>=4||tutorialPackActive||window.packCinema?.active)return;
 if(!window.packCinema)return toast('Pack theatre is loading. Try again.');
 const cards=drawStarterPack(index);if(!cards)return toast('No eligible starter cards found. Please restart the run.');
 state.collection.push(...cards);state.starterPackOpened=index+1;state.starterGranted=index===3;
 if(state.starterGranted){buildOwnedLineup();UTT.pack=true;}
 save();tutorialPackActive=true;
 window.packCinema.start(index===3?'starterGoalie':'starter',cards.map(p=>({p,duplicate:false})),{uniqueCount:5,duplicateCount:0});
}
const prevClosePack=closePack;
closePack=function(){
 const wasTutorial=tutorialPackActive;
 prevClosePack();
 if(wasTutorial&&!window.packCinema?.active){tutorialPackActive=false;renderTeam();if($('tutorial')?.classList.contains('show'))renderUltimateTutorial();}
};
SIMPLE_TUT_STEPS[1]={title:'Build Your Starter Club',desc:'Open four free 80 OVR starter packs to assemble your first 20 NHL players. The exclusive final pack guarantees two goalies.',tips:['No players above 80 OVR. No duplicates.','Three skater packs, one crease pack.','No coins spent; upgrade through regular packs after training.']};
const oldUltimate=renderUltimateTutorial;
const oldStart=startTutorial;
const oldTutorial=renderTutorial;
const oldSimpleDone=simpleTutDone;
simpleTutDone=function(i){if(i===1)return starterOpened()===4;if(i===6)return !!tutSession.basics;if(i===7)return !!tutSession.skater3d;if(i===8)return !!tutSession.goalie3d;if(i===9)return true;return oldSimpleDone(i);};
renderUltimateTutorial=function(){
 oldUltimate();
 const t=$('tutorial'),card=t?.querySelector('.simpleTutCard');
 if(!card)return;
 if(UTT.step===0){card.innerHTML=wheel(state.userTeam,'tutorial');bindWheels(card);}
 if(UTT.step===1){card.innerHTML=starterMarkup();card.querySelectorAll('[data-starter-pack]').forEach(b=>b.onclick=()=>openStarterPack(+b.dataset.starterPack));}
 if(UTT.step===2){const b=document.createElement('button');b.type='button';b.className='btn secondary';b.textContent=UTT.drag?'✓ Sample lineup assigned':'Assign sample card (click or tap)';b.disabled=UTT.drag;b.onclick=()=>{UTT.drag=true;renderUltimateTutorial();};card.append(b);}
 if(UTT.step===6)card.innerHTML=basics();
 if(UTT.step===7)card.innerHTML=lesson('skater');
 if(UTT.step===8)card.innerHTML=lesson('goalie');
 if(UTT.step===9)card.innerHTML='<div class="notice tutorialStatusOk">✓ Training camp complete. Choose Franchise or Be A Pro next.</div>';
};
startTutorial=function(force=false){tutorialPackActive=false;tutSession={team:!!state.userTeam,basics:false,skater3d:false,goalie3d:false};tutTeam=state.userTeam;return oldStart(force);};
renderTutorial=function(){if($('tutorial')?.classList.contains('simpleTutorial'))return renderUltimateTutorial();oldTutorial();bindWheels($('tutorial'));};
// In a 33-club expansion league one team rests; a demo must never create
// an undefined opponent or require exactly 16 games from a malformed slate.
simpleLeagueDemo=function(){
 const clubs=Object.keys(TEAMS).filter(n=>n!==state.userTeam), shuffled=shuffle(clubs);
 const pairs=state.userTeam&&shuffled.length?[[state.userTeam,shuffled.shift()]]:[];
 for(let i=0;i+1<shuffled.length;i+=2)pairs.push([shuffled[i],shuffled[i+1]]);
 UTT.demoGames=pairs.map(([a,b])=>generateScore(a,b));UTT.league=UTT.demoGames.length>0;renderUltimateTutorial();
};

const oldTeam=renderTeam;renderTeam=function(){oldTeam();const select=$('teamSelect');if(!select)return;let box=$('dx-team-wheel-host');if(!box){box=document.createElement('div');box.id='dx-team-wheel-host';select.closest('.filters')?.after(box);if(!box.isConnected)select.parentElement.after(box);}box.innerHTML=wheel(state.userTeam,'team');bindWheels(box);select.disabled=!unlocked();};
const oldChoose=chooseTeam;chooseTeam=function(){const t=$('teamSelect')?.value;if(t&&TEAMS[t]!=='EXP')selectNHL(t,'team');else if(t===state.userTeam)toast(t+' selected.');else oldChoose();};
window.addEventListener('storage',e=>{if(e.key==='rink26.clubs'||e.key==='rink26.club'){if(dialog&&e.key==='rink26.clubs')drawBuilder();if($('tutorial')?.classList.contains('show')&&UTT.step===0)renderTutorial();if($('team')?.classList.contains('active'))renderTeam();}});
document.addEventListener('keydown',e=>{if(dialog&&e.key==='Escape'){e.preventDefault();closeBuilder();}});
renderTeam();if($('tutorial')?.classList.contains('show'))renderTutorial();
})();
