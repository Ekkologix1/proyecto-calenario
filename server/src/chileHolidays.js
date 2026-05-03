/** Genera feriados legales chilenos por año (aprox. reglas oficiales habituales). */

function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Primer lunes de octubre + 7 días = segundo lunes (Encuentro de Dos Mundos). */
function secondMondayOctober(year) {
  const d = new Date(year, 9, 1);
  while (d.getDay() !== 1) d.setDate(d.getDate() + 1);
  d.setDate(d.getDate() + 7);
  return d;
}

/** San Pedro y San Pablo: 29 jun; si cae sábado/domingo, traslado habitual al viernes/lunes cercano. */
function sanPedroSanPablo(year) {
  const d = new Date(year, 5, 29);
  const wd = d.getDay();
  if (wd === 6) return addDays(d, -1);
  if (wd === 0) return addDays(d, 1);
  return d;
}

/** Día Nacional de los Pueblos Indígenas: solsticio de invierno (21 jun en la práctica legal reciente). */
function pueblosIndigenas(year) {
  return new Date(year, 5, 21);
}

/**
 * @param {number} year
 * @returns {{ fecha: string, nombre: string, tipo: 'fijo' | 'movil' }[]}
 */
export function holidaysForYear(year) {
  const e = easterSunday(year);
  const viernesSanto = addDays(e, -2);
  const sabadoSanto = addDays(e, -1);

  const rows = [
    { d: new Date(year, 0, 1), nombre: "Año Nuevo", tipo: "fijo" },
    { d: viernesSanto, nombre: "Viernes Santo", tipo: "movil" },
    { d: sabadoSanto, nombre: "Sábado Santo", tipo: "movil" },
    { d: new Date(year, 4, 1), nombre: "Día del Trabajo", tipo: "fijo" },
    { d: new Date(year, 4, 21), nombre: "Día de las Glorias Navales", tipo: "fijo" },
    { d: pueblosIndigenas(year), nombre: "Día Nacional de los Pueblos Indígenas", tipo: "movil" },
    { d: sanPedroSanPablo(year), nombre: "San Pedro y San Pablo", tipo: "movil" },
    { d: new Date(year, 6, 16), nombre: "Virgen del Carmen", tipo: "fijo" },
    { d: new Date(year, 7, 15), nombre: "Asunción de la Virgen", tipo: "fijo" },
    { d: new Date(year, 8, 18), nombre: "Independencia Nacional", tipo: "fijo" },
    { d: new Date(year, 8, 19), nombre: "Día de las Glorias del Ejército", tipo: "fijo" },
    { d: secondMondayOctober(year), nombre: "Encuentro de Dos Mundos", tipo: "movil" },
    { d: new Date(year, 9, 27), nombre: "Día de las Iglesias Evangélicas", tipo: "fijo" },
    { d: new Date(year, 10, 1), nombre: "Día de Todos los Santos", tipo: "fijo" },
    { d: new Date(year, 11, 8), nombre: "Inmaculada Concepción", tipo: "fijo" },
    { d: new Date(year, 11, 25), nombre: "Navidad", tipo: "fijo" },
  ];

  return rows.map((r) => ({
    fecha: toISODate(r.d),
    nombre: r.nombre,
    tipo: r.tipo,
  }));
}
