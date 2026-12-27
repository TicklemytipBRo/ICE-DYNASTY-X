import test from 'node:test';import assert from 'node:assert/strict';
import {MouseStick,performStickGesture,screenPuckIndicator,trackingTarget,CAMERAS} from '../stick-control.mjs';
import {HockeyGamePlus} from '../upgrade-engine.mjs';
import {bladePosition,goalieEquipment} from '../dynasty-engine.mjs';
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
test('all three goalie practice targets are physical saves using the mouse',()=>{for(const [i,kind,side,reach] of [[2,'butterfly',0,-1],[3,'glove',-1,1],[4,'blocker',1,1]]){const g=game('goalie'),a=new MouseAcademy(g,'goalie');g.onEvent=e=>a.onEvent(e);a.index=i;a.prepare();const inp={mouseStick:true,stickX:side,stickReach:reach,stickLift:Math.max(0,reach)};for(let f=0;f<420&&!a.complete;f++){g.update(1/120,inp);a.tick(1/120,inp);}assert(a.complete,kind);assert(g.stats.saves[0]>0);assert.deepEqual(g.score,[0,0]);}});
test('academy practice does not finish a franchise match',()=>{const g=game('skater'),a=new MouseAcademy(g,'skater');g.goal(0);assert.equal(g.mode,'play');assert.deepEqual(g.score,[0,0]);assert.equal(a.steps.length,6);});
