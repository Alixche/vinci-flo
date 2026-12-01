// Moteur de calcul : heures jour/nuit, paniers, périodes, objectif d’heures.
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

// ----- Périodes -----
// Deux sortes de périodes :
//  - automatiques : elles commencent le jour S.paieDebut de chaque mois
//    et finissent la veille du même jour le mois suivant (ex. du 21 au 20) ;
//  - sur mesure : S.periodes = [{debut:"AAAA-MM-JJ", fin:"AAAA-MM-JJ"}],
//    triées et sans chevauchement, saisies depuis l’écran Mois.
// Une période automatique qui touche une période sur mesure est raccourcie
// pour s’arrêter juste avant. Ainsi chaque jour appartient toujours à une
// et une seule période : aucune journée saisie ne peut « disparaître ».
const dkAdd=(dk,n)=>key(addDays(parse(dk),n));
function startDay(){return Math.min(Math.max(Math.round(+S.paieDebut)||1,1),31)}
function ruleStartIn(y,m){return new Date(y,m,Math.min(startDay(),dim(y,m)))}
function rulePeriod(dk){
  const d=parse(dk);let y=d.getFullYear(),m=d.getMonth();
  if(d<ruleStartIn(y,m)){m--;if(m<0){m=11;y--}}
  let ny=y,nm=m+1;if(nm>11){nm=0;ny++}
  return{s:key(ruleStartIn(y,m)),e:key(addDays(ruleStartIn(ny,nm),-1))};
}
function customList(){return(Array.isArray(S.periodes)?S.periodes:[]).filter(p=>p&&p.debut&&p.fin&&p.debut<=p.fin)}
function makePeriod(s,e,custom){return{s,e,start:parse(s),end:parse(e),custom}}
function periodFor(dk){
  const list=customList();
  const c=list.find(p=>p.debut<=dk&&dk<=p.fin);
  if(c)return makePeriod(c.debut,c.fin,true);
  let{s,e}=rulePeriod(dk);
  list.forEach(p=>{
    if(p.fin<dk&&p.fin>=s)s=dkAdd(p.fin,1);       // période sur mesure juste avant
    if(p.debut>dk&&p.debut<=e)e=dkAdd(p.debut,-1); // période sur mesure juste après
  });
  return makePeriod(s,e,false);
}
const prevPeriod=p=>periodFor(dkAdd(p.s,-1));
const nextPeriod=p=>periodFor(dkAdd(p.e,1));
// Enregistre une période sur mesure et raccourcit celles qu’elle recouvre.
function setCustomPeriod(a,b){
  const out=[];
  customList().forEach(p=>{
    if(p.fin<a||p.debut>b){out.push(p);return}           // pas de contact
    if(p.debut<a)out.push({debut:p.debut,fin:dkAdd(a,-1)}); // morceau avant
    if(p.fin>b)out.push({debut:dkAdd(b,1),fin:p.fin});      // morceau après
  });
  out.push({debut:a,fin:b});
  S.periodes=out.sort((x,y)=>x.debut.localeCompare(y.debut));
}
function removeCustomPeriod(p){S.periodes=customList().filter(c=>!(c.debut===p.s&&c.fin===p.e))}
// Toutes les périodes depuis la première journée saisie jusqu’à aujourd’hui
// (ou la dernière journée saisie si elle est plus tard), de la plus récente à la plus ancienne.
function allPeriods(){
  const ks=Object.keys(DAYS).sort();const today=key(new Date());
  const first=[ks[0]||today,today].sort()[0],last=[ks[ks.length-1]||today,today].sort()[1];
  const out=[];let p=periodFor(first);
  while(out.length<240){out.push(p);if(p.e>=last)break;p=nextPeriod(p)}
  return out.reverse();
}
function periodDays(p){const o=[];for(let d=new Date(p.start);d<=p.end;d=addDays(d,1))o.push(key(d));return o}
const MOIS_C=["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
const shortDate=d=>(d.getDate()===1?"1er":d.getDate())+" "+MOIS_C[d.getMonth()];
function periodLabel(p,withYear){
  const sameY=p.start.getFullYear()===p.end.getFullYear();
  return "du "+shortDate(p.start)+(sameY?"":" "+p.start.getFullYear())+" au "+shortDate(p.end)+(withYear||!sameY?" "+p.end.getFullYear():"");
}
function summary(p){
  const r={p,dayMin:0,nightMin:0,paniers:0,astr:{none:0,non:0,oui:0},lines:[],cats:{},jours:0};
  for(const dk of periodDays(p)){
    const day=DAYS[dk];let worked=false;
    (day?.vacations||[]).forEach(v=>{const i=vacInfo(dk,v);r.dayMin+=i.dayMin;r.nightMin+=i.nightMin;if(i.panier)r.paniers++;if(i.eff>0)worked=true;
      const c=v.categorie||"Sans activité";r.cats[c]=(r.cats[c]||0)+i.eff;r.lines.push({dk,v,i})});
    if(worked)r.jours++;
    if(isWeekend(dk))r.astr[day?.astreinte||"none"]++;
  }
  r.min=r.dayMin+r.nightMin;
  return r;
}
function goalInfo(r){
  const oH=+S.objHeures||0;if(!(oH>0))return[];
  const left=oH*60-r.min;
  return[{label:"Heures",now:fmtH(r.min),target:oH+" h",pct:Math.min(100,r.min/(oH*60)*100),done:left<=0,
    text:left<=0?"Objectif d’heures atteint"+(left<0?", dépassé de "+fmtH(-left):"")+".":"Encore "+fmtH(left)+" pour atteindre l’objectif.",
    short:left<=0?"Objectif atteint":"Reste "+fmtH(left)}];
}
