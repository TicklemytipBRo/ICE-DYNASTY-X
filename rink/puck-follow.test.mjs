import test from 'node:test';
import assert from 'node:assert/strict';
import {EliteGame} from './elite-engine.mjs';
import {MouseStick,followPuckPose,trackingTarget,wrapAngle} from './stick-control.mjs';
import {cameraInput} from './dynasty-engine.mjs';
import {ICE} from './physics.mjs';
const dt=1/120,near=(a,b,e=.005)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
function setup(goalie){
 const game=new EliteGame();game.start({playerMode:goalie?'goalie':'skater',rules:false,replays:false});
 game.mode='play';game.training={};
 const p=game.players[game.selected];for(const player of game.players)player.active=player===p;
 Object.assign(p,{x:goalie?-45:0,z:0,vx:0,vz:0,fx:1,fz:0});
 const view={yaw:0,pitch:-.4};const m=new MouseStick();
 return {game,p,view,m};
}
function frames(state,direction,x=0,z=0){
 const {game,p,view,m}=state;
 Object.assign(game.puck,{x:p.x+8*Math.cos(direction),z:p.z+8*Math.sin(direction),y:ICE.floor,vx:0,vz:0,vy:0,owner:null});
 for(let i=0;i<180;i++){
  const pose=followPuckPose(game,p,view,dt,true);
  Object.assign(view,pose);
  game.update(dt,{x,z,lookYaw:pose.yaw,puckFollow:true,mouseStick:true,...m.pose()});
 }
}
test('tracking turns camera, player and stick together without moving the skater or goalie',()=>{
 for(const goalie of [false,true]){
  const state=setup(goalie),{game,p,view}=state,origin={x:p.x,z:p.z};
  for(const angle of [Math.PI/2,Math.PI,-Math.PI/2,0]){
   frames(state,angle);
   near(wrapAngle(view.yaw-angle),0);
   near(p.fx,Math.cos(angle));near(p.fz,Math.sin(angle));
   near(p.x,origin.x);near(p.z,origin.z);
   near((p.blade.x-p.x)*p.fx+(p.blade.z-p.z)*p.fz,3.6*.56);
   near((p.blade.z-p.z)*p.fx-(p.blade.x-p.x)*p.fz,0);
   assert.equal(game.puck.owner,null);
  }
 }
});
test('camera controls follow the actual puck including behind, overhead and seam crossing',()=>{
 const {game,p,view}=setup(true);
 Object.assign(game.puck,{x:p.x-4,z:p.z-.2,y:5});
 const target=trackingTarget(game,p);assert(target.yaw<-3);assert(target.pitch>0);
 view.yaw=3.12;const next=followPuckPose(game,p,view,dt,true);
 assert(wrapAngle(next.yaw-view.yaw)>0);
});
test('tracking off and free look return no steering; bench changes are not overridden',()=>{
 const {game,p,view}=setup(false);
 assert.equal(followPuckPose(game,p,view,dt,false),null);
 assert.equal(followPuckPose(game,p,view,dt,true,true),null);
 game.changing=true;assert.equal(followPuckPose(game,p,view,dt,true),null);
});
test('skating remains manual and forward follows camera heading',()=>{
 const state=setup(false),{game,p,view,m}=state;
 frames(state,Math.PI/2);
 const start={x:p.x,z:p.z};
 for(let i=0;i<30;i++){
  const pose=followPuckPose(game,p,view,dt,true);
  Object.assign(view,pose);
  game.update(dt,{...cameraInput(0,-1,view.yaw),lookYaw:view.yaw,mouseStick:true,puckFollow:true,...m.pose()});
 }
 assert(p.z>start.z+.1);near(p.x,start.x,.02);
});
