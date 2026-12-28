import test from 'node:test';
import assert from 'node:assert/strict';
import {EliteGame} from '../elite-engine.mjs';
import {ICE,bladeTarget,setBlade,goalieEquipment,bodyContacts,skating} from '../physics.mjs';
import {MouseStick,performStickGesture,screenPuckIndicator,CAMERAS} from '../stick-control.mjs';
import {MouseAcademy} from '../mouse-academy.mjs';
import {Controls} from '../controls.mjs';
const dt=1/120;
function game(role='skater',single=true){
 const g=new EliteGame({random:()=>.45});g.start({playerMode:role,rules:false,replays:false});g.mode='play';g.training=single?{}:null;
 const p=g.players[g.selected];if(single){for(const q of g.players)q.active=q===p;}
 Object.assign(p,{x:p.goalie?-48:0,z:0,fx:1,fz:0,vx:0,vz:0,blade:null,prevBlade:null});return g;
}
function place(g,x,z,y=ICE.floor,vx=0,vz=0,vy=0){Object.assign(g.puck,{x,y,z,vx,vz,vy,owner:null,lastOwner:null,lastTeam:null,shot:false});}
function advance(g,n,input={}){for(let i=0;i<n;i++)g.update(dt,{mouseStick:true,lookYaw:0,...input});}
test('independent puck stays still without contact and never becomes owned',()=>{
 const g=game();place(g,8,3);advance(g,90,{stickX:1,stickReach:1});assert(Math.hypot(g.puck.x-8,g.puck.z-3)<.001);assert.equal(g.puck.owner,null);
 g.puck.owner=g.selected;advance(g,1);assert.equal(g.puck.owner,null);
});
test('real blade swing transfers momentum, while distant gesture cannot launch puck',()=>{
 const g=game();place(g,2.65,0);advance(g,20,{stickReach:-.45,bladeAngle:0});
 assert.equal(performStickGesture(g,{type:'shot',side:0,power:1,lift:0}),false);
 advance(g,14,{stickReach:1,bladeAngle:0});assert(g.puck.x>3.5);assert(g.puck.vx>12);assert.equal(g.puck.owner,null);
 const old=g.puck.x;advance(g,20,{stickReach:-.45});assert(g.puck.x>old);assert.equal(g.puck.owner,null);
});
test('wheel pitch and physical swing produce loft',()=>{
 const g=game();place(g,2.65,0);advance(g,18,{stickReach:-.45,bladeAngle:24});advance(g,15,{stickReach:.95,bladeAngle:24});assert(g.puck.y>.30||g.puck.vy>0);
 const m=new MouseStick();m.tilt(1);assert.equal(m.angle,5);for(let i=0;i<20;i++)m.tilt(1);assert.equal(m.angle,60);assert(m.pose().stickLift>.7);
});
test('manual blast aims along blade contact instead of goal center',()=>{
 const g=game();place(g,2.5,0);// Put the blade at the puck depth in the centred control disk.
 advance(g,18,{stickReach:2.5/3.6,stickX:-.7});advance(g,14,{stickReach:2.5/3.6,stickX:.7});
 assert(Math.abs(g.puck.vz)>2);assert.equal(g.puck.owner,null);
});
test('skates accelerate, glide, brake, countersteer and retain facing when skating backward',()=>{
 const p={x:0,z:0,vx:0,vz:0,fx:1,fz:0,skate:0,stun:0};skating(p,1,0,dt,18,false,0);assert(p.vx>0&&p.vx<1);
 for(let i=0;i<100;i++)skating(p,1,0,dt,18,false,0);const speed=p.vx;for(let i=0;i<30;i++)skating(p,0,0,dt,18,false,0);assert(p.vx>speed*.75&&p.vx<speed);
 for(let i=0;i<60;i++)skating(p,0,0,dt,18,true,0);assert(p.vx<1);
 for(let i=0;i<100;i++)skating(p,-1,0,dt,12,false,0);assert(p.vx<0);assert.equal(p.fx,1);
});
test('player collision conserves momentum approximately and separates bodies',()=>{
 const g=game();const p=g.players[0],q=g.players[6];q.active=true;Object.assign(p,{x:0,z:0,vx:15,vz:0});Object.assign(q,{x:1.4,z:0,vx:0,vz:0});bodyContacts(g);assert(Math.hypot(p.x-q.x,p.z-q.z)>1.8);assert(Math.abs(p.vx+q.vx-15)<.001);
});
test('board and glass rebounds, ice friction and gravity',()=>{
 const g=game();g.players[0].active=false;place(g,0,27.6,ICE.floor,0,40);g.updatePuck(dt);assert(g.puck.vz<0);
 place(g,0,27.6,4,0,40);g.updatePuck(dt);assert(g.puck.vz<0);assert(g.puck.vy<0);
 place(g,0,0,ICE.floor,10);for(let i=0;i<120;i++)g.updatePuck(dt);assert(g.puck.vx>7&&g.puck.vx<10);
});
test('smaller goal mouth, posts, crossbar and puck outside opening',()=>{
 const g=game();g.training=null;g.players.forEach(p=>p.active=false);place(g,51,0,ICE.floor,70);for(let i=0;i<5&&g.mode==='play';i++)g.updatePuck(dt);assert.equal(g.score[0],1);
 const h=game();h.training=null;h.players.forEach(p=>p.active=false);place(h,51,ICE.goalHalf,ICE.floor,65);for(let i=0;i<5;i++)h.updatePuck(dt);assert.equal(h.score[0],0);assert(h.puck.vx<0||Math.abs(h.puck.vz)>1);
 const j=game();j.training=null;j.players.forEach(p=>p.active=false);place(j,51,0,ICE.goalHeight+.02,65);for(let i=0;i<5;i++)j.updatePuck(dt);assert.equal(j.score[0],0);
});
test('goalie equipment is reachable only at physical contact, hand mode mirrored',()=>{
 const g=game('goalie'),p=g.players[5];advance(g,24,{glove:true,hand:1});let e=goalieEquipment(p).find(e=>e.kind==='glove');assert(e.center.z<0&&e.center.y>2.5);place(g,e.center.x+1,e.center.z,e.center.y,-40);g.puck.shot=true;g.puck.lastTeam=1;for(let i=0;i<12;i++)g.updatePuck(dt);assert.equal(g.stats.saves[0],1);
 advance(g,24,{blocker:true,hand:-1});e=goalieEquipment(p).find(e=>e.kind==='blocker');assert(e.center.z<0&&p.blocker>.8);
});
test('lateral slide is longer, consumes stamina and recovers after stopping',()=>{
 const g=game('goalie'),p=g.players[5];assert(g.goalieAction('slideRight'));advance(g,50);assert(p.z>3);assert(g.stamina<1);advance(g,500);assert(g.stamina>.99);
});
test('training can be completed without affecting franchise score and has free practice',()=>{
 const g=game();const a=new MouseAcademy(g,'skater');g.goal(0);assert.equal(g.mode,'play');assert.deepEqual(g.score,[0,0]);assert(a.steps.some(x=>x[2]==='free'));
 const b=new MouseAcademy(g,'goalie',()=>{},true);assert.equal(b.step[2],'free');assert.equal(b.launchDelay,1.5);
});
test('goalie training targets physical glove, blocker, pad and stick saves',()=>{
 for(const kind of ['glove','blocker','butterfly','stick']){
  const g=game('goalie'),a=new MouseAcademy(g,'goalie');a.index=a.steps.findIndex(s=>s[2]===kind);a.prepare();g.onEvent=e=>a.onEvent(e);
  const input={hand:1,glove:kind==='glove',blocker:kind==='blocker',butterfly:kind==='butterfly',stickX:kind==='stick'?1:0,stickReach:kind==='butterfly'?-.95:0};
  for(let i=0;i<650&&!a.complete;i++){g.update(dt,{mouseStick:true,lookYaw:0,...input});a.tick(dt,input);}
  assert(a.complete,kind);
 }
});
test('AI can physically advance, shoot and pass without owning puck',()=>{
 const g=game('goalie',false);g.clock=120;let shots=0,passes=0;g.onEvent=e=>{if(e.type==='shot')shots++;if(e.type==='pass')passes++;};for(let i=0;i<7200;i++){g.update(dt,{mouseStick:true});assert.equal(g.puck.owner,null);}
 assert(shots>0);assert(passes>0);
});
test('camera indicator and rebindable glove/blocker controls',()=>{
 assert.equal(CAMERAS.length,5);assert.equal(screenPuckIndicator(0,0,1,1920,1080).off,false);
 const c=new Controls({getItem:()=>null,setItem:()=>{}});assert.equal(c.maps.goalie.glove,'KeyG');c.bind('goalie','glove','KeyU');assert.equal(c.maps.goalie.glove,'KeyU');
});
test('uploaded club art takes precedence and unsafe URLs fall back',async()=>{
 const {clubLogo}=await import('../team-builder.mjs');const photo='data:image/png;base64,AAAA';assert.equal(clubLogo({photo}),photo);assert.match(clubLogo({photo:'javascript:bad'}),/^data:image\/svg/);
});
