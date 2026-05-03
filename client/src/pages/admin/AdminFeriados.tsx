import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { useAuth } from "../../auth/AuthContext";
import { Layout } from "../../components/Layout";
import type { Feriado } from "../../types";

export function AdminFeriados() {
  const { token } = useAuth();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [rows, setRows] = useState<Feriado[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Feriado | null>(null);
  const [form, setForm] = useState({
    fecha: "",
    nombre: "",
    tipo: "fijo" as "fijo" | "movil",
  });

  const load = useCallback(async () => {
    if (!token) return;
    setError(null);
    try {
      const r = await api.adminFeriados(token, year);
      setRows(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  }, [token, year]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    try {
      await api.adminCreateFeriado(token, {
        fecha: form.fecha,
        nombre: form.nombre,
        tipo: form.tipo,
        ano: year,
      });
      setForm({ fecha: "", nombre: "", tipo: "fijo" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear");
    }
  }

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !editing) return;
    setError(null);
    try {
      await api.adminUpdateFeriado(token, editing.id, {
        fecha: form.fecha,
        nombre: form.nombre,
        tipo: form.tipo,
        ano: year,
      });
      setEditing(null);
      setForm({ fecha: "", nombre: "", tipo: "fijo" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    }
  }

  async function onDelete(id: string) {
    if (!token || !confirm("¿Eliminar este feriado?")) return;
    setError(null);
    try {
      await api.adminDeleteFeriado(token, id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al eliminar");
    }
  }

  function startEdit(f: Feriado) {
    setEditing(f);
    setForm({ fecha: f.fecha.slice(0, 10), nombre: f.nombre, tipo: f.tipo });
  }

  if (!token) return null;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div>
            <Link to="/admin" className="text-sm text-indigo-600 hover:underline">
              ← Volver al panel
            </Link>
            <h1 className="text-2xl font-semibold text-slate-900 mt-2">Feriados</h1>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600">Año</label>
            <input
              type="number"
              className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <form
          onSubmit={editing ? onSaveEdit : onCreate}
          className="rounded-xl border border-slate-200 bg-white p-4 grid sm:grid-cols-2 gap-3 max-w-3xl"
        >
          <p className="sm:col-span-2 font-medium text-slate-800">
            {editing ? "Editar feriado" : "Nuevo feriado"}
          </p>
          <div>
            <label className="text-xs text-slate-600">Fecha</label>
            <input
              type="date"
              required
              className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              value={form.fecha}
              onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs text-slate-600">Tipo</label>
            <select
              className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              value={form.tipo}
              onChange={(e) =>
                setForm((f) => ({ ...f, tipo: e.target.value as "fijo" | "movil" }))
              }
            >
              <option value="fijo">Fijo</option>
              <option value="movil">Móvil</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs text-slate-600">Nombre</label>
            <input
              required
              className="mt-0.5 w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
              value={form.nombre}
              onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
            >
              {editing ? "Guardar cambios" : "Agregar"}
            </button>
            {editing && (
              <button
                type="button"
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm"
                onClick={() => {
                  setEditing(null);
                  setForm({ fecha: "", nombre: "", tipo: "fijo" });
                }}
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2 font-medium">Fecha</th>
                <th className="px-3 py-2 font-medium">Nombre</th>
                <th className="px-3 py-2 font-medium">Tipo</th>
                <th className="px-3 py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 whitespace-nowrap">{r.fecha}</td>
                  <td className="px-3 py-2">{r.nombre}</td>
                  <td className="px-3 py-2">{r.tipo}</td>
                  <td className="px-3 py-2 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      className="text-indigo-600 underline"
                      onClick={() => startEdit(r)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className="text-red-600 underline"
                      onClick={() => onDelete(r.id)}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
