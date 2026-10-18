// Bandeau du mois, navigation entre écrans et démarrage.
function renderBand(){
  const[y,m]=payOf(parse(curDate));const r=summary(y,m);
  $("bLabel").textContent="Paie "+de(m)+MOIS[m]+" "+y;
  $("bHours").textContent=fmtH(r.min);
  $("bMoney").firstChild.nodeValue=eur.format(r.total);
  const g=goalInfo(r);
  $("bGoal").textContent=g.map(x=>x.short).join(", ");
  $("bBarWrap").hidden=!g.length;
  if(g.length){$("bBar").style.width=g[0].pct+"%";$("bBar").classList.toggle("done",g[0].done)}
}


function go(s){
  screen=s;
  $("v-jour").hidden=s!=="jour";$("v-mois").hidden=s!=="mois";$("v-reg").hidden=s!=="reg";
  document.querySelectorAll(".tabbar button").forEach(b=>{if(b.dataset.go===s)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  if(s==="jour")renderJour();
  if(s==="mois"){[payY,payM]=payOf(parse(curDate));renderMois()}
  if(s==="reg")fillSettings();
  renderBand();window.scrollTo(0,0);
}
document.querySelectorAll(".tabbar button").forEach(b=>b.onclick=()=>go(b.dataset.go));


// ----- Démarrage -----
localLoad();
curDate=key(new Date());
document.getElementById("syncInfo").textContent="Données enregistrées dans ce navigateur.";
go("jour");

// ----- Application installable et hors ligne -----
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
// Demande au navigateur de ne pas effacer les données en cas de manque de place.
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}