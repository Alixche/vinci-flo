// Dates, formats et jours fériés (repris de l'appli web).

export const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
export const MOIS_C = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
export const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

export const pad = (n: number) => String(n).padStart(2, "0");
export const key = (d: Date) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const dkAdd = (dk: string, n: number) => key(addDays(parse(dk), n));
export const dim = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export const today = () => key(new Date());

// "08:30" -> 510 minutes
export const hm = (s: string) => {
  const [a, b] = String(s || "0:0").split(":").map(Number);
  return a * 60 + b;
};
// 510 -> "8 h 30"
export const fmtH = (min: number) => {
  min = Math.round(min);
  const h = Math.floor(min / 60), m = min % 60;
  return h + " h " + pad(m);
};
// minutes -> heures décimales (2 chiffres)
export const dec = (min: number) => Math.round((min / 60) * 100) / 100;
export const uid = () => Math.random().toString(36).slice(2, 10);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// "7,5" ou "7h30" -> 7.5 heures
export function parseDur(s: string) {
  s = String(s || "").trim().toLowerCase();
  if (!s) return 0;
  const m = s.match(/^(\d+)\s*[h:]\s*(\d{0,2})$/);
  if (m) return +m[1] + (+m[2] || 0) / 60;
  const v = parseFloat(s.replace(",", "."));
  return isFinite(v) && v > 0 ? v : 0;
}
export const showDur = (h?: number) => (h ? String(Math.round(h * 100) / 100).replace(".", ",") : "");

// Saisie d'une heure au clavier : "830" -> "08:30", "1745" -> "17:45"
export function normTime(s: string): string {
  const d = s.replace(/\D/g, "").slice(0, 4);
  if (d.length < 3) return d;
  const h = d.length === 3 ? d.slice(0, 1) : d.slice(0, 2);
  const m = d.slice(-2);
  return pad(Math.min(+h, 23)) + ":" + pad(Math.min(+m, 59));
}
export const validTime = (s?: string) => !!s && /^\d{2}:\d{2}$/.test(s);

// "19/11/2026" <-> "2026-11-19"
export const toFr = (dk: string) => dk.split("-").reverse().join("/");
export function fromFr(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const dk = m[3] + "-" + pad(+m[2]) + "-" + pad(+m[1]);
  return key(parse(dk)) === dk ? dk : null;
}

// ----- Jours fériés -----
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
    f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}
const holCache: Record<string, Record<string, string>> = {};
export function holidays(y: number, pentecote: boolean) {
  const ck = y + ":" + pentecote;
  if (holCache[ck]) return holCache[ck];
  const H: Record<string, string> = {};
  ([[1, 1, "Jour de l’an"], [5, 1, "Fête du travail"], [5, 8, "Victoire 1945"], [7, 14, "Fête nationale"],
    [8, 15, "Assomption"], [11, 1, "Toussaint"], [11, 11, "Armistice"], [12, 25, "Noël"]] as [number, number, string][])
    .forEach(([m, d, n]) => (H[y + "-" + pad(m) + "-" + pad(d)] = n));
  const e = easter(y);
  H[key(addDays(e, 1))] = "Lundi de Pâques";
  H[key(addDays(e, 39))] = "Ascension";
  if (pentecote) H[key(addDays(e, 50))] = "Lundi de Pentecôte";
  return (holCache[ck] = H);
}
export const isSunday = (dk: string) => parse(dk).getDay() === 0;
export const isWeekend = (dk: string) => {
  const g = parse(dk).getDay();
  return g === 0 || g === 6;
};
