import { addDays, format, isBefore, isEqual, parseISO } from "date-fns";
import type { Evaluacion } from "./types";

/** Fin inclusive del período (misma que inicio si no hay límite). */
export function evalEndDate(e: Evaluacion): string {
  const start = e.fecha.slice(0, 10);
  const lim = e.fecha_limite?.slice(0, 10);
  if (!lim || lim < start) return start;
  return lim;
}

/** ¿El día `iso` (yyyy-MM-dd) cae dentro del período de la evaluación? */
export function evalCoversDay(e: Evaluacion, iso: string): boolean {
  const start = e.fecha.slice(0, 10);
  const end = evalEndDate(e);
  return iso >= start && iso <= end;
}

/** Mapa día ISO → evaluaciones que cubren ese día (para calendario y modal). */
export function evaluacionesPorDia(evals: Evaluacion[]): Record<string, Evaluacion[]> {
  const m: Record<string, Evaluacion[]> = {};
  for (const ev of evals) {
    const start = ev.fecha.slice(0, 10);
    const end = evalEndDate(ev);
    let d = parseISO(start);
    const endD = parseISO(end);
    while (isBefore(d, endD) || isEqual(d, endD)) {
      const k = format(d, "yyyy-MM-dd");
      (m[k] ??= []).push(ev);
      d = addDays(d, 1);
    }
  }
  return m;
}

/** ¿Hay alguna evaluación que cubra un día estrictamente entre inicio y fin? (para estilo “medio” del rango). */
export function dayIsStrictlyInsideSomeRange(iso: string, evals: Evaluacion[]): boolean {
  for (const ev of evals) {
    const start = ev.fecha.slice(0, 10);
    const end = evalEndDate(ev);
    if (start < iso && iso < end) return true;
  }
  return false;
}

/** ¿Es inicio o fin de algún rango de más de un día? */
export function dayIsRangeEdge(iso: string, evals: Evaluacion[]): { start: boolean; end: boolean } {
  let start = false;
  let end = false;
  for (const ev of evals) {
    const s = ev.fecha.slice(0, 10);
    const e = evalEndDate(ev);
    if (s !== e) {
      if (iso === s) start = true;
      if (iso === e) end = true;
    }
  }
  return { start, end };
}
