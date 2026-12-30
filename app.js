(function(){
"use strict";
var $=function(id){return document.getElementById(id)};
var RANKS=["owner","co-owner","admin","mod","dev","builder","media","vipplus","vip","spieler"];
var BOARDS=[["spielzeit","Spielzeit"],["coins","Coins"],["geld","SMP-Geld"],["duels","Duels"],["bedwars","Bedwars"]];
var current="spielzeit",info=null,failed=false,token=null,poll=null,ends=0;
try{token=localStorage.getItem("nivaro-token")}catch(e){}
function keep(t){token=t;try{t?localStorage.setItem("nivaro-token",t):localStorage.removeItem("nivaro-token")}catch(e){}}
function api(path,method){return fetch(path,{method:method||"GET",headers:token?{"X-Token":token}:{}}).then(function(r){if(!r.ok)throw r.status;return r.json()})}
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
  list.forEach(function(p,i){
    var row=el("div","row"+(i?"":" first")),mid=el("div","mid"),name=el("div","player"),img=el("img"),bar=el("div","bar"),fill=el("i");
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
  drawBoard();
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
refresh();profile();
setInterval(function(){if(document.hidden)return;refresh();if(!$("logged-in").hidden)profile()},10000);

// Schnee: läuft nur, solange der Startbildschirm zu sehen ist
var c=$("snow"),x=c.getContext("2d"),flakes=[],running=false;
function size(){c.width=c.clientWidth;c.height=c.clientHeight}
size();addEventListener("resize",size);
for(var i=0;i<80;i++)flakes.push({x:Math.random(),y:Math.random(),s:3+Math.floor(Math.random()*3)*2,v:.00003+Math.random()*.00005,p:Math.random()*6,a:.35+Math.random()*.6});
var last=0;
function fall(t){
  if(!running)return;
  var dt=Math.min(50,t-last);last=t;
  x.clearRect(0,0,c.width,c.height);x.fillStyle="#fff";
  flakes.forEach(function(f){f.y=(f.y+f.v*dt)%1;x.globalAlpha=f.a;x.fillRect((f.x*c.width+Math.sin(t/1400+f.p)*18)|0,(f.y*c.height)|0,f.s,f.s)});
  requestAnimationFrame(fall);
}
if(!matchMedia("(prefers-reduced-motion:reduce)").matches)new IntersectionObserver(function(e){
  var on=e[e.length-1].isIntersecting;if(on&&!running){running=true;requestAnimationFrame(fall)}else if(!on)running=false;
}).observe(c);
})();
