import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import express from "express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env") });
import cors from "cors";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";
import { openDb } from "./db.js";
import { authMiddleware, requireAdmin, signToken } from "./authMiddleware.js";

const app = express();
const db = openDb();
const PORT = Number(process.env.PORT || 4000);
/** 0.0.0.0 = todas las IPv4 locales (127.0.0.1, localhost, LAN). El proxy de Vite sigue usando 127.0.0.1:4000 */
const API_HOST = process.env.API_HOST || "0.0.0.0";

/* Vite puede usar otros puertos; localhost vs 127.0.0.1 son orígenes distintos. Permitimos loopback con cualquier puerto. */
const corsExtra = new Set(
  (process.env.CLIENT_ORIGIN || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);
function corsAllowed(origin) {
  if (!origin) return true;
  if (corsExtra.has(origin)) return true;
  try {
    const u = new URL(origin);
    const h = u.hostname;
    if (h === "localhost" || h === "127.0.0.1" || h === "[::1]") return true;
  } catch (_) {
    /* ignore */
  }
  return false;
}
app.use(
  cors({
    origin(origin, cb) {
      return cb(null, corsAllowed(origin));
    },
    credentials: true,
  })
);
app.use(express.json());

const TIPOS = new Set(["prueba", "certamen", "trabajo", "solemne", "otro"]);

app.post("/api/auth/register", (req, res) => {
  const { email, password, nombre } = req.body || {};
  if (!email || !password || !nombre) {
    return res.status(400).json({ error: "Nombre, correo y contraseña son obligatorios" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
  }
  try {
    const id = uuid();
    const normalized = String(email).trim().toLowerCase();
    const hash = bcrypt.hashSync(password, 10);
    const created_at = new Date().toISOString();
    db.prepare(
      `INSERT INTO users (id, email, password_hash, role, nombre, created_at)
       VALUES (?, ?, ?, 'user', ?, ?)`
    ).run(id, normalized, hash, String(nombre).trim(), created_at);
    const user = { id, email: normalized, role: "user", nombre: String(nombre).trim() };
    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) {
      return res.status(409).json({ error: "El correo ya está registrado" });
    }
    throw e;
  }
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Correo y contraseña son obligatorios" });
  }
  const row = db
    .prepare(`SELECT id, email, password_hash, role, nombre FROM users WHERE email = ?`)
    .get(String(email).trim().toLowerCase());
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: "Credenciales incorrectas" });
  }
  const user = { id: row.id, email: row.email, role: row.role, nombre: row.nombre };
  const token = signToken(user);
  res.json({ token, user });
});

app.get("/api/me", authMiddleware, (req, res) => {
  const row = db
    .prepare(`SELECT id, email, role, nombre, created_at FROM users WHERE id = ?`)
    .get(req.user.id);
  if (!row) return res.status(404).json({ error: "Usuario no encontrado" });
  res.json(row);
});

app.get("/api/feriados", authMiddleware, (req, res) => {
  const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
  if (!Number.isFinite(year)) {
    return res.status(400).json({ error: "Año inválido" });
  }
  const rows = db
    .prepare(
      `SELECT id, fecha, nombre, tipo, ano FROM feriados WHERE ano = ? ORDER BY fecha`
    )
    .all(year);
  res.json(rows);
});

app.get("/api/evaluaciones", authMiddleware, (req, res) => {
  const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
  if (!Number.isFinite(year)) {
    return res.status(400).json({ error: "Año inválido" });
  }
  const start = `${year}-01-01`;
  const end = `${year}-12-31`;
  if (req.user.role === "admin") {
    const rows = db
      .prepare(
        `SELECT e.*, u.email as user_email, u.nombre as user_nombre
         FROM evaluaciones e
         JOIN users u ON u.id = e.user_id
         WHERE e.fecha <= ? AND COALESCE(e.fecha_limite, e.fecha) >= ?
         ORDER BY e.fecha, e.hora`
      )
      .all(end, start);
    return res.json(rows);
  }
  const rows = db
    .prepare(
      `SELECT * FROM evaluaciones
       WHERE user_id = ? AND fecha <= ? AND COALESCE(fecha_limite, fecha) >= ?
       ORDER BY fecha, hora`
    )
    .all(req.user.id, end, start);
  res.json(rows);
});

app.post("/api/evaluaciones", authMiddleware, (req, res) => {
  const { titulo, descripcion, tipo, asignatura, fecha, hora, fecha_limite } = req.body || {};
  if (!titulo || !tipo || !asignatura || !fecha) {
    return res
      .status(400)
      .json({ error: "Título, tipo, asignatura y fecha son obligatorios" });
  }
  if (!TIPOS.has(tipo)) {
    return res.status(400).json({ error: "Tipo de evaluación no válido" });
  }
  const fd = String(fecha).slice(0, 10);
  let fl =
    fecha_limite != null && String(fecha_limite).trim() !== ""
      ? String(fecha_limite).slice(0, 10)
      : null;
  if (fl && fl < fd) {
    return res.status(400).json({ error: "La fecha límite no puede ser anterior al inicio" });
  }
  if (fl === fd) fl = null;

  const id = uuid();
  const created_at = new Date().toISOString();
  db.prepare(
    `INSERT INTO evaluaciones (id, user_id, titulo, descripcion, tipo, asignatura, fecha, fecha_limite, hora, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    req.user.id,
    String(titulo).trim(),
    descripcion != null ? String(descripcion) : null,
    tipo,
    String(asignatura).trim(),
    fd,
    fl,
    hora != null && hora !== "" ? String(hora) : null,
    created_at
  );
  const row = db.prepare(`SELECT * FROM evaluaciones WHERE id = ?`).get(id);
  res.status(201).json(row);
});

function getEval(id) {
  return db.prepare(`SELECT * FROM evaluaciones WHERE id = ?`).get(id);
}

app.put("/api/evaluaciones/:id", authMiddleware, (req, res) => {
  const row = getEval(req.params.id);
  if (!row) return res.status(404).json({ error: "No encontrada" });
  if (req.user.role !== "admin" && row.user_id !== req.user.id) {
    return res.status(403).json({ error: "No puedes editar esta evaluación" });
  }
  const b = req.body || {};
  if (b.tipo != null && !TIPOS.has(b.tipo)) {
    return res.status(400).json({ error: "Tipo de evaluación no válido" });
  }
  const next = {
    titulo: row.titulo,
    descripcion: row.descripcion,
    tipo: row.tipo,
    asignatura: row.asignatura,
    fecha: row.fecha,
    fecha_limite: row.fecha_limite ?? null,
    hora: row.hora,
  };
  if (b.titulo !== undefined) next.titulo = String(b.titulo).trim();
  if (b.descripcion !== undefined) {
    next.descripcion =
      b.descripcion === null || b.descripcion === "" ? null : String(b.descripcion);
  }
  if (b.tipo !== undefined) next.tipo = b.tipo;
  if (b.asignatura !== undefined) next.asignatura = String(b.asignatura).trim();
  if (b.fecha !== undefined) next.fecha = String(b.fecha).slice(0, 10);
  if (b.fecha_limite !== undefined) {
    const v = b.fecha_limite;
    next.fecha_limite =
      v === null || v === "" ? null : String(v).slice(0, 10);
  }
  if (b.hora !== undefined) next.hora = b.hora === "" || b.hora == null ? null : String(b.hora);

  let fl = next.fecha_limite;
  if (fl && fl < next.fecha) {
    return res.status(400).json({ error: "La fecha límite no puede ser anterior al inicio" });
  }
  if (fl === next.fecha) fl = null;
  next.fecha_limite = fl;

  db.prepare(
    `UPDATE evaluaciones SET titulo = ?, descripcion = ?, tipo = ?, asignatura = ?, fecha = ?, fecha_limite = ?, hora = ?
     WHERE id = ?`
  ).run(
    next.titulo,
    next.descripcion,
    next.tipo,
    next.asignatura,
    next.fecha,
    next.fecha_limite,
    next.hora,
    req.params.id
  );
  res.json(getEval(req.params.id));
});

app.delete("/api/evaluaciones/:id", authMiddleware, (req, res) => {
  const row = getEval(req.params.id);
  if (!row) return res.status(404).json({ error: "No encontrada" });
  if (req.user.role !== "admin" && row.user_id !== req.user.id) {
    return res.status(403).json({ error: "No puedes eliminar esta evaluación" });
  }
  db.prepare(`DELETE FROM evaluaciones WHERE id = ?`).run(req.params.id);
  res.status(204).send();
});

/* --- Admin --- */

app.get("/api/admin/users", authMiddleware, requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT id, email, role, nombre, created_at FROM users ORDER BY created_at`
    )
    .all();
  res.json(rows);
});

app.delete("/api/admin/users/:id", authMiddleware, requireAdmin, (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: "No puedes eliminarte a ti mismo" });
  }
  const r = db.prepare(`DELETE FROM users WHERE id = ?`).run(req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: "Usuario no encontrado" });
  res.status(204).send();
});

app.get("/api/admin/feriados", authMiddleware, requireAdmin, (req, res) => {
  const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
  const rows = db
    .prepare(
      `SELECT id, fecha, nombre, tipo, ano FROM feriados WHERE ano = ? ORDER BY fecha`
    )
    .all(year);
  res.json(rows);
});

app.post("/api/admin/feriados", authMiddleware, requireAdmin, (req, res) => {
  const { fecha, nombre, tipo, ano } = req.body || {};
  if (!fecha || !nombre || !tipo || ano == null) {
    return res.status(400).json({ error: "fecha, nombre, tipo y año son obligatorios" });
  }
  if (!["fijo", "movil"].includes(tipo)) {
    return res.status(400).json({ error: "tipo debe ser fijo o movil" });
  }
  const id = uuid();
  const y = Number(ano);
  try {
    db.prepare(
      `INSERT INTO feriados (id, fecha, nombre, tipo, ano) VALUES (?, ?, ?, ?, ?)`
    ).run(id, String(fecha).slice(0, 10), String(nombre).trim(), tipo, y);
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) {
      return res.status(409).json({ error: "Ya existe ese feriado para esa fecha" });
    }
    throw e;
  }
  res.status(201).json(db.prepare(`SELECT * FROM feriados WHERE id = ?`).get(id));
});

app.put("/api/admin/feriados/:id", authMiddleware, requireAdmin, (req, res) => {
  const row = db.prepare(`SELECT * FROM feriados WHERE id = ?`).get(req.params.id);
  if (!row) return res.status(404).json({ error: "No encontrado" });
  const { fecha, nombre, tipo, ano } = req.body || {};
  if (tipo && !["fijo", "movil"].includes(tipo)) {
    return res.status(400).json({ error: "tipo debe ser fijo o movil" });
  }
  try {
    db.prepare(
      `UPDATE feriados SET
        fecha = COALESCE(?, fecha),
        nombre = COALESCE(?, nombre),
        tipo = COALESCE(?, tipo),
        ano = COALESCE(?, ano)
       WHERE id = ?`
    ).run(
      fecha != null ? String(fecha).slice(0, 10) : null,
      nombre != null ? String(nombre).trim() : null,
      tipo ?? null,
      ano != null ? Number(ano) : null,
      req.params.id
    );
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) {
      return res.status(409).json({ error: "Conflicto con otro feriado" });
    }
    throw e;
  }
  res.json(db.prepare(`SELECT * FROM feriados WHERE id = ?`).get(req.params.id));
});

app.delete("/api/admin/feriados/:id", authMiddleware, requireAdmin, (req, res) => {
  const r = db.prepare(`DELETE FROM feriados WHERE id = ?`).run(req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: "No encontrado" });
  res.status(204).send();
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Error interno" });
});

const server = app.listen(PORT, API_HOST, () => {
  console.log(`API en http://${API_HOST}:${PORT}`);
});
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `[API] El puerto ${PORT} ya está en uso. Cierra la otra terminal con «npm run dev» o el proceso node que lo use, o define otro PORT en server/.env`
    );
  } else {
    console.error(err);
  }
  process.exit(1);
});
