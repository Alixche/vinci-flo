// Écran Mois : objectif, récapitulatif, heures par activité, calendrier.
function renderMois(){
  const r=summary(payY,payM),p=r.p;
  $("pTitle").textContent=cap(MOIS[payM])+" "+payY;
  $("pRange").textContent="du "+p.start.getDate()+" "+MOIS[p.start.getMonth()]+" au "+p.end.getDate()+" "+MOIS[p.end.getMonth()];
  // Objectif
  const gb=$("goalBox");gb.textContent="";const h3=document.createElement("h3");h3.textContent="Objectif du mois";gb.append(h3);
  const g=goalInfo(r);
  if(!g.length){const pp=document.createElement("p");pp.className="hint";pp.style.margin="0";pp.textContent="Aucun objectif. Fixez un montant ou un nombre d’heures dans Réglages pour savoir quand vous pouvez lever le pied.";gb.append(pp);
    const b=document.createElement("button");b.className="linkbtn";b.textContent="Fixer un objectif";b.onclick=()=>go("reg");gb.append(b)}
  g.forEach(x=>{const d=document.createElement("div");d.className="goal";
    d.innerHTML='<div class="goal-l"><span></span><span><b></b> sur <span></span></span></div><div class="gbar"><i></i></div><p></p>';
    d.querySelector(".goal-l>span").textContent=x.label;d.querySelector("b").textContent=x.now;d.querySelector(".goal-l>span:last-child>span").textContent=x.target;
    const i=d.querySelector(".gbar i");i.style.width=x.pct+"%";i.classList.toggle("done",x.done);
    const pp=d.querySelector("p");pp.textContent=x.text;pp.classList.toggle("done",x.done);gb.append(d)});
  // Bulletin
  $("warnRates").hidden=!!(+S.tauxJour||+S.tauxNuit);
  const rows=[["var(--day)","Heures de jour",fmtH(r.dayMin),+S.tauxJour||0,r.mDay],["var(--night)","Heures de nuit, dimanche, férié",fmtH(r.nightMin),+S.tauxNuit||0,r.mNight]];
  if(+S.panier||r.paniers)rows.push(["var(--muted)","Paniers repas",String(r.paniers),+S.panier||0,r.mPan]);
  if(+S.astrEff)rows.push(["transparent","Astreintes effectuées",String(r.astr.oui),+S.astrEff,r.mAE]);
  if(+S.astrNon)rows.push(["transparent","Astreintes non effectuées",String(r.astr.non),+S.astrNon,r.mAN]);
  const tb=$("slipBody");tb.textContent="";
  rows.forEach(([c,l,qt,t,m])=>{const tr=document.createElement("tr");tr.innerHTML='<td class="sw"><i></i></td><td></td><td></td><td class="rate"></td><td></td>';
    tr.cells[0].firstChild.style.background=c;tr.cells[1].textContent=l;tr.cells[2].textContent=qt;tr.cells[3].textContent=eur.format(t);tr.cells[4].textContent=eur.format(m);tb.append(tr)});
  $("total").textContent=eur.format(r.total);
  const c=$("counters");c.textContent="";
  [["Total",fmtH(r.min)],["Paniers",r.paniers],["Astreintes effectuées",r.astr.oui],["non effectuées",r.astr.non],["Week-ends sans astreinte",r.astr.none]]
    .forEach(([l,v])=>{const s=document.createElement("span");s.append(l+" : ");const b=document.createElement("b");b.textContent=v;s.append(b);c.append(s)});
  // Par activité
  const cb=$("catBreak");cb.textContent="";
  const ents=Object.entries(r.cats).sort((a,b)=>b[1]-a[1]);const mx=ents.length?ents[0][1]:0;
  if(!ents.length){const li=document.createElement("li");li.style.color="var(--muted)";li.textContent="Aucune heure saisie sur cette période.";cb.append(li)}
  ents.forEach(([n,mn])=>{const li=document.createElement("li");const a=document.createElement("span");a.textContent=n;const b=document.createElement("b");b.textContent=fmtH(mn);
    const bar=document.createElement("div");bar.className="cb";const i=document.createElement("i");i.style.width=(mx?mn/mx*100:0)+"%";bar.append(i);li.append(a,b,bar);cb.append(li)});
  renderCal(p);
}
function renderCal(p){
  const cal=$("cal");cal.textContent="";
  const first=addDays(p.start,-((p.start.getDay()+6)%7)),last=addDays(p.end,(7-p.end.getDay())%7);
  const runs={},hrs={},anyDur={};
  const all=[key(addDays(first,-1))];for(let d=new Date(first);d<=last;d=addDays(d,1))all.push(key(d));
  all.forEach(dk=>(DAYS[dk]?.vacations||[]).forEach(v=>{const i=vacInfo(dk,v);hrs[dk]=(hrs[dk]||0)+i.eff;if(v.mode==="duree"&&i.valid)anyDur[dk]=true;i.runs.forEach(rn=>(runs[rn.dk]=runs[rn.dk]||[]).push(rn))}));
  const today=key(new Date());
  for(let d=new Date(first);d<=last;d=addDays(d,1)){
    const dk=key(d),inP=d>=p.start&&d<=p.end,hol=holidayName(dk),h=hrs[dk],a=DAYS[dk]?.astreinte;
    const b=document.createElement("button");b.type="button";
    b.className="cell"+(inP?"":" out")+(dk===today?" today":"")+(isSpecial(dk)?" special":"");
    b.setAttribute("aria-label",d.getDate()+" "+MOIS[d.getMonth()]+(hol?", "+hol:"")+(h?", "+fmtH(h):", aucune activité"));
    const n=document.createElement("span");n.className="n";n.textContent=d.getDate();b.append(n);
    const st=document.createElement("div");st.className="strip";
    (runs[dk]||[]).forEach(rn=>{const s=document.createElement("span");s.className=rn.n?"nt":"d";s.style.left=(rn.from/14.4)+"%";s.style.width=((rn.to-rn.from)/14.4)+"%";st.append(s)});
    if(anyDur[dk]&&!(runs[dk]||[]).length){const s=document.createElement("span");s.className="any";st.append(s)}
    b.append(st);
    const m=document.createElement("div");m.className="meta";
    const hs=document.createElement("span");hs.className="h";hs.textContent=h?fmtH(h).replace(" h 00"," h"):"";m.append(hs);
    if(a==="oui"||a==="non"){const ch=document.createElement("span");ch.className="chip "+a;ch.textContent="Astr.";m.append(ch)}
    b.append(m);
    b.addEventListener("click",()=>{curDate=dk;go("jour")});
    cal.append(b);
  }
}
$("pPrev").onclick=()=>{payM--;if(payM<0){payM=11;payY--}renderMois()};
$("pNext").onclick=()=>{payM++;if(payM>11){payM=0;payY++}renderMois()};