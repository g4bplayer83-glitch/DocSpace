/* DocSpace 3.7.7 — shared, bounded hockey physics in arena units. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.DocSpaceHockeyPhysics=factory();})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';const W=1.4,H=1,R=.027,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const bounds=slot=>slot===0?{minX:.07,maxX:.62,minY:.07,maxY:.93}:slot===1?{minX:.78,maxX:1.33,minY:.07,maxY:.93}:slot===2?{minX:.07,maxX:1.33,minY:.07,maxY:.43}:{minX:.07,maxX:1.33,minY:.57,maxY:.93};
function move(p,x,y,dt,speed=.9){const b=bounds(p.slot),ox=p.x,oy=p.y;const tx=clamp(x,b.minX,b.maxX),ty=clamp(y,b.minY,b.maxY),dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy),step=Math.min(d,speed*dt);if(d){p.x+=dx/d*step;p.y+=dy/d*step;}p.vx=(p.x-ox)/dt;p.vy=(p.y-oy)/dt;}
function collide(p,paddle,now=0,onHit=()=>{}){const rad=paddle.radius||.066,min=rad+R;let dx=p.x-paddle.x,dy=p.y-paddle.y,d=Math.hypot(dx,dy);if(d>=min||!Number.isFinite(d))return false;if(d<.00001){dx=-(p.vx||.1);dy=-(p.vy||0);d=Math.hypot(dx,dy)||1;}const nx=dx/d,ny=dy/d,over=min-Math.hypot(p.x-paddle.x,p.y-paddle.y);p.x+=nx*(over+.0001);p.y+=ny*(over+.0001);const vx=clamp(paddle.vx||0,-1.1,1.1),vy=clamp(paddle.vy||0,-1.1,1.1),rel=(p.vx-vx)*nx+(p.vy-vy)*ny;if(rel>=0)return true;
p.vx-=1.88*rel*nx;p.vy-=1.88*rel*ny;p.vx+=vx*.08;p.vy+=vy*.08;p.lastHit=paddle.username;p.lastSlot=paddle.slot;if(p.contactSlot!==paddle.slot||now>(p.contactUntil||0)){p.contactSlot=paddle.slot;p.contactUntil=now+70;onHit(paddle);}return true;}
function advance(p,players,{dt=1/120,now=0,maxSpeed=1.05,minSpeed=.18,onHit=()=>{}}={}){
if(![p.x,p.y,p.vx,p.vy].every(Number.isFinite)){p.x=.7;p.y=.5;p.vx=.38;p.vy=.13;return -1;}
const connected=players.filter(p=>p.connected!==false),has=slot=>connected.some(p=>p.slot===slot),leftGoal=p.y>.34+R&&p.y<.66-R,topGoal=p.x>.49+R&&p.x<.91-R;
const steps=Math.min(24,Math.max(1,Math.ceil(Math.hypot(p.vx,p.vy)*dt/.009))),slice=dt/steps;
for(let i=0;i<steps;i++){p.x+=p.vx*slice;p.y+=p.vy*slice;
 const lg=p.y>.34+R&&p.y<.66-R,tg=p.x>.49+R&&p.x<.91-R;
 if(p.x<-R&&lg&&has(0))return 0;if(p.x>W+R&&lg&&has(1))return 1;if(p.y<-R&&tg&&has(2))return 2;if(p.y>H+R&&tg&&has(3))return 3;
 if(p.x<R&&(!lg||!has(0))){p.x=R;p.vx=Math.abs(p.vx)*.98;p.contactSlot=-1;}if(p.x>W-R&&(!lg||!has(1))){p.x=W-R;p.vx=-Math.abs(p.vx)*.98;p.contactSlot=-1;}
 if(p.y<R&&(!tg||!has(2))){p.y=R;p.vy=Math.abs(p.vy)*.98;p.contactSlot=-1;}if(p.y>H-R&&(!tg||!has(3))){p.y=H-R;p.vy=-Math.abs(p.vy)*.98;p.contactSlot=-1;}
 for(const paddle of connected)collide(p,paddle,now,onHit);
}
const drag=Math.pow(.998,dt*60);p.vx*=drag;p.vy*=drag;const speed=Math.hypot(p.vx,p.vy);if(speed>maxSpeed){p.vx=p.vx/speed*maxSpeed;p.vy=p.vy/speed*maxSpeed;}else if(speed<minSpeed){if(speed>.0001){p.vx=p.vx/speed*minSpeed;p.vy=p.vy/speed*minSpeed;}else{p.vx=minSpeed;p.vy=.01;}}
return -1;
}
function aiTarget(p,paddle,difficulty='normal'){const reaction={easy:.55,normal:.82,hard:1.08}[difficulty]||.82;let y=p.y;if(p.vx>0){const time=clamp((1.13-p.x)/p.vx,0,1.6);y=p.y+p.vy*time;const lo=.075,hi=.925,span=hi-lo;let a=((y-lo)%(2*span)+2*span)%(2*span);y=lo+(a>span?2*span-a:a);}return{x:p.vx>0?1.11:1.22,y:clamp(y,.1,.9),speed:reaction};}
return{W,H,R,bounds,move,collide,advance,aiTarget};
});
