import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.js';
import {RinkRenderer} from '../render.mjs';
import {bladeTarget} from '../physics.mjs';
import {buildViewmodel,updateViewmodel} from '../visual-x.mjs';

function setup(hand,goalie,low=false,side=0,reach=0,pitch=-.5,loft=0,twist=0){
  // Use the production geometry and camera without needing a WebGL device.
  const view=Object.assign(Object.create(RinkRenderer.prototype),{
    hand,matCache:new Map(),game:{selected:0},scene:new T.Scene(),
    camera:new T.PerspectiveCamera(92,16/9,.2,500),boxGeometry:new T.BoxGeometry(),
    sphereGeometry:new T.SphereGeometry(1,20,14),cylinderGeometry:new T.CylinderGeometry(1,1,1,14)
  });
  const player={id:0,x:12,z:2,fx:1,fz:0,goalie,butterfly:low,vx:0,vz:0};
  player.blade=bladeTarget(player,side,reach,0,loft,twist);
  const eye=goalie?(low?2.7:3.76):3.74;
  view.camera.position.set(player.x+.22,eye,player.z);
  view.camera.lookAt(player.x+.22+Math.cos(pitch),eye+Math.sin(pitch),player.z);
  view.camera.updateMatrixWorld();
  view.fpModel=buildViewmodel(view);
  updateViewmodel(view,true,player);
  const rig=view.createBladeRig({pattern:'Racing bands'});
  view.drawBladeRig(player,rig,true,true);
  view.scene.updateMatrixWorld(true);
  return {view,rig,player};
}
const V=T.Vector3;
test('skater and goalie shafts run diagonally from the visible hand to the heel',()=>{
  for(const hand of [1,-1])for(const [goalie,low] of [[false,false],[true,false],[true,true]]){
    const {view,rig}=setup(hand,goalie,low);
    const grip=(goalie?view.fpModel.blocker:view.fpModel.wrist).getWorldPosition(new V());
    const top=rig.shaft.localToWorld(new V(0,.5,0));
    const base=rig.shaft.localToWorld(new V(0,-.5,0));
    assert.ok(top.distanceTo(grip)<1e-6);
    assert.ok(base.distanceTo(rig.heel)<1e-6);
    top.project(view.camera);base.project(view.camera);
    assert.ok((top.x-base.x)*hand>.1 && top.y-base.y>.09);
    assert.equal(rig.paddle.visible,goalie);
  }
});
test('yaw, loft and swing keep the blade on its collision segment for either hand',()=>{
  for(const hand of [1,-1])for(const side of [-1,0,1]){
    const {rig,player,view}=setup(hand,false,false,side,.76,-.4,55,1.05);
    const b=player.blade;
    for(const first of [true,false]){
      view.drawBladeRig(player,rig,true,first);
      for(const sign of [1,-1]){
        const end=rig.blade.localToWorld(new V(.5*sign,0,0));
        const expected=new V(b.x+sign*.56*Math.cos(b.yaw),b.y,b.z+sign*.56*Math.sin(b.yaw));
        assert.ok(end.distanceTo(expected)<1e-6);
      }
      assert.ok(rig.shaft.localToWorld(new V(0,-.5,0)).distanceTo(rig.heel)<1e-6);
      assert.ok(rig.tape.position.distanceTo(rig.heel)>.8);
    }
  }
});
