import test from 'node:test';import assert from 'node:assert/strict';
import {MouseStick,performStickGesture,screenPuckIndicator,trackingTarget,CAMERAS} from '../stick-control.mjs';
import {HockeyGamePlus} from '../upgrade-engine.mjs';
import {bladePosition} from '../dynasty-engine.mjs';
import {MouseAcademy} from '../mouse-academy.mjs';
const game=role=>{const g=new HockeyGamePlus({random:()=>.4});g.start({playerMode:role,rules:false,replays:false});g.mode='play';return g;};
test('normal mouse sweeps do not shoot, slow lift does not release, fast flicks do',()=>{
 const m=new MouseStick();m.move(80,0,0);assert.equal(m.consume(),null);m.move(0,100,500);assert(m.armed);
 for(let t=700;t<2500;t+=200)m.move(0,-25,t);assert.equal(m.consume(),null);assert(m.pose().stickLift>.6);
 m.reset();m.move(0,100,3000);m.move(0,-130,3050);assert.equal(m.consume().type,'shot');
 m.reset();m.move(0,100,4000);m.move(-95,0,4050);assert.equal(m.consume().type,'pass');
});
test('puck follows precisely the blade, with real elevation',()=>{const g=game('skater');const p=g.players[0];g.selected=0;g.puck.owner=0;const input={mouseStick:true,stickX:.9,stickReach:1,stickLift:1};g.lastInput=input;g.updatePuck(.01);const b=bladePosition(p,.9,1,1);assert(Math.abs(g.puck.z-b.z)<.0001);assert.equal(g.puck.y,b.y);assert(g.puck.y>1);});
test('mouse shot and pass use normal shot/pass events and stats',()=>{let g=game('skater');g.selected=0;g.puck.owner=0;g.lastInput={mouseStick:true,stickX:.5,stickReach:.6,stickLift:.7};assert(performStickGesture(g,{type:'shot',side:.5,power:.85,lift:.7}));assert.equal(g.stats.shots[0],1);assert.equal(g.puck.owner,null);assert(g.puck.vy>0);g=game('skater');g.selected=0;g.puck.owner=0;assert(performStickGesture(g,{type:'pass',side:1,power:.8,lift:0}));assert.notEqual(g.puck.passTarget,null);assert.equal(g.puck.owner,null);});
test('camera locator gives onscreen and offscreen/behind markers',()=>{assert.equal(CAMERAS.length,5);assert.equal(screenPuckIndicator(0,0,1,1920,1080).off,false);const a=screenPuckIndicator(4,2,1,1920,1080);assert(a.off&&a.x<1920&&a.y>=0);const b=screenPuckIndicator(0,0,-1,1920,1080,45,.1,.1);assert(b.behind&&b.off);});
test('both goalie practice targets are physical saves using the mouse',()=>{for(const [i,kind,side,reach] of [[2,'butterfly',0,-1],[4,'stick',1,0]]){const g=game('goalie'),a=new MouseAcademy(g,'goalie');g.onEvent=e=>a.onEvent(e);a.index=i;a.prepare();const inp={butterfly:kind==='butterfly',mouseStick:true,stickX:side,stickReach:reach,stickLift:Math.max(0,reach)};for(let f=0;f<420&&!a.complete;f++){g.update(1/120,inp);a.tick(1/120,inp);}assert(a.complete,kind);assert(g.stats.saves[0]>0);assert.deepEqual(g.score,[0,0]);}});
test('academy practice does not finish a franchise match',()=>{const g=game('skater'),a=new MouseAcademy(g,'skater');g.goal(0);assert.equal(g.mode,'play');assert.deepEqual(g.score,[0,0]);assert.equal(a.steps.length,6);});
test('both roles reach a full circle and share the shot release',()=>{
 for(const role of ['skater','goalie']){
 const g=game(role),p=g.players[g.selected];p.fx=1;p.fz=0;g.puck.owner=p.id;
 for(let i=0;i<36;i++){const a=i*Math.PI/18,b=bladePosition(p,.4*Math.sin(a),.4*Math.cos(a)-.55);assert(Math.abs(Math.sin(Math.atan2(b.z-p.z,b.x-p.x)-a))<1e-6);assert((b.x-p.x)*Math.cos(a)+(b.z-p.z)*Math.sin(a)>1);}
 assert(performStickGesture(g,{type:'shot',side:0,power:.85,lift:.6}));assert(g.puck.shot&&g.puck.vx>65);assert.equal(g.stats.shots[0],1);
 }});
test('short slides cost stamina and resting replenishes it',()=>{
 for(const sign of [-1,1]){const g=game('goalie');g.training={};const p=g.players[5];p.z=0;assert(g.goalieAction(sign<0?'slideLeft':'slideRight'));for(let i=0;i<50;i++)g.update(1/120,{});assert(p.z*sign>1&&p.z*sign<3);const s=g.stamina;for(let i=0;i<35;i++)g.update(1/120,{x:1});assert(g.stamina<=s);for(let i=0;i<180;i++)g.update(1/120,{});assert.equal(g.stamina,1);}
});
test('wheel pitch is bounded and changes puck lift',()=>{const m=new MouseStick();for(let i=0;i<20;i++)m.tilt(1);assert.equal(m.angle,60);assert(m.pose().stickLift>.5);for(let i=0;i<30;i++)m.tilt(-1);assert.equal(m.angle,-35);assert.equal(m.pose().stickLift,0);});
test('save replay returns to live play with no extra score',()=>{const g=game('goalie');g.settings.replays=true;g.replayFrames=Array.from({length:20},()=>g.capture());const p=g.players[5];Object.assign(g.puck,{owner:null,x:p.x+1,z:p.z,y:.4,vx:-48,vz:0,vy:0,lastTeam:1,shot:true,lock:0});g.updatePuck(.01);g.update(.01,{});assert.equal(g.mode,'replay');g.skipReplay();assert.equal(g.mode,'play');assert.equal(g.stats.saves[0],1);assert.deepEqual(g.score,[0,0]);});
test('manual mode requires blade contact and loses control on a sudden full sweep',()=>{
 const g=game('skater');g.selected=0;const p=g.players[0];for(const q of g.players)q.active=q===p;Object.assign(p,{x:0,z:0,fx:1,fz:0});g.lastInput={mouseStick:true,manualContact:true,stickX:1,stickReach:0,stickLift:0};
 Object.assign(g.puck,{owner:null,x:0,z:0,y:.25,vx:0,vz:0,vy:0,lock:0});g.updatePuck(.01);assert.equal(g.puck.owner,null);
 Object.assign(g.puck,bladePosition(p,1,0));g.updatePuck(.01);assert.equal(g.puck.owner,0);g.updatePuck(.01);g.lastInput.stickX=-1;g.updatePuck(.01);assert.equal(g.puck.owner,null);
});
test('uploaded club art takes precedence and unsafe URLs fall back to a generated crest',async()=>{const {clubLogo}=await import('../team-builder.mjs');const photo='data:image/png;base64,AAAA';assert.equal(clubLogo({photo}),photo);assert.match(clubLogo({photo:'javascript:bad'}),/^data:image\/svg/);});
