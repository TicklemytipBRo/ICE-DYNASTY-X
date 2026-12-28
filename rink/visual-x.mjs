import * as THREE from './vendor/three.module.js';
const UP=new THREE.Vector3(0,1,0);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const colors=[0xd2aa8d,0xb98263,0xe3b999,0x805342,0x9b644d,0xe8c6ab,0xc68f68];
const ink=0x17283c;
function surface(rings,n=24){
 const positions=[],indices=[];
 for(const [y,rx,rz,cx=0] of rings)for(let i=0;i<n;i++){const t=i/n*Math.PI*2;positions.push(cx+rx*Math.cos(t),y,rz*Math.sin(t));}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;indices.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
const torsoGeometry=surface([[1.46,.01,.01],[1.50,.40,.61],[1.64,.48,.65],[1.90,.43,.62],[2.35,.56,.75],[2.78,.60,.93],[3.02,.48,.91],[3.18,.33,.64],[3.25,.17,.26],[3.27,.01,.01]]);
function textPlane(label,fg,w=256,h=96,opts={}){
 const c=document.createElement('canvas');c.width=w;c.height=h;const cx=c.getContext('2d');if(opts.bg){cx.fillStyle=opts.bg;cx.fillRect(0,0,w,h);}
 cx.fillStyle=fg;cx.textAlign='center';cx.textBaseline='middle';cx.font='900 '+(opts.size||Math.floor(h*.67))+'px Arial';cx.fillText(String(label).slice(0,20),w/2,h/2,w*.94);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:tex,transparent:!opts.bg,side:THREE.DoubleSide,depthWrite:!!opts.bg});return{tex,m};
}
function attachLabel(group,label,fg,pos,scale,rot,disposable,opts){
 const {tex,m}=textPlane(label,fg,256,96,opts);const g=new THREE.PlaneGeometry(...scale),mesh=new THREE.Mesh(g,m);mesh.position.set(...pos);mesh.rotation.y=rot;group.add(mesh);disposable.push(tex,m,g);return mesh;
}
export function buildAthlete(view,p,team){
 const group=new THREE.Group(),torso=new THREE.Group(),disposable=[];group.add(torso);group.scale.setScalar(clamp((p.height||188)/188,.91,1.1));
 const jersey=p.team===0?team.color:'#e8eef5',trim=p.team===0?team.dark:team.color,accent=team.accent||'#ffffff',helmet=p.custom?p.helmet:p.team===0?(team.helmet||team.dark):team.color;
 const skin=colors[Math.abs(Number(p.nhlId)||p.id)%colors.length],gear=team.gloves||helmet,pants=team.pants||0x101c2b;
 const add=(par,geo,color,scale,pos,extra)=>{const m=view.mesh(geo,color,scale,pos,extra);m.castShadow=true;par.add(m);return m;};
 const box=(g,c,s,o)=>add(g,view.boxGeometry,c,s,o);
 const legs=[],arms=null,stick=new THREE.Group();torso.add(stick);
 const w=p.goalie?2.35:1.92,kit=team.numberColor||0xffffff;
 box(torso,jersey,[1.14,1.44,w],[0,2.55,0]);box(torso,trim,[1.15,.28,w+.02],[0,1.91,0]);
 const style=team.jersey||'stripe';
 for(const y of style==='classic'?[2.12,2.32]:[2.15]){const band=box(torso,accent,[1.17,style==='hoops'?.32:.11,w+.04],[0,y,0]);if(style==='chevron')band.rotation.x=.24;}
 if(style==='pinstripe')for(let i=-3;i<=3;i++)box(torso,accent,[1.16,1.16,.035],[0,2.64,i*.24]);
 box(torso,skin,[.91,.91,.93],[.09,3.79,0]);box(torso,helmet,[1.09,.46,1.09],[.05,4.17,0]);box(torso,helmet,[.32,.83,1.08],[-.34,3.86,0]);
 for(const s of [-1,1]){
 box(torso,helmet,[.88,.62,.10],[0,3.91,s*.51]);box(torso,ink,[.045,.085,.085],[.56,3.8,s*.2]);
 const leg=new THREE.Group();group.add(leg);legs.push(leg);leg.position.set(0,1.85,s*(p.goalie?.53:.39));
 box(leg,pants,[.85,.87,.74],[0,-.32,0]);box(leg,team.socks||trim,[.68,.86,.63],[0,-1.1,0]);box(leg,accent,[.7,.15,.65],[0,-1.01,0]);box(leg,0x101924,[.99,.32,.68],[.10,-1.57,0]);box(leg,0xb7d8ec,[.93,.11,.09],[.1,-1.78,0]);
 if(p.goalie){box(leg,team.pads||0xf4f7fb,[.49,1.54,.99],[.48,-.86,0]);for(let j=0;j<4;j++)box(leg,j===1?accent:trim,[.052,.09,.98],[.75,-.42-j*.29,0]);}
 const sleeve=box(torso,jersey,[.62,1.11,.53],[.22,2.74,s*(w/2+.15)]);sleeve.rotation.z=.36;box(torso,accent,[.68,.21,.54],[.37,2.47,s*(w/2+.15)]);box(torso,gear,[.62,.49,.57],[.64,2.15,s*(w/2+.06)]);
 }
 if(p.goalie){for(let i=-2;i<=2;i++)box(torso,0x222932,[.045,.75,.035],[.63,3.71,i*.22]);for(let i=0;i<5;i++)box(torso,0x222932,[.045,.035,1.02],[.64,3.4+i*.16,0]);}
 attachLabel(torso,p.number,kit,[-.6,2.71,0],[1.31,.87],-Math.PI/2,disposable,{size:85});
 if(team.logo){const tex=new THREE.TextureLoader().load(team.logo);tex.colorSpace=THREE.SRGBColorSpace;const logo=new THREE.Mesh(new THREE.PlaneGeometry(.87,.87),new THREE.MeshBasicMaterial({map:tex,transparent:true}));logo.rotation.y=Math.PI/2;logo.position.set(.61,2.76,0);torso.add(logo);disposable.push(tex,logo.material,logo.geometry);}
 const shaft=box(stick,team.stick||0x132635,[.15,3.35,.15],[1.38,1.52,.91]);shaft.rotation.z=.72;
 if(team.pattern==='Racing bands'||team.pattern==='Split shaft')for(let i=0;i<(team.pattern==='Split shaft'?1:4);i++)box(shaft,accent,[1.05,team.pattern==='Split shaft'?.48:.04,1.05],[0,-.23+i*.1,0]);
 box(stick,team.tape||accent,[1.08,.26,.2],[2.9,.24,.91]);if(p.hand==='L')stick.scale.z=-1;
 const shadow=new THREE.Mesh(new THREE.CircleGeometry(1.4,32),new THREE.MeshBasicMaterial({color:0x123550,transparent:true,opacity:.12,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.023;group.add(shadow);disposable.push(shadow.geometry,shadow.material);
 view.skaterGroup.add(group);return{group,torso,legs,arms,stick,shadow,disposable};
}
export function animateAthlete(v,p,speed,stride,selected,game){
 if(!v.arms)return;
 for(let i=0;i<2;i++){const sign=i?1:-1;const leg=v.legs[i],arm=v.arms[i];leg.userData.shin.rotation.z=.19+Math.max(0,-stride*sign)*.75;arm.rotation.x=sign*.17+stride*sign*.24;arm.rotation.z=.12+stride*sign*.24;arm.userData.fore.rotation.z=.57+Math.max(0,p.action)*.8;}
 if(selected&&game.lastInput?.mouseStick){v.stick.rotation.y=-game.lastInput.stickX*.65;v.stick.rotation.z=game.lastInput.stickReach*.07;}
 else v.stick.rotation.z=0;
}
export function buildViewmodel(view){
 const root=new THREE.Group();view.camera.add(root);root.visible=false;view.scene.add(view.camera);
 const gear=new THREE.Group(),keeper=new THREE.Group();root.add(gear,keeper);
 const m=(g,c,sc,pos,e)=>{const x=view.mesh(view.sphereGeometry,c,sc,pos,e);g.add(x);return x;};
 const box=(g,c,sc,pos,e)=>{const x=view.box(c,sc,pos,e);g.add(x);return x;};
 const rod=(g,a,b,r,c)=>view.rod(a,b,r,c,g);
 const plastic={roughness:.32,metalness:.12};
 const gloveColor=0x172637,white=0xf2f6fa;
 const armLeft=m(gear,0x225e91,[.28,.27,.67],[-.68,-.78,-.91]),armRight=m(gear,0x225e91,[.28,.27,.68],[.7,-.74,-.98]);
 armLeft.rotation.x=-.25;armRight.rotation.x=-.23;
 m(gear,gloveColor,[.24,.24,.3],[-.54,-.63,-1.40],plastic);m(gear,gloveColor,[.24,.22,.3],[.58,-.54,-1.48],plastic);
 for(let i=0;i<4;i++){m(gear,0x43576e,[.075,.10,.16],[-.72+i*.11,-.51,-1.49],plastic);m(gear,0x43576e,[.075,.10,.16],[.40+i*.11,-.44,-1.56],plastic);}
 const stick=new THREE.Group();gear.add(stick);rod(stick,[.72,-.44,-1.41],[-.12,-1.42,-3.3],.039,0x12181d);rod(stick,[-.12,-1.42,-3.3],[-.62,-1.41,-3.38],.062,0x273c48);
 for(let j=0;j<5;j++)box(stick,white,[.038,.11,.12],[-.14-j*.094,-1.41,-3.37]);
 m(keeper,white,[.33,.35,.53],[-.71,-.81,-1.10],plastic);m(keeper,white,[.33,.35,.53],[.71,-.81,-1.10],plastic);
 const goalieStick=new THREE.Group();keeper.add(goalieStick);rod(goalieStick,[.70,-.42,-1.45],[.15,-1.28,-3],.055,0x202c39);
 rod(goalieStick,[.43,-.91,-2.29],[.15,-1.28,-3],.095,0xe4e8eb);rod(goalieStick,[.15,-1.28,-3],[-.56,-1.28,-3],.065,0x242c31);
 return{root,gear,keeper,stick,goalieStick,armLeft,armRight};
}
export function updateViewmodel(view,active,p){
 const m=view.fpModel;m.root.visible=!!active;if(!active||!p)return;const side=view.stickX||0,reach=view.stickReach||0;
 m.root.scale.x=view.hand||1;m.gear.visible=!p.goalie;m.keeper.visible=p.goalie;const manual=!!view.game.lastInput?.mouseStick;m.stick.visible=!manual;m.goalieStick.visible=!manual;
 m.root.position.y=Math.sin((p.skate||0)*2.05)*.018*Math.min(1,Math.hypot(p.vx,p.vz)/14);
 const power=view.game.charge||0;
 m.stick.rotation.y=side*.34;m.stick.rotation.x=-reach*.13-power*.16;m.stick.position.x=side*.30;
 m.armLeft.rotation.z=side*.22;m.armRight.rotation.z=side*.17;m.goalieStick.rotation.y=side*.42;m.goalieStick.position.x=side*.34;m.goalieStick.rotation.x=-reach*.11;
 m.keeper.position.y=p.butterfly?-.16:0;
}
export function buildCrowd(view){
 const random=(i)=>{const v=Math.sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);};
 const people=[],bounds=[];
 for(let row=0;row<9;row++){
  const inner=33+row*4.7,y=1.5+row*2.1,ex=64+row*4.7;
  for(let side of [-1,1]){
   view.scene.add(view.box(row%2?0x20394c:0x152738,[132+row*7,2.05,4.7],[0,y,side*inner]));
   if(side===1&&row<3){const e=(59+row*10)/2;view.scene.add(view.box(0x122339,[4.7,2.05,e+9],[side*ex,y,(9-e)/2]));view.scene.add(view.box(0x122339,[4.7,2.05,e-24],[side*ex,y,(24+e)/2]));}
   else view.scene.add(view.box(row%2?0x20394c:0x152738,[4.7,2.05,59+row*10],[side*ex,y,0]));
   for(let x=-60-row*3;x<=60+row*3;x+=2.5){if(row===0&&Math.abs(x)<52||Math.abs(x%27)<1.6)continue;people.push({x:x+(row%2)*1.1,y:y+1.69,z:side*inner,rot:side===1?Math.PI:0,row});}
   for(let z=-28-row*3;z<=28+row*3;z+=2.5){if(side===1&&row<3&&z>8&&z<25||Math.abs(z%25)<1.25)continue;people.push({x:side*ex,y:y+1.69,z,rot:side===1?-Math.PI/2:Math.PI/2,row});}
  }
 }
 const meshes={body:new THREE.InstancedMesh(view.sphereGeometry,view.material(0xffffff,{roughness:.9}),people.length),head:new THREE.InstancedMesh(view.sphereGeometry,view.material(0xffffff),people.length),hair:new THREE.InstancedMesh(view.sphereGeometry,view.material(0xffffff),people.length),leg:new THREE.InstancedMesh(view.sphereGeometry,view.material(0xffffff),people.length*2),arm:new THREE.InstancedMesh(view.sphereGeometry,view.material(0xffffff),people.length*2),seat:new THREE.InstancedMesh(view.boxGeometry,view.material(0x263d54),people.length)};
 view.seats=meshes.seat;meshes.seat.material=meshes.seat.material.clone();
 const palette=[0xd56836,0x234f76,0x29394c,0xe8edf3,0x427a91,0x768ba3,0x151d27,0xb44040,0x9e3d76,0x4f8558];
 const dummy=new THREE.Object3D(),q=new THREE.Quaternion(),axis=new THREE.Vector3(0,1,0);
 const place=(mesh,i,p,offset,scale,rot=0,color)=>{const off=new THREE.Vector3(...offset);q.setFromAxisAngle(axis,p.rot);off.applyQuaternion(q);dummy.position.set(p.x+off.x,p.y+off.y,p.z+off.z);dummy.rotation.set(0,p.rot,rot);dummy.scale.set(...scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(color!=null)mesh.setColorAt(i,new THREE.Color(color));};
 const signs=[],foam=[];const slogans=['MAKE SOME NOISE','GO FOR THE CUP','LET’S GO!','ICE DYNASTY','THE NEXT SHIFT','WE BELIEVE','HOME ICE','SHOOT!'];
 const signTextures=slogans.map((s,i)=>textPlane(s,i%2?'#ffffff':'#172943',256,96,{bg:i%2?'#255578':'#f0c94c',size:43}));
 const signGeo=new THREE.PlaneGeometry(2.45,.94),handShape=new THREE.Shape();handShape.moveTo(-.28,0);handShape.lineTo(-.43,.46);handShape.lineTo(-.32,.77);handShape.lineTo(-.19,.77);handShape.lineTo(-.19,1.56);handShape.quadraticCurveTo(-.19,1.72,0,1.72);handShape.quadraticCurveTo(.19,1.72,.19,1.56);handShape.lineTo(.19,.79);handShape.lineTo(.39,.63);handShape.lineTo(.39,.22);handShape.lineTo(.27,0);handShape.closePath();
 const handGeo=new THREE.ExtrudeGeometry(handShape,{depth:.12,bevelEnabled:true,bevelSize:.025,bevelThickness:.03,bevelSegments:1,steps:1});const handMats=[view.material(0xf0c94c),view.material(0xe55434),view.material(0x5ed6ed)];
 people.forEach((p,i)=>{const shirt=palette[Math.floor(random(i*4)*palette.length)],skin=colors[Math.floor(random(i*4+1)*colors.length)],hair=[0x2c211b,0x4c3932,0x6c5740,0xae895b,0x151c26][Math.floor(random(i*4+2)*5)];
  place(meshes.seat,i,p,[0,-.5,-.46],[1.29,1.25,.18]);place(meshes.body,i,p,[0,.30,0],[.60,.73,.38],0,shirt);place(meshes.head,i,p,[0,1.20,.03],[.34,.38,.31],0,skin);place(meshes.hair,i,p,[0,1.37,-.045],[.35,.25,.32],0,hair);
  for(let s of [-1,1]){let j=i*2+(s>0?1:0);place(meshes.leg,j,p,[s*.28,-.37,.28],[.27,.32,.62],0,0x243345);place(meshes.arm,j,p,[s*.50,.22,.13],[.19,.40,.22],s*.19,shirt);}
  if(i%43===0&&p.row>0){let o=new THREE.Mesh(signGeo,signTextures[i%signTextures.length].m);o.position.set(p.x,p.y+2.15,p.z);o.rotation.y=p.rot;view.scene.add(o);signs.push({o,p,phase:random(i)*6});}
  if(i%29===0&&p.row>0){let o=new THREE.Mesh(handGeo,handMats[i%3]);o.position.set(p.x+.55,p.y+1.03,p.z);o.rotation.y=p.rot;view.scene.add(o);foam.push({o,p,phase:random(i)*6});}
 });
 Object.values(meshes).forEach(m=>{m.instanceMatrix.needsUpdate=true;view.scene.add(m);});
 view.crowdFans={signs,foam,count:people.length};
}
export function animateCrowd(view){
 if(!view.crowdFans)return;const t=view.visualTime,amp=(view.flash>0||view.reaction>0)?.28:.075;
 for(const {o,p,phase} of view.crowdFans.signs){o.position.y=p.y+2.2+Math.sin(t*3+phase)*amp;o.rotation.z=Math.sin(t*2+phase)*amp;}
 for(const {o,p,phase} of view.crowdFans.foam){o.rotation.z=Math.sin(t*3.2+phase)*((view.flash>0||view.reaction>0)?.5:.13);o.position.y=p.y+1.03+Math.sin(t*2.7+phase)*amp;}
}
export function setupReflection(view){
 view.mirrorCamera=new THREE.PerspectiveCamera();view.mirrorTarget=new THREE.WebGLRenderTarget(768,432,{depthBuffer:true});view.mirrorMatrix=new THREE.Matrix4();view.mirrorClip=new THREE.Plane(new THREE.Vector3(0,1,0),-.025);
 const mat=view.iceMaterial;mat.onBeforeCompile=(shader)=>{
  shader.uniforms.xMirror={value:view.mirrorTarget.texture};shader.uniforms.xMirrorMatrix={value:view.mirrorMatrix};shader.uniforms.xMirrorStrength={value:view.mirrorStrength};view.mirrorShader=shader;
  shader.vertexShader='uniform mat4 xMirrorMatrix; varying vec4 xMirrorUv;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nxMirrorUv=xMirrorMatrix * modelMatrix * vec4(transformed,1.0);');
  shader.fragmentShader='uniform sampler2D xMirror; uniform float xMirrorStrength; varying vec4 xMirrorUv;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','vec2 mirrorUV=xMirrorUv.xy/max(.0001,xMirrorUv.w); if(xMirrorUv.w>0.0 && all(greaterThanEqual(mirrorUV,vec2(0.0))) && all(lessThanEqual(mirrorUV,vec2(1.0)))) { vec3 reflectIce=texture2D(xMirror,mirrorUV).rgb; float fresnel=pow(1.0-abs(dot(normalize(vViewPosition),normal)),2.0); outgoingLight=mix(outgoingLight,reflectIce,xMirrorStrength*(0.08+0.72*fresnel)); }\n#include <opaque_fragment>');
 };
 mat.needsUpdate=true;
}
export function drawReflection(view){
 if(view.quality==='performance'||!view.iceMesh||view.camera.position.y<.1)return;
 const c=view.camera,m=view.mirrorCamera,r=view.renderer,scene=view.scene;
 m.position.copy(c.position);m.position.y=-m.position.y;
 const target=view.target.clone();target.y=-target.y;m.up.set(0,-1,0);m.lookAt(target);m.fov=c.fov;m.aspect=c.aspect;m.near=c.near;m.far=c.far;m.updateProjectionMatrix();m.updateMatrixWorld();
 view.mirrorMatrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
 const old=r.clippingPlanes,shadow=r.shadowMap.autoUpdate,fp=view.fpModel?.root.visible;
 view.iceMesh.visible=false;if(view.fpModel)view.fpModel.root.visible=false;r.clippingPlanes=[view.mirrorClip];r.shadowMap.autoUpdate=false;
 r.setRenderTarget(view.mirrorTarget);r.clear();r.render(scene,m);r.setRenderTarget(null);r.clippingPlanes=old;r.shadowMap.autoUpdate=shadow;view.iceMesh.visible=true;if(view.fpModel)view.fpModel.root.visible=fp;
}
