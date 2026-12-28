import test from 'node:test';
import assert from 'node:assert/strict';
import {MouseStick} from './stick-control.mjs';
import {ICE,MANUAL_BLADE_HEIGHT,bladeTarget,setBlade,bladeAxis,stepPuck} from './physics.mjs';
import {HockeyGame} from './engine.mjs';
import * as T from './vendor/three.module.js';
import {RinkRenderer} from './render.mjs';

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const player=(goalie=false)=>({id:0,x:0,z:0,fx:1,fz:0,goalie,active:true,vx:0,vz:0,stun:0});
const target=(p,m)=>{const i=m.pose();return bladeTarget(p,i.stickX,i.stickReach,i.stickLift,i.bladeAngle,i.bladeTwist,true,i.bladeRoll);};

test('mouse translation retains reach, independent elevation and full turn',()=>{
 const m=new MouseStick(),p=player();
 m.move(90,0,0);const initial=target(p,m);
 m.spatialMove(0,-150,'orient');const high=target(p,m);
 near(high.x,initial.x);near(high.z,initial.z);near(high.y,MANUAL_BLADE_HEIGHT);
 m.spatialMove(Math.PI*2/.012,0,'orient');near(Math.cos(m.twist),1);
 m.spatialMove(-260,0,'height');const cross=target(p,m);
 near(cross.x,high.x);near(cross.y,high.y);assert(cross.z<0);
 m.spatialMove(0,160,'orient');near(target(p,m).y,ICE.floor);
});
test('360 position and rotation are independent for skater and goalie',()=>{
 for(const goalie of [false,true])for(let a=0;a<360;a+=15){
  const p=player(goalie),r=a*Math.PI/180,b=bladeTarget(p,Math.sin(r),Math.cos(r),1,a,r,true,a);
  near(b.x,3.6*Math.cos(r));near(b.z,3.6*Math.sin(r));near(b.y,MANUAL_BLADE_HEIGHT);
  const axis=bladeAxis(b);near(Math.hypot(axis.x,axis.y,axis.z),1);
 }
 const m=new MouseStick();for(let i=0;i<72;i++){m.tilt(1);m.tilt(-1,true);}
 near(m.angle,0);near(m.roll,0);
});
test('real game manual blades reach above head height and return, both roles',()=>{
 for(const goalie of [false,true]){
  const g=new HockeyGame();g.start({playerMode:goalie?'goalie':'skater'});g.mode='play';
  g.selected=goalie?5:0;const p=g.players[g.selected],m=new MouseStick();
  const tick=()=>g.updateBlades(1/120,{mouseStick:true,...m.pose()});
  tick();m.spatialMove(0,-170,'orient');for(let i=0;i<45;i++)tick();near(p.blade.y,MANUAL_BLADE_HEIGHT);
  m.spatialMove(0,170,'orient');for(let i=0;i<45;i++)tick();near(p.blade.y,ICE.floor);
  assert.equal(g.puck.owner,null);
 }
});
test('raised stick contacts an airborne puck but does not drag a puck on ice',()=>{
 const p=player();p.x=-10;
 p.prevBlade=bladeTarget(p,-.2,.8,1,0,0,true);
 p.blade=bladeTarget(p,0,.8,1,0,0,true);
 const g={players:[p],puck:{x:p.blade.x,y:p.blade.y,z:.5,vx:0,vy:0,vz:0},bounds(){},emit(){},goal(){},physicalTouch(){this.contacts=(this.contacts||0)+1;}};
 stepPuck(g,1/120);assert(g.contacts>0);assert(Math.abs(g.puck.vz)>1);assert.equal(g.puck.owner,null);
 Object.assign(g.puck,{x:p.blade.x,y:ICE.floor,z:.5,vx:0,vy:0,vz:0});g.contacts=0;
 stepPuck(g,1/120);assert.equal(g.contacts,0);near(g.puck.vz,0);
});
test('3D blade mesh matches tilted collision endpoints for both hands',()=>{
 for(const hand of [-1,1]){
  const view=Object.assign(Object.create(RinkRenderer.prototype),{hand,matCache:new Map(),game:{selected:0},scene:new T.Scene(),boxGeometry:new T.BoxGeometry()});
  const p=player();p.blade=bladeTarget(p,.7,.7,.8,65,2.3,true,78);
  const rig=view.createBladeRig({});view.drawBladeRig(p,rig,true,true);view.scene.updateMatrixWorld(true);
  const a=bladeAxis(p.blade);for(const sign of [-1,1]){
   const e=rig.blade.localToWorld(new T.Vector3(sign*.5,0,0));
   near(e.x,p.blade.x+sign*.56*a.x);near(e.y,p.blade.y+sign*.56*a.y);near(e.z,p.blade.z+sign*.56*a.z);
  }
  near(rig.shaft.localToWorld(new T.Vector3(0,-.5,0)).distanceTo(rig.heel),0);
 }
});
