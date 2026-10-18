// Constantes, formats, dates, jours fériés et petites aides d’affichage.
const $=id=>document.getElementById(id);
const DEF={tauxJour:0,tauxNuit:0,panier:0,astrEff:0,astrNon:0,nuitDebut:"22:00",nuitFin:"06:00",paieDebut:21,paieFin:20,pentecote:true,
  objMontant:0,objHeures:0,categories:["Maintenance","Bateau","Barge"],lastCat:""};
const LS="mes-vacations-v1";
const MOIS=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const JOURS=["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
const eur=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const num2=new Intl.NumberFormat("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2});



// ----- Dates -----
const pad=n=>String(n).padStart(2,"0");
const key=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parse=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const dim=(y,m)=>new Date(y,m+1,0).getDate();
const hm=s=>{const[a,b]=String(s||"0:0").split(":").map(Number);return a*60+b};
const fmtH=min=>{min=Math.round(min);const h=Math.floor(min/60),m=min%60;return h+" h "+pad(m)};
const dec=min=>Math.round(min/60*100)/100;
const uid=()=>Math.random().toString(36).slice(2,10);
const de=m=>/^[aeiouyéèh]/i.test(MOIS[m])?"d’":"de ";
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function parseDur(s){s=String(s||"").trim().toLowerCase();if(!s)return 0;
  const m=s.match(/^(\d+)\s*[h:]\s*(\d{0,2})$/);if(m)return +m[1]+(+m[2]||0)/60;
  const v=parseFloat(s.replace(",","."));return isFinite(v)&&v>0?v:0}
const showDur=h=>h?String(Math.round(h*100)/100).replace(".",","):"";

function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da)}
const holCache={};
function holidays(y){
  const ck=y+":"+S.pentecote;if(holCache[ck])return holCache[ck];
  const H={};[[1,1,"Jour de l’an"],[5,1,"Fête du travail"],[5,8,"Victoire 1945"],[7,14,"Fête nationale"],[8,15,"Assomption"],[11,1,"Toussaint"],[11,11,"Armistice"],[12,25,"Noël"]]
    .forEach(([m,d,n])=>H[y+"-"+pad(m)+"-"+pad(d)]=n);
  const e=easter(y);H[key(addDays(e,1))]="Lundi de Pâques";H[key(addDays(e,39))]="Ascension";
  if(S.pentecote)H[key(addDays(e,50))]="Lundi de Pentecôte";
  return holCache[ck]=H;
}
const holidayName=dk=>holidays(+dk.slice(0,4))[dk]||null;
const isSunday=dk=>parse(dk).getDay()===0;
const isSpecial=dk=>isSunday(dk)||!!holidayName(dk);
const isWeekend=dk=>{const g=parse(dk).getDay();return g===0||g===6};


// ----- Notification -----
let tt;function toast(m){const t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("show"),2400)}