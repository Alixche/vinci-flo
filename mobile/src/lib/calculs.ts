// Moteur de calcul : heures jour/nuit, paniers, périodes, objectif (repris de l'appli web).
import { addDays, dim, dkAdd, fmtH, hm, holidays, isSunday, isWeekend, key, MOIS_C, parse, today } from "./dates";
import { st, Vacation } from "./store";

export const holidayName = (dk: string) => holidays(+dk.slice(0, 4), st.S.pentecote)[dk] || null;
export const isSpecial = (dk: string) => isSunday(dk) || !!holidayName(dk);

export type Run = { dk: string; from: number; to: number; n: boolean };
export type Info = {
  dur: number; eff: number; dayMin: number; nightMin: number; runs: Run[];
  valid: boolean; nuit?: boolean; overnight?: boolean; panier: boolean; panierAuto: boolean;
};

function isNightTod(t: number, ns: number, ne: number) {
  return ns > ne ? t >= ns || t < ne : ns === ne ? false : t >= ns && t < ne;
}
function finish(o: Omit<Info, "panier" | "panierAuto">, v: Vacation): Info {
  const panierAuto = o.eff > 360; // plus de 6 h
  const panier = v.panier === true || v.panier === false ? v.panier : panierAuto;
  return { ...o, panierAuto, panier };
}

export function vacInfo(dk: string, v: Vacation): Info {
  if (v.mode === "duree") {
    const dur = Math.max(0, Math.round((+(v.duree || 0)) * 60));
    const n = v.nuit === true || v.nuit === false ? v.nuit : isSpecial(dk);
    return finish({ dur, eff: dur, dayMin: n ? 0 : dur, nightMin: n ? dur : 0, runs: [], valid: dur > 0, nuit: n }, v);
  }
  if (!v.debut || !v.fin || v.debut === v.fin) return finish({ dur: 0, eff: 0, dayMin: 0, nightMin: 0, runs: [], valid: false }, v);
  const s = hm(v.debut), e = hm(v.fin), dur = e > s ? e - s : e + 1440 - s;
  const ns = hm(st.S.nuitDebut), ne = hm(st.S.nuitFin), base = parse(dk);
  const sp: Record<number, [string, boolean]> = {};
  let day = 0, night = 0, cur: Run | null = null;
  const runs: Run[] = [];
  for (let i = 0; i < dur; i++) {
    const t = s + i, off = Math.floor(t / 1440), tod = t % 1440;
    if (!(off in sp)) {
      const k2 = off ? key(addDays(base, off)) : dk;
      sp[off] = [k2, isSpecial(k2)];
    }
    const [k2, spc] = sp[off];
    const n = spc || isNightTod(tod, ns, ne);
    if (n) night++; else day++;
    if (cur && cur.dk === k2 && cur.n === n && cur.to === tod) cur.to = tod + 1;
    else { cur = { dk: k2, from: tod, to: tod + 1, n }; runs.push(cur); }
  }
  const pause = Math.min(Math.max(+(v.pause || 0), 0), dur), eff = dur - pause, f = dur ? eff / dur : 0;
  return finish({ dur, eff, dayMin: day * f, nightMin: night * f, runs, valid: true, overnight: e <= s, nuit: night > day }, v);
}

// ----- Périodes -----
// Automatiques (du jour S.paieDebut au jour d'avant le mois suivant) ou sur mesure
// (S.periodes). Chaque jour appartient toujours à une et une seule période.
export type Periode = { s: string; e: string; start: Date; end: Date; custom: boolean };

function startDay() { return Math.min(Math.max(Math.round(+st.S.paieDebut) || 1, 1), 31); }
function ruleStartIn(y: number, m: number) { return new Date(y, m, Math.min(startDay(), dim(y, m))); }
function rulePeriod(dk: string) {
  const d = parse(dk);
  let y = d.getFullYear(), m = d.getMonth();
  if (d < ruleStartIn(y, m)) { m--; if (m < 0) { m = 11; y--; } }
  let ny = y, nm = m + 1;
  if (nm > 11) { nm = 0; ny++; }
  return { s: key(ruleStartIn(y, m)), e: key(addDays(ruleStartIn(ny, nm), -1)) };
}
function customList() {
  return (Array.isArray(st.S.periodes) ? st.S.periodes : []).filter((p) => p && p.debut && p.fin && p.debut <= p.fin);
}
function makePeriod(s: string, e: string, custom: boolean): Periode {
  return { s, e, start: parse(s), end: parse(e), custom };
}
export function periodFor(dk: string): Periode {
  const list = customList();
  const c = list.find((p) => p.debut <= dk && dk <= p.fin);
  if (c) return makePeriod(c.debut, c.fin, true);
  let { s, e } = rulePeriod(dk);
  list.forEach((p) => {
    if (p.fin < dk && p.fin >= s) s = dkAdd(p.fin, 1);
    if (p.debut > dk && p.debut <= e) e = dkAdd(p.debut, -1);
  });
  return makePeriod(s, e, false);
}
export const prevPeriod = (p: Periode) => periodFor(dkAdd(p.s, -1));
export const nextPeriod = (p: Periode) => periodFor(dkAdd(p.e, 1));

export function setCustomPeriod(a: string, b: string) {
  const out: { debut: string; fin: string }[] = [];
  customList().forEach((p) => {
    if (p.fin < a || p.debut > b) { out.push(p); return; }
    if (p.debut < a) out.push({ debut: p.debut, fin: dkAdd(a, -1) });
    if (p.fin > b) out.push({ debut: dkAdd(b, 1), fin: p.fin });
  });
  out.push({ debut: a, fin: b });
  st.S.periodes = out.sort((x, y) => x.debut.localeCompare(y.debut));
}
export function removeCustomPeriod(p: Periode) {
  st.S.periodes = customList().filter((c) => !(c.debut === p.s && c.fin === p.e));
}
// Toutes les périodes, de la plus récente à la plus ancienne.
export function allPeriods() {
  const ks = Object.keys(st.DAYS).sort(), t = today();
  const first = [ks[0] || t, t].sort()[0], last = [ks[ks.length - 1] || t, t].sort()[1];
  const out: Periode[] = [];
  let p = periodFor(first);
  while (out.length < 240) { out.push(p); if (p.e >= last) break; p = nextPeriod(p); }
  return out.reverse();
}
export function periodDays(p: Periode) {
  const o: string[] = [];
  for (let d = new Date(p.start); d <= p.end; d = addDays(d, 1)) o.push(key(d));
  return o;
}
const shortDate = (d: Date) => (d.getDate() === 1 ? "1er" : d.getDate()) + " " + MOIS_C[d.getMonth()];
export function periodLabel(p: Periode, withYear?: boolean) {
  const sameY = p.start.getFullYear() === p.end.getFullYear();
  return "du " + shortDate(p.start) + (sameY ? "" : " " + p.start.getFullYear()) + " au " + shortDate(p.end) +
    (withYear || !sameY ? " " + p.end.getFullYear() : "");
}

export type Resume = {
  p: Periode; dayMin: number; nightMin: number; min: number; paniers: number; jours: number;
  astr: { none: number; non: number; oui: number };
  lines: { dk: string; v: Vacation; i: Info }[];
  cats: Record<string, number>;
};
export function summary(p: Periode): Resume {
  const r: Resume = { p, dayMin: 0, nightMin: 0, min: 0, paniers: 0, jours: 0, astr: { none: 0, non: 0, oui: 0 }, lines: [], cats: {} };
  for (const dk of periodDays(p)) {
    const day = st.DAYS[dk];
    let worked = false;
    (day?.vacations || []).forEach((v) => {
      const i = vacInfo(dk, v);
      r.dayMin += i.dayMin; r.nightMin += i.nightMin;
      if (i.panier) r.paniers++;
      if (i.eff > 0) worked = true;
      const c = v.categorie || "Sans activité";
      r.cats[c] = (r.cats[c] || 0) + i.eff;
      r.lines.push({ dk, v, i });
    });
    if (worked) r.jours++;
    if (isWeekend(dk)) r.astr[day?.astreinte || "none"]++;
  }
  r.min = r.dayMin + r.nightMin;
  return r;
}

export function goalInfo(r: Resume) {
  const oH = +st.S.objHeures || 0;
  if (!(oH > 0)) return null;
  const left = oH * 60 - r.min;
  return {
    pct: Math.min(100, (r.min / (oH * 60)) * 100),
    done: left <= 0,
    target: oH + " h",
    text: left <= 0
      ? "Objectif d’heures atteint" + (left < 0 ? ", dépassé de " + fmtH(-left) : "") + "."
      : "Encore " + fmtH(left) + " pour atteindre l’objectif.",
    short: left <= 0 ? "Objectif atteint" : "Reste " + fmtH(left),
  };
}
