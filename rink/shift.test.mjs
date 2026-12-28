import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EliteGame} from './elite-engine.mjs';
import {bladeTarget,stepPuck,ICE,goalieEquipment} from './physics.mjs';
import {MouseStick} from './stick-control.mjs';
import {prepare,simulateFarm} from './development.mjs';
import {newPro,proFixture,recordPro,signPro,nextProYear} from './pro-career.mjs';
import {horns} from './horns.mjs';
import {TEAMS} from './teams.mjs';
const {rosters}=JSON.parse(readFileSync(new URL('./rosters.json',import.meta.url)));
const teams=[rosters.EDM.players,rosters.CGY.players];
const g=new EliteGame(),dt=1/120;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6, a+' != '+b);
for(const goalie of [false,true])for(const facing of [0,.75,Math.PI]){
 const m=new MouseStick(),p={x:12,z:2,fx:Math.cos(facing),fz:Math.sin(facing),goalie};
 const check=(side,depth,turn=0)=>{
  const a=m.pose(),b=bladeTarget(p,a.stickX,a.stickReach,a.stickLift,a.bladeAngle,a.bladeTwist,true);
  close((b.x-p.x)*p.fx+(b.z-p.z)*p.fz,depth*3.6);
  close((b.z-p.z)*p.fx-(b.x-p.x)*p.fz,side*3.6);
  close(Math.cos(b.yaw-facing-Math.PI/2-turn),1);
 };
 m.move(0,-200);check(0,1);
 m.move(-500,0);check(-1,1);
 for(let i=1;i<=20;i++){m.move(13,0);check(i/10-1,1);}
 m.move(0,260);check(1,-1);
 m.move(-130,-130);check(0,0);
 m.move(65,-65);check(.5,.5);
 for(let i=1;i<=36;i++){m.rotate(Math.PI/18/.012);check(.5,.5,i*Math.PI/18);}
}
console.log('Independent sweep, reach and full blade rotation for skater and goalie');
g.start({playerMode:'skater',home:0,away:1,pro:null},teams);
g.mode='play';g.training={};
for(const p of g.players)p.active=p.id===0;
Object.assign(g.players[0],{x:0,z:0});Object.assign(g.puck,{x:2.65,z:0,y:.23});
for(let i=0;i<40;i++)g.update(dt,{mouseStick:true,stickReach:i<12?.56:1,lookYaw:0});
assert(g.puck.vx>10);assert.equal(g.puck.owner,null);
const vx=g.puck.vx;g.update(dt,{mouseStick:true,stickReach:-1});assert(g.puck.vx>vx*.95);
console.log('Physical loose puck',vx);
for(const [z,y,goal] of [[0,.23,true],[2.9,.23,false],[0,2.7,true],[0,3.2,false]]){
 const sim={bounds:g.bounds.bind(g),players:[],puck:{x:51.4,y,z,vx:35,vy:0,vz:0},emit(){},goal(){this.scored=true;}};
 for(let i=0;i<6;i++)stepPuck(sim,dt);
 assert.equal(!!sim.scored,goal);
}
assert(ICE.goalHeight>2.65&&ICE.goalHalf<3.45);
console.log('Net dimensions, posts, crossbar and scoring');
for(const position of ['C','G']){
 const goalie=position==='G',profile={position,name:'Ice',number:12};
 g.start({home:0,away:1,pro:{attributes:{skating:65},trust:50,line:2,chemistry:50,morale:60},playerMode:goalie?'goalie':'skater',customPlayer:{enabled:true,...profile},rules:false,replays:false,periodLength:120},teams);
 g.mode='play';
 if(goalie){
  g.update(dt,{butterfly:true});const eq=goalieEquipment(g.players[5]);
  assert.equal(eq.filter(p=>p.kind==='butterfly').length,3);
  assert(!g.changeLine());assert(!g.onBench);
 }else{
  assert(g.changeLine());
  for(let i=0;i<1100&&!g.onBench;i++)g.update(dt,{});
  assert(g.onBench);assert(!g.players[0].custom);assert.notEqual(g.players[0].name,'Ice');
  const old=g.players[0].x;
  for(let i=0;i<80;i++)g.update(dt,{x:1,shoot:true});
  assert.notEqual(g.players[0].x,old);assert(!g.players[0].strike);
  g.benchReplay();assert.equal(g.mode,'replay');g.skipReplay();
  assert.equal(g.mode,'play');g.benchRemaining=.01;g.update(dt,{});g.update(dt,{});
  assert(!g.onBench);assert.equal(g.players[0].name,'Ice');
 }
 assert(g.players.every(p=>Number.isFinite(p.x+p.z)));
 const p=newPro(profile);
 const play=good=>{
  prepare(p);
  const personal={ice:80,goals:0,assists:0,shots:0,passes:0,hits:0,saves:0};
  if(good)Object.assign(personal,goalie?{saves:8}:{goals:2,hits:2,shots:5,passes:4});
  assert(recordPro(p,proFixture(p).id,{score:good?[3,1]:[0,3],personal},()=>.45));
 };
 for(let i=0;i<3;i++)play(false);
 assert.equal(p.phase,'draft');signPro(p);assert.equal(p.assignment.n,14);
 for(let i=0;i<14;i++)play(false);
 assert(p.minors);assert.equal(p.line,4);
 for(let i=0;i<3;i++)simulateFarm(p,()=>.1);
 assert(!p.minors);assert.equal(p.line,3);
 for(let i=0;i<14;i++)play(true);
 assert(!p.minors);assert(p.line<3);prepare(p);assert.equal(p.assignment.n,7);
 for(let i=0;i<20&&p.phase==='league';i++)play(true);
 assert.equal(p.phase,'offseason');assert(nextProYear(p,(p.team+1)%32));
 assert.equal(p.year,2);console.log(position,'shift, draft, reviews, minors, recall, awards, offseason and contract passed');
}
assert.equal(new Set(TEAMS.map(t=>JSON.stringify(horns[t.short]))).size,32);
assert(TEAMS.every(t=>horns[t.short]));
console.log('32 distinct horn profiles');
