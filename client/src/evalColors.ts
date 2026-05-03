import type { EvalTipo } from "./types";

export const evalDotClass: Record<EvalTipo, string> = {
  prueba: "bg-sky-500",
  certamen: "bg-violet-500",
  trabajo: "bg-amber-500",
  solemne: "bg-rose-500",
  otro: "bg-slate-500",
};

export const evalBadgeClass: Record<EvalTipo, string> = {
  prueba: "bg-sky-100 text-sky-900 border-sky-200",
  certamen: "bg-violet-100 text-violet-900 border-violet-200",
  trabajo: "bg-amber-100 text-amber-900 border-amber-200",
  solemne: "bg-rose-100 text-rose-900 border-rose-200",
  otro: "bg-slate-100 text-slate-800 border-slate-200",
};
