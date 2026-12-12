(() => {
  "use strict";
  const image = document.getElementById("mini");
  if (!image || !window.matchMedia) return;
  const button = image.closest("button"), art = document.getElementById("avatar-art");
  if (!button || !art) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const W = 864, H = 1152;
  // Coordinates are measured on the original portrait. Only this patch moves.
  const X = 268, Y = 18, PW = 331, PH = 315, N = PW * PH;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const falloff = (x, y, cx, cy, rx, ry) => {
    const d = ((x-cx)/rx)**2 + ((y-cy)/ry)**2;
    return d < 1 ? (1-d)**2 : 0;
  };
  const frame = document.createElement("canvas");
  frame.width = PW;
  frame.height = PH;
  frame.className = "avatar-face-motion";
  frame.setAttribute("aria-hidden", "true");
  for (const [name,n] of Object.entries({left:X/W,top:Y/H,width:PW/W,height:PH/H})) {
    frame.style[name] = (n*100) + "%";
  }

  let ctx, source, output, weights, raf = 0, lastTime = 0, focused = false;
  let pointer = null;
  const target = [0,0,0];
  const pose = [0,0,0];
  function prepare() {
    if (source) return true;
    if (!image.complete || image.naturalWidth !== W || image.naturalHeight !== H) return false;
    try {
      ctx = frame.getContext("2d");
      if (!ctx) return false;
      ctx.drawImage(image,-X,-Y);
      source = ctx.getImageData(0,0,PW,PH).data;
      output = ctx.createImageData(PW,PH);
      weights = new Float32Array(N*5);
      for (let i=0;i<N;i++) {
        const x = X + i%PW, y = Y + (i/PW|0), k = i*5;
        const edge = clamp(Math.min((x-X)/20,(X+PW-1-x)/20,(y-Y)/16,(Y+PH-1-y)/22),0,1);
        weights[k] = edge*edge*(3-2*edge) * (1 - clamp((y-232)/106,0,1)**2);
        weights[k+1] = falloff(x,y,395,192,16,15) + falloff(x,y,453,198,18,16);
        weights[k+2] = falloff(x,y,389,162,32,16) + falloff(x,y,454,169,37,17);
        weights[k+3] = falloff(x,y,390,237,25,19);
        weights[k+4] = falloff(x,y,447,236,26,22);
      }
      frame.hidden = true;
      art.append(frame);
      return true;
    } catch (_) {
      return false; // The original portrait is always the fallback.
    }
  }
  function render(gx,gy,smile) {
    const out = output.data, roll = gx * .029;
    for (let y=0,i=0;y<PH;y++) {
      const dy = Y+y-188;
      for (let x=0;x<PW;x++,i++) {
        const k=i*5, h=weights[k], eye=weights[k+1],
          brow=weights[k+2], left=weights[k+3], right=weights[k+4], a=i*4;
        const sx=clamp(x-h*(gx*8-roll*dy)-eye*gx*6.2+smile*(left-right)*3,0,PW-1.001);
        const sy=clamp(y-h*(gy*6+roll*(X+x-430))-eye*gy*4.5+brow*(smile*3.6-gy*1.5)+smile*(left+right)*5.2,0,PH-1.001);
        const ix=sx|0, iy=sy|0, b=(iy*PW+ix)*4, c=b+PW*4, u=sx-ix, v=sy-iy;
        for(let j=0;j<3;j++) {
          const top=source[b+j]+u*(source[b+4+j]-source[b+j]);
          const bottom=source[c+j]+u*(source[c+4+j]-source[c+j]);
          out[a+j]=top+v*(bottom-top);
        }
        out[a+3]=255;
      }
    }
    ctx.putImageData(output,0,0);
  }
  function tick(now) {
    raf=0;
    if (reduce.matches || !prepare()) return;
    const mix = 1-Math.exp(-Math.min(lastTime?now-lastTime:16,64)/69);
    lastTime=now;
    let moving=false;
    for(let i=0;i<3;i++) {
      const d=target[i]-pose[i];
      if(Math.abs(d)>.005) {pose[i]+=d*mix; moving=true;}
      else pose[i]=target[i];
    }
    if (pose.every(v=>v===0)) {
      frame.hidden=true;
    } else {
      render(...pose);
      frame.hidden=false;
    }
    if(moving) raf=requestAnimationFrame(tick);
    else lastTime=0;
  }
  function schedule() {
    if(!raf&&!reduce.matches) raf=requestAnimationFrame(tick);
  }
  function aim() {
    if(reduce.matches || (pointer && document.querySelector("dialog[open]"))) return;
    const rect=image.getBoundingClientRect();
    if(rect.height>0 && rect.bottom>0 && rect.top<innerHeight && pointer) {
      const cx=rect.left+rect.width*.49, cy=rect.top+rect.height*.17;
      target[0]=Math.tanh((pointer.x-cx)/Math.max(96,rect.width*.56));
      target[1]=Math.tanh((pointer.y-cy)/Math.max(85,rect.height*.27));
      const over=pointer.x>=rect.left && pointer.x<=rect.right &&
        pointer.y>=rect.top && pointer.y<=rect.bottom;
      target[2]=over ? 1 : focused ? .72 : .14*Math.abs(target[0]);
    } else {
      target[0]=target[1]=0;
      target[2]=focused ? .72 : 0;
    }
    schedule();
  }
  addEventListener("pointermove", e=>{
    if(e.pointerType==="touch") return;
    pointer={x:e.clientX,y:e.clientY};
    aim();
  },{passive:true});
  document.documentElement.addEventListener("pointerleave",()=>{pointer=null;aim();});
  addEventListener("blur",()=>{pointer=null;focused=false;aim();});
  addEventListener("scroll",aim,{passive:true});
  button.addEventListener("focus",()=>{focused=button.matches(":focus-visible");aim();});
  button.addEventListener("blur",()=>{focused=false;aim();});
  image.addEventListener("load",()=>{if(pointer) aim();});
  reduce.addEventListener("change",()=>{
    if(reduce.matches) {
      if(raf) cancelAnimationFrame(raf);
      raf=0;lastTime=0;pose.fill(0);target.fill(0);frame.hidden=true;
    } else aim();
  });
})();
