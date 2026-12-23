// Cuentas puras de la sección Números. Se prueban en pruebas/numeros.prueba.js
export const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const HABITACIONES = 8;
const sumar = (lista, campo) => Math.round(lista.reduce((t, x) => t + Number(x[campo] || 0), 0) * 100) / 100;

export const pesos = (n) => (n < 0 ? '−' : '') + '$ ' + Math.abs(Math.round(n)).toLocaleString('es-AR');
export const porciento = (parte, total) =>
  total > 0 ? ((parte / total) * 100).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' %' : '';

// Acepta 1.250.000,50 · 1250000.5 · $ 80.000. Devuelve null si está vacío y NaN si no se entiende.
export function leerMonto(texto) {
  let t = String(texto ?? '').replace(/[$\s]/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return /^-?\d+(\.\d+)?$/.test(t) ? Math.round(Number(t) * 100) / 100 : NaN;
}
export const escribirMonto = (n) => (n == null ? '' : Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 }));

export function porMes(ingresos, gastos) {
  const filas = MESES.map((nombre, i) => {
    const de = (l) => l.filter((x) => x.mes === i + 1);
    const cobrado = sumar(de(ingresos), 'cobrado'),
      gasto = sumar(de(gastos), 'importe');
    return { mes: i + 1, nombre, cobrado, gasto, resultado: Math.round((cobrado - gasto) * 100) / 100 };
  });
  const suelto = sumar(
    gastos.filter((x) => !x.mes),
    'importe',
  );
  if (suelto) filas.push({ mes: 0, nombre: 'Del año, sin mes', cobrado: 0, gasto: suelto, resultado: -suelto });
  return filas;
}
export function porConcepto(gastos) {
  const m = new Map();
  for (const g of gastos) {
    const k = g.concepto.trim().toLowerCase();
    const x = m.get(k) || { concepto: g.concepto.trim(), importe: 0 };
    x.importe += Number(g.importe);
    m.set(k, x);
  }
  return [...m.values()].filter((x) => x.importe).sort((a, b) => b.importe - a.importe);
}
// Días del año que ya pasaron, para no comparar un año empezado con uno entero.
const dias = (anio, dia) => {
  const total = new Date(Date.UTC(anio, 1, 29)).getUTCMonth() === 1 ? 366 : 365;
  return !dia || +dia.slice(0, 4) > anio
    ? total
    : +dia.slice(0, 4) < anio
      ? 0
      : Math.round((Date.parse(dia) - Date.UTC(anio, 0, 1)) / 864e5) + 1;
};
export function indicadores(r, dia) {
  const bisiesto = new Date(Date.UTC(r.anio, 1, 29)).getUTCMonth() === 1;
  const plazas = HABITACIONES * (bisiesto ? 366 : 365),
    n = Number(r.noches);
  return {
    resultado: r.cobrado - r.gastos,
    cobradoPorNoche: n ? r.cobrado / n : null,
    gastoPorNoche: n ? r.gastos / n : null,
    ocupacion: porciento(n, plazas),
    porHabitacionYDia: r.cobrado > 0 && dias(r.anio, dia) ? r.cobrado / (HABITACIONES * dias(r.anio, dia)) : null,
  };
}
// Junta las filas de por_canal: estadía promedio, anticipación y parte de cada origen.
export function resumenCanales(filas) {
  const s = (k) => filas.reduce((t, f) => t + Number(f[k] || 0), 0),
    estadias = s('estadias'),
    con = s('con_anticipacion');
  return {
    estadias,
    promedio: estadias ? s('noches') / estadias : null,
    anticipacion: con ? filas.reduce((t, f) => t + Number(f.anticipacion || 0) * f.con_anticipacion, 0) / con : null,
    con,
    anotadas: filas.filter((f) => f.canal),
    sinAnotar: Number(filas.find((f) => !f.canal)?.estadias || 0),
  };
}
