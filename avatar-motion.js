(() => {
  "use strict";
  const image = document.getElementById("mini");
  if (!image || !window.matchMedia) return;
  const button = image.closest("button"), art = document.getElementById("avatar-art");
  if (!button || !art) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const W = 864, H = 1152;
  // Coordinates are measured on the original portrait. Only the mouth moves for the hover smile; gaze stays fixed.
  const X = 358, Y = 208, PW = 120, PH = 58, N = PW * PH;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const falloff = (x, y, cx, cy, rx, ry) => {
    const d = ((x-cx)/rx)**2 + ((y-cy)/ry)**2;
    return d < 1 ? (1-d)**2 : 0;
  };
  const frame = document.createElement("canvas");
  frame.width = W;
  frame.height = H;
  frame.className = "avatar-figure-canvas";
  frame.setAttribute("aria-hidden", "true");

  let ctx, source, originalPatch, output, weights, raf = 0, lastTime = 0, focused = false, warped = false;
  const orbitField = button.parentElement;
  let pointer = null;
  const target = [0,0,0];
  const pose = [0,0,0];
  // Remove only the backdrop connected to the photo perimeter.
  // Foreground whites (the T-shirt, highlights and eye whites) are preserved.
  function compositePortrait() {
    const snapshot = ctx.getImageData(0,0,W,H), data = snapshot.data, count = W*H;
    const visited = new Uint8Array(count), queue = new Int32Array(count);
    let read=0, write=0;
    function visit(i) {
      if (visited[i]) return;
      const k=i*4, r=data[k], g=data[k+1], b=data[k+2], lo=Math.min(r,g,b);
      if (lo < ((i/W|0)>1055 ? 193 : 239) || Math.max(r,g,b)-lo>19) return;
      visited[i]=1; queue[write++]=i;
    }
    for(let x=0;x<W;x++){visit(x);visit((H-1)*W+x);}
    for(let y=1;y<H-1;y++){visit(y*W);visit(y*W+W-1);}
    while(read<write) {
      const i=queue[read++], x=i%W;
      if(x>0) visit(i-1);
      if(x<W-1) visit(i+1);
      if(i>=W) visit(i-W);
      if(i<count-W) visit(i+W);
    }
    function matte(k,a) {
      for(let c=0;c<3;c++) data[k+c]=a ? clamp((data[k+c]-255*(1-a))/a,0,255) : 0;
      data[k+3]=Math.round(a*255);
    }
    for(let i=0;i<count;i++){
      const k=i*4;
      if(visited[i]) {
        const l=(data[k]+data[k+1]+data[k+2])/3;
        matte(k, (i/W|0)>1055 ? clamp((247-l)/150,0,.38) : 0);
      } else if (visited[i-1] || visited[i+1] || visited[i-W] || visited[i+W]) {
        const l=Math.min(data[k],data[k+1],data[k+2]);
        if(l>207 && Math.max(data[k],data[k+1],data[k+2])-l<20) matte(k,clamp((247-l)/47,.11,1));
      }
    }
    ctx.putImageData(snapshot,0,0);
  }
  function prepare() {
    if (source) return true;
    if (!image.complete || image.naturalWidth !== W || image.naturalHeight !== H) return false;
    try {
      ctx = frame.getContext("2d");
      if (!ctx) return false;
      ctx.drawImage(image,0,0);
      compositePortrait();
      originalPatch = ctx.getImageData(X,Y,PW,PH);
      source = originalPatch.data;
      output = ctx.createImageData(PW,PH);
      weights = new Float32Array(N*2);
      for (let i=0;i<N;i++) {
        const x=X+i%PW,y=Y+(i/PW|0);
        weights[i*2]=falloff(x,y,390,237,25,19);
        weights[i*2+1]=falloff(x,y,447,236,26,22);
      }
      art.append(frame);
      art.classList.add("avatar-composited");
      return true;
    } catch (_) {
      return false; // The original portrait is always the fallback.
    }
  }
  function render(smile) {
    const out = output.data;
    for (let y=0,i=0;y<PH;y++) {
      for (let x=0;x<PW;x++,i++) {
        const left=weights[i*2], right=weights[i*2+1], a=i*4;
        const sx=clamp(x+smile*(left-right)*3,0,PW-1.001);
        const sy=clamp(y+smile*(left+right)*5.2,0,PH-1.001);
        const ix=sx|0, iy=sy|0, b=(iy*PW+ix)*4, c=b+PW*4, u=sx-ix, v=sy-iy;
        for(let j=0;j<3;j++) {
          const top=source[b+j]+u*(source[b+4+j]-source[b+j]);
          const bottom=source[c+j]+u*(source[c+4+j]-source[c+j]);
          out[a+j]=top+v*(bottom-top);
        }
        const aTop=source[b+3]+u*(source[b+7]-source[b+3]);
        const aBottom=source[c+3]+u*(source[c+7]-source[c+3]);
        out[a+3]=aTop+v*(aBottom-aTop);
      }
    }
    ctx.putImageData(output,X,Y);
    warped=true;
  }
  function tick(now) {
    raf=0;
    if (reduce.matches || !prepare()) return;
    const mix = 1-Math.exp(-Math.min(lastTime?now-lastTime:16,64)/104);
    lastTime=now;
    let moving=false;
    for(let i=0;i<3;i++) {
      const d=target[i]-pose[i];
      if(Math.abs(d)>.005) {pose[i]+=d*mix; moving=true;}
      else pose[i]=target[i];
    }
    const [x,y,smile]=pose;
    art.style.setProperty("--look-x", (x*6).toFixed(2)+"px");
    art.style.setProperty("--look-y", (y*4).toFixed(2)+"px");
    art.style.setProperty("--turn-y", (x*12).toFixed(2)+"deg");
    art.style.setProperty("--turn-x", (-y*7).toFixed(2)+"deg");
    art.style.setProperty("--lean", (x*3.1).toFixed(2)+"deg");
    orbitField.style.setProperty("--orbit-x", (x*13).toFixed(2)+"px");
    orbitField.style.setProperty("--orbit-y", (y*9).toFixed(2)+"px");
    if (smile===0) {
      if(warped) ctx.putImageData(originalPatch,X,Y);
      warped=false;
    } else render(smile);
    if(moving) raf=requestAnimationFrame(tick);
    else lastTime=0;
  }
  function schedule() {
    if(!raf&&!reduce.matches) raf=requestAnimationFrame(tick);
  }
  function aim() {
    if(reduce.matches || (pointer && document.querySelector("dialog[open]"))) return;
    const rect=button.getBoundingClientRect();
    if(rect.height>0 && rect.bottom>0 && rect.top<innerHeight && pointer) {
      const cx=rect.left+rect.width*.49, cy=rect.top+rect.height*.17;
      target[0]=Math.tanh((pointer.x-cx)/Math.max(96,rect.width*.56));
      target[1]=Math.tanh((pointer.y-cy)/Math.max(85,rect.height*.27));
      const over=pointer.x>=rect.left && pointer.x<=rect.right &&
        pointer.y>=rect.top && pointer.y<=rect.bottom;
      target[2]=over ? 1 : focused ? .72 : 0;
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
  function start(){prepare();if(pointer) aim();}
  image.addEventListener("load",start,{once:true});
  if(image.complete) start();
  reduce.addEventListener("change",()=>{
    if(reduce.matches) {
      if(raf) cancelAnimationFrame(raf);
      raf=0;lastTime=0;pose.fill(0);target.fill(0);
      if(warped) ctx.putImageData(originalPatch,X,Y);
      warped=false;
      for(const field of ["--look-x","--look-y","--turn-y","--turn-x","--lean"]) art.style.removeProperty(field);
      for(const field of ["--orbit-x","--orbit-y"]) orbitField.style.removeProperty(field);
    } else aim();
  });
  // Side and rear views are separate transparent sprites. The original canvas
  // supplies both front bookends, so the idle illustration never changes.
  const twirl = document.getElementById("twirl");
  if (!twirl) return;
  const atlas = new Image();
  atlas.src = "./mini-himesh-turn.webp";
  const atlasReady = atlas.decode().then(()=>atlas.naturalWidth===1728 && atlas.naturalHeight===1152,()=>false);
  let turning=false;
  const turn = document.createElement("canvas");
  turn.width=W;turn.height=H;
  turn.className="avatar-turn-canvas";
  turn.setAttribute("aria-hidden","true");
  turn.hidden=true;
  art.append(turn);
  const spinCtx=turn.getContext("2d");
  const TEMP=new Array(2).fill(null).map(()=>{
    const c=document.createElement("canvas"); c.width=W;c.height=H;return c;
  });
  const tau=2*Math.PI;
  function putView(g,view,stretch,x,bob) {
    const width=W*stretch, at=(W-width)/2+x;
    if(view===0) {
      g.drawImage(frame,at,bob,width,H);
    } else {
      const i=view-1;
      g.drawImage(atlas,(i%4)*432,(i/4|0)*576,432,576,at,bob,width,H);
    }
  }
  function drawTurn(t) {
    const p=t*t*(3-2*t), slot=Math.min(7,Math.floor(p*8)), f=p*8-slot;
    const next=(slot+1)%8, style=tau*p;
    // Keep the eight silhouettes solid. Blend only near each handoff and
    // gently change their width between views to suggest the intervening turn.
    const blend=clamp((f-.43)/.14,0,1), s=blend*blend*(3-2*blend);
    const dx=Math.sin(style)*10, bob=-Math.sin(Math.PI*t)*9;
    spinCtx.clearRect(0,0,W,H);
    if(s===0 || s===1) {
      putView(spinCtx,s===0?slot:next,1-(s===0?f:1-f)*.14,dx,bob);
    } else {
      // Premultiplied additive compositing keeps translucent overlap from
      // darkening or stacking like two painted cards.
      for(let i=0;i<2;i++) {
        const g=TEMP[i].getContext("2d");
        g.clearRect(0,0,W,H);
        putView(g,i===0?slot:next,1-(i===0?f:1-f)*.14,dx,bob);
      }
      spinCtx.save();
      spinCtx.globalCompositeOperation="lighter";
      spinCtx.globalAlpha=1-s;spinCtx.drawImage(TEMP[0],0,0);
      spinCtx.globalAlpha=s;spinCtx.drawImage(TEMP[1],0,0);
      spinCtx.restore();
    }
    const current=String(s<.5?slot:next);
    if(art.dataset.turnView!==current) art.dataset.turnView=current;
  }
  twirl.addEventListener("click",async()=>{
    if(turning) return;
    if(reduce.matches){
      art.animate([{opacity:.85},{opacity:1}],{duration:160});
      return;
    }
    turning=true;
    twirl.setAttribute("aria-busy","true");
    const ready=await atlasReady;
    if(!ready || !spinCtx || !prepare() || reduce.matches){
      if(!reduce.matches) {
        art.animate([{rotate:"0deg"},{rotate:"-7deg"},{rotate:"7deg"},{rotate:"0deg"}],{duration:800,easing:"ease-in-out"});
      }
      turning=false;
      twirl.removeAttribute("aria-busy");
      return;
    }
    turn.hidden=false;
    drawTurn(0);
    art.classList.add("is-twirling");
    let started;
    function play(now) {
      if(started===undefined) started=now;
      const t=Math.min(1,(now-started)/1220);
      if(t<1 && !reduce.matches){
        drawTurn(t);
        requestAnimationFrame(play);
        return;
      }
      turn.hidden=true;
      art.classList.remove("is-twirling");
      delete art.dataset.turnView;
      twirl.removeAttribute("aria-busy");
      turning=false;
    }
    requestAnimationFrame(play);
  });
})();
