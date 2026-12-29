// Two-player exhibition, replay controls and presentation. No server or account required.
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),number=(n,a,b)=>clamp(Number.isFinite(+n)?+n:0,a,b);
export function sanitizeControl(r={}){
 return {x:number(r.x,-1,1),z:number(r.z,-1,1),stickX:number(r.stickX,-1,1),stickReach:number(r.stickReach,-1,1),stickLift:number(r.stickLift,0,1),bladeAngle:number(r.bladeAngle,-90,90),bladeTwist:number(r.bladeTwist,-Math.PI*2,Math.PI*2),bladeRoll:number(r.bladeRoll,-180,180),lookYaw:number(r.lookYaw,-Math.PI*4,Math.PI*4),mouseStick:true,hand:1,sprint:!!r.sprint,check:!!r.check};
}
export function secondControl(keys,gamepad=null,previous={}){
 const axis=i=>Math.abs(gamepad?.axes?.[i]||0)>.17?gamepad.axes[i]:0,down=k=>keys.has(k)?1:0;
 const x=axis(1)||(down('ArrowDown')-down('ArrowUp')),z=axis(0)||(down('ArrowRight')-down('ArrowLeft'));
 const motion=Math.hypot(x,z),sx=axis(2)||(down('KeyL')-down('KeyJ')),sr=-axis(3)||(down('KeyI')-down('KeyK'));
 return sanitizeControl({x,z,stickX:sx,stickReach:sr,stickLift:keys.has('KeyU')||gamepad?.buttons?.[4]?.pressed?.valueOf()?1:0,bladeAngle:keys.has('KeyO')?24:0,lookYaw:motion>.15?Math.atan2(z,x):previous.lookYaw??Math.PI,sprint:keys.has('Numpad0')||gamepad?.buttons?.[0]?.pressed,check:keys.has('Numpad1')||gamepad?.buttons?.[1]?.pressed});
}
function gather(pc){return new Promise(resolve=>{if(pc.iceGatheringState==='complete')return resolve();let timer=setTimeout(done,7000);function done(){clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve();}function check(){if(pc.iceGatheringState==='complete')done();}pc.addEventListener('icegatheringstatechange',check);});}
const encode=v=>JSON.stringify(v);
function decode(s,type){const d=JSON.parse(s);if(d?.type!==type||typeof d.sdp!=='string'||d.sdp.length>100000)throw Error('Invalid connection code');return d;}
export function mountLegends(api){
 const game=api.game;let mode=null,pc=null,dc=null,last=0,lastInput=0,control={},guestStarted=false,guestSignature='',replaySeen=null;
 const overlay=document.createElement('div');overlay.id='legend-versus-status';overlay.style.cssText='position:fixed;top:80px;right:12px;z-index:50;display:none;background:#10223aee;color:#fff;border:1px solid #5edcf0;padding:8px;border-radius:10px;font:700 12px system-ui';document.body.append(overlay);
 const replay=document.createElement('div');replay.id='legend-replay';replay.style.cssText='position:fixed;bottom:30px;left:50%;transform:translateX(-50%);z-index:60;display:none;max-width:95vw;background:#0b1a2af5;color:#fff;padding:14px;border:1px solid #5edcf0;border-radius:14px;box-shadow:0 8px 30px #0009;font:700 12px system-ui';replay.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px"><b id="legend-replay-title">REPLAY STUDIO</b><button id="legend-replay-close">Continue ›</button></div><input id="legend-replay-scrub" type="range" min="0" max="1" value="0" step="1" style="width:100%"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button id="legend-replay-pause">Pause</button><label>Speed <select id="legend-replay-speed"><option value=".25">¼×</option><option value=".5">½×</option><option selected value="1">1×</option><option value="2">2×</option></select></label><label>Orbit <input type="range" id="legend-replay-orbit" min="-180" max="180" value="0"></label><label>Camera height <select id="legend-replay-height"><option value="7">Ice level</option><option value="17" selected>Broadcast</option><option value="40">Overhead</option></select></label><button id="legend-replay-photo">Snapshot</button></div>';document.body.append(replay);
 $('legend-replay-close').onclick=()=>game.skipReplay();$('legend-replay-pause').onclick=()=>{if(!game.replay)return;game.replay.rate=game.replay.rate===0?Number($('legend-replay-speed').value):0;$('legend-replay-pause').textContent=game.replay.rate===0?'Play':'Pause';};
 $('legend-replay-speed').onchange=e=>{if(game.replay){game.replay.rate=+e.target.value;$('legend-replay-pause').textContent='Pause';}};
 $('legend-replay-scrub').oninput=e=>{if(game.replay){game.replay.rate=0;game.replay.time=+e.target.value/30;game.pose(game.replay.frames[Math.min(+e.target.value,game.replay.frames.length-1)]);$('legend-replay-pause').textContent='Play';}};
 $('legend-replay-orbit').oninput=e=>{const v=api.view();if(v)v.replayOrbit=+e.target.value*Math.PI/180;};
 $('legend-replay-height').onchange=e=>{const v=api.view();if(v)v.replayHeight=+e.target.value;};
 $('legend-replay-photo').onclick=()=>{const v=api.view();const canvas=v?.renderer?.domElement||document.querySelector('#rink canvas');if(!canvas)return api.toast('Snapshot unavailable');try{v.render(0);const a=document.createElement('a');a.download='ice-dynasty-replay.png';a.href=canvas.toDataURL('image/png');a.click();}catch{api.toast('Snapshot unavailable in this renderer');}};
 function send(data){if(dc?.readyState==='open'&&dc.bufferedAmount<600000)dc.send(JSON.stringify(data));}
 function stop(){mode=null;guestStarted=false;game.remoteInput=null;try{dc?.close();pc?.close();}catch{}dc=pc=null;overlay.style.display='none';}
 function status(t){const el=$('legend-link-status');if(el)el.textContent=t;overlay.textContent=t;}
 function setupChannel(channel){dc=channel;dc.onopen=()=>{status(mode==='host'?'Friend connected · start the match':'Connected · waiting for host');const b=$('legend-online-start');if(b)b.disabled=mode!=='host';};dc.onclose=()=>{status('Connection closed');game.remoteInput=null;};dc.onmessage=e=>{if(typeof e.data!=='string'||e.data.length>160000)return;try{const m=JSON.parse(e.data);if(mode==='host'&&m.type==='input'){control=sanitizeControl(m.control);lastInput=performance.now();}if(mode==='guest'&&m.type==='state')apply(m);}catch{}};}
 function makePeer(){if(!globalThis.RTCPeerConnection)throw Error('This browser has no WebRTC support');pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});pc.onconnectionstatechange=()=>{if(['failed','disconnected','closed'].includes(pc.connectionState))status('Peer '+pc.connectionState+' · direct networks may need a relay');};return pc;}
 function linkDialog(){
  stop();api.showModal('<div class="eyebrow">DIRECT FRIEND MATCH</div><h2>ONLINE 3D EXHIBITION</h2><p>Host selects teams in Quick Match. Share the offer code with your friend, then paste their answer. Direct WebRTC only; no public matchmaking or relay server.</p><div style="display:flex;gap:8px"><button id="legend-host" class="primary">HOST</button><button id="legend-guest" class="secondary">JOIN FRIEND</button></div><p id="legend-link-status">Choose host or guest.</p><label>Connection code to send<textarea id="legend-code" readonly style="width:100%;min-height:90px"></textarea></label><button id="legend-copy" class="secondary">COPY CODE</button><label>Code from your friend<textarea id="legend-peer-code" style="width:100%;min-height:90px"></textarea></label><button id="legend-accept" class="secondary">APPLY FRIEND CODE</button><button id="legend-online-start" class="primary" disabled>START ONLINE MATCH</button><button id="legend-link-close" class="secondary">CANCEL</button>',()=>{stop();api.hideModal();});
  const setup=async side=>{try{stop();mode=side;makePeer();status('Gathering connection information…');if(side==='host'){setupChannel(pc.createDataChannel('ice-dynasty',{ordered:false,maxRetransmits:0}));await pc.setLocalDescription(await pc.createOffer());await gather(pc);$('legend-code').value=encode(pc.localDescription);status('Send the offer code to your friend.');}else{pc.ondatachannel=e=>setupChannel(e.channel);status('Paste the host offer and apply.');}}catch(e){status(e.message);}};
  $('legend-host').onclick=()=>setup('host');$('legend-guest').onclick=()=>setup('guest');
  $('legend-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('legend-code').value);status('Connection code copied.');}catch{$('legend-code').select();}};
  $('legend-accept').onclick=async()=>{try{if(!pc)throw Error('Select Host or Join first');const desc=decode($('legend-peer-code').value,mode==='host'?'answer':'offer');await pc.setRemoteDescription(desc);if(mode==='guest'){await pc.setLocalDescription(await pc.createAnswer());await gather(pc);$('legend-code').value=encode(pc.localDescription);status('Send your answer code to the host.');}else status('Waiting for the connection…');}catch(e){status(e.message);}};
  $('legend-online-start').onclick=()=>{if(mode!=='host'||dc?.readyState!=='open')return;api.start('exhibition');if(game.mode!=='menu'){overlay.style.display='block';overlay.textContent='P1 HOST · P2 REMOTE';}};
  $('legend-link-close').onclick=()=>{stop();api.hideModal();};
 }
 function packet(){return {type:'state',home:game.settings.home,away:game.settings.away,mode:game.mode,period:game.period,clock:game.clock,score:game.score,phaseTimer:game.phaseTimer,stats:game.stats,lastGoal:game.lastGoal,puck:game.puck,players:game.players.map(p=>({id:p.id,team:p.team,slot:p.slot,role:p.role,goalie:p.goalie,name:p.name,lastName:p.lastName,number:p.number,nhlId:p.nhlId,active:p.active,ovr:p.ovr,x:p.x,z:p.z,vx:p.vx,vz:p.vz,fx:p.fx,fz:p.fz,skate:p.skate,action:p.action,stun:p.stun,blade:p.blade,glove:p.glove,blocker:p.blocker,butterfly:p.butterfly,slide:p.slide,hand:p.hand}))};}
 function apply(m){
  if(!Array.isArray(m.players)||m.players.length!==12||!Array.isArray(m.score)||m.score.length!==2||!Number.isInteger(m.home)||!Number.isInteger(m.away)||m.home<0||m.home>31||m.away<0||m.away>31||m.home===m.away||!m.puck)return;
  if(!guestStarted){if(!api.guestStart(m.home,m.away))return;guestStarted=true;overlay.style.display='block';overlay.textContent='P2 · ONLINE · Arrow keys / IJKL / U / O';}
  const sig=m.players.map(p=>p.name).join('|');if(sig!==guestSignature){guestSignature=sig;game.rosterVersion++;}
  for(let i=0;i<12;i++)Object.assign(game.players[i],m.players[i]);
  Object.assign(game.puck,m.puck);Object.assign(game,{period:m.period,clock:m.clock,score:m.score,phaseTimer:m.phaseTimer,stats:m.stats,lastGoal:m.lastGoal,selected:6,mode:m.mode==='intro'?'faceoff':m.mode==='replay'?'goal':m.mode});
  if(game.mode==='goal'&&!game.lastGoal)game.mode='play';
 }
 function local(){stop();api.setMode('skater');mode='local';api.start('exhibition');if(game.mode==='menu'){stop();return;}overlay.style.display='block';overlay.textContent='LOCAL 2P · P2 arrows + IJKL · U lift / O angle · gamepad supported';}
 function buttons(){
  const grid=document.querySelector('.game-grid');if(!grid)return;
  for(const [id,title,desc,click] of [['legend-local','Local 2-player','Same rink · keyboard / second gamepad',local],['legend-net','Online friend game','Direct peer-to-peer exhibition',linkDialog],['legend-celebration','Goal celebrations','Choose an arena celebration style',celebrations]]){
   const b=document.createElement('button');b.id=id;b.dataset.tab=id==='legend-celebration'?'3':'0';b.hidden=id==='legend-celebration';b.innerHTML=title+'<small>'+desc+'</small>';b.onclick=click;grid.append(b);
  }
 }
 function celebrations(){api.showModal('<div class="eyebrow">ARENA PRESENTATION</div><h2>GOAL CELEBRATIONS</h2><p>Choose an original goal-light, crowd and confetti style. Saves for quick play.</p><div id="legend-celebrations"></div><button id="legend-celebrations-back" class="primary">DONE</button>',api.hideModal);const options=['classic','ice-storm','gold-rush','neon'];for(const v of options){const b=document.createElement('button');b.className='secondary';b.textContent=v.toUpperCase().replace('-',' ');b.onclick=()=>{try{localStorage.setItem('ice.legend.celebration',v);}catch{}api.toast('Celebration: '+v);};$('legend-celebrations').append(b);}$('legend-celebrations-back').onclick=api.hideModal;}
 function tick(keys){
  const now=performance.now(),active=!['menu','intro','final'].includes(game.mode);
  if(mode==='local'&&active){const gamepads=navigator.getGamepads?.()||[];control=secondControl(keys,gamepads[1]||gamepads[0],control);game.remoteInput=control;}
  if(mode==='host'&&active){game.remoteInput=now-lastInput<600?control:sanitizeControl({lookYaw:Math.PI});if(now-last>66){send(packet());last=now;}}
  if(mode==='host'&&game.mode==='final'&&now-last>66){send(packet());last=now;}
  if(mode==='guest'&&guestStarted&&now-last>32){control=secondControl(keys,null,control);send({type:'input',control});last=now;}
  if(game.mode==='replay'&&game.replay&&mode!=='guest'){
   replay.style.display='block';if(replaySeen!==game.replay){replaySeen=game.replay;$('legend-replay-title').textContent=game.replay.resume?'SAVE REVIEW · REPLAY STUDIO':'GOAL REVIEW · REPLAY STUDIO';$('legend-replay-scrub').max=game.replay.frames.length-1;$('legend-replay-pause').textContent='Pause';}
   $('legend-replay-scrub').value=Math.min(game.replay.frames.length-1,Math.floor(game.replay.time*30));
  }else{replay.style.display='none';replaySeen=null;}
 }
 return {tick,buttons,stop,get guest(){return mode==='guest'&&guestStarted;},get multiplayer(){return !!mode;},get mode(){return mode;}};
}
