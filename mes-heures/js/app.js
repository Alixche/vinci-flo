// Bandeau du mois, navigation entre écrans et démarrage.
// Le bandeau suit la période affichée : celle du jour ouvert (écran Journée)
// ou celle choisie dans l’écran Mois.
function renderBand(){
  const p=periodFor(screen==="mois"&&selDk?selDk:curDate),r=summary(p);
  const today=key(new Date()),now=p.s<=today&&today<=p.e;
  $("bLabel").textContent=(now?"Période en cours, ":"Période ")+periodLabel(p);
  $("bHours").textContent=fmtH(r.min);
  const g=goalInfo(r);
  $("bGoal").textContent=g.map(x=>x.short).join(", ");
  $("bBarWrap").hidden=!g.length;
  if(g.length){$("bBar").style.width=g[0].pct+"%";$("bBar").classList.toggle("done",g[0].done)}
}


function go(s,keepSel){
  screen=s;
  $("v-jour").hidden=s!=="jour";$("v-mois").hidden=s!=="mois";$("v-reg").hidden=s!=="reg";
  document.querySelectorAll(".tabbar button").forEach(b=>{if(b.dataset.go===s)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  if(s==="jour")renderJour();
  if(s==="mois"){if(!keepSel)selDk=curDate;renderMois()}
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
