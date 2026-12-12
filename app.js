"use strict";
const get = (id) => document.getElementById(id);
const tour = get("tour"), demo = get("demo"), map = get("map"), status = get("tour-status"), stationLink = get("station-link");
if (typeof tour.showModal === "function") {
  document.documentElement.classList.add("js");
  const stations = {4:["QUOR","quor"],10:["Campus Notice Search","campus"],19:["MyBudgetAI","budget"]};
  const barriers = new Set([6,7,13]);
  let rover = 0, visited = new Set();
  const rupees = (value) => "₹" + value.toLocaleString("en-IN");
  function neighbor(i) {return Math.abs(i % 5 - rover % 5) + Math.abs(Math.floor(i / 5) - Math.floor(rover / 5)) === 1;}
  function renderMap() {
    const tiles = document.createDocumentFragment();
    for (let i=0;i<20;i++) {
      const tile=document.createElement("button"), station=stations[i];
      tile.type="button";
      tile.className="tile"+(station?" station":"")+(visited.has(i)?" visited":"")+(barriers.has(i)?" obstacle":"");
      const label="row "+(Math.floor(i/5)+1)+", column "+(i%5+1);
      tile.setAttribute("aria-label",(i===rover?"Mini Himesh, ":station?station[0]+(visited.has(i)?", visited, ":", "):barriers.has(i)?"Rock, ":"Move to ")+label);
      tile.dataset.tile=String(i);
      if (barriers.has(i)) tile.disabled=true;
      if (i===rover) {const art=document.createElement("img");art.src="./avatar.svg";art.alt="";tile.append(art);}
      else if(station) tile.textContent=visited.has(i)?"✓":({4:"Q",10:"S",19:"B"}[i]);
      tiles.append(tile);
    }
    map.replaceChildren(tiles);
    const station=stations[rover];
    if(station) {
      stationLink.href="#"+station[1];stationLink.textContent="See "+station[0];stationLink.hidden=false;
    } else stationLink.hidden=true;
    status.textContent=(station?"Station reached: "+station[0]+". ":"")+(visited.size===3?"All three stations visited. Tour complete!":visited.size+" of 3 stations visited.");
  }
  function move(i, fromTile) {
    if(i<0||i>19||barriers.has(i)||!neighbor(i)) return;
    rover=i;if(stations[i])visited.add(i);renderMap();
    if(fromTile) map.querySelector('[data-tile="'+i+'"]').focus();
  }
  map.addEventListener("click",e=>{const t=e.target.closest("[data-tile]");if(t)move(Number(t.dataset.tile),true);});
  tour.addEventListener("keydown",e=>{
    const offsets={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5};
    if(Object.hasOwn(offsets,e.key)) {e.preventDefault();move(rover+offsets[e.key],map.contains(document.activeElement));}
  });
  document.querySelectorAll("[data-launch]").forEach(b=>b.addEventListener("click",()=>{ renderMap(); tour.showModal(); }));
  get("reset-tour").addEventListener("click",()=>{rover=0;visited.clear();renderMap();});
  stationLink.addEventListener("click",()=>tour.close());
  const body=get("demo-body");
  document.querySelectorAll("[data-demo]").forEach(b=>b.addEventListener("click",()=>{
    if(b.dataset.demo==="quor"){
      get("demo-title").textContent="Two requests. One balance.";
      body.innerHTML='<p>Try two ₹500 withdrawals against an ₹800 demo balance. This is a browser illustration; no money moves.</p><button id="run-payout" class="button primary">Run both requests</button><div id="demo-result" class="demo-result" role="status">Starting balance: ₹800.</div>';
      get("run-payout").addEventListener("click",()=>{let balance=800; const result=[500,500].map(amount=>{if(balance<amount)return "Declined";balance-=amount;return "Accepted";});get("demo-result").textContent="Request A: "+result[0]+". Request B: "+result[1]+". Remaining balance: "+rupees(balance)+".";});
    } else {
      get("demo-title").textContent="What can I spend today?";
      body.innerHTML='<p>Example: ₹14,000 available, ₹6,000 reserved for unpaid bills, and 10 days left this month.</p><div class="form-line"><label for="purchase">Simulate a purchase</label><output class="demo-value" id="price" for="purchase">₹0</output></div><input class="demo-range" id="purchase" type="range" min="0" max="8000" step="100" value="0"><div id="demo-result" class="demo-result" role="status"></div>';
      const slider=get("purchase"), show=()=>{const price=Number(slider.value);get("price").textContent=rupees(price);get("demo-result").textContent="Estimated daily allowance: "+rupees(Math.max(0,Math.floor((14000-6000-price)/10)))+" after bills and this purchase."};
      slider.addEventListener("input",show);show();
    }
    demo.showModal();
  }));
}

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const twirl = document.getElementById("twirl");
twirl?.addEventListener("click", () => {
  const mini = document.getElementById("mini");
  mini.getAnimations().forEach(a=>a.cancel());
  mini.animate(reduced.matches ? [{opacity:.7},{opacity:1}] : [{transform:"rotateY(0deg)"},{transform:"rotateY(180deg)"},{transform:"rotateY(360deg)"}], {duration:reduced.matches?150:770,easing:"ease-in-out"});
});
const chapters = [...document.querySelectorAll("[data-chapter]")];
const panels = [...document.querySelectorAll(".career article")];
function chooseChapter(selected) {
  chapters.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.chapter===selected)));
  panels.forEach((p,i)=>{p.hidden=selected!=="all"&&i!==Number(selected);});
}
if(chapters.length) {
  chooseChapter("0");
  chapters.forEach(b=>b.addEventListener("click",()=>chooseChapter(b.dataset.chapter)));
}
const intro=document.getElementById("intro-line"), pause=document.getElementById("intro-pause");
const introText=["Full-stack products","Applied machine learning","Systems & games"];
let step=0, timer=null;
function stopIntro(){clearInterval(timer);timer=null;pause.textContent="Play";}
function playIntro(){if(timer)return;pause.textContent="Pause";timer=setInterval(()=>{step=(step+1)%introText.length;intro.textContent=introText[step];},2500);}
if(intro&&pause) {
  if(reduced.matches)stopIntro();else playIntro();
  pause.addEventListener("click",()=>timer?stopIntro():playIntro());
  document.getElementById("intro-replay").addEventListener("click",()=>{step=0;intro.textContent=introText[0];if(!reduced.matches){stopIntro();playIntro();}});
}
