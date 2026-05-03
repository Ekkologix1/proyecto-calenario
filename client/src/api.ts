import type { Evaluacion, EvalTipo, Feriado, User } from "./types";

/**
 * `vite` (dev): `PROD` false → base "" → `/api` por proxy de Vite.
 * Tras `vite build`, `PROD` true: usa `VITE_API_URL` si lo definiste al build; si no, base "" (preview con proxy o mismo host).
 */
function apiBase(): string {
  const trimmed = String(import.meta.env.VITE_API_URL ?? "")
    .trim()
    .replace(/\/$/, "");
  if (!import.meta.env.PROD) return "";
  return trimmed;
}

const base = apiBase();

const SIN_API_MSG =
  "No hay conexión con el servidor de la API (puerto 4000). Ejecuta «npm run dev» en la carpeta raíz del proyecto (levanta API + web). Si aparece «EADDRINUSE» en la terminal, cierra la otra ventana que también use el puerto 4000 o cambia PORT en server/.env.";

function authHeader(token: string | null) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function httpFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (
      e instanceof TypeError ||
      /Failed to fetch|NetworkError|Load failed|ECONNREFUSED/i.test(msg)
    ) {
      throw new Error(SIN_API_MSG);
    }
    throw e;
  }
}

async function handle<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || res.statusText || "Error");
  }
  return data as T;
}

export const api = {
  login: async (body: { email: string; password: string }) =>
    handle<{ token: string; user: User }>(
      await httpFetch(`${base}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    ),

  register: async (body: { email: string; password: string; nombre: string }) =>
    handle<{ token: string; user: User }>(
      await httpFetch(`${base}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    ),

  me: async (token: string) =>
    handle<User>(
      await httpFetch(`${base}/api/me`, { headers: { ...authHeader(token) } })
    ),

  feriados: async (token: string, year: number) =>
    handle<Feriado[]>(
      await httpFetch(`${base}/api/feriados?year=${year}`, {
        headers: { ...authHeader(token) },
      })
    ),

  evaluaciones: async (token: string, year: number) =>
    handle<Evaluacion[]>(
      await httpFetch(`${base}/api/evaluaciones?year=${year}`, {
        headers: { ...authHeader(token) },
      })
    ),

  createEval: async (
    token: string,
    body: {
      titulo: string;
      descripcion?: string;
      tipo: EvalTipo;
      asignatura: string;
      fecha: string;
      fecha_limite?: string | null;
      hora?: string | null;
    }
  ) =>
    handle<Evaluacion>(
      await httpFetch(`${base}/api/evaluaciones`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader(token) },
        body: JSON.stringify(body),
      })
    ),

  updateEval: async (
    token: string,
    id: string,
    body: Partial<{
      titulo: string;
      descripcion: string | null;
      tipo: EvalTipo;
      asignatura: string;
      fecha: string;
      fecha_limite: string | null;
      hora: string | null;
    }>
  ) =>
    handle<Evaluacion>(
      await httpFetch(`${base}/api/evaluaciones/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader(token) },
        body: JSON.stringify(body),
      })
    ),

  deleteEval: async (token: string, id: string) => {
    return handle<void>(
      await httpFetch(`${base}/api/evaluaciones/${id}`, {
        method: "DELETE",
        headers: { ...authHeader(token) },
      })
    );
  },

  adminUsers: async (token: string) =>
    handle<User[]>(
      await httpFetch(`${base}/api/admin/users`, { headers: { ...authHeader(token) } })
    ),

  adminDeleteUser: async (token: string, id: string) =>
    handle<void>(
      await httpFetch(`${base}/api/admin/users/${id}`, {
        method: "DELETE",
        headers: { ...authHeader(token) },
      })
    ),

  adminFeriados: async (token: string, year: number) =>
    handle<Feriado[]>(
      await httpFetch(`${base}/api/admin/feriados?year=${year}`, {
        headers: { ...authHeader(token) },
      })
    ),

  adminCreateFeriado: async (
    token: string,
    body: { fecha: string; nombre: string; tipo: "fijo" | "movil"; ano: number }
  ) =>
    handle<Feriado>(
      await httpFetch(`${base}/api/admin/feriados`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader(token) },
        body: JSON.stringify(body),
      })
    ),

  adminUpdateFeriado: async (
    token: string,
    id: string,
    body: Partial<{ fecha: string; nombre: string; tipo: "fijo" | "movil"; ano: number }>
  ) =>
    handle<Feriado>(
      await httpFetch(`${base}/api/admin/feriados/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader(token) },
        body: JSON.stringify(body),
      })
    ),

  adminDeleteFeriado: async (token: string, id: string) =>
    handle<void>(
      await httpFetch(`${base}/api/admin/feriados/${id}`, {
        method: "DELETE",
        headers: { ...authHeader(token) },
      })
    ),
};
