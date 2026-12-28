import test from 'node:test';
import assert from 'node:assert/strict';
import {EliteGame} from './elite-engine.mjs';
import {ICE} from './physics.mjs';
import {choosePlay,resetTactics,updateTactics} from './tactics.mjs';
const dt=1/120, input={mouseStick:true,stickReach:.56,lookYaw:0};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function make(seed,role='goalie',events=[]){const g=new EliteGame({random:rng(seed),onEvent:e=>events.push(e)});g.start({playerMode:role,rules:true,replays:false,periodLength:100});return g;}
test('48 live faceoffs across neutral and defensive zones stay low and vary direction and winner',()=>{
 const winners=[0,0],sides=[0,0],paths=new Set();
 for(let i=1;i<=48;i++){
  const events=[],g=make(i*771,'goalie',events);
  const zone=i%3===0?{x:0,z:0}:i%3===1?{x:-36,z:12}:{x:36,z:-12};
  g.faceoff(true,zone);g.phaseTimer=.01;let peak=0;
  for(let f=0;f<88;f++){g.update(dt,input);peak=Math.max(peak,g.puck.y);assert.equal(g.puck.owner,null);}
  const win=events.find(e=>e.type==='faceoffwin');
  assert(win,'draw should settle into a real stick contact');winners[win.team]++;
  sides[g.puck.z-zone.z>0?0:1]++;
  paths.add(Math.round(g.puck.x-zone.x)+','+Math.round(g.puck.z-zone.z));
  assert(peak<1.2,'drop should not launch over glass');
  assert(!events.some(e=>e.type==='whistle'&&e.message==='PUCK OUT OF PLAY'));
 }
 assert(winners.every(n=>n>=12),String(winners));
 assert(sides.every(n=>n>=12),String(sides));
 assert(paths.size>22,paths.size);
});
test('well-timed manual faceoff inputs give an advantage without guaranteeing a win',()=>{
 const sample=timing=>{
  let wins=0,away=0;
  for(let i=1;i<=24;i++){
   const e=[],g=make(i*1197,'skater',e);g.phaseTimer=timing;g.drawSide=i%2?1:-1;
   assert(g.drawFaceoff());for(let f=0;f<Math.ceil(timing*120)+88;f++)g.update(dt,input);
   const w=e.find(x=>x.type==='faceoffwin');if(w?.team===0)wins++;if(w?.team===1)away++;
  }
  return {wins,away};
 };
 const good=sample(.15),early=sample(.75);
 assert(good.wins>early.wins+5,JSON.stringify({good,early}));
 assert(good.away>0&&good.wins>0,'good timing should not guarantee victory');
});
test('AI choices cover attack, outlets, cycle and defensive clears; roles change with play',()=>{
 const g=make(888);g.mode='play';const p=g.players[0],state={style:'rush',lastKind:null};
 Object.assign(p,{x:22,z:-8});Object.assign(g.puck,{x:25,z:-8,lastTeam:0});
 for(const [id,x,z] of [[1,20,12],[2,30,-15],[3,8,-10],[4,10,8]])Object.assign(g.players[id],{x,z});
 const options=new Set();
 for(let i=0;i<90;i++){const choice=choosePlay(g,p,state);options.add(choice.kind);state.lastKind=choice.kind;}
 assert(options.has('pass')&&options.has('shot')&&options.has('carry')&&options.has('cycle'),[...options]);
 const clearOptions=new Set();Object.assign(g.puck,{x:-43,z:8});
 for(let i=0;i<40;i++)clearOptions.add(choosePlay(g,p,state).kind);
 assert(clearOptions.has('clear'));
 resetTactics(g);updateTactics(g,dt);const first=g.tactics[0].style;
 updateTactics(g,10);assert.notEqual(g.tactics[0].style,first);
});
test('several full gameplay runs include real passes, shots, different puck routes and participants',()=>{
 const zones=new Set(),players=new Set(),kinds=new Set();
 let totalPasses=0,shots=0,complete=0,goals=0,draws=0,outs=0;
 for(let i=1;i<=4;i++){
  const events=[],g=make(i*713,'goalie',events);g.phaseTimer=.01;
  for(let f=0;f<7200;f++){
   g.update(dt,input);assert.equal(g.puck.owner,null);
   if(g.mode==='play'){zones.add(Math.round(g.puck.x/10)+','+Math.round(g.puck.z/10));for(const p of g.players){if(p.aiStroke)kinds.add(p.aiStroke.kind);}}
  }
  for(const e of events){if(e.type==='stickcontact')players.add(e.player);if(e.type==='pass')totalPasses++;if(e.type==='completepass')complete++;if(e.type==='shot')shots++;if(e.type==='goal')goals++;if(e.type==='faceoffwin')draws++;if(e.type==='whistle'&&e.message==='PUCK OUT OF PLAY')outs++;}
 }
 assert(players.size>=8,[...players]);assert(zones.size>=40,zones.size);assert(kinds.size>=4,[...kinds]);
 assert(totalPasses>=8,totalPasses);assert(complete>=4,complete);assert(shots>=3,shots);assert(goals>=1,goals);assert(draws>=4);assert(outs<=3,outs);
 console.log({players:players.size,rinkZones:zones.size,playTypes:[...kinds],passes:totalPasses,completedPasses:complete,shots,goals,faceoffs:draws,outOfPlay:outs});
});
test('AI waits outside blue line when puck is not in offensive zone',()=>{
 const g=make(122);g.mode='play';g.draw=null;
 Object.assign(g.puck,{x:19,z:3,vx:0,vz:0,lastTeam:0});
 for(const p of g.players.filter(p=>p.team===0&&!p.goalie)){p.x=20;p.z=(p.slot-2)*7;p.vx=p.vz=0;}
 for(let i=0;i<90;i++){updateTactics(g,dt);for(const p of g.players.filter(p=>p.team===0&&!p.goalie))g.ai(p,dt);}
 assert(g.players.filter(p=>p.team===0&&!p.goalie&&p.aiRole!=='pursuer').every(p=>p.x<22.1));
});
