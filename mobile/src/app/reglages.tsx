// Écran Réglages : objectif, activités, nuit et périodes, sauvegarde en ligne.
import { useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { cloud, connecter, deconnecter } from "../lib/cloud";
import { normTime, validTime } from "../lib/dates";
import { modifier, st, useStore } from "../lib/store";
import { Bandeau, Btn, C, Case, Champ, Lien, Panel, s, toast } from "../lib/ui";

export default function Reglages() {
  useStore();
  const [obj, setObj] = useState(st.S.objHeures ? String(st.S.objHeures) : "");
  const [nd, setNd] = useState(st.S.nuitDebut);
  const [nf, setNf] = useState(st.S.nuitFin);
  const [pd, setPd] = useState(String(st.S.paieDebut));
  const [cat, setCat] = useState("");
  const [err, setErr] = useState("");

  function heureNuit(t: string, set: (t: string) => void, k: "nuitDebut" | "nuitFin") {
    const n = normTime(t);
    if (!validTime(n)) return setErr("Indiquez le début et la fin de la nuit (ex. 22:00).");
    setErr(""); set(n);
    modifier(() => { st.S[k] = n; });
  }
  function jourDebut(t: string) {
    setPd(t);
    const n = Math.round(+t);
    if (!(n >= 1 && n <= 31)) return setErr("Le jour de début des périodes doit être compris entre 1 et 31.");
    setErr("");
    modifier(() => { st.S.paieDebut = n; });
  }
  function ajouterCat() {
    const n = cat.trim();
    if (!n) return;
    if (st.S.categories.some((c) => c.toLowerCase() === n.toLowerCase())) return toast("« " + n + " » existe déjà");
    modifier(() => { st.S.categories.push(n); });
    setCat("");
    toast("« " + n + " » ajoutée");
  }

  return (
    <SafeAreaView style={s.ecran} edges={["top"]}>
      <Bandeau dk={st.curDate} />
      <ScrollView contentContainerStyle={s.contenu} keyboardShouldPersistTaps="handled">
        <Text style={s.h2}>Réglages</Text>

        <Panel titre="Sauvegarde en ligne">
          <SauvegardeEnLigne />
        </Panel>

        <Panel titre="Objectif d’heures">
          <Champ label="Heures visées par période" value={obj} placeholder="Aucun" keyboardType="number-pad"
            onChangeText={(t) => { setObj(t); modifier(() => { st.S.objHeures = +t || 0; }); }} />
          <Text style={[s.muted, { marginTop: 8 }]}>Le bandeau du haut et l’écran Mois indiquent ce qu’il reste à faire.</Text>
        </Panel>

        <Panel titre="Activités">
          {!st.S.categories.length && <Text style={s.muted}>Aucune activité enregistrée.</Text>}
          {st.S.categories.map((c, i) => (
            <View key={c} style={[s.rowBetween, { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }]}>
              <Text style={s.txt}>{c}</Text>
              <Lien titre="Retirer" danger onPress={() => {
                modifier(() => { st.S.categories.splice(i, 1); if (st.S.lastCat === c) st.S.lastCat = ""; });
                toast("« " + c + " » retirée de la liste");
              }} />
            </View>
          ))}
          <View style={[s.row, { marginTop: 10, flexWrap: "nowrap", alignItems: "flex-end" }]}>
            <Champ label="Nouvelle activité" value={cat} onChangeText={setCat} onSubmitEditing={ajouterCat} placeholder="ex. Pousseur" />
            <Btn titre="Ajouter" petit onPress={ajouterCat} />
          </View>
        </Panel>

        <Panel titre="Nuit et périodes">
          <View style={[s.row, { flexWrap: "nowrap" }]}>
            <Champ label="Début de la nuit" value={nd} onChangeText={setNd} onEndEditing={() => heureNuit(nd, setNd, "nuitDebut")}
              keyboardType="numbers-and-punctuation" maxLength={5} />
            <Champ label="Fin de la nuit" value={nf} onChangeText={setNf} onEndEditing={() => heureNuit(nf, setNf, "nuitFin")}
              keyboardType="numbers-and-punctuation" maxLength={5} />
          </View>
          <Champ label="Par défaut, une période commence le jour" value={pd} onChangeText={jourDebut}
            keyboardType="number-pad" maxLength={2} style={{ marginTop: 10 }} />
          <View style={{ marginTop: 8 }}>
            <Case label="Lundi de Pentecôte férié" valeur={st.S.pentecote} onChange={(v) => modifier(() => { st.S.pentecote = v; })} />
          </View>
          <Text style={[s.muted, { marginTop: 8 }]}>
            21 : périodes du 21 au 20 du mois suivant. 1 : mois civil. Pour une période différente (ex. du 19 novembre au 31 décembre), modifiez ses dates dans l’écran Mois.
          </Text>
          {!!err && <Text style={[s.err, { marginTop: 8 }]}>{err}</Text>}
        </Panel>
      </ScrollView>
    </SafeAreaView>
  );
}

function SauvegardeEnLigne() {
  if (!cloud.dispo) return <Text style={s.muted}>Sauvegarde en ligne indisponible pour le moment.</Text>;
  if (cloud.uid) {
    const etat = cloud.statut === "erreur" ? "Envoi en attente : il partira avec du réseau."
      : cloud.statut === "attente" ? "Envoi en cours…" : "Chaque modification est copiée en ligne.";
    return (
      <View style={{ gap: 10 }}>
        <Text style={s.txt}>{"Activée pour " + cloud.email + "."}</Text>
        <Text style={[s.muted, cloud.statut === "ok" && { color: C.ok }]}>{etat}</Text>
        <Btn titre="Arrêter la sauvegarde en ligne" ghost petit onPress={arreter} />
      </View>
    );
  }
  if (cloud.lien) {
    return (
      <View style={{ gap: 10 }}>
        <Text style={s.txt}>Activée. Pas de réseau pour l’instant : vos données partiront dès qu’il reviendra.</Text>
        <Btn titre="Arrêter la sauvegarde en ligne" ghost petit onPress={arreter} />
      </View>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      <Text style={s.muted}>Désactivée : vos données sont seulement sur ce téléphone.</Text>
      <Btn titre={cloud.occupe ? "Connexion…" : "Activer la sauvegarde en ligne"} disabled={cloud.occupe}
        onPress={async () => toast(await connecter())} />
    </View>
  );
}

function arreter() {
  Alert.alert("Arrêter la sauvegarde en ligne ?", "Vos données restent sur le téléphone et en ligne.", [
    { text: "Annuler", style: "cancel" },
    { text: "Arrêter", style: "destructive", onPress: () => { deconnecter(); } },
  ]);
}
