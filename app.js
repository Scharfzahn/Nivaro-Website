(function(){
"use strict";
var calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
var $=function(id){return document.getElementById(id)};
var RANKS=["owner","co-owner","admin","mod","dev","builder","media","vipplus","vip","spieler"];
var BOARDS=[["spielzeit","Spielzeit"],["coins","Coins"],["geld","SMP-Geld"],["duels","Duels"],["bedwars","Bedwars"]];
var current="spielzeit",info=null,failed=false,token=null,poll=null,ends=0;
try{token=localStorage.getItem("nivaro-token")}catch(e){}
function keep(t){token=t;try{t?localStorage.setItem("nivaro-token",t):localStorage.removeItem("nivaro-token")}catch(e){}}
// Vorschau auf GitHub Pages: dort läuft kein PHP, deshalb Beispieldaten. Auf nivaromc.de ist das aus.
var demo=/\.github\.io$/.test(location.hostname),demoAsked=0;
function demoApi(path){
  var a=path.split("a=")[1],list=function(v){return v.map(function(n,i){return{name:"Beispiel"+(i+1),rank:["owner","vip","builder","spieler","spieler"][i],value:n}})};
  if(a==="info")return{online:12,players:148,discord:"",pictures:[],boards:{spielzeit:list([1840,1322,905,410,95]),coins:list([5200,4100,1800,900]),geld:list([98000,45500,12000]),duels:list([42,31,12,5]),bedwars:[]}};
  if(a==="start"){demoAsked=0;return{token:"vorschau",code:"BEISPIEL"}}
  if(a==="me")return++demoAsked<2?{linked:false}:{linked:true,name:"Beispiel1",rank:"owner",spielzeit:1840,coins:5200,geld:98000,duels:42,bedwars:7};
  return{};
}
function api(path,method){if(demo)return Promise.resolve(demoApi(path));return fetch(path,{method:method||"GET",headers:token?{"X-Token":token}:{}}).then(function(r){if(!r.ok)throw r.status;return r.json()})}
function show(v,key){
  if(key==="spielzeit"){return Math.floor(v/60)+"h "+(v%60)+"m"}
  return v.toLocaleString("de-DE");
}
function badge(img,rank){var r=RANKS.indexOf(rank)<0?"spieler":rank;img.src="img/rank_"+r+".png";img.alt=r}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function drawBoard(){
  var box=$("board");box.textContent="";
  var list=info&&info.boards[current]||[];
  if(!list.length){
    box.append(el("p","empty",info?"Noch keine Einträge. Sei die Nummer 1!":failed?"Die Bestenliste ist gerade nicht erreichbar. Wir versuchen es gleich noch mal.":"Bestenliste wird geladen…"));return;
  }
  var top=Math.max(1,list[0].value);
  // Die ersten drei stehen auf dem Treppchen, der Rest als Liste darunter
  var stage=el("div","podium");box.append(stage);
  list.forEach(function(p,i){
    if(i<3){
      var pod=el("div","pod p"+(i+1)),f=el("img","pod-fig"),r=el("img","pod-rank"),block=el("div","block");
      f.src="img/figur"+[2,5,4][i]+".webp";f.alt="";badge(r,p.rank);
      block.append(el("div","pos","#"+(i+1)),el("div","val",show(p.value,current)));
      pod.append(f,r,el("div","player",p.name),block);stage.append(pod);return;
    }
    var row=el("div","row"),mid=el("div","mid"),name=el("div","player"),img=el("img"),bar=el("div","bar"),fill=el("i");
    badge(img,p.rank);name.append(p.name,img);
    fill.style.width=Math.min(100,p.value/top*100)+"%";bar.append(fill);mid.append(name,bar);
    row.append(el("div","pos","#"+(i+1)),mid,el("div","val",show(p.value,current)));box.append(row);
  });
}
function drawLeader(){
  var p=info&&info.boards.spielzeit&&info.boards.spielzeit[0];if(!p)return;
  $("lead-label").textContent="1. Platz Spielzeit";$("lead-name").textContent=p.name;
}
function pick(t,key){
  current=key;
  document.querySelectorAll("#tabs button").forEach(function(x){var on=x===t;x.setAttribute("aria-selected",on);x.tabIndex=on?0:-1});
  drawBoard();animateBoard();
}
// Zeilen fliegen nacheinander rein; nicht bei jedem Aktualisieren, nur beim Wechseln
function animateBoard(){
  var b=$("board");b.classList.remove("play");void b.offsetWidth;b.classList.add("play");
  [].forEach.call(b.children,function(r,i){r.style.setProperty("--i",i)});
  clearTimeout(animateBoard.t);animateBoard.t=setTimeout(function(){b.classList.remove("play")},1900);
}
BOARDS.forEach(function(b){
  var t=el("button","",b[1]);t.type="button";t.setAttribute("role","tab");t.setAttribute("aria-controls","board");
  t.setAttribute("aria-selected",b[0]===current);t.tabIndex=b[0]===current?0:-1;
  t.onclick=function(){pick(t,b[0])};
  t.onkeydown=function(e){
    var d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!d)return;
    e.preventDefault();var all=[].slice.call($("tabs").children),n=all[(all.indexOf(t)+d+all.length)%all.length];n.focus();n.click();
  };
  $("tabs").append(t);
});
// Bilder in der Galerie groß öffnen
var zoom=$("zoom");
function zoomable(f){
  var i=f.querySelector("img"),b=el("button");b.type="button";b.setAttribute("aria-label","Bild vergrößern: "+i.alt);
  i.replaceWith(b);b.append(i);
  b.onclick=function(){var z=zoom.querySelector("img");z.src=i.src;z.alt=i.alt;zoom.querySelector("p").textContent=i.alt;zoom.showModal()};
}
document.querySelectorAll("#gallery figure").forEach(zoomable);
zoom.onclick=function(e){if(e.target===zoom||e.target.tagName==="BUTTON")zoom.close()};
var seen={};
function refresh(){
  api("api.php?a=info").then(function(d){
    info=d;failed=false;
    document.querySelectorAll("[data-online]").forEach(function(e){e.textContent=d.online});
    $("total").textContent=d.players;$("total-line").hidden=!(d.players>0);
    document.querySelectorAll("[data-discord]").forEach(function(a){if(/^https:\/\//.test(d.discord))a.href=d.discord});
    d.pictures.slice().reverse().forEach(function(p){
      if(seen[p])return;seen[p]=1;
      var f=document.createElement("figure"),i=document.createElement("img");
      i.src="bilder/"+encodeURIComponent(p);i.alt="Screenshot aus dem Spiel";f.append(i);zoomable(f);$("gallery").prepend(f);
    });
    drawBoard();drawLeader();
  }).catch(function(){failed=true;if(!info)drawBoard()});
}
function profile(){
  if(!token)return Promise.resolve(false);
  return api("api.php?a=me").then(function(d){
    if(!d.linked)return false;
    $("logged-out").hidden=true;$("logged-in").hidden=false;
    $("name").textContent=d.name||"Deine Werte werden geladen…";
    if(d.name){
      badge($("rank"),d.rank);badge($("plate-rank"),d.rank);$("plate-name").textContent=d.name;
      BOARDS.forEach(function(b){$("s-"+b[0]).textContent=show(d[b[0]],b[0])});
    }
    return true;
  }).catch(function(){return false});
}
$("get-code").onclick=function(){
  $("error").hidden=true;
  api("api.php?a=start","POST").then(function(d){
    keep(d.token);
    $("command").textContent="/msg NivaroBot "+d.code;
    $("code-box").hidden=false;
    $("copy").textContent="Kopieren";
    clearInterval(poll);ends=Date.now()+600000;
    var n=0;
    poll=setInterval(function(){
      var left=Math.ceil((ends-Date.now())/1000);
      if(left<=0){clearInterval(poll);$("code-box").hidden=true;$("error").textContent="Der Code ist abgelaufen. Hol dir einfach einen neuen.";$("error").hidden=false;return}
      $("code-time").textContent="Der Code gilt noch "+(left>60?Math.ceil(left/60)+" Minuten.":left+" Sekunden.");
      if(++n%3===0)profile().then(function(ok){if(ok)clearInterval(poll)});
    },1000);
  }).catch(function(){$("error").textContent="Das hat nicht geklappt. Versuch es in ein paar Minuten noch mal.";$("error").hidden=false});
};
$("copy").onclick=function(){
  var text=$("command").textContent,done=function(){$("copy").textContent="Kopiert!";setTimeout(function(){$("copy").textContent="Kopieren"},2000)};
  // ohne https gibt es die Zwischenablage nicht, dann wird der Text nur markiert
  if(navigator.clipboard){navigator.clipboard.writeText(text).then(done)}
  else{var r=document.createRange();r.selectNodeContents($("command"));getSelection().removeAllRanges();getSelection().addRange(r);if(document.execCommand("copy"))done()}
};
$("logout").onclick=function(){
  api("api.php?a=logout","POST").catch(function(){}).then(function(){keep(null);$("logged-in").hidden=true;$("logged-out").hidden=false;$("code-box").hidden=true;$("plate-name").textContent="Dein Name";badge($("plate-rank"),"spieler")});
};
if(demo){var note=el("p","demo","Design-Vorschau mit Beispieldaten");document.body.append(note)}
refresh();profile();
setInterval(function(){if(document.hidden)return;refresh();if(!$("logged-in").hidden)profile()},10000);

// Aktuellen Abschnitt im Menü markieren
if("IntersectionObserver" in window){
  var spy=new IntersectionObserver(function(es){es.forEach(function(e){
    if(e.isIntersecting)document.querySelectorAll("nav a").forEach(function(a){
      if(a.getAttribute("href")==="#"+e.target.id)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");
    });
  })},{rootMargin:"-45% 0px -50% 0px"});
  document.querySelectorAll("nav a").forEach(function(a){var e=$(a.getAttribute("href").slice(1));if(e)spy.observe(e)});
}
// Schnee: läuft nur, solange der Startbildschirm zu sehen ist
var c=$("snow"),x=c.getContext("2d"),flakes=[],sparks=[],running=false;
function size(){c.width=c.clientWidth;c.height=c.clientHeight}
size();addEventListener("resize",size);
for(var i=0;i<80;i++)flakes.push({x:Math.random(),y:Math.random(),s:3+Math.floor(Math.random()*3)*2,v:.00003+Math.random()*.00005,p:Math.random()*6,a:.35+Math.random()*.6});
var last=0;
function fall(t){
  if(!running)return;
  var dt=Math.min(50,t-last);last=t;
  x.clearRect(0,0,c.width,c.height);x.fillStyle="#fff";
  flakes.forEach(function(f){f.y=(f.y+f.v*dt)%1;x.globalAlpha=f.a;x.fillRect((f.x*c.width+Math.sin(t/1400+f.p)*18)|0,(f.y*c.height)|0,f.s,f.s)});
  sparks=sparks.filter(function(p){return p.life>0});
  sparks.forEach(function(p){p.life-=dt;p.vy+=.0011*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;x.globalAlpha=Math.min(1,p.life/300);x.fillStyle=p.c;x.fillRect(p.x|0,p.y|0,p.s,p.s)});
  requestAnimationFrame(fall);
}
// Schneeball-Explosion an der Stelle eines Elements
function burst(e){
  if(calm)return;
  var a=e.getBoundingClientRect(),o=c.getBoundingClientRect(),cx=a.left-o.left+a.width/2,cy=a.top-o.top+a.height/2;
  for(var i=0;i<46;i++){
    var w=Math.random()*6.283,v=.12+Math.random()*.5;
    sparks.push({x:cx,y:cy,vx:Math.cos(w)*v,vy:Math.sin(w)*v-.25,s:4+Math.floor(Math.random()*4)*3,life:500+Math.random()*600,c:Math.random()<.7?"#fff":"#b0d0f2"});
  }
}
// Klick auf die Figur: springen und zur nächsten wechseln
var fig=$("figure"),figNo=5,sizes={1:[181,350],2:[168,400],3:[178,377],4:[164,405],5:[177,381]};
fig.onclick=function(){
  if(fig.classList.contains("jump"))return;
  fig.classList.add("jump");
  setTimeout(function(){
    figNo=figNo%5+1;var i=fig.querySelector("img");i.width=sizes[figNo][0];i.height=sizes[figNo][1];i.src="img/figur"+figNo+".webp";burst(fig);
  },calm?0:210);
  setTimeout(function(){fig.classList.remove("jump")},calm?0:620);
};
addEventListener("load",function(){for(var i=1;i<5;i++)new Image().src="img/figur"+i+".webp"});
// Beim Scrollen ploppen die Karten auf
if(!calm&&"IntersectionObserver" in window){
  var io=new IntersectionObserver(function(es){
    var n=0;
    es.forEach(function(e){
      if(!e.isIntersecting)return;
      var t=e.target;io.unobserve(t);
      if(t.id==="board"){t.classList.remove("wait");animateBoard();return}
      t.style.setProperty("--i",n++);t.classList.add("pop");t.classList.remove("wait");
      t.addEventListener("animationend",function(){t.classList.remove("pop")},{once:true});
    });
  },{rootMargin:"0px 0px -8% 0px"});
  document.querySelectorAll(".title,.world-art,.world-text>*,.kit,.spot,.tabs button,#board,.steps li,figure,details").forEach(function(e){
    if(e.getBoundingClientRect().top<innerHeight)return;
    e.classList.add("wait");io.observe(e);
  });
}
if(!calm)new IntersectionObserver(function(e){
  var on=e[e.length-1].isIntersecting;if(on&&!running){running=true;requestAnimationFrame(fall)}else if(!on)running=false;
}).observe(c);

// Duels: Kit in der Leiste wählen, wie im Spiel auch mit den Tasten 1 bis 5
var slots=[].slice.call($("hotbar").children);
function kit(b){
  slots.forEach(function(x){x.setAttribute("aria-pressed",x===b)});
  var i=$("kit-img");i.src=b.querySelector("img").src;i.classList.remove("swap");void i.offsetWidth;i.classList.add("swap");
  $("kit-name").textContent=b.dataset.kit;$("kit-line").textContent=b.dataset.line;
}
slots.forEach(function(b){b.onclick=function(){kit(b)}});
addEventListener("keydown",function(e){
  var b=slots[e.key-1];if(!b||e.ctrlKey||e.metaKey||e.altKey)return;
  var r=$("duels").getBoundingClientRect();if(r.top<innerHeight*.6&&r.bottom>innerHeight*.4)kit(b);
});
// Schneeballschlacht
var stage=$("stage"),men=[].slice.call(stage.children),playing=false,hits=0,best=0;
function splash(px,py){
  if(calm)return;
  var o=stage.getBoundingClientRect();
  for(var i=0;i<14;i++){
    var s=el("i","bit"),w=Math.random()*6.283,d=30+Math.random()*70,z=5+Math.floor(Math.random()*3)*4;
    s.style.cssText="left:"+(px-o.left)+"px;top:"+(py-o.top)+"px;width:"+z+"px;height:"+z+"px";stage.append(s);
    s.animate([{transform:"none",opacity:1},{transform:"translate("+Math.cos(w)*d+"px,"+(Math.sin(w)*d+40)+"px)",opacity:0}],{duration:450,easing:"ease-out"}).onfinish=function(){this.effect.target.remove()};
  }
}
function down(m){m.classList.remove("up");m.tabIndex=-1}
function hit(m,px,py){
  if(!playing||!m.classList.contains("up"))return;
  hits++;down(m);splash(px,py);tell();
}
var gameEnd=0;
function tell(){$("game-text").textContent=hits+" Treffer"+", noch "+Math.max(0,Math.ceil((gameEnd-Date.now())/1000))+" Sekunden"}
men.forEach(function(m){
  m.addEventListener("pointerdown",function(e){hit(m,e.clientX,e.clientY)});
  m.addEventListener("click",function(e){if(!e.detail){var r=m.getBoundingClientRect();hit(m,r.left+r.width/2,r.top+r.height/3)}});
});
$("game-start").onclick=function(){
  if(playing)return;
  playing=true;hits=0;gameEnd=Date.now()+20000;stage.classList.add("on");men.forEach(down);$("game-start").disabled=true;tell();
  (function next(){
    var left=gameEnd-Date.now();
    if(left<=0){
      playing=false;stage.classList.remove("on");men.forEach(down);$("game-start").disabled=false;$("game-start").textContent="Nochmal";
      $("game-text").textContent=hits+" Treffer."+(hits>best&&best?" Neuer Rekord!":best>=hits&&best?" Dein Rekord ist "+best+".":" Schaffst du mehr?");best=Math.max(best,hits);return;
    }
    tell();
    var free=men.filter(function(m){return !m.classList.contains("up")}),m=free[Math.floor(Math.random()*free.length)];
    if(m){m.classList.add("up");m.tabIndex=0;clearTimeout(m.t);m.t=setTimeout(function(){down(m)},700+left/20000*600)}
    setTimeout(next,340+left/20000*330);
  })();
};
})();
