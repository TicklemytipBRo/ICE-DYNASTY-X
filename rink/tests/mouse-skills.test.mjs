import test from 'node:test';
import assert from 'node:assert/strict';
import {MouseStick,performStickGesture,trackingTarget} from '../stick-control.mjs';
import {EliteGame} from '../elite-engine.mjs';
import {bladeTarget,ICE} from '../physics.mjs';
test('mouse gestures are recognized for HUD and faceoff only',()=>{
 const m=new MouseStick();m.move(80,0,0);assert.equal(m.consume(),null);m.move(0,100,500);assert(m.armed);
 m.reset();m.move(0,100,3000);m.move(0,-130,3050);const shot=m.consume();assert.equal(shot.type,'shot');
 const g=new EliteGame();g.start();g.mode='play';assert.equal(performStickGesture(g,shot),false);assert.equal(g.puck.owner,null);
});
test('both player roles support a full stick circle',()=>{
 for(const goalie of [false,true]){const p={x:0,z:0,fx:1,fz:0,goalie};
  for(let i=0;i<36;i++){const a=i*Math.PI/18,b=bladeTarget(p,.4*Math.sin(a),.4*Math.cos(a)-.55);assert(Math.abs(Math.sin(Math.atan2(b.z,b.x)-a))<1e-6);assert(b.x*Math.cos(a)+b.z*Math.sin(a)>1);}
 }
});
test('puck tracking points to actual puck without steering player',()=>{
 const g=new EliteGame();g.start();const p=g.players[g.selected];g.puck.x=p.x;g.puck.z=p.z+5;const old={fx:p.fx,fz:p.fz};assert(Math.abs(trackingTarget(g,p).yaw-Math.PI/2)<1e-6);assert.deepEqual({fx:p.fx,fz:p.fz},old);
});
test('save replay resumes live play without an extra goal',()=>{
 const g=new EliteGame();g.start({playerMode:'goalie',rules:false,replays:true});g.mode='play';const p=g.players[5];for(const q of g.players)q.active=q===p;
 g.replayFrames=Array.from({length:20},()=>g.capture());
 Object.assign(g.puck,{owner:null,x:p.x+1.8,z:p.z+.48,y:ICE.floor,vx:-48,vz:0,vy:0,lastTeam:1,shot:true,lock:0});
 for(let i=0;i<20&&g.mode==='play';i++)g.update(1/120,{mouseStick:true,butterfly:true,stickReach:-1});
 assert.equal(g.mode,'replay');g.skipReplay();assert.equal(g.mode,'play');assert.equal(g.stats.saves[0],1);assert.deepEqual(g.score,[0,0]);
});
