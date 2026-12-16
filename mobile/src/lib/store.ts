// État de l'application, enregistré dans le téléphone (AsyncStorage).
// Même format que l'appli web : { settings, days }.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { today } from "./dates";

export type Vacation = {
  id: string;
  mode: "horaires" | "duree";
  categorie: string;
  note: string;
  debut?: string;
  fin?: string;
  pause?: number;
  duree?: number;
  nuit?: boolean;
  panier?: boolean;
};
export type Day = { date: string; vacations: Vacation[]; astreinte: "none" | "non" | "oui" };
export type Settings = {
  nuitDebut: string;
  nuitFin: string;
  paieDebut: number;
  periodes: { debut: string; fin: string }[];
  pentecote: boolean;
  objHeures: number;
  categories: string[];
  lastCat: string;
};

export const DEF: Settings = {
  nuitDebut: "22:00", nuitFin: "06:00", paieDebut: 21, periodes: [], pentecote: true,
  objHeures: 0, categories: ["Maintenance", "Bateau", "Barge"], lastCat: "",
};
const OLD_KEYS = ["tauxJour", "tauxNuit", "panier", "astrEff", "astrNon", "objMontant", "paieFin"];
const CLE = "mes-vacations-v1";

export const st = {
  S: structuredClone(DEF) as Settings,
  DAYS: {} as Record<string, Day>,
  curDate: today(), // jour ouvert dans l'écran Journée
  selDk: today(),   // jour qui sert à choisir la période dans l'écran Mois
  pret: false,      // vrai une fois les données du téléphone chargées
};

// ----- Prévenir les écrans qu'il faut se redessiner -----
let version = 0;
const abonnes = new Set<() => void>();
export function notifier() {
  version++;
  abonnes.forEach((f) => f());
}
export function useStore() {
  useSyncExternalStore(
    (f) => (abonnes.add(f), () => abonnes.delete(f)),
    () => version,
  );
  return st;
}

// ----- Chargement et enregistrement -----
export function mergeSettings(o?: Partial<Settings> | null): Settings {
  const s: any = { ...structuredClone(DEF), ...(o || {}) };
  if (!Array.isArray(s.categories)) s.categories = [...DEF.categories];
  if (!Array.isArray(s.periodes)) s.periodes = [];
  OLD_KEYS.forEach((k) => delete s[k]);
  return s;
}

export async function charger() {
  try {
    const j = JSON.parse((await AsyncStorage.getItem(CLE)) || "null");
    if (j) {
      st.S = mergeSettings(j.settings);
      st.DAYS = j.days || {};
    }
  } catch (e) {}
  st.pret = true;
  notifier();
}

// Fonction appelée après chaque enregistrement (branchée par cloud.ts).
let apresEnregistrement: () => void = () => {};
export function surEnregistrement(f: () => void) {
  apresEnregistrement = f;
}

let minuteur: ReturnType<typeof setTimeout> | undefined;
export function enregistrer() {
  if (!st.pret) return; // ne jamais écraser les données avant de les avoir lues
  clearTimeout(minuteur);
  minuteur = setTimeout(async () => {
    try {
      await AsyncStorage.setItem(CLE, JSON.stringify({ settings: st.S, days: st.DAYS }));
    } catch (e) {}
    apresEnregistrement();
  }, 400);
}

// Modifie l'état, redessine les écrans et enregistre.
export function modifier(f: () => void) {
  f();
  nettoyer();
  notifier();
  enregistrer();
}

// Retire les journées vides (ni activité ni astreinte), sauf celle ouverte.
function nettoyer() {
  for (const dk of Object.keys(st.DAYS)) {
    const d = st.DAYS[dk];
    if (dk !== st.curDate && !d.vacations.length && (d.astreinte || "none") === "none") delete st.DAYS[dk];
  }
}

export function jour(dk: string, creer: true): Day;
export function jour(dk: string, creer?: false): Day | undefined;
export function jour(dk: string, creer?: boolean) {
  if (!st.DAYS[dk] && creer) st.DAYS[dk] = { date: dk, vacations: [], astreinte: "none" };
  return st.DAYS[dk];
}
