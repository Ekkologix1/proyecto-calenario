export type UserRole = "user" | "admin";

export type User = {
  id: string;
  email: string;
  role: UserRole;
  nombre: string;
  created_at?: string;
};

export type EvalTipo = "prueba" | "certamen" | "trabajo" | "solemne" | "otro";

export type Evaluacion = {
  id: string;
  user_id: string;
  titulo: string;
  descripcion: string | null;
  tipo: EvalTipo;
  asignatura: string;
  fecha: string;
  /** Si existe y es posterior a `fecha`, el período va de `fecha` a este día inclusive. */
  fecha_limite?: string | null;
  hora: string | null;
  created_at: string;
  user_email?: string;
  user_nombre?: string;
};

export type Feriado = {
  id: string;
  fecha: string;
  nombre: string;
  tipo: "fijo" | "movil";
  ano: number;
};
