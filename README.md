# Calendario de evaluaciones

Aplicación web para registrar y visualizar evaluaciones académicas en un calendario anual, con feriados de Chile y roles **estudiante** / **administrador**. Persistencia con **SQLite** y API **Node + Express** (alternativa local al stack Supabase recomendado en las especificaciones).

## Requisitos

- **Node.js 22.5 o superior** (incluye el módulo integrado `node:sqlite`; no hace falta Visual Studio ni `better-sqlite3`).

## Si PowerShell dice que no reconoce `npm`

Node suele estar en `C:\Program Files\nodejs`, pero a veces la terminal no refresca el PATH. Prueba:

1. **Cerrar y volver a abrir** la terminal de Cursor (o reiniciar Cursor).
2. O en esa misma ventana, antes de `npm install`:

```powershell
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
```

3. O ejecutar npm con ruta completa: `& "C:\Program Files\nodejs\npm.cmd" install`

## Instalación

En la raíz del proyecto:

```bash
npm install
```

Esto instala dependencias del workspace (`server` y `client`).

## Desarrollo

Terminal 1 — API (puerto 4000):

```bash
npm run dev -w server
```

Terminal 2 — frontend Vite (puerto 5173):

```bash
npm run dev -w client
```

O en una sola terminal (**recomendado** — arranca primero la API y luego el front):

```bash
npm run dev
```

El frontend en **desarrollo** llama solo a rutas relativas **`/api/...`**; Vite las reenvía a **`http://127.0.0.1:4000`** (evita errores tipo «Failed to fetch» por llamar al API directo desde el navegador con CORS/`localhost`/IPv6). No hace falta `VITE_API_URL` en dev.

Si solo ejecutas `npm run dev -w client`, la API debe estar ya en marcha en el puerto **4000** y escuchando en **127.0.0.1** (valor por defecto del servidor).

## Variables de entorno

Copia `server/.env.example` a `server/.env`. El servidor carga ese archivo automáticamente.

Valores importantes:

- `JWT_SECRET`: obligatorio cambiar en producción.
- `API_HOST`: por defecto `127.0.0.1` (compatible con el proxy de Vite en Windows).
- `CLIENT_ORIGIN`: origen CORS del frontend.
- Credenciales semilla: solo aplican la **primera vez** que se crea la base de datos vacía.

## Credenciales de prueba (semilla)

Tras el primer arranque del servidor se crean:

| Rol   | Correo                 | Contraseña   |
|-------|------------------------|--------------|
| Admin | admin@calendario.cl    | Admin1234    |
| User  | usuario@calendario.cl  | Usuario1234  |

La base de datos SQLite queda en `server/data/calendario.sqlite` (configurable con `DB_PATH`).

## Estructura

- `client/`: React, Vite, TypeScript, Tailwind CSS v4, react-router-dom, date-fns.
- `server/`: Express, `node:sqlite`, JWT, bcrypt; feriados chilenos generados por año en la semilla.

## Nota sobre el documento de especificaciones

El archivo `Especificaciones_Calendario_Evaluaciones.md` en este repo es en realidad un documento Word (extensión `.md`). Para editarlo como texto plano, expórtalo desde Word a `.md` o `.txt`, o renómbralo a `.docx`.
