// Moteur de calcul : heures jour/nuit, paniers, période de paie, objectif.
function isNightTod(t,ns,ne){return ns>ne?(t>=ns||t<ne):(ns===ne?false:(t>=ns&&t<ne))}
function finish(o,v){o.panierAuto=o.eff>360;o.panier=(v.panier===true||v.panier===false)?v.panier:o.panierAuto;return o}
function vacInfo(dk,v){
  if(v.mode==="duree"){
    const dur=Math.max(0,Math.round((+v.duree||0)*60));
    const n=(v.nuit===true||v.nuit===false)?v.nuit:isSpecial(dk);
    return finish({dur,eff:dur,dayMin:n?0:dur,nightMin:n?dur:0,runs:[],valid:dur>0,nuit:n},v);
  }
  if(!v.debut||!v.fin||v.debut===v.fin)return finish({dur:0,eff:0,dayMin:0,nightMin:0,runs:[],valid:false},v);
  const s=hm(v.debut),e=hm(v.fin),dur=e>s?e-s:e+1440-s;
  const ns=hm(S.nuitDebut),ne=hm(S.nuitFin),base=parse(dk),sp={};
  let day=0,night=0,cur=null;const runs=[];
  for(let i=0;i<dur;i++){
    const t=s+i,off=Math.floor(t/1440),tod=t%1440;
    if(!(off in sp)){const k2=off?key(addDays(base,off)):dk;sp[off]=[k2,isSpecial(k2)]}
    const[k2,spc]=sp[off];const n=spc||isNightTod(tod,ns,ne);
    n?night++:day++;
    if(cur&&cur.dk===k2&&cur.n===n&&cur.to===tod)cur.to=tod+1;else{cur={dk:k2,from:tod,to:tod+1,n};runs.push(cur)}
  }
  const pause=Math.min(Math.max(+v.pause||0,0),dur),eff=dur-pause,f=dur?eff/dur:0;
  return finish({dur,eff,dayMin:day*f,nightMin:night*f,runs,valid:true,overnight:e<=s,nuit:night>day},v);
}
function periodOf(y,m){
  const sd=Math.min(Math.max(+S.paieDebut||1,1),31),ed=Math.min(Math.max(+S.paieFin||31,1),31);
  let sy=y,sm=m;if(sd>ed){sm--;if(sm<0){sm=11;sy--}}
  return{start:new Date(sy,sm,Math.min(sd,dim(sy,sm))),end:new Date(y,m,Math.min(ed,dim(y,m)))};
}
function payOf(date){
  const t=new Date(date);t.setHours(0,0,0,0);
  for(const off of[0,1,-1]){let y=t.getFullYear(),m=t.getMonth()+off;if(m>11){m=0;y++}if(m<0){m=11;y--}const p=periodOf(y,m);if(t>=p.start&&t<=p.end)return[y,m]}
  return[t.getFullYear(),t.getMonth()];
}
function periodDays(p){const o=[];for(let d=new Date(p.start);d<=p.end;d=addDays(d,1))o.push(key(d));return o}
function summary(y,m){
  const p=periodOf(y,m);
  const r={p,dayMin:0,nightMin:0,paniers:0,astr:{none:0,non:0,oui:0},lines:[],cats:{}};
  for(const dk of periodDays(p)){
    const day=DAYS[dk];
    (day?.vacations||[]).forEach(v=>{const i=vacInfo(dk,v);r.dayMin+=i.dayMin;r.nightMin+=i.nightMin;if(i.panier)r.paniers++;
      const c=v.categorie||"Sans activité";r.cats[c]=(r.cats[c]||0)+i.eff;r.lines.push({dk,v,i})});
    if(isWeekend(dk))r.astr[day?.astreinte||"none"]++;
  }
  r.min=r.dayMin+r.nightMin;
  r.mDay=r.dayMin/60*(+S.tauxJour||0);r.mNight=r.nightMin/60*(+S.tauxNuit||0);
  r.mPan=r.paniers*(+S.panier||0);r.mAE=r.astr.oui*(+S.astrEff||0);r.mAN=r.astr.non*(+S.astrNon||0);
  r.total=r.mDay+r.mNight+r.mPan+r.mAE+r.mAN;
  return r;
}
function goalInfo(r){
  const out=[];const oM=+S.objMontant||0,oH=+S.objHeures||0;
  if(oM>0){const left=oM-r.total;const rate=+S.tauxJour||+S.tauxNuit||0;
    out.push({label:"Montant",now:eur.format(r.total),target:eur.format(oM),pct:Math.min(100,r.total/oM*100),done:left<=0,
      text:left<=0?"Objectif atteint"+(left<0?", dépassé de "+eur.format(-left):"")+".":"Encore "+eur.format(left)+(rate?", soit environ "+fmtH(left/rate*60)+" au taux de jour.":"."),
      short:left<=0?"Objectif atteint":"Reste "+eur.format(left)})}
  if(oH>0){const left=oH*60-r.min;
    out.push({label:"Heures",now:fmtH(r.min),target:oH+" h",pct:Math.min(100,r.min/(oH*60)*100),done:left<=0,
      text:left<=0?"Objectif d’heures atteint"+(left<0?", dépassé de "+fmtH(-left):"")+".":"Encore "+fmtH(left)+" pour atteindre l’objectif.",
      short:left<=0?"Heures atteintes":"Reste "+fmtH(left)})}
  return out;
}