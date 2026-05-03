import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { useAuth } from "../../auth/AuthContext";
import { Layout } from "../../components/Layout";
import type { User } from "../../types";

export function AdminUsuarios() {
  const { token, user: me } = useAuth();
  const [rows, setRows] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setError(null);
    try {
      const r = await api.adminUsers(token);
      setRows(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onDelete(id: string) {
    if (!token || !confirm("¿Eliminar este usuario y todas sus evaluaciones?")) return;
    if (id === me?.id) return;
    setError(null);
    try {
      await api.adminDeleteUser(token, id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al eliminar");
    }
  }

  if (!token) return null;

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <Link to="/admin" className="text-sm text-indigo-600 hover:underline">
            ← Volver al panel
          </Link>
          <h1 className="text-2xl font-semibold text-slate-900 mt-2">Usuarios</h1>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2 font-medium">Nombre</th>
                <th className="px-3 py-2 font-medium">Correo</th>
                <th className="px-3 py-2 font-medium">Rol</th>
                <th className="px-3 py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="px-3 py-2">{r.nombre}</td>
                  <td className="px-3 py-2">{r.email}</td>
                  <td className="px-3 py-2 capitalize">{r.role}</td>
                  <td className="px-3 py-2 text-right">
                    {r.id !== me?.id && (
                      <button
                        type="button"
                        className="text-red-600 underline"
                        onClick={() => onDelete(r.id)}
                      >
                        Eliminar
                      </button>
                    )}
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
