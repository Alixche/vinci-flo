// Écran Mois : période, objectif, récapitulatif, heures par activité, calendrier, exports.
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  allPeriods, goalInfo, holidayName, isSpecial, nextPeriod, Periode, periodDays, periodFor, periodLabel,
  prevPeriod, removeCustomPeriod, setCustomPeriod, summary, vacInfo, type Run,
} from "../lib/calculs";
import { addDays, cap, fmtH, fromFr, key, parse, today, toFr } from "../lib/dates";
import { exporterCSV, exporterPDF } from "../lib/exports";
import { modifier, st, useStore } from "../lib/store";
import { Bandeau, Btn, C, Champ, Lien, Panel, s, toast } from "../lib/ui";

export default function Mois() {
  useStore();
  const p = periodFor(st.selDk), r = summary(p), g = goalInfo(r);
  const [liste, setListe] = useState(false);
  const montrer = (q: Periode) => { setListe(false); modifier(() => { st.selDk = q.s; }); };
  const ents = Object.entries(r.cats).sort((a, b) => b[1] - a[1]);
  const mx = ents.length ? ents[0][1] : 0;

  return (
    <SafeAreaView style={s.ecran} edges={["top"]}>
      <Bandeau dk={st.selDk} />
      <ScrollView contentContainerStyle={s.contenu} keyboardShouldPersistTaps="handled">
        <View style={s.rowBetween}>
          <Lien titre="‹ Préc." onPress={() => montrer(prevPeriod(p))} />
          <View style={{ alignItems: "center", flex: 1 }}>
            <Text style={[s.h2, { fontSize: 20, textAlign: "center" }]}>{cap(periodLabel(p, true))}</Text>
            <Text style={s.muted}>{(p.custom ? "Dates choisies" : "Dates automatiques") + " · " + periodDays(p).length + " jours"}</Text>
          </View>
          <Lien titre="Suiv. ›" onPress={() => montrer(nextPeriod(p))} />
        </View>

        <Panel>
          <Pressable onPress={() => setListe(!liste)}>
            <Text style={s.lien}>{(liste ? "▾ " : "▸ ") + "Aller à la période"}</Text>
          </Pressable>
          {liste && allPeriods().map((q) => {
            const m = summary(q).min;
            return (
              <Pressable key={q.s} onPress={() => montrer(q)} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
                <Text style={[s.txt, q.s === p.s && { color: C.night, fontWeight: "700" }]}>
                  {cap(periodLabel(q, true)) + (m ? " · " + fmtH(m) : "")}
                </Text>
              </Pressable>
            );
          })}
        </Panel>

        <ModifierDates key={p.s + p.e} p={p} />

        <Panel titre="Objectif d’heures">
          {!g ? (
            <View style={{ gap: 8 }}>
              <Text style={s.muted}>Aucun objectif. Fixez un nombre d’heures dans Réglages pour savoir où vous en êtes.</Text>
              <Lien titre="Fixer un objectif" onPress={() => router.navigate("/reglages")} />
            </View>
          ) : (
            <View style={{ gap: 6 }}>
              <Text style={s.txt}>{fmtH(r.min) + " sur " + g.target}</Text>
              <View style={s.bar}><View style={[s.barIn, { width: g.pct + "%" }, g.done && { backgroundColor: C.ok }]} /></View>
              <Text style={[s.muted, g.done && { color: C.ok }]}>{g.text}</Text>
            </View>
          )}
        </Panel>

        <Panel titre="Récapitulatif">
          <Ligne couleur={C.day} label="Heures de jour" valeur={fmtH(r.dayMin)} />
          <Ligne couleur={C.night} label="Heures de nuit, dimanche, férié" valeur={fmtH(r.nightMin)} />
          <View style={[s.rowBetween, { paddingTop: 10 }]}>
            <Text style={[s.txt, { fontWeight: "700" }]}>Total des heures</Text>
            <Text style={[s.h2, { fontSize: 22 }]}>{fmtH(r.min)}</Text>
          </View>
          <View style={[s.row, { marginTop: 10 }]}>
            {([["Jours travaillés", r.jours], ["Paniers", r.paniers], ["Astreintes effectuées", r.astr.oui],
              ["non effectuées", r.astr.non], ["Week-ends sans astreinte", r.astr.none]] as [string, number][]).map(([l, n]) => (
              <Text key={l} style={[s.muted, { backgroundColor: C.sunk, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 }]}>
                {l + " : "}<Text style={{ color: C.ink, fontWeight: "700" }}>{n}</Text>
              </Text>
            ))}
          </View>
        </Panel>

        <Panel titre="Heures par activité">
          {!ents.length && <Text style={s.muted}>Aucune heure saisie sur cette période.</Text>}
          {ents.map(([n, mn]) => (
            <View key={n} style={{ marginBottom: 10 }}>
              <View style={s.rowBetween}><Text style={s.txt}>{n}</Text><Text style={[s.txt, { fontWeight: "700" }]}>{fmtH(mn)}</Text></View>
              <View style={s.bar}><View style={[s.barIn, { width: (mx ? (mn / mx) * 100 : 0) + "%" }]} /></View>
            </View>
          ))}
        </Panel>

        <Panel titre="Calendrier">
          <Calendrier p={p} />
          <Text style={[s.muted, { marginTop: 8 }]}>Touchez un jour pour ouvrir sa saisie.</Text>
        </Panel>

        <Panel titre="Exporter la période">
          <View style={s.row}>
            <Btn titre="PDF" ghost petit onPress={() => exporterPDF(p).catch(() => toast("Export impossible."))} />
            <Btn titre="CSV (Excel)" ghost petit onPress={() => exporterCSV(p).catch(() => toast("Export impossible."))} />
          </View>
        </Panel>
      </ScrollView>
    </SafeAreaView>
  );
}

function Ligne({ couleur, label, valeur }: { couleur: string; label: string; valeur: string }) {
  return (
    <View style={[s.rowBetween, { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.line }]}>
      <View style={[s.row, { flex: 1 }]}>
        <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: couleur }} />
        <Text style={[s.txt, { flex: 1 }]}>{label}</Text>
      </View>
      <Text style={s.txt}>{valeur}</Text>
    </View>
  );
}

// ----- Modifier les dates de la période -----
function ModifierDates({ p }: { p: Periode }) {
  const [ouvert, setOuvert] = useState(false);
  const [du, setDu] = useState(toFr(p.s));
  const [au, setAu] = useState(toFr(p.e));
  const [err, setErr] = useState("");

  function enregistrer() {
    const a = fromFr(du), b = fromFr(au);
    if (!a || !b) return setErr("Indiquez les dates au format JJ/MM/AAAA.");
    if (a > b) return setErr("La date de fin doit être après la date de début.");
    if ((parse(b).getTime() - parse(a).getTime()) / 864e5 > 366) return setErr("Une période ne peut pas dépasser un an.");
    modifier(() => { setCustomPeriod(a, b); st.selDk = a; });
    toast("Période enregistrée : " + periodLabel(periodFor(a), true));
  }

  return (
    <Panel>
      <Pressable onPress={() => setOuvert(!ouvert)}>
        <Text style={s.lien}>{(ouvert ? "▾ " : "▸ ") + "Modifier les dates de cette période"}</Text>
      </Pressable>
      {ouvert && (
        <View style={{ gap: 10, marginTop: 10 }}>
          <View style={s.row}>
            <Champ label="Du" value={du} onChangeText={setDu} placeholder="JJ/MM/AAAA" keyboardType="numbers-and-punctuation" />
            <Champ label="Au" value={au} onChangeText={setAu} placeholder="JJ/MM/AAAA" keyboardType="numbers-and-punctuation" />
          </View>
          <Text style={s.muted}>Exemple : du 19/11 au 31/12 pour la dernière période de l’année. Les périodes voisines s’ajustent toutes seules.</Text>
          {!!err && <Text style={s.err}>{err}</Text>}
          <View style={s.row}>
            <Btn titre="Enregistrer ces dates" petit onPress={enregistrer} />
            {p.custom && (
              <Btn titre="Dates automatiques" ghost petit onPress={() => {
                modifier(() => { removeCustomPeriod(p); st.selDk = p.s; });
                toast("Dates automatiques rétablies");
              }} />
            )}
          </View>
        </View>
      )}
    </Panel>
  );
}

// ----- Calendrier de la période -----
function Calendrier({ p }: { p: Periode }) {
  const first = addDays(p.start, -((p.start.getDay() + 6) % 7));
  const last = addDays(p.end, (7 - p.end.getDay()) % 7);
  const runs: Record<string, Run[]> = {}, hrs: Record<string, number> = {}, anyDur: Record<string, boolean> = {};
  const all = [key(addDays(first, -1))];
  for (let d = new Date(first); d <= last; d = addDays(d, 1)) all.push(key(d));
  all.forEach((dk) => (st.DAYS[dk]?.vacations || []).forEach((v) => {
    const i = vacInfo(dk, v);
    hrs[dk] = (hrs[dk] || 0) + i.eff;
    if (v.mode === "duree" && i.valid) anyDur[dk] = true;
    i.runs.forEach((rn) => (runs[rn.dk] = runs[rn.dk] || []).push(rn));
  }));
  const t = today();
  const cases = [];
  for (let d = new Date(first); d <= last; d = addDays(d, 1)) {
    const dk = key(d), inP = d >= p.start && d <= p.end, h = hrs[dk], a = st.DAYS[dk]?.astreinte;
    cases.push(
      <Pressable key={dk} onPress={() => { modifier(() => { st.curDate = dk; }); router.navigate("/"); }}
        accessibilityLabel={d.getDate() + (holidayName(dk) ? ", " + holidayName(dk) : "") + (h ? ", " + fmtH(h) : "")}
        style={{ width: "14.28%", padding: 2, opacity: inP ? 1 : 0.35 }}>
        <View style={{ borderRadius: 6, padding: 4, minHeight: 58, backgroundColor: C.sunk, borderWidth: 1,
          borderColor: dk === t ? C.night : isSpecial(dk) ? C.nightSoft : C.line }}>
          <Text style={{ color: isSpecial(dk) ? C.night : C.ink, fontSize: 13, fontWeight: "600" }}>{d.getDate()}</Text>
          <View style={{ height: 5, backgroundColor: C.line, borderRadius: 2, marginVertical: 3, overflow: "hidden" }}>
            {(runs[dk] || []).map((rn, j) => (
              <View key={j} style={{ position: "absolute", top: 0, bottom: 0, left: rn.from / 14.4 + "%",
                width: (rn.to - rn.from) / 14.4 + "%", backgroundColor: rn.n ? C.night : C.day }} />
            ))}
            {anyDur[dk] && !(runs[dk] || []).length && <View style={{ flex: 1, backgroundColor: C.muted }} />}
          </View>
          <Text style={{ color: C.ink, fontSize: 11 }}>{h ? fmtH(h).replace(" h 00", " h") : ""}</Text>
          {(a === "oui" || a === "non") && <Text style={{ color: a === "oui" ? C.ok : C.danger, fontSize: 10 }}>Astr.</Text>}
        </View>
      </Pressable>,
    );
  }
  return (
    <View>
      <View style={{ flexDirection: "row" }}>
        {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((j) => (
          <Text key={j} style={[s.muted, { width: "14.28%", textAlign: "center", fontSize: 12 }]}>{j}</Text>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{cases}</View>
    </View>
  );
}
