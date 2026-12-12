"use strict";
(() => {
 const $=x=>document.getElementById(x);
 const canvas=$("walk-scene"), panel=$("world-view"), tour=$("tour"), stage=$("map");
 if(!canvas||!tour||typeof MutationObserver!=="function")return;
 const ctx=canvas.getContext("2d"); if(!ctx)return;
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const pads=[
  {x:2,z:1.8,name:"QUOR",id:"quor",light:"#f9e49b",color:"#c59444",edge:"#80612f"},
  {x:-2,z:3.9,name:"Campus Notice Search",id:"campus",light:"#a7dbed",color:"#538fa9",edge:"#365c75"},
  {x:1.1,z:6.8,name:"MyBudgetAI",id:"budget",light:"#f0b9ca",color:"#bc6e91",edge:"#76435a"}
 ];
 const spots=new Set(), keys=new Set();
 const directions={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
 const delta={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
 let x=0,z=0,tx=0,tz=0,walk=0,face=1,last=0,loop=0,wasOpen=false,near=-1;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const origin=[450,171], xx=65, zz=.48, lift=85;
 function project(x,y,z){return [origin[0]+(x-z)*xx,origin[1]+(x+z)*xx*zz-y*lift];}
 function polygon(pts,color){ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
 function ground(x,z,w,d,c,y=0){polygon([project(x,y,z),project(x+w,y,z),project(x+w,y,z+d),project(x,y,z+d)],c);}
 function box(x,y,z,w,h,d,colors){
  const p=(a,b,c)=>project(x+a,y+b,z+c);
  polygon([p(0,0,d),p(w,0,d),p(w,h,d),p(0,h,d)],colors[1]);
  polygon([p(w,0,d),p(w,0,0),p(w,h,0),p(w,h,d)],colors[2]);
  polygon([p(0,h,0),p(w,h,0),p(w,h,d),p(0,h,d)],colors[0]);
 }
 function label(x,z,s,color){const point=project(x,.15,z);ctx.save();ctx.translate(...point);ctx.font="650 15px system-ui";const w=ctx.measureText(s).width+18;ctx.fillStyle="rgba(14,31,47,.9)";ctx.beginPath();ctx.roundRect(-w/2,-14,w,24,6);ctx.fill();ctx.fillStyle=color;ctx.textAlign="center";ctx.fillText(s,0,3);ctx.restore();}
 function tree(x,z,r){box(x,.05,z,.15,.64,.15,["#aa805d","#734e40","#51372c"]);box(x-r*.36,.55,z-r*.38,r, .42,r,["#b2cc9b","#789a78","#507468"]);box(x+.05,.84,z+.05,r*.62,.25,r*.55,["#c9d8a0","#8caa78","#698a69"]);}
 function avatar(){
   const d=reduced?0:Math.sin(walk)*.075, ax=x-.22, az=z-.18;
   const foot=["#55698a","#263343","#19283e"], shirt=["#6883a1","#416282","#294663"], skin=["#f2c59c","#d49976","#ba795b"];
   const shadow=project(x,0,z);ctx.fillStyle="#20344955";ctx.beginPath();ctx.ellipse(shadow[0],shadow[1],21,9,0,0,Math.PI*2);ctx.fill();
   box(ax,.04+Math.max(0,d),az,.18,.29,.30,foot);box(ax+.24,.04+Math.max(0,-d),az,.18,.29,.30,foot);
   box(ax,.31,az,.42,.46,.29,shirt);
   box(ax-.11,.34,az+.02,.11,.38,.17,skin);box(ax+.43,.34,az,.11,.38,.17,skin);
   box(ax+.03,.72,az-.04,.37,.38,.33,skin);
   box(ax+.005,1.04,az-.055,.42,.11,.35,["#405063","#232d3f","#1b2231"]);
   const p=project(ax+.11,.90,az+.29); ctx.fillStyle="#283040";ctx.fillRect(p[0],p[1],4,5);const q=project(ax+.28,.9,az+.29);ctx.fillRect(q[0],q[1],4,5);
   const scarf=project(ax+.2,.64,az+.30);ctx.fillStyle="#efd077";ctx.fillRect(scarf[0],scarf[1],9,13);
 }
 function draw(){
  ctx.setTransform(1,0,0,1,0,0);const g=ctx.createLinearGradient(0,0,0,520);g.addColorStop(0,"#c3d8e1");g.addColorStop(1,"#f0e8dc");ctx.fillStyle=g;ctx.fillRect(0,0,900,520);
  ctx.save(); ctx.translate(124, -7); const zoom=.91;ctx.scale(zoom,zoom);
  ground(-3.6,-.8,7.2,8.5,"#e8e1ca",-.13);
  for(let ix=-3;ix<=3;ix++) for(let iz=0;iz<=7;iz++) ground(ix-.49,iz-.49,.97,.97,(ix+iz)%2?"#d8dfbf":"#d2dabb");
  for(const p of pads) box(p.x-.52,0,p.z-.52,1.04,.13,1.04,[spots.has(p.id)?"#9ec49d":p.light,p.color,p.edge]);
  const decor=[[-3.2,1.1,.7],[3.12,.9,.75],[-3.27,5.7,.85],[3.19,3.65,.65],[3.15,6.9,.72]];
  const objects=decor.map(q=>({depth:q[0]+q[1],f:()=>tree(...q)}));objects.push({depth:x+z,f:avatar});objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.f());
  for(const p of pads) label(p.x,p.z-.54,spots.has(p.id)?"✓ "+p.name:p.name,p.light);
  ctx.restore();
 }
 function status(){
  const next=pads.findIndex(p=>Math.hypot(x-p.x,z-p.z)<.53);
  if(next>=0)spots.add(pads[next].id);
  if(near!==next){near=next;const a=$("station-link");a.hidden=next<0;if(next>=0){const p=pads[next];a.href="#"+p.id;a.textContent="Open "+p.name;}}
  const text=(next<0?"":"On the "+pads[next].name+" pad. ")+(spots.size===3?"All three districts visited. Tour complete!":spots.size+" of 3 districts visited.");
  if($("tour-status").textContent!==text)$("tour-status").textContent=text;
 }
 function movement(dir){const [dx,dz]=delta[dir];tx=clamp(tx+dx*.44,-3.1,3.1);tz=clamp(tz+dz*.44,-.28,7.2);}
 function frame(t){if(!tour.open)return;const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t;for(const k of keys){const [dx,dz]=delta[k];tx=clamp(tx+dx*2.45*dt,-3.1,3.1);tz=clamp(tz+dz*2.45*dt,-.28,7.2);}
  const move=Math.hypot(tx-x,tz-z);if(move>.015){const k=Math.min(1,dt*3.8/move);x+=(tx-x)*k;z+=(tz-z)*k;walk+=dt*12;}else{x=tx;z=tz;walk=0;}
  status();draw();loop=requestAnimationFrame(frame);
 }
 function start(){stage.hidden=true;panel.hidden=false;near=-2;last=performance.now();cancelAnimationFrame(loop);loop=requestAnimationFrame(frame);}
 function reset(){keys.clear();spots.clear();x=z=tx=tz=walk=0;near=-2;}
 function map(){const m=$("world-map");m.hidden=!m.hidden;$("world-map-toggle").setAttribute("aria-expanded",String(!m.hidden));}
 new MutationObserver(()=>{if(tour.open&&!wasOpen){wasOpen=true;start();}else if(!tour.open&&wasOpen){wasOpen=false;keys.clear();cancelAnimationFrame(loop);}}).observe(tour,{attributes:true,attributeFilter:["open"]});
 tour.addEventListener("keydown",e=>{if(panel.hidden)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(directions[k]){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)movement(directions[k]);keys.add(directions[k]);}else if(k==="m"){e.preventDefault();map();}},true);
 window.addEventListener("keyup",e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(directions[k])keys.delete(directions[k]);});
 window.addEventListener("blur",()=>keys.clear());
 panel.querySelectorAll("[data-dir]").forEach(b=>b.addEventListener("click",()=>movement(b.dataset.dir)));
 $("world-map-toggle").addEventListener("click",map);
 $("reset-tour").addEventListener("click",()=>{reset();status();draw();});
 canvas.addEventListener("pointerdown",e=>{
  const b=canvas.getBoundingClientRect(), px=((e.clientX-b.left)*900/b.width-124)/.91-origin[0], py=((e.clientY-b.top)*520/b.height+7)/.91-origin[1];
  tx=clamp((px/xx+py/(xx*zz))/2,-3.1,3.1);tz=clamp((py/(xx*zz)-px/xx)/2,-.28,7.2);
 });
})();
