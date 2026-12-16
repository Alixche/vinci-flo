// État de l’application et enregistrement dans le navigateur (localStorage).
let S=structuredClone(DEF);   // réglages
let DAYS={};                  // journées : "AAAA-MM-JJ" -> {date, vacations:[...], astreinte}
let curDate, selDk, screen="jour";

function cleanDay(day){
  return{date:day.date,astreinte:day.astreinte||"none",vacations:day.vacations.map(v=>{
    const o={id:v.id||uid(),mode:v.mode==="duree"?"duree":"horaires",categorie:v.categorie||"",note:v.note||""};
    if(o.mode==="duree"){o.duree=+v.duree||0;if(v.nuit===true||v.nuit===false)o.nuit=v.nuit}else{o.debut=v.debut||"";o.fin=v.fin||"";o.pause=+v.pause||0}
    if(v.panier===true||v.panier===false)o.panier=v.panier;return o})};
}
const timers={};
function saveSoon(dk,now){
  localSave();clearTimeout(timers[dk]);
  const commit=()=>{timers[dk]=null;const day=DAYS[dk];
    if(!day||(!day.vacations.length&&(day.astreinte||"none")==="none")){delete DAYS[dk];persist("d-"+dk,null)}
    else persist("d-"+dk,cleanDay(day))};
  if(now)commit();else timers[dk]=setTimeout(commit,600);
}
function persist(id,data){localSave()}
let saveWarned=false;
function localSave(){try{localStorage.setItem(LS,JSON.stringify({settings:S,days:DAYS}));saveWarned=false;if(typeof cloudSoon==="function")cloudSoon()}catch(e){if(!saveWarned){saveWarned=true;toast("Attention : l’enregistrement a échoué. Faites une sauvegarde dans Réglages.")}}}
function mergeSettings(o){const s={...structuredClone(DEF),...(o||{})};if(!Array.isArray(s.categories))s.categories=[...DEF.categories];if(!Array.isArray(s.periodes))s.periodes=[];OLD_KEYS.forEach(k=>delete s[k]);return s}
function localLoad(){try{const j=JSON.parse(localStorage.getItem(LS)||"null");if(j){S=mergeSettings(j.settings);DAYS=j.days||{}}}catch(e){}}