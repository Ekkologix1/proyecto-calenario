import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  subMonths,
  startOfWeek,
} from "date-fns";
import { es as esLocale } from "date-fns/locale";
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import { Layout } from "../components/Layout";
import { DayModal } from "../components/DayModal";
import { evalDotClass } from "../evalColors";
import type { Evaluacion, Feriado } from "../types";
import {
  evalEndDate,
  evaluacionesPorDia,
  dayIsRangeEdge,
  dayIsStrictlyInsideSomeRange,
} from "../evalRange";

function toISO(d: Date) {
  return format(d, "yyyy-MM-dd");
}

function groupFeriados(feriados: Feriado[]) {
  const m: Record<string, Feriado[]> = {};
  for (const f of feriados) {
    const k = f.fecha.slice(0, 10);
    (m[k] ??= []).push(f);
  }
  return m;
}

function dedupeEvaluaciones(rows: Evaluacion[]): Evaluacion[] {
  const map = new Map<string, Evaluacion>();
  for (const r of rows) map.set(r.id, r);
  return [...map.values()];
}

function dualMonthTitle(left: Date, right: Date) {
  const yL = left.getFullYear();
  const yR = right.getFullYear();
  if (yL === yR) {
    return `${format(left, "MMMM", { locale: esLocale })} · ${format(right, "MMMM yyyy", { locale: esLocale })}`;
  }
  return `${format(left, "MMMM yyyy", { locale: esLocale })} · ${format(right, "MMMM yyyy", { locale: esLocale })}`;
}

export function CalendarPage() {
  const { token, user } = useAuth();
  const [viewStart, setViewStart] = useState(() => startOfMonth(new Date()));
  const [feriados, setFeriados] = useState<Feriado[]>([]);
  const [evals, setEvals] = useState<Evaluacion[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalDate, setModalDate] = useState<string | null>(null);
  const [soloDiasConEvaluacion, setSoloDiasConEvaluacion] = useState(false);
  const todayRef = useRef(new Date());
  const todayAnchor = todayRef.current;
  const loadGeneration = useRef(0);

  const leftMonthStart = viewStart;
  const rightMonthStart = addMonths(viewStart, 1);

  const goPrevMonth = useCallback(() => {
    setViewStart((d) => subMonths(d, 1));
  }, []);

  const goNextMonth = useCallback(() => {
    setViewStart((d) => addMonths(d, 1));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalDate) return;
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement)
        return;
      if (e.key === "ArrowLeft") goPrevMonth();
      if (e.key === "ArrowRight") goNextMonth();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goPrevMonth, goNextMonth, modalDate]);

  const load = useCallback(async () => {
    if (!token) return;
    const gen = ++loadGeneration.current;
    setLoadError(null);
    try {
      const segundo = addMonths(viewStart, 1);
      const ys = [...new Set([viewStart.getFullYear(), segundo.getFullYear()])];
      const parts = await Promise.all(
        ys.map(async (y) => {
          const [f, e] = await Promise.all([
            api.feriados(token, y),
            api.evaluaciones(token, y),
          ]);
          return { f, e };
        })
      );
      if (loadGeneration.current !== gen) return;
      setFeriados(parts.flatMap((p) => p.f));
      setEvals(dedupeEvaluaciones(parts.flatMap((p) => p.e)));
    } catch (err) {
      if (loadGeneration.current !== gen) return;
      setLoadError(err instanceof Error ? err.message : "Error al cargar");
    }
  }, [token, viewStart]);

  useEffect(() => {
    void load();
  }, [load]);

  const feriadoByDay = useMemo(() => groupFeriados(feriados), [feriados]);
  const evalByDay = useMemo(() => evaluacionesPorDia(evals), [evals]);

  const upcoming = useMemo(() => {
    const today = new Date();
    const start = toISO(today);
    const end = toISO(addDays(today, 2));
    return evals
      .filter((e) => {
        const desde = e.fecha.slice(0, 10);
        const hasta = evalEndDate(e);
        return desde <= end && hasta >= start;
      })
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora || "").localeCompare(b.hora || ""));
  }, [evals]);

  if (!token || !user) return null;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">
              Calendario{" "}
              <span className="text-indigo-700 capitalize">
                {dualMonthTitle(leftMonthStart, rightMonthStart)}
              </span>
            </h1>
            <p className="text-slate-600 text-sm mt-1">
              Dos meses por vista; flechas o teclado ← → avanzan un mes. Rangos con fecha límite.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
              onClick={() =>
                setViewStart(startOfMonth(new Date(leftMonthStart.getFullYear() - 1, leftMonthStart.getMonth(), 1)))
              }
            >
              ← Año
            </button>
            <button
              type="button"
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
              onClick={() => setViewStart(startOfMonth(new Date()))}
            >
              Hoy
            </button>
            <button
              type="button"
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
              onClick={() =>
                setViewStart(startOfMonth(new Date(leftMonthStart.getFullYear() + 1, leftMonthStart.getMonth(), 1)))
              }
            >
              Año →
            </button>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none border border-slate-200 rounded-lg px-3 py-2 bg-white">
              <input
                type="checkbox"
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                checked={soloDiasConEvaluacion}
                onChange={(e) => setSoloDiasConEvaluacion(e.target.checked)}
              />
              Solo días con evaluación
            </label>
          </div>
        </div>

        {loadError && (
          <p className="text-red-600 text-sm bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {loadError}
          </p>
        )}

        {upcoming.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm">
            <p className="font-medium text-amber-900 mb-2">
              Próximos 3 días (
              {format(new Date(), "d MMM", { locale: esLocale })} –{" "}
              {format(addDays(new Date(), 2), "d MMM", { locale: esLocale })})
            </p>
            <ul className="space-y-1 text-amber-900/90">
              {upcoming.map((e) => {
                const en = evalEndDate(e);
                const rango =
                  en !== e.fecha.slice(0, 10)
                    ? `${format(new Date(e.fecha + "T12:00:00"), "d MMM", { locale: esLocale })}–${format(new Date(en + "T12:00:00"), "d MMM", { locale: esLocale })}`
                    : format(new Date(e.fecha + "T12:00:00"), "EEE d MMM", { locale: esLocale });
                return (
                  <li key={e.id}>
                    <span className="font-medium">{e.titulo}</span> — {e.asignatura} · {rango}
                    {e.hora ? ` · ${e.hora}` : ""}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="relative">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={goPrevMonth}
            className="absolute left-0 top-1/2 z-10 -translate-y-1/2 -translate-x-1 sm:translate-x-0 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white/95 shadow-md text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-800"
          >
            <span className="text-xl leading-none" aria-hidden>
              ‹
            </span>
          </button>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={goNextMonth}
            className="absolute right-0 top-1/2 z-10 -translate-y-1/2 translate-x-1 sm:translate-x-0 flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white/95 shadow-md text-slate-700 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-800"
          >
            <span className="text-xl leading-none" aria-hidden>
              ›
            </span>
          </button>

          <div className="mx-10 sm:mx-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
              <MonthCard
                monthIndex={leftMonthStart.getMonth()}
                year={leftMonthStart.getFullYear()}
                today={todayAnchor}
                feriadoByDay={feriadoByDay}
                evalByDay={evalByDay}
                allEvals={evals}
                soloDiasConEvaluacion={soloDiasConEvaluacion}
                onDayClick={(iso) => setModalDate(iso)}
              />
              <MonthCard
                monthIndex={rightMonthStart.getMonth()}
                year={rightMonthStart.getFullYear()}
                today={todayAnchor}
                feriadoByDay={feriadoByDay}
                evalByDay={evalByDay}
                allEvals={evals}
                soloDiasConEvaluacion={soloDiasConEvaluacion}
                onDayClick={(iso) => setModalDate(iso)}
              />
            </div>
          </div>

          <p className="text-center text-xs text-slate-500 mt-3">
            Mes visible:{" "}
            <span className="capitalize">
              {dualMonthTitle(leftMonthStart, rightMonthStart)}
            </span>
          </p>
        </div>
      </div>

      {modalDate && (
        <DayModal
          key={modalDate}
          token={token}
          user={user}
          isoDate={modalDate}
          evals={evalByDay[modalDate] ?? []}
          feriados={feriadoByDay[modalDate] ?? []}
          onClose={() => setModalDate(null)}
          onChanged={load}
        />
      )}
    </Layout>
  );
}

function MonthCard({
  monthIndex,
  year,
  today,
  feriadoByDay,
  evalByDay,
  allEvals,
  soloDiasConEvaluacion,
  onDayClick,
}: {
  monthIndex: number;
  year: number;
  today: Date;
  feriadoByDay: Record<string, Feriado[]>;
  evalByDay: Record<string, Evaluacion[]>;
  allEvals: Evaluacion[];
  soloDiasConEvaluacion: boolean;
  onDayClick: (iso: string) => void;
}) {
  const monthStart = new Date(year, monthIndex, 1);
  const monthEnd = endOfMonth(monthStart);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const weekLabels = ["L", "M", "X", "J", "V", "S", "D"];

  return (
    <section className="rounded-2xl bg-white/80 border border-slate-200/80 shadow-sm p-4 h-full">
      <h2 className="text-lg font-semibold text-slate-800 capitalize mb-3">
        {format(monthStart, "MMMM yyyy", { locale: esLocale })}
      </h2>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500 mb-1">
        {weekLabels.map((w) => (
          <div key={w} className="py-1 font-medium">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const iso = toISO(d);
          const inMonth = isSameMonth(d, monthStart);
          const isToday = isSameDay(d, today);
          const hol = feriadoByDay[iso];
          const evs = evalByDay[iso] ?? [];
          const titleTip = evs.length
            ? evs.map((e) => e.titulo).join(", ")
            : undefined;
          const tieneEval = evs.length > 0;
          const soloResaltar = soloDiasConEvaluacion && !tieneEval;
          const enMedioRango = dayIsStrictlyInsideSomeRange(iso, allEvals);
          const bordes = dayIsRangeEdge(iso, allEvals);

          let cellBg = "border-transparent bg-slate-50/50";
          if (soloResaltar) {
            cellBg = hol ? "border-transparent bg-slate-50/25" : "border-transparent bg-slate-50/40";
          } else if (tieneEval && enMedioRango) {
            cellBg = hol
              ? "bg-orange-50/90 border-orange-200/80 ring-1 ring-inset ring-indigo-200/60"
              : "bg-indigo-100/55 border-indigo-200/40";
          } else if (hol) {
            cellBg = "bg-orange-50 border-orange-200";
          }

          return (
            <button
              key={iso}
              type="button"
              title={titleTip}
              onClick={() => onDayClick(iso)}
              className={[
                "relative min-h-[2.75rem] sm:min-h-[3rem] rounded-lg text-sm flex flex-col items-center justify-start pt-1 border transition-colors",
                inMonth ? "text-slate-900" : "text-slate-300",
                soloResaltar ? "opacity-45 grayscale-[0.4]" : "",
                cellBg,
                bordes.start && tieneEval ? "border-l-2 border-l-indigo-500" : "",
                bordes.end && tieneEval ? "border-r-2 border-r-indigo-500" : "",
                isToday ? "ring-2 ring-indigo-500 ring-offset-1" : "",
                soloResaltar ? "hover:opacity-80" : "hover:brightness-[1.02]",
              ].join(" ")}
            >
              <span className="font-medium">{format(d, "d")}</span>
              <span className="flex gap-0.5 mt-0.5 flex-wrap justify-center max-w-full px-0.5">
                {hol && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-orange-600 shrink-0"
                    aria-hidden
                  />
                )}
                {evs.slice(0, 3).map((e) => (
                  <span
                    key={e.id}
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${evalDotClass[e.tipo]}`}
                    aria-hidden
                  />
                ))}
                {evs.length > 3 && (
                  <span className="text-[9px] text-slate-500 leading-none">+</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
