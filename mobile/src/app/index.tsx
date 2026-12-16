// Écran Journée : saisie des activités du jour.
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { holidayName, vacInfo } from "../lib/calculs";
import { addDays, cap, fmtH, isSunday, isWeekend, JOURS, key, MOIS, normTime, parse, parseDur, showDur, today, uid, validTime } from "../lib/dates";
import { Day, jour, modifier, st, useStore, Vacation } from "../lib/store";
import { Bandeau, C, Case, Champ, Lien, Panel, s, Seg, toast } from "../lib/ui";

export default function Journee() {
  useStore();
  const dk = st.curDate, d = parse(dk);
  const vacs = st.DAYS[dk]?.vacations || [];
  const hol = holidayName(dk);
  const total = vacs.reduce((t, v) => t + vacInfo(dk, v).eff, 0);
  const allerA = (n: number) => modifier(() => { st.curDate = key(addDays(parse(dk), n)); });

  function ajouter() {
    modifier(() => {
      const day = jour(dk, true), last = day.vacations[day.vacations.length - 1];
      day.vacations.push({
        id: uid(), mode: last?.mode || "horaires", categorie: st.S.lastCat || "",
        debut: last && last.mode !== "duree" ? last.fin || "" : "", fin: "", pause: 0, note: "",
      });
    });
  }

  return (
    <SafeAreaView style={s.ecran} edges={["top"]}>
      <Bandeau dk={dk} />
      <ScrollView contentContainerStyle={s.contenu} keyboardShouldPersistTaps="handled">
        <View style={s.rowBetween}>
          <Fleche t="‹" onPress={() => allerA(-1)} />
          <View style={{ alignItems: "center" }}>
            <Text style={s.h2}>{cap(JOURS[d.getDay()]) + " " + d.getDate() + " " + MOIS[d.getMonth()]}</Text>
            <Text style={s.muted}>{d.getFullYear()}</Text>
          </View>
          <Fleche t="›" onPress={() => allerA(1)} />
        </View>
        {dk !== today() && (
          <View style={{ alignItems: "center" }}>
            <Lien titre="Revenir à aujourd’hui" onPress={() => modifier(() => { st.curDate = today(); })} />
          </View>
        )}
        {(hol || isSunday(dk)) && (
          <View style={[s.panel, { backgroundColor: C.nightSoft, padding: 10 }]}>
            <Text style={s.txt}>{(hol || "Dimanche") + " : heures comptées en nuit/dim./férié"}</Text>
          </View>
        )}

        {!vacs.length && (
          <Panel><Text style={[s.muted, { textAlign: "center" }]}>Aucune activité ce jour. Ajoutez-en une ci-dessous.</Text></Panel>
        )}
        {vacs.map((v, i) => <Activite key={v.id} dk={dk} v={v} index={i} />)}

        <Pressable onPress={ajouter} style={{ borderWidth: 2, borderStyle: "dashed", borderColor: C.line, borderRadius: 12, padding: 16, alignItems: "center" }}>
          <Text style={[s.txt, { fontWeight: "700" }]}>+ Ajouter une activité</Text>
        </Pressable>

        {isWeekend(dk) && (
          <Panel titre="Astreinte">
            <Seg<Day["astreinte"]>
              options={[["none", "Pas d’astreinte"], ["non", "Non effectuée"], ["oui", "Effectuée"]]}
              valeur={st.DAYS[dk]?.astreinte || "none"}
              onChange={(a) => modifier(() => { jour(dk, true).astreinte = a; })}
            />
          </Panel>
        )}

        <View style={[s.rowBetween, { paddingHorizontal: 4 }]}>
          <Text style={s.txt}>Total de la journée</Text>
          <Text style={[s.h2, { fontSize: 22 }]}>{fmtH(total)}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Fleche({ t, onPress }: { t: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={10}
      style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: C.ink, fontSize: 24 }}>{t}</Text>
    </Pressable>
  );
}

// ----- Une activité -----
function Activite({ dk, v, index }: { dk: string; v: Vacation; index: number }) {
  const [debut, setDebut] = useState(v.debut || "");
  const [fin, setFin] = useState(v.fin || "");
  const [pause, setPause] = useState(v.pause ? String(v.pause) : "");
  const [duree, setDuree] = useState(showDur(v.duree));
  const [note, setNote] = useState(v.note || "");
  const [nouvelle, setNouvelle] = useState<string | null>(null);
  const i = vacInfo(dk, v);
  const change = (f: () => void) => modifier(f);

  // Pendant la frappe : on enregistre dès que l'heure est complète (4 chiffres ou HH:MM).
  const tape = (txt: string, set: (t: string) => void, k: "debut" | "fin") => {
    set(txt);
    const n = normTime(txt), complet = txt.replace(/\D/g, "").length === 4 || /^\d{1,2}:\d{2}$/.test(txt);
    if (complet && validTime(n)) change(() => { v[k] = n; });
    else if (!txt) change(() => { v[k] = ""; });
  };
  // En quittant le champ : on remet l'heure au format 08:30.
  const heure = (txt: string, set: (t: string) => void, k: "debut" | "fin") => {
    const n = normTime(txt);
    if (validTime(n)) { set(n); change(() => { v[k] = n; }); }
    else set(v[k] || "");
  };

  const cats = [...st.S.categories];
  if (v.categorie && !cats.includes(v.categorie)) cats.push(v.categorie);

  function ajouterCat() {
    const n = (nouvelle || "").trim();
    if (!n) return;
    change(() => {
      if (!st.S.categories.some((c) => c.toLowerCase() === n.toLowerCase())) st.S.categories.push(n);
      const exact = st.S.categories.find((c) => c.toLowerCase() === n.toLowerCase())!;
      v.categorie = exact;
      st.S.lastCat = exact;
    });
    setNouvelle(null);
  }

  return (
    <View style={[s.panel, { gap: 12, borderLeftWidth: 4, borderLeftColor: i.valid && i.nuit ? C.night : C.day }]}>
      <Text style={s.label}>Activité</Text>
      <View style={[s.row, { gap: 8 }]}>
        {cats.map((c) => (
          <Pressable key={c} onPress={() => change(() => { v.categorie = c; st.S.lastCat = c; })}
            style={[puce, v.categorie === c && { backgroundColor: C.night, borderColor: C.night }]}>
            <Text style={{ color: v.categorie === c ? "#10131A" : C.ink, fontWeight: "600" }}>{c}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setNouvelle("")} style={puce}><Text style={{ color: C.night, fontWeight: "600" }}>+ Nouvelle</Text></Pressable>
      </View>
      {nouvelle !== null && (
        <View style={s.row}>
          <TextInput autoFocus value={nouvelle} onChangeText={setNouvelle} onSubmitEditing={ajouterCat}
            placeholder="Nom de la nouvelle activité" placeholderTextColor={C.muted} style={[s.inp, { flex: 1, minWidth: 160 }]} />
          <Lien titre="Ajouter" onPress={ajouterCat} />
          <Lien titre="Annuler" onPress={() => setNouvelle(null)} />
        </View>
      )}

      <Seg<Vacation["mode"]> options={[["horaires", "Horaires"], ["duree", "Durée"]]} valeur={v.mode}
        onChange={(m) => change(() => { v.mode = m; })} />

      {v.mode === "horaires" ? (
        <View style={[s.row, { flexWrap: "nowrap" }]}>
          <Champ label="Début" value={debut} onChangeText={(t) => tape(t, setDebut, "debut")} onEndEditing={() => heure(debut, setDebut, "debut")}
            placeholder="08:00" keyboardType="numbers-and-punctuation" maxLength={5} />
          <Champ label="Fin" value={fin} onChangeText={(t) => tape(t, setFin, "fin")} onEndEditing={() => heure(fin, setFin, "fin")}
            placeholder="16:00" keyboardType="numbers-and-punctuation" maxLength={5} />
          <Champ label="Pause (min)" value={pause} keyboardType="number-pad" placeholder="0"
            onChangeText={(t) => { setPause(t); change(() => { v.pause = Math.max(0, +t || 0); }); }} />
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <Champ label="Durée (h)" value={duree} placeholder="ex. 7,5 ou 7h30" keyboardType="numbers-and-punctuation"
            onChangeText={(t) => { setDuree(t); change(() => { v.duree = parseDur(t); }); }} />
          <Seg<"0" | "1"> options={[["0", "Jour"], ["1", "Nuit, dim., férié"]]} valeur={i.nuit ? "1" : "0"}
            onChange={(n) => change(() => { v.nuit = n === "1"; })} />
        </View>
      )}

      <Champ label="Remarques (optionnel)" value={note} multiline placeholder="Détails, observations…"
        onChangeText={(t) => { setNote(t); change(() => { v.note = t; }); }} />

      <Text style={s.muted}>
        {!i.valid
          ? v.mode === "duree" ? "Indiquez une durée." : "Indiquez l’heure de début et l’heure de fin."
          : fmtH(i.eff) + " travaillées" + (v.mode !== "duree"
            ? " (" + fmtH(i.dayMin) + " jour, " + fmtH(i.nightMin) + " nuit/dim./férié)" + (i.overnight ? ", fin le lendemain" : "")
            : "")}
      </Text>

      <View style={s.rowBetween}>
        <Case label="Panier repas" valeur={i.panier} onChange={(p) => change(() => { v.panier = p; })} />
        {v.panier === true || v.panier === false
          ? <Lien titre="Calcul auto" onPress={() => change(() => { delete v.panier; })} />
          : <Text style={s.muted}>{i.panierAuto ? "auto, plus de 6 h" : "auto"}</Text>}
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Lien titre="Supprimer" danger onPress={() => {
          change(() => { st.DAYS[dk].vacations.splice(index, 1); });
          toast("Activité supprimée");
        }} />
      </View>
    </View>
  );
}

const puce = { borderWidth: 1, borderColor: C.line, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12 } as const;
