// Exports PDF (jsPDF), Excel (SheetJS) et CSV.
async function offer(filename,data){
  try{
    const blob=data instanceof Blob?data:new Blob([data]);
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=filename;
    document.body.append(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
    toast("Fichier téléchargé");
  }catch(e){toast("Export impossible dans ce navigateur.")}
}
function exportData(){
  const p=periodFor(selDk),r=summary(p);
  const name="heures-"+p.s+"-au-"+p.e,title="Heures "+periodLabel(p,true);
  const range="Du "+p.start.toLocaleDateString("fr-FR")+" au "+p.end.toLocaleDateString("fr-FR");
  const AST={none:"Pas d’astreinte",non:"Non effectuée",oui:"Effectuée"};
  const detail=r.lines.map(({dk,v,i})=>{const d=parse(dk);
    return{s:dk,row:[d.toLocaleDateString("fr-FR"),JOURS[d.getDay()]+(holidayName(dk)?" ("+holidayName(dk)+")":""),v.categorie||"",
      v.mode==="duree"?"":v.debut||"",v.mode==="duree"?"":v.fin||"",v.mode==="duree"?"":(+v.pause||0),dec(i.dayMin),dec(i.nightMin),i.panier?"Oui":"Non",
      isWeekend(dk)?AST[DAYS[dk]?.astreinte||"none"]:"",v.note||""]}});
  periodDays(p).forEach(dk=>{const a=DAYS[dk]?.astreinte;if(isWeekend(dk)&&a&&a!=="none"&&!(DAYS[dk].vacations||[]).length){const d=parse(dk);
    detail.push({s:dk,row:[d.toLocaleDateString("fr-FR"),JOURS[d.getDay()],"","","","","","","",AST[a],""]})}});
  detail.sort((a,b)=>a.s.localeCompare(b.s));
  const recap=[["Heures de jour",dec(r.dayMin)],["Heures nuit / dimanche / férié",dec(r.nightMin)],["Total des heures",dec(r.min)],
    ["Jours travaillés",r.jours],["Paniers repas",r.paniers],["Astreintes effectuées",r.astr.oui],
    ["Astreintes non effectuées",r.astr.non],["Week-ends sans astreinte",r.astr.none]];
  const cats=Object.entries(r.cats).sort((a,b)=>b[1]-a[1]).map(([n,m])=>[n,dec(m)]);
  const head=["Date","Jour","Activité","Début","Fin","Pause (min)","Heures jour","Heures nuit/dim./férié","Panier","Astreinte","Remarques"];
  return{name,title,range,recap,detail:detail.map(d=>d.row),head,cats,r};
}
async function exportCSV(){
  const x=exportData();const f=v=>typeof v==="number"?String(v).replace(".",","):String(v).replace(/"/g,'""');
  const lines=[[x.title],[x.range],[],["Élément","Quantité"],...x.recap,[],["Activité","Heures"],...x.cats,[],x.head,...x.detail];
  await offer(x.name+".csv","\ufeff"+lines.map(l=>l.map(v=>'"'+f(v)+'"').join(";")).join("\r\n"));
}
async function exportXLSX(){
  if(!window.XLSX){toast("Le module Excel n’a pas pu se charger.");return}
  const x=exportData(),wb=XLSX.utils.book_new();
  const ws1=XLSX.utils.aoa_to_sheet([[x.title],[x.range],[],["Élément","Quantité"],...x.recap,[],["Activité","Heures"],...x.cats]);
  ws1["!cols"]=[{wch:32},{wch:12}];
  const ws2=XLSX.utils.aoa_to_sheet([x.head,...x.detail]);
  ws2["!cols"]=[{wch:12},{wch:24},{wch:18},{wch:8},{wch:8},{wch:11},{wch:12},{wch:20},{wch:8},{wch:16},{wch:40}];
  XLSX.utils.book_append_sheet(wb,ws1,"Récapitulatif");XLSX.utils.book_append_sheet(wb,ws2,"Détail");
  await offer(x.name+".xlsx",new Blob([XLSX.write(wb,{type:"array",bookType:"xlsx"})]));
}
async function exportPDF(){
  if(!window.jspdf||!window.jspdf.jsPDF){toast("Le module PDF n’a pas pu se charger.");return}
  const x=exportData(),cl=s=>String(s).replace(/[\u202f\u00a0]/g," ").replace(/[’‘]/g,"'");
  const doc=new window.jspdf.jsPDF({unit:"mm",format:"a4",orientation:"landscape"});
  doc.setFont("helvetica","bold");doc.setFontSize(18);doc.text(cl(x.title),14,16);
  doc.setFont("helvetica","normal");doc.setFontSize(10);doc.setTextColor(90);doc.text(cl(x.range),14,23);doc.setTextColor(0);
  const blue=[46,60,156],mins=[x.r.dayMin,x.r.nightMin,x.r.min];
  doc.autoTable({startY:28,tableWidth:150,head:[["Élément","Quantité"]],
    body:x.recap.map((l,i)=>[cl(l[0]),i<3?cl(fmtH(mins[i])):String(l[1])]),
    styles:{fontSize:9},headStyles:{fillColor:blue},columnStyles:{1:{halign:"right"}},
    didParseCell:d=>{if(d.section==="body"&&d.row.index===2)d.cell.styles.fontStyle="bold"}});
  if(x.cats.length)doc.autoTable({startY:28,margin:{left:175},tableWidth:108,head:[["Activité","Heures"]],body:x.cats.map(([n,h])=>[cl(n),num2.format(h)]),
    styles:{fontSize:9},headStyles:{fillColor:blue},columnStyles:{1:{halign:"right"}}});
  doc.autoTable({startY:Math.max(doc.lastAutoTable.finalY,0)+8,head:[x.head.map(cl)],
    body:x.detail.map(r=>r.map(v=>cl(typeof v==="number"?num2.format(v):v))),styles:{fontSize:8},headStyles:{fillColor:blue},columnStyles:{10:{cellWidth:60}}});
  await offer(x.name+".pdf",doc.output("blob"));
}
document.querySelectorAll("[data-exp]").forEach(b=>b.onclick=()=>({pdf:exportPDF,xlsx:exportXLSX,csv:exportCSV})[b.dataset.exp]());
