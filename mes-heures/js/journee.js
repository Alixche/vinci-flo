// Écran Journée : saisie des activités du jour.
function dayObj(dk,create){if(!DAYS[dk]&&create)DAYS[dk]={date:dk,vacations:[],astreinte:"none"};return DAYS[dk]}
function renderJour(){
  const d=parse(curDate);
  $("dDate").value=curDate;
  $("dLabel").textContent=cap(JOURS[d.getDay()])+" "+d.getDate()+" "+MOIS[d.getMonth()];
  const hol=holidayName(curDate);
  $("dTag").hidden=!(hol||isSunday(curDate));
  $("dTag").textContent=hol?hol+" : heures comptées en nuit/dim./férié":"Dimanche : heures comptées en nuit/dim./férié";
  $("dToday").hidden=curDate===key(new Date());
  renderActs();
  $("astrBox").hidden=!isWeekend(curDate);
  renderAstr();renderDayTotal();
}
function renderAstr(){const a=DAYS[curDate]?.astreinte||"none";document.querySelectorAll("#astrBox .seg button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.a===a)))}
function renderDayTotal(){let t=0;(DAYS[curDate]?.vacations||[]).forEach(v=>t+=vacInfo(curDate,v).eff);$("dTotal").textContent=fmtH(t)}
function renderActs(){
  const box=$("actList");box.textContent="";
  const vacs=DAYS[curDate]?.vacations||[];
  if(!vacs.length){const e=document.createElement("div");e.className="empty";e.textContent="Aucune activité ce jour. Ajoutez-en une ci-dessous.";box.append(e);return}
  vacs.forEach((v,idx)=>box.append(buildAct(v,idx)));
}
function catOptions(sel,current){
  sel.textContent="";
  const o0=new Option("Choisir une activité","");sel.add(o0);
  const list=[...S.categories];if(current&&!list.includes(current))list.push(current);
  list.forEach(c=>sel.add(new Option(c,c)));
  sel.add(new Option("+ Nouvelle activité…","__new"));
  sel.value=current||"";
}
function buildAct(v,idx){
  const w=document.createElement("div");w.className="act";
  w.innerHTML=
   '<div class="act-top"><label class="f">Activité<select data-k="categorie"></select></label>'+
   '<div class="seg" role="group" aria-label="Mode de saisie"><button type="button" data-m="horaires">Horaires</button><button type="button" data-m="duree">Durée</button></div></div>'+
   '<div class="newcat" hidden><input class="inp" placeholder="Nom de la nouvelle activité" aria-label="Nouvelle activité"><button type="button" class="btn small">Ajouter</button><button type="button" class="btn ghost small">Annuler</button></div>'+
   '<div class="fields three m-h"><label class="f">Début<input type="time" data-k="debut"></label><label class="f">Fin<input type="time" data-k="fin"></label><label class="f">Pause (min)<input type="number" min="0" step="5" inputmode="numeric" data-k="pause" placeholder="0"></label></div>'+
   '<div class="fields m-d"><label class="f">Durée (h)<input type="text" inputmode="decimal" data-k="duree" placeholder="ex. 7,5 ou 7h30"></label><label class="f">Type d’heures<select data-k="nuit"><option value="0">Jour</option><option value="1">Nuit, dim., férié</option></select></label></div>'+
   '<div class="fields"><label class="f full">Remarques (optionnel)<textarea rows="2" data-k="note" placeholder="Détails techniques, observations…"></textarea></label></div>'+
   '<div class="act-info"></div>'+
   '<div class="act-foot"><label><input type="checkbox" data-k="panier"> Panier repas</label><span class="pm"></span><button type="button" class="del">Supprimer</button></div>';
  const q=s=>w.querySelector(s);
  const sel=q('[data-k="categorie"]');catOptions(sel,v.categorie);
  const nc=q(".newcat"),ncIn=nc.querySelector("input");
  sel.addEventListener("change",()=>{
    if(sel.value==="__new"){nc.hidden=false;ncIn.focus();return}
    v.categorie=sel.value;if(v.categorie){S.lastCat=v.categorie;persist("settings",S)}changed();
  });
  const addCat=()=>{const n=ncIn.value.trim();if(!n){ncIn.focus();return}
    if(!S.categories.some(c=>c.toLowerCase()===n.toLowerCase()))S.categories.push(n);
    const exact=S.categories.find(c=>c.toLowerCase()===n.toLowerCase());
    v.categorie=exact;S.lastCat=exact;persist("settings",S);changed();renderActs();toast("Activité « "+exact+" » ajoutée à la liste")};
  nc.querySelectorAll("button")[0].onclick=addCat;
  ncIn.addEventListener("keydown",e=>{if(e.key==="Enter")addCat()});
  nc.querySelectorAll("button")[1].onclick=()=>{nc.hidden=true;ncIn.value="";catOptions(sel,v.categorie)};

  const setMode=m=>{v.mode=m;w.querySelectorAll("[data-m]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.m===m)));q(".m-h").hidden=m!=="horaires";q(".m-d").hidden=m!=="duree"};
  w.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{setMode(b.dataset.m);changed()});
  setMode(v.mode==="duree"?"duree":"horaires");

  q('[data-k="debut"]').value=v.debut||"";q('[data-k="fin"]').value=v.fin||"";q('[data-k="pause"]').value=v.pause||"";
  q('[data-k="duree"]').value=showDur(v.duree);q('[data-k="note"]').value=v.note||"";
  const nuitSel=q('[data-k="nuit"]');
  ["debut","fin"].forEach(k=>q('[data-k="'+k+'"]').addEventListener("input",e=>{v[k]=e.target.value;changed()}));
  q('[data-k="pause"]').addEventListener("input",e=>{v.pause=Math.max(0,+e.target.value||0);changed()});
  q('[data-k="duree"]').addEventListener("input",e=>{v.duree=parseDur(e.target.value);changed()});
  nuitSel.addEventListener("change",()=>{v.nuit=nuitSel.value==="1";changed()});
  q('[data-k="note"]').addEventListener("input",e=>{v.note=e.target.value;changed(true)});
  q('[data-k="panier"]').addEventListener("change",e=>{v.panier=e.target.checked;changed()});
  q(".del").onclick=()=>{const day=DAYS[curDate];day.vacations.splice(idx,1);saveSoon(curDate,true);renderActs();renderDayTotal();renderBand();toast("Activité supprimée")};

  function info(){
    const i=vacInfo(curDate,v),el=q(".act-info");el.textContent="";
    nuitSel.value=i.nuit&&v.mode==="duree"?"1":"0";
    w.classList.toggle("isnight",!!i.nuit&&i.valid);
    if(!i.valid){el.textContent=v.mode==="duree"?"Indiquez une durée.":"Indiquez l’heure de début et l’heure de fin.";}
    else{const b=document.createElement("b");b.textContent=fmtH(i.eff);el.append(b," travaillées");
      if(v.mode!=="duree")el.append(" ("+fmtH(i.dayMin)+" jour, "+fmtH(i.nightMin)+" nuit/dim./férié)"+(i.overnight?", fin le lendemain":""));}
    q('[data-k="panier"]').checked=i.panier;
    const pm=q(".pm");pm.textContent="";
    if(v.panier===true||v.panier===false){const rb=document.createElement("button");rb.type="button";rb.className="linkbtn";rb.textContent="Revenir au calcul auto";rb.onclick=()=>{delete v.panier;changed()};pm.append(rb)}
    else pm.textContent=i.panierAuto?"auto, plus de 6 h":"auto";
  }
  function changed(textOnly){if(!textOnly)info();saveSoon(curDate);renderDayTotal();renderBand()}
  info();
  return w;
}
$("addAct").onclick=()=>{
  const day=dayObj(curDate,true);const last=day.vacations[day.vacations.length-1];
  const v={id:uid(),mode:last?.mode||"horaires",categorie:S.lastCat||"",debut:last&&last.mode!=="duree"?last.fin||"":"",fin:"",pause:0,note:""};
  day.vacations.push(v);saveSoon(curDate);renderActs();renderDayTotal();
  const cards=$("actList").querySelectorAll(".act");const c=cards[cards.length-1];
  c.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  const f=c.querySelector(v.categorie?(v.mode==="duree"?'[data-k="duree"]':(v.debut?'[data-k="fin"]':'[data-k="debut"]')):'[data-k="categorie"]');f&&f.focus({preventScroll:true});
};
document.querySelectorAll("#astrBox .seg button").forEach(b=>b.onclick=()=>{dayObj(curDate,true).astreinte=b.dataset.a;renderAstr();saveSoon(curDate,true);renderBand()});
function goDay(dk){curDate=dk;renderJour();renderBand()}
$("dDate").addEventListener("change",e=>{if(e.target.value)goDay(e.target.value)});
$("dPrev").onclick=()=>goDay(key(addDays(parse(curDate),-1)));
$("dNext").onclick=()=>goDay(key(addDays(parse(curDate),1)));
$("dToday").onclick=()=>goDay(key(new Date()));