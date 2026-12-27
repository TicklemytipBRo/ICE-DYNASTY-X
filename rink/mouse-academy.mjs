import {bladePosition} from './dynasty-engine.mjs?v=crease3';
export const LESSONS={
 skater:[
 ['Skate & track','Use W A S D to skate. The camera tracks the puck automatically. Move at least four feet.','move'],
 ['Stickhandling','Move your mouse left and right. Sweep the blade to both sides.','sweep'],
 ['Lift the puck','Slowly push the mouse forward to lift the puck. Keep it on your blade.','lift'],
 ['Shoot','Pull the mouse back until the meter says ARMED, then flick forward quickly.','shot'],
 ['Pass','Pull back to arm, then flick sideways toward a teammate.','pass'],
 ['Camera control','Press C to change view. Hold right mouse or Alt to look around independently.','camera']
 ],
 goalie:[
 ['Crease movement','Use W A S D to position yourself in the crease. Move at least two feet.','move'],
 ['Stick coverage','Move the mouse left and right to cover both sides of the net.','sweep'],
 ['Butterfly save','Hold Space to drop into butterfly. Stop the incoming low shot.','butterfly'],
 ['Slide across','Tap Q or E to make a short slide. Stop moving to regain stamina.','slide'],
 ['Stick save','Move the blade fully right with the mouse at neutral height to deflect the low shot.','stick'],
 ['Shoot from the crease','Pull back and flick forward to shoot. Scroll up to add loft.','shot'],['Clear to a teammate','Pull back and flick sideways to pass.','pass'],
 ['Camera control','Press C to change view. Hold right mouse or Alt to look independently.','camera']
 ]};
export class MouseAcademy{
 constructor(game,role,onChange=()=>{}){this.game=game;this.role=role;this.steps=LESSONS[role];this.index=0;this.onChange=onChange;this.prepare();}
 get step(){return this.steps[this.index];}
 prepare(){
  const g=this.game;g.training={};g.setupPlayers();g.faceoff(false);g.mode='play';g.clock=999;g.charge=0;g.lastPass=null;g.selected=this.role==='goalie'?5:0;g.settings.playerMode=this.role;
  for(const p of g.players){p.active=p.id===g.selected;p.vx=p.vz=0;p.cooldown=p.stun=0;p.fx=1;p.fz=0;p.butterfly=false;p.glove=p.slide=0;}
  const p=g.players[g.selected];p.x=p.goalie?-48:23;p.z=0;g.stamina=1;this.origin={x:p.x,z:p.z};this.complete=false;this.left=this.right=false;this.time=0;
  const kind=this.step[2];if(kind==='pass'){for(const [i,z] of [[1,-12],[2,12]]){Object.assign(g.players[i],{active:true,x:p.x+12,z});}}
  const hasPuck=['lift','shot','pass','sweep'].includes(kind)&&(!p.goalie||kind==='pass'||kind==='shot');
  Object.assign(g.puck,{owner:hasPuck?p.id:null,x:p.x+4,z:p.z,y:.25,vx:0,vz:0,vy:0,lock:0,lastOwner:hasPuck?p.id:null,lastTeam:0,shot:false,passTarget:null});
  if(['stick','butterfly'].includes(kind))this.launchDelay=1.4;else this.launchDelay=null;
  this.onChange(this);
 }
 launch(){const g=this.game,p=g.players[5],kind=this.step[2],side=kind==='stick'?1:0,reach=0;
  const target=side?bladePosition(p,1,0,0):{x:p.x+.65,z:p.z+1.7,y:.3},t=.68;
  const startX=p.x+23,startZ=target.z,startY=.26;
  Object.assign(g.puck,{owner:null,x:startX,z:startZ,y:startY,vx:(target.x-startX)/t,vz:0,vy:(target.y-startY+6*t*t)/t,lock:0,lastOwner:6,lastTeam:1,shot:true,passTarget:null});
  this.launchDelay=3.6;
 }
 success(){if(!this.complete){this.complete=true;this.onChange(this);}}
 tick(dt,pose){if(this.complete)return;this.time+=dt;const g=this.game,p=g.players[g.selected],kind=this.step[2];if(g.mode!=='play')return;
  if(kind==='slide'&&p.slide>0)this.success();
  if(kind==='move'&&Math.hypot(p.x-this.origin.x,p.z-this.origin.z)>(p.goalie?2:4))this.success();
  if(kind==='sweep'){this.left||=pose.stickX<-.65;this.right||=pose.stickX>.65;if(this.left&&this.right)this.success();}
  if(kind==='lift'&&g.puck.owner===p.id&&g.puck.y>.8)this.success();
  if(this.launchDelay!==null){this.launchDelay-=dt;if(this.launchDelay<=0)this.launch();}
 }
 onGesture(gesture,ok){if(!ok)return;const kind=this.step[2];if(kind==='shot'&&gesture.type==='shot'||kind==='pass'&&gesture.type==='pass')this.success();}
 onEvent(event){if(event.type==='save'&&event.manual&&event.shot&&event.saveKind===this.step[2])this.success();}
 camera(){if(this.step[2]==='camera')this.success();}
 next(){if(this.index>=this.steps.length-1)return false;this.index++;this.prepare();return true;}
}
