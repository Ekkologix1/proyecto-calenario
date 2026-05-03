import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { DatabaseSync } from "node:sqlite";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";
import { holidaysForYear } from "./chileHolidays.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function openDb() {
  const dbPath =
    process.env.DB_PATH || path.join(__dirname, "..", "data", "calendario.sqlite");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  try {
    db.exec("PRAGMA journal_mode = WAL");
  } catch {
    /* algunos entornos no permiten WAL en el archivo */
  }
  db.exec("PRAGMA foreign_keys = ON");
  migrate(db);
  seedIfEmpty(db);
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user','admin')),
      nombre TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS evaluaciones (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      titulo TEXT NOT NULL,
      descripcion TEXT,
      tipo TEXT NOT NULL,
      asignatura TEXT NOT NULL,
      fecha TEXT NOT NULL,
      fecha_limite TEXT,
      hora TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_eval_user_fecha ON evaluaciones(user_id, fecha);

    CREATE TABLE IF NOT EXISTS feriados (
      id TEXT PRIMARY KEY,
      fecha TEXT NOT NULL,
      nombre TEXT NOT NULL,
      tipo TEXT NOT NULL CHECK(tipo IN ('fijo','movil')),
      ano INTEGER NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_feriado_unique ON feriados(fecha, nombre, ano);
  `);
  ensureColumn(db, "evaluaciones", "fecha_limite", "TEXT");
}

function ensureColumn(db, table, column, sqlType) {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all();
  if (rows.some((r) => r.name === column)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${sqlType}`);
}

function seedIfEmpty(db) {
  const { c } = db.prepare("SELECT COUNT(*) AS c FROM users").get();
  if (c > 0) return;

  const now = new Date().toISOString();
  const adminId = uuid();
  const userId = uuid();
  const adminHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || "Admin1234", 10);
  const userHash = bcrypt.hashSync(process.env.USER_PASSWORD || "Usuario1234", 10);

  const insUser = db.prepare(
    `INSERT INTO users (id, email, password_hash, role, nombre, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  insUser.run(
    adminId,
    process.env.ADMIN_EMAIL || "admin@calendario.cl",
    adminHash,
    "admin",
    "Administrador",
    now
  );
  insUser.run(
    userId,
    process.env.USER_EMAIL || "usuario@calendario.cl",
    userHash,
    "user",
    "Usuario de prueba",
    now
  );

  const insF = db.prepare(
    `INSERT INTO feriados (id, fecha, nombre, tipo, ano) VALUES (?, ?, ?, ?, ?)`
  );
  const from = Number(process.env.SEED_YEAR_FROM || 2024);
  const to = Number(process.env.SEED_YEAR_TO || 2030);
  for (let y = from; y <= to; y++) {
    for (const h of holidaysForYear(y)) {
      insF.run(uuid(), h.fecha, h.nombre, h.tipo, y);
    }
  }
}
