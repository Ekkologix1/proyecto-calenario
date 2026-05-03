import { Link } from "react-router-dom";
import { Layout } from "../../components/Layout";

export function AdminHome() {
  return (
    <Layout>
      <div className="max-w-xl space-y-6">
        <h1 className="text-2xl font-semibold text-slate-900">Panel de administración</h1>
        <p className="text-slate-600 text-sm">
          Gestiona feriados nacionales y usuarios. Los cambios en feriados se reflejan en el calendario
          de todos.
        </p>
        <ul className="space-y-3">
          <li>
            <Link
              to="/admin/feriados"
              className="block rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors"
            >
              <span className="font-medium text-indigo-800">Feriados</span>
              <span className="block text-sm text-slate-600 mt-0.5">
                Agregar, editar o eliminar feriados por año.
              </span>
            </Link>
          </li>
          <li>
            <Link
              to="/admin/usuarios"
              className="block rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors"
            >
              <span className="font-medium text-indigo-800">Usuarios</span>
              <span className="block text-sm text-slate-600 mt-0.5">
                Ver cuentas registradas y eliminar usuarios.
              </span>
            </Link>
          </li>
        </ul>
        <p className="text-sm text-slate-500">
          Las evaluaciones de todos los usuarios se listan en tu calendario al iniciar sesión como
          administrador.
        </p>
      </div>
    </Layout>
  );
}
