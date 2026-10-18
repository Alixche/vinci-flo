// Écran Réglages : taux, objectif, liste des activités, nuit et période de paie.
function fillSettings(){
  $("sTJ").value=S.tauxJour||"";$("sTN").value=S.tauxNuit||"";$("sPan").value=S.panier||"";$("sAE").value=S.astrEff||"";$("sAN").value=S.astrNon||"";
  $("sOM").value=S.objMontant||"";$("sOH").value=S.objHeures||"";
  $("sND").value=S.nuitDebut;$("sNF").value=S.nuitFin;$("sPD").value=S.paieDebut;$("sPF").value=S.paieFin;$("sPent").checked=!!S.pentecote;
  renderCatList();
}
function renderCatList(){
  const ul=$("catList");ul.textContent="";
  if(!S.categories.length){const li=document.createElement("li");li.style.color="var(--muted)";li.textContent="Aucune activité enregistrée.";ul.append(li)}
  S.categories.forEach((c,i)=>{const li=document.createElement("li");const s=document.createElement("span");s.textContent=c;
    const b=document.createElement("button");b.className="del";b.textContent="Retirer";b.setAttribute("aria-label","Retirer "+c);
    b.onclick=()=>{S.categories.splice(i,1);if(S.lastCat===c)S.lastCat="";persist("settings",S);renderCatList();toast("« "+c+" » retirée de la liste")};
    li.append(s,b);ul.append(li)});
}
function addCatFromSettings(){const n=$("newCatS").value.trim();if(!n)return;
  if(S.categories.some(c=>c.toLowerCase()===n.toLowerCase())){toast("« "+n+" » existe déjà");return}
  S.categories.push(n);$("newCatS").value="";persist("settings",S);renderCatList();toast("« "+n+" » ajoutée")}
$("addCatS").onclick=addCatFromSettings;
$("newCatS").addEventListener("keydown",e=>{if(e.key==="Enter")addCatFromSettings()});
function saveSettings(){
  const pd=Math.round(+$("sPD").value),pf=Math.round(+$("sPF").value);
  if(!(pd>=1&&pd<=31&&pf>=1&&pf<=31)){$("sErr").textContent="Les jours du mois de paie doivent être compris entre 1 et 31.";return}
  if(!$("sND").value||!$("sNF").value){$("sErr").textContent="Indiquez le début et la fin de la nuit.";return}
  $("sErr").textContent="";
  Object.assign(S,{tauxJour:+$("sTJ").value||0,tauxNuit:+$("sTN").value||0,panier:+$("sPan").value||0,astrEff:+$("sAE").value||0,astrNon:+$("sAN").value||0,
    objMontant:+$("sOM").value||0,objHeures:+$("sOH").value||0,nuitDebut:$("sND").value,nuitFin:$("sNF").value,paieDebut:pd,paieFin:pf,pentecote:$("sPent").checked});
  persist("settings",S);renderBand();
}
["sTJ","sTN","sPan","sAE","sAN","sOM","sOH","sND","sNF","sPD","sPF","sPent"].forEach(id=>$(id).addEventListener("change",saveSettings));

// ----- Sauvegarde et restauration -----
const BACKUP_KEY="mes-heures-derniere-sauvegarde";
function renderBackupInfo(){
  let d=null;try{d=localStorage.getItem(BACKUP_KEY)}catch(e){}
  $("backupInfo").textContent=d
    ?"Dernière sauvegarde : le "+new Date(d).toLocaleDateString("fr-FR")+"."
    :"Aucune sauvegarde pour l’instant.";
}
$("backupBtn").onclick=async()=>{
  const data={app:"mes-heures",format:1,date:new Date().toISOString(),settings:S,days:DAYS};
  await offer("mes-heures-sauvegarde-"+key(new Date())+".json",JSON.stringify(data,null,1));
  try{localStorage.setItem(BACKUP_KEY,data.date)}catch(e){}
  renderBackupInfo();
};
$("restoreBtn").onclick=()=>$("restoreFile").click();
$("restoreFile").addEventListener("change",async e=>{
  const f=e.target.files[0];e.target.value="";
  if(!f)return;
  let data;
  try{data=JSON.parse(await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsText(f)}))}catch(err){toast("Ce fichier n’est pas une sauvegarde lisible.");return}
  if(!data||data.app!=="mes-heures"||typeof data.days!=="object"){toast("Ce fichier n’est pas une sauvegarde de Mes heures.");return}
  const nb=Object.keys(data.days).length;
  const quand=data.date?" du "+new Date(data.date).toLocaleDateString("fr-FR"):"";
  if(!confirm("Restaurer la sauvegarde"+quand+" ("+nb+" journée"+(nb>1?"s":"")+") ?\nLes données actuelles de l’application seront remplacées."))return;
  S=mergeSettings(data.settings);DAYS=data.days;localSave();
  fillSettings();renderBand();
  toast("Sauvegarde restaurée");
});
renderBackupInfo();