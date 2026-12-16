// Exports de la période : PDF (expo-print) et CSV, puis partage (expo-sharing).
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { holidayName, Periode, periodDays, periodLabel, summary } from "./calculs";
import { dec, fmtH, isWeekend, JOURS, parse } from "./dates";
import { st } from "./store";

const AST = { none: "Pas d’astreinte", non: "Non effectuée", oui: "Effectuée" };
const frDate = (dk: string) => dk.split("-").reverse().join("/");
const nombre = (n: number) => String(n).replace(".", ",");

function donnees(p: Periode) {
  const r = summary(p);
  const nom = "heures-" + p.s + "-au-" + p.e;
  const titre = "Heures " + periodLabel(p, true);
  const detail = r.lines.map(({ dk, v, i }) => {
    const h = holidayName(dk), duree = v.mode === "duree";
    return {
      dk,
      ligne: [frDate(dk), JOURS[parse(dk).getDay()] + (h ? " (" + h + ")" : ""), v.categorie || "",
        duree ? "" : v.debut || "", duree ? "" : v.fin || "", duree ? "" : String(+(v.pause || 0)),
        nombre(dec(i.dayMin)), nombre(dec(i.nightMin)), i.panier ? "Oui" : "Non",
        isWeekend(dk) ? AST[st.DAYS[dk]?.astreinte || "none"] : "", v.note || ""],
    };
  });
  periodDays(p).forEach((dk) => {
    const a = st.DAYS[dk]?.astreinte;
    if (isWeekend(dk) && a && a !== "none" && !st.DAYS[dk].vacations.length)
      detail.push({ dk, ligne: [frDate(dk), JOURS[parse(dk).getDay()], "", "", "", "", "", "", "", AST[a], ""] });
  });
  detail.sort((a, b) => a.dk.localeCompare(b.dk));
  const recap: [string, string][] = [
    ["Heures de jour", fmtH(r.dayMin)], ["Heures nuit / dimanche / férié", fmtH(r.nightMin)], ["Total des heures", fmtH(r.min)],
    ["Jours travaillés", String(r.jours)], ["Paniers repas", String(r.paniers)], ["Astreintes effectuées", String(r.astr.oui)],
    ["Astreintes non effectuées", String(r.astr.non)], ["Week-ends sans astreinte", String(r.astr.none)],
  ];
  const cats = Object.entries(r.cats).sort((a, b) => b[1] - a[1]).map(([n, m]) => [n, fmtH(m)]);
  const tete = ["Date", "Jour", "Activité", "Début", "Fin", "Pause (min)", "Heures jour", "Heures nuit/dim./férié", "Panier", "Astreinte", "Remarques"];
  return { nom, titre, recap, cats, tete, detail: detail.map((d) => d.ligne) };
}

const echap = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const tableau = (tete: string[], lignes: string[][]) =>
  "<table><tr>" + tete.map((t) => "<th>" + echap(t) + "</th>").join("") + "</tr>" +
  lignes.map((l) => "<tr>" + l.map((c) => "<td>" + echap(c) + "</td>").join("") + "</tr>").join("") + "</table>";

export async function exporterPDF(p: Periode) {
  const x = donnees(p);
  const html = `<html><head><meta charset="utf-8"><style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font-family: Helvetica, Arial, sans-serif; font-size: 10px; color: #111; }
    h1 { font-size: 18px; margin: 0 0 10px; }
    .haut { display: flex; gap: 20px; margin-bottom: 14px; }
    table { border-collapse: collapse; width: 100%; }
    th { background: #2E3C9C; color: #fff; text-align: left; padding: 4px; }
    td { border-bottom: 1px solid #ddd; padding: 4px; }
  </style></head><body>
    <h1>${echap(x.titre)}</h1>
    <div class="haut"><div style="flex:1">${tableau(["Élément", "Quantité"], x.recap)}</div>
    <div style="flex:1">${x.cats.length ? tableau(["Activité", "Heures"], x.cats) : ""}</div></div>
    ${tableau(x.tete, x.detail)}
  </body></html>`;
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: x.titre, UTI: "com.adobe.pdf" });
}

export async function exporterCSV(p: Periode) {
  const x = donnees(p);
  const lignes = [[x.titre], [], ["Élément", "Quantité"], ...x.recap, [], ["Activité", "Heures"], ...x.cats, [], x.tete, ...x.detail];
  const csv = "\ufeff" + lignes.map((l) => l.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(";")).join("\r\n");
  const f = new File(Paths.cache, x.nom + ".csv");
  await f.write(csv);
  await Sharing.shareAsync(f.uri, { mimeType: "text/csv", dialogTitle: x.titre });
}
