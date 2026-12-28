// Mouse-only gestures use a deliberate pull-back before release. Camera movement
// and ordinary dekes never fire a shot. Units are normalized, independent of FPS.
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const CAMERAS=[['first','First person'],['chase','Over shoulder'],['follow','Puck follow'],['broadcast','Broadcast'],['overhead','Overhead']];
export class MouseStick {
 constructor(){this.sensitivity=1;this.angle=0;this.reset();}
 reset(){this.side=0;this.reach=0;this.armed=false;this.armSide=0;this.armReach=0;this.history=[];this.lastGesture=-Infinity;this.gesture=null;}
 tilt(direction){this.angle=clamp(this.angle+Math.sign(direction)*5,-35,60);}
 pose(){return {stickX:this.side,stickReach:this.reach,bladeAngle:this.angle,stickLift:clamp((this.reach-.3)/.7+this.angle/60,0,1),stickArmed:this.armed};}
 move(dx,dy,time=performance.now()){
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return null;
  const sx=clamp(dx*this.sensitivity/105,-1.7,1.7),sy=clamp(-dy*this.sensitivity/110,-1.7,1.7);
  this.side=clamp(this.side+sx,-1,1);this.reach=clamp(this.reach+sy,-1,1);
  this.history.push({time,sx,sy});this.history=this.history.filter(x=>time-x.time<=155);
  if(!this.armed&&this.reach<-.48&&time-this.lastGesture>340){this.armed=true;this.armSide=this.side;this.armReach=this.reach;this.history=[];}
  else if(this.armed){
   if(this.reach<this.armReach){this.armReach=this.reach;this.armSide=this.side;}
   const sum=this.history.reduce((a,b)=>({x:a.x+b.sx,y:a.y+b.sy}),{x:0,y:0});
   const forward=this.reach-this.armReach, lateral=this.side-this.armSide;
   let release=null;
   if(forward>.64&&sum.y>.40&&sum.y>Math.abs(sum.x)*.6){
    release={type:'shot',side:this.side,reach:this.reach,power:clamp(.35+sum.y*.57,.4,1),lift:clamp((this.reach+.14)/.95+Math.max(0,sum.y-.53)*.42,0,1)};
   }else if(Math.abs(lateral)>.52&&Math.abs(sum.x)>.34&&Math.abs(sum.x)>Math.abs(sum.y)*1.25){
    release={type:'pass',side:Math.sign(lateral),reach:this.reach,power:clamp(.42+Math.abs(sum.x)*.50,.45,1),lift:clamp((this.reach+.25)*.45,0,.6)};
   }else if(this.reach>.4&&forward>.8){this.armed=false;} // slow extension/lift, no release
   if(release){release.lift=clamp(release.lift+this.angle/60,0,1);this.armed=false;this.lastGesture=time;this.history=[];this.gesture=release;return release;}
  }
  return null;
 }
 consume(){const result=this.gesture;this.gesture=null;return result;}
}
export function stickDirection(p,side=0,forward=1){
 const n=Math.hypot(p.fx,p.fz)||1,fx=p.fx/n,fz=p.fz/n;
 return {x:fx*forward-fz*side,z:fz*forward+fx*side};
}
export function aimFromBlade(p,side,lift){
 return {z:clamp(-p.z*.12+side*3.9,-4.35,4.35),height:clamp(.32+lift*2.85,.3,3.17)};
}
// A gesture triggers the same pass/shot events, physics, stats and rewards as
// keyboard controls; never create an extra shot or score directly.
export function performStickGesture(game,gesture){
 const p=game.players[game.selected];
 if(!p||!gesture||!['play','faceoff'].includes(game.mode))return false;
 if(game.mode==='faceoff'){if(p.goalie)return false;game.drawSide=gesture.side;return !!game.drawFaceoff?.();}
 if(p.active===false||p.stun>0)return false;
 if(game.puck.owner!==p.id){
  if(gesture.type==='shot')return p.goalie?game.goalieAction('poke'):!!game.stickPoke?.(p);
  return false;
 }
 if(gesture.type==='pass'){
  const d=stickDirection(p,gesture.type==='pass'?gesture.side:gesture.side*.6,gesture.type==='pass'?.24:1);
  return game.pass(p,{...d,power:gesture.power,lift:gesture.lift,mouseGesture:true});
 }
 const aim=aimFromBlade(p,gesture.side,gesture.lift);
 if(game.lastInput?.manualContact)aim.z=gesture.side*4.55-p.z*.08;game.aimZ=aim.z;game.aimHeight=aim.height;game.charge=0;
 game.mouseShot={power:gesture.power,lift:gesture.lift};
 try{return game.shoot(gesture.power,p,aim.z);}finally{game.mouseShot=null;}
}
// Projected camera coordinates (x,y,z) are enough to place an accessible puck
// indicator at its actual screen point, or on the nearest screen edge.
export function screenPuckIndicator(ndcX,ndcY,depth,width,height,margin=45,localX=0,localY=0){
 if(![ndcX,ndcY,depth,width,height,localX,localY].every(Number.isFinite)||width<=0||height<=0)return null;
 const w=width/2,h=height/2;let x=ndcX*w,y=-ndcY*h;
 const on=depth>0&&Math.abs(x)<=w-margin&&Math.abs(y)<=h-margin;
 if(on)return {x:w+x,y:h+y,off:false,behind:false,angle:0};
 if(depth<=0){x=localX||.00001;y=Math.abs(localX)<.15?1:-localY*.35;}
 if(Math.hypot(x,y)<.001)y=1;
 const m=Math.max(Math.abs(x)/Math.max(1,w-margin),Math.abs(y)/Math.max(1,h-margin),.00001);
 return {x:w+x/m,y:h+y/m,off:true,behind:depth<=0,angle:Math.atan2(y,x)*180/Math.PI+90};
}
export function trackingTarget(game,p){
 const k=game.puck,own=k.owner===p.id,dx=k.x-p.x,dz=k.z-p.z,dist=Math.hypot(dx,dz);
 if(p.goalie){return {yaw:Math.atan2(dz,Math.max(3,dx)),pitch:clamp(Math.atan2(k.y-3.3,Math.max(6,dist))-.06,-.70,-.09)};}
 if(own){const net=Math.atan2(-p.z,Math.max(3,52-p.x)),blade=Math.atan2(dz,dx);return {yaw:net+wrapAngle(blade-net)*.22,pitch:-.46};}
 return {yaw:dist>.25?Math.atan2(dz,dx):Math.atan2(p.fz,p.fx),pitch:clamp(Math.atan2(k.y-3.7,Math.max(2,dist))-.10,-1.03,-.14)};
}
