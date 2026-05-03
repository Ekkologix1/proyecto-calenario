import { useState } from "react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { api } from "../api";
import { evalBadgeClass } from "../evalColors";
import { evalEndDate } from "../evalRange";
import type { EvalTipo, Evaluacion, Feriado, User } from "../types";

const TIPOS: { value: EvalTipo; label: string }[] = [
  { value: "prueba", label: "Prueba" },
  { value: "certamen", label: "Certamen" },
  { value: "trabajo", label: "Trabajo" },
  { value: "solemne", label: "Solemne" },
  { value: "otro", label: "Otro" },
];

type Props = {
  token: string;
  user: User;
  isoDate: string;
  evals: Evaluacion[];
  feriados: Feriado[];
  onClose: () => void;
  onChanged: () => void;
};

export function DayModal({
  token,
  user,
  isoDate,
  evals,
  feriados,
  onClose,
  onChanged,
}: Props) {
  const dayDate = new Date(isoDate + "T12:00:00");
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [tipo, setTipo] = useState<EvalTipo>("prueba");
  const [asignatura, setAsignatura] = useState("");
  const [hora, setHora] = useState("");
  const [fechaInicio, setFechaInicio] = useState(isoDate);
  const [fechaLimite, setFechaLimite] = useState(isoDate);

  function resetForm() {
    setTitulo("");
    setDescripcion("");
    setTipo("prueba");
    setAsignatura("");
    setHora("");
    setFechaInicio(isoDate);
    setFechaLimite(isoDate);
    setEditId(null);
    setAdding(false);
    setError(null);
  }

  function startEdit(ev: Evaluacion) {
    setEditId(ev.id);
    setTitulo(ev.titulo);
    setDescripcion(ev.descripcion ?? "");
    setTipo(ev.tipo);
    setAsignatura(ev.asignatura);
    setHora(ev.hora ?? "");
    const ini = ev.fecha.slice(0, 10);
    const fin = evalEndDate(ev);
    setFechaInicio(ini);
    setFechaLimite(fin);
    setAdding(true);
    setError(null);
  }

  async function submitEval(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const ini = fechaInicio.slice(0, 10);
    const fin = fechaLimite.slice(0, 10);
    if (fin < ini) {
      setError("La fecha límite no puede ser anterior al inicio.");
      return;
    }
    const fecha_limite = fin > ini ? fin : null;
    try {
      if (editId) {
        await api.updateEval(token, editId, {
          titulo,
          descripcion: descripcion || null,
          tipo,
          asignatura,
          fecha: ini,
          fecha_limite,
          hora: hora || null,
        });
      } else {
        await api.createEval(token, {
          titulo,
          descripcion: descripcion || undefined,
          tipo,
          asignatura,
          fecha: ini,
          fecha_limite,
          hora: hora || null,
        });
      }
      resetForm();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    }
  }

  async function removeEval(id: string) {
    if (!confirm("¿Eliminar esta evaluación?")) return;
    setError(null);
    try {
      await api.deleteEval(token, id);
      resetForm();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al eliminar");
    }
  }

  const canEdit = (ev: Evaluacion) => user.role === "admin" || ev.user_id === user.id;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-slate-200"
        onClick={(ev) => ev.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 py-4 flex justify-between items-start gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 capitalize">
              {format(dayDate, "EEEE d MMMM yyyy", { locale: es })}
            </h2>
            {feriados.length > 0 && (
              <p className="text-sm text-orange-700 mt-1">
                Feriado: {feriados.map((f) => f.nombre).join(" · ")}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 text-2xl leading-none"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <div className="space-y-2">
            {evals.length === 0 && !adding && (
              <p className="text-slate-500 text-sm">No hay evaluaciones este día.</p>
            )}
            {evals.map((ev) => {
              const end = evalEndDate(ev);
              const startStr = ev.fecha.slice(0, 10);
              const rango =
                end !== startStr
                  ? `${format(parseISO(startStr + "T12:00:00"), "d MMM", { locale: es })} – ${format(parseISO(end + "T12:00:00"), "d MMM yyyy", { locale: es })}`
                  : null;
              return (
                <div
                  key={ev.id}
                  className={`rounded-xl border px-3 py-2 ${evalBadgeClass[ev.tipo]}`}
                >
                  <div className="flex justify-between gap-2">
                    <div>
                      <p className="font-medium">{ev.titulo}</p>
                      {rango && (
                        <p className="text-xs font-medium opacity-90 mt-0.5">Período: {rango}</p>
                      )}
                      <p className="text-xs opacity-90">
                        {ev.asignatura} · {ev.tipo}
                        {ev.hora ? ` · ${ev.hora}` : ""}
                      </p>
                      {ev.descripcion && (
                        <p className="text-sm mt-1 opacity-90">{ev.descripcion}</p>
                      )}
                      {user.role === "admin" && ev.user_nombre && (
                        <p className="text-xs mt-1 font-medium opacity-80">
                          {ev.user_nombre} ({ev.user_email})
                        </p>
                      )}
                    </div>
                    {canEdit(ev) && (
                      <div className="flex flex-col gap-1 shrink-0">
                        <button
                          type="button"
                          className="text-xs underline"
                          onClick={() => startEdit(ev)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="text-xs text-red-700 underline"
                          onClick={() => removeEval(ev.id)}
                        >
                          Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {!adding && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setAdding(true);
              }}
              className="w-full py-2 rounded-lg border-2 border-dashed border-indigo-200 text-indigo-700 font-medium hover:bg-indigo-50"
            >
              + Agregar evaluación
            </button>
          )}

          {adding && (
            <form onSubmit={submitEval} className="space-y-3 border border-slate-200 rounded-xl p-4 bg-slate-50/80">
              <p className="font-medium text-slate-800">
                {editId ? "Editar evaluación" : "Nueva evaluación"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-slate-600">Fecha de inicio</label>
                  <input
                    type="date"
                    required
                    className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">Fecha límite</label>
                  <input
                    type="date"
                    required
                    className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    value={fechaLimite}
                    min={fechaInicio}
                    onChange={(e) => setFechaLimite(e.target.value)}
                  />
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Mismo día = solo ese día; después = rango marcado en el calendario.
                  </p>
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Título</label>
                <input
                  required
                  className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Asignatura</label>
                <input
                  required
                  className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  value={asignatura}
                  onChange={(e) => setAsignatura(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-slate-600">Tipo</label>
                  <select
                    className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as EvalTipo)}
                  >
                    {TIPOS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">Hora (opcional)</label>
                  <input
                    type="time"
                    className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">
                  Descripción (opcional)
                </label>
                <textarea
                  className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm min-h-[72px]"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
                >
                  Guardar
                </button>
                <button
                  type="button"
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm"
                  onClick={resetForm}
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
