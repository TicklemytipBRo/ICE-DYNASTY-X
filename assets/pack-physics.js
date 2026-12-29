/* Short-lived, frame-rate independent visual simulation: gravity, drag, restitution, damped card springs. */
(()=>{
 let stop=null;
 function clear(){if(stop)stop();stop=null;}
 function mount(stage,{accent='#86e9ff',secondary='#784cf8',phase='card',perfect=false}={}){
  clear();if(!stage||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const canvas=document.createElement('canvas');canvas.className='packPhysicsCanvas';canvas.setAttribute('aria-hidden','true');stage.append(canvas);
  const ctx=canvas.getContext('2d');if(!ctx){canvas.remove();return;}
  let w=1,h=1,raf=0,done=false,t0=performance.now(),last=t0,emitted=false,ring=0,particles=[],tx=0,ty=0,x=0,y=0,vx=0,vy=0;
  const target=stage.querySelector('.cineCardFrame,.cineFoilWrap');const life=phase==='intro'?2800:perfect?6800:2600;
  function size(){const b=stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.6);w=Math.max(1,b.width);h=Math.max(1,b.height);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);}
  size();const ro=typeof ResizeObserver==='function'?new ResizeObserver(size):null;ro?.observe(stage);
  function move(e){if(!target)return;const r=target.getBoundingClientRect();tx=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/Math.max(r.width,1)))*9;ty=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/Math.max(r.height,1)))*7;}
  function leave(){tx=ty=0;}stage.addEventListener('pointermove',move);stage.addEventListener('pointerleave',leave);
  function burst(){const b=target?.getBoundingClientRect(),s=stage.getBoundingClientRect(),cx=b?b.left+b.width/2-s.left:w*.5,cy=b?b.top+b.height*.42-s.top:h*.45;ring=1;const n=perfect?105:phase==='intro'?70:38;for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,spd=(70+Math.random()*250)*(perfect?1.45:1);particles.push({x:cx,y:cy,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd-65,r:1+Math.random()*(perfect?5:3),rot:Math.random()*6.28,spin:(Math.random()-.5)*10,age:0,max:1.0+Math.random()*1.8,color:i%3===0?secondary:i%5===0?'#fff5d3':accent,foil:phase==='intro'||perfect});}if(target){vx+=perfect?70:32;vy-=perfect?55:20;}}
  let burstAt=phase==='intro'?1380:perfect?1850:430;
  const dispose=()=>{done=true;cancelAnimationFrame(raf);ro?.disconnect();stage.removeEventListener('pointermove',move);stage.removeEventListener('pointerleave',leave);if(target){target.style.rotate='';target.style.translate='';}canvas.remove();};stop=dispose;
  function frame(now){if(done||!canvas.isConnected){dispose();return;}const elapsed=now-t0,dt=Math.min(.04,(now-last)/1000);last=now;ctx.clearRect(0,0,w,h);if(!emitted&&elapsed>=burstAt){emitted=true;burst();}if(target){vx+=(tx-x)*78*dt;vy+=(ty-y)*78*dt;const drag=Math.exp(-9*dt);vx*=drag;vy*=drag;x+=vx*dt;y+=vy*dt;target.style.rotate=`${x*.34}deg`;target.style.translate=`${x*.5}px ${y*.65}px`;}
   if(ring>0){const age=(elapsed-burstAt)/1000,r=Math.max(0,age)*Math.min(w,h)*.84;ctx.save();ctx.globalAlpha=Math.max(0,.65-age*.65);ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.shadowBlur=12;ctx.shadowColor=accent;ctx.beginPath();ctx.ellipse(w*.5,h*.50,r,r*.58,0,0,Math.PI*2);ctx.stroke();ctx.restore();if(age>1.1)ring=0;}
   for(const p of particles){p.age+=dt;p.vy+=290*dt;p.vx*=Math.exp(-.7*dt);p.vy*=Math.exp(-.33*dt);p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.spin*dt;const floor=h*.91;if(p.y>floor){p.y=floor;p.vy=-Math.abs(p.vy)*.43;p.vx*=.72;}if(p.x<0||p.x>w){p.x=Math.max(0,Math.min(w,p.x));p.vx*=-.5;}if(p.age>=p.max)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=Math.min(1,(p.max-p.age)*2);ctx.fillStyle=p.color;ctx.shadowBlur=p.foil?4:7;ctx.shadowColor=p.color;if(p.foil){ctx.fillRect(-p.r,-p.r*.4,p.r*2,p.r*.8);}else{ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fill();}ctx.restore();}particles=particles.filter(p=>p.age<p.max);
   if(elapsed<life)raf=requestAnimationFrame(frame);else dispose();}
  raf=requestAnimationFrame(frame);
 }
 window.packPhysics={mount,clear};
})();
