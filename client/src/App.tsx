import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import { CalendarPage } from "./pages/CalendarPage";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { AdminHome } from "./pages/admin/AdminHome";
import { AdminFeriados } from "./pages/admin/AdminFeriados";
import { AdminUsuarios } from "./pages/admin/AdminUsuarios";

function Protected({ children }: { children: React.ReactNode }) {
  const { token, user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Cargando…
      </div>
    );
  }
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Cargando…
      </div>
    );
  }
  if (user?.role !== "admin") {
    return <Navigate to="/calendar" replace />;
  }
  return <>{children}</>;
}

function PublicOnly({ children }: { children: React.ReactNode }) {
  const { token, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Cargando…
      </div>
    );
  }
  if (token) {
    return <Navigate to="/calendar" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  const { token, loading } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnly>
            <Login />
          </PublicOnly>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnly>
            <Register />
          </PublicOnly>
        }
      />
      <Route
        path="/calendar"
        element={
          <Protected>
            <CalendarPage />
          </Protected>
        }
      />
      <Route
        path="/admin"
        element={
          <Protected>
            <AdminOnly>
              <AdminHome />
            </AdminOnly>
          </Protected>
        }
      />
      <Route
        path="/admin/feriados"
        element={
          <Protected>
            <AdminOnly>
              <AdminFeriados />
            </AdminOnly>
          </Protected>
        }
      />
      <Route
        path="/admin/usuarios"
        element={
          <Protected>
            <AdminOnly>
              <AdminUsuarios />
            </AdminOnly>
          </Protected>
        }
      />
      <Route
        path="/"
        element={
          loading ? (
            <div className="min-h-screen flex items-center justify-center text-slate-600">
              Cargando…
            </div>
          ) : (
            <Navigate to={token ? "/calendar" : "/login"} replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
