"use strict";
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)"), id = x=>document.getElementById(x);
  const slides=[
    ["PORTFOLIO / 2027","Meet Himesh.","Software development student & builder."],
    ["01 / FULL STACK","Follow the request.","From a React interface to the API and back."],
    ["02 / QUOR","Two requests. One balance.","A simulated payment flow with a tested overspend guard."],
    ["03 / APPLIED ML","Make evaluation count.","Seven survival model families compared by the capstone team."],
    ["04 / SIDE PROJECTS","Search. Play. Build.","Campus Notice Search, RetailLens and Neon Orbit."],
    ["THE PROJECTS","See what’s inside.","Pick a project or take the playable tour."]
  ];
  let ticks=0, running=!reduced.matches, prev=-1;
  const title=id("intro-line"), stage=id("intro-stage"), pause=id("intro-pause"), meter=id("intro-progress");
  function intro(){
    const i=Math.min(5,Math.floor(ticks/5)), slide=slides[i];
    if(i!==prev){prev=i;id("intro-kicker").textContent=slide[0];title.textContent=slide[1];id("intro-caption").textContent=slide[2];stage.dataset.scene=String(i);}
    meter.value=ticks;id("intro-time").textContent="0:"+String(ticks).padStart(2,"0")+" / 0:30";
    pause.textContent=running?"Pause":"Play";
  }
  if(stage){
    intro();
    setInterval(()=>{if(running){ticks=Math.min(30,ticks+1);if(ticks===30)running=false;intro();}},1000);
    pause.addEventListener("click",()=>{if(ticks===30)ticks=0;running=!running;intro();});
    id("intro-replay").addEventListener("click",()=>{ticks=0;running=!reduced.matches;intro();});
  }
  const caseDialog=id("project-case");
  document.querySelectorAll(".work-group").forEach(group=>{
    const nav=[...group.querySelectorAll("aside a")], cards=[...group.querySelectorAll(".project")];
    function select(i) {
      nav.forEach((a,k)=>a.setAttribute("aria-current",k===i?"true":"false"));
      cards.forEach((a,k)=>a.hidden=k!==i);
    }
    group.classList.add("is-gallery");select(Math.max(0,cards.findIndex(c=>"#"+c.id===location.hash)));
    window.addEventListener("hashchange",()=>{const i=cards.findIndex(c=>"#"+c.id===location.hash);if(i>=0)select(i);});
    nav.forEach((a,i)=>a.addEventListener("click",e=>{e.preventDefault();select(i);}));
    const foot=document.createElement("p");foot.className="group-counter";foot.textContent=cards.length+" "+(cards.length===1?"project":"projects");group.querySelector("aside").append(foot);
    for(const card of cards){
      const h=card.querySelector("h3"), cover=card.querySelector(".cover"), title=h.textContent, note=card.querySelector("details p");
      const open=()=>{id("case-title").textContent=title;const dest=id("case-body");dest.replaceChildren();const desc=document.createElement("p");desc.textContent=card.querySelector(".card-body>p:not(.tag)").textContent;dest.append(desc);if(note){const n=document.createElement("p");n.textContent=note.textContent;dest.append(n);}for(const link of card.querySelectorAll(".links a"))dest.append(link.cloneNode(true));caseDialog.showModal();};
      const label=document.createElement("button");label.type="button";label.className="project-name";label.textContent=title;label.addEventListener("click",open);h.replaceChildren(label);
      const play=document.createElement("button");play.type="button";play.className="cover-action";const action=card.querySelector("[data-demo]");play.textContent=action?"Play interactive demo":"View project notes";play.setAttribute("aria-label",play.textContent+": "+title);
      cover.removeAttribute("aria-hidden");[...cover.children].forEach(n=>n.setAttribute("aria-hidden","true"));cover.append(play);play.addEventListener("click",()=>action?action.click():open());
    }
  });
})();
