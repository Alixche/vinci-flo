// Couleurs et petits composants partagés par les écrans.
import { ReactNode, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { goalInfo, periodFor, periodLabel, summary } from "./calculs";
import { fmtH, today } from "./dates";
import { useStore } from "./store";

export const C = {
  bg: "#10131A", surface: "#191E2A", sunk: "#141823", ink: "#E7EAF1", muted: "#9AA2B5", line: "#2B3244",
  day: "#F4B63F", daySoft: "#3A2F17", night: "#8494F2", nightSoft: "#232A4A", ok: "#5FD39A", danger: "#F2867E",
  band: "#232A3B", bandMuted: "#A3ABBE",
};

// ----- Message temporaire en bas de l'écran -----
let messageActuel = "";
const abonnesMsg = new Set<(m: string) => void>();
let minuteurMsg: ReturnType<typeof setTimeout> | undefined;
export function toast(m: string) {
  if (!m) return;
  messageActuel = m;
  abonnesMsg.forEach((f) => f(m));
  clearTimeout(minuteurMsg);
  minuteurMsg = setTimeout(() => { messageActuel = ""; abonnesMsg.forEach((f) => f("")); }, 3500);
}
export function Toast() {
  const [m, setM] = useState(messageActuel);
  useEffect(() => { abonnesMsg.add(setM); return () => { abonnesMsg.delete(setM); }; }, []);
  if (!m) return null;
  return <View style={s.toast} pointerEvents="none"><Text style={s.toastTxt}>{m}</Text></View>;
}

// ----- Bandeau du haut : période et total d'heures -----
export function Bandeau({ dk }: { dk: string }) {
  useStore();
  const p = periodFor(dk), r = summary(p), g = goalInfo(r);
  const t = today(), enCours = p.s <= t && t <= p.e;
  return (
    <View style={s.band}>
      <Text style={s.bandLabel}>{(enCours ? "Période en cours, " : "Période ") + periodLabel(p)}</Text>
      <View style={s.rowBetween}>
        <Text style={s.bandHours}>{fmtH(r.min)}</Text>
        {g && <Text style={[s.bandLabel, g.done && { color: C.ok }]}>{g.short}</Text>}
      </View>
      {g && <View style={s.bar}><View style={[s.barIn, { width: g.pct + "%" }, g.done && { backgroundColor: C.ok }]} /></View>}
    </View>
  );
}

// ----- Composants de base -----
export function Panel({ titre, children }: { titre?: string; children: ReactNode }) {
  return (
    <View style={s.panel}>
      {titre ? <Text style={s.h3}>{titre}</Text> : null}
      {children}
    </View>
  );
}

export function Btn({ titre, onPress, ghost, petit, danger, disabled }:
  { titre: string; onPress: () => void; ghost?: boolean; petit?: boolean; danger?: boolean; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled}
      style={({ pressed }) => [s.btn, ghost && s.btnGhost, petit && s.btnPetit, (pressed || disabled) && { opacity: 0.6 }]}>
      <Text style={[s.btnTxt, ghost && { color: C.ink }, danger && { color: C.danger }]}>{titre}</Text>
    </Pressable>
  );
}

export function Lien({ titre, onPress, danger }: { titre: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} hitSlop={8}>
      <Text style={[s.lien, danger && { color: C.danger }]}>{titre}</Text>
    </Pressable>
  );
}

// Boutons côte à côte, un seul choisi.
export function Seg<T extends string>({ options, valeur, onChange }:
  { options: [T, string][]; valeur: T; onChange: (v: T) => void }) {
  return (
    <View style={s.seg}>
      {options.map(([v, l]) => (
        <Pressable key={v} onPress={() => onChange(v)} style={[s.segBtn, v === valeur && s.segOn]}>
          <Text style={[s.segTxt, v === valeur && { color: "#10131A" }]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Champ({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={[{ flex: 1, gap: 4 }, style]}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor={C.muted} {...props} style={s.inp} />
    </View>
  );
}

export function Case({ label, valeur, onChange }: { label: string; valeur: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!valeur)} style={s.case}>
      <View style={[s.caseBox, valeur && s.caseOn]}>{valeur && <Text style={s.caseCoche}>✓</Text>}</View>
      <Text style={s.txt}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: C.bg },
  contenu: { padding: 16, gap: 14, paddingBottom: 40 },
  txt: { color: C.ink, fontSize: 15 },
  muted: { color: C.muted, fontSize: 14 },
  h2: { color: C.ink, fontSize: 24, fontWeight: "700" },
  h3: { color: C.ink, fontSize: 18, fontWeight: "700", marginBottom: 10 },
  label: { color: C.muted, fontSize: 13 },
  row: { flexDirection: "row", gap: 10, alignItems: "center", flexWrap: "wrap" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  band: { backgroundColor: C.band, paddingHorizontal: 16, paddingVertical: 10 },
  bandLabel: { color: C.bandMuted, fontSize: 13 },
  bandHours: { color: "#F1F3F8", fontSize: 26, fontWeight: "700" },
  bar: { height: 5, borderRadius: 3, backgroundColor: C.line, marginTop: 6, overflow: "hidden" },
  barIn: { height: 5, backgroundColor: C.night },
  panel: { backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 14 },
  btn: { backgroundColor: C.ink, borderRadius: 8, paddingVertical: 11, paddingHorizontal: 16, alignItems: "center" },
  btnGhost: { backgroundColor: "transparent", borderWidth: 1, borderColor: C.line },
  btnPetit: { paddingVertical: 8, paddingHorizontal: 12 },
  btnTxt: { color: C.bg, fontSize: 15, fontWeight: "600" },
  lien: { color: C.night, fontSize: 15, fontWeight: "600" },
  seg: { flexDirection: "row", borderRadius: 8, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  segBtn: { flex: 1, paddingVertical: 9, paddingHorizontal: 10, alignItems: "center" },
  segOn: { backgroundColor: C.night },
  segTxt: { color: C.ink, fontSize: 14, fontWeight: "600" },
  inp: { backgroundColor: C.sunk, borderWidth: 1, borderColor: C.line, borderRadius: 8, color: C.ink, fontSize: 16, paddingHorizontal: 12, paddingVertical: 10 },
  case: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  caseBox: { width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: C.muted, alignItems: "center", justifyContent: "center" },
  caseOn: { backgroundColor: C.night, borderColor: C.night },
  caseCoche: { color: "#10131A", fontSize: 14, fontWeight: "800" },
  err: { color: C.danger, fontSize: 14 },
  toast: { position: "absolute", left: 20, right: 20, bottom: 24, backgroundColor: C.ink, borderRadius: 10, padding: 12 },
  toastTxt: { color: C.bg, fontSize: 15, textAlign: "center" },
});
