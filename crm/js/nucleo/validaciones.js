// Revisiones de los formularios. Cada una devuelve el texto del error, o null si está bien. Se prueban en pruebas/validaciones.prueba.js
import { hoy, soloDigitos } from './formato.js?v=a2f2d372';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const NOMBRES = [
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
const dos = (n) => String(n).padStart(2, '0');

// Entiende 15/3, 15/3/80, 15-03-1980 y «15 de marzo de 1980». Devuelve { dia, mes, anio } o { error }.
export function leerNacimiento(texto, dia = hoy()) {
  const p = String(texto ?? '')
    .toLowerCase()
    .replace(/\bdel?\b/g, ' ')
    .split(/[\s/.-]+/)
    .filter(Boolean);
  if (!p.length) return null;
  const mes = /^\d+$/.test(p[1]) ? +p[1] : MESES.indexOf((p[1] || '').replace(/^set/, 'sep').slice(0, 3)) + 1;
  if (p.length > 3 || p.length < 2 || !/^\d{1,2}$/.test(p[0]) || (!mes && p[1] !== '0' && p[1] !== '00'))
    return { error: 'Escribilo así: 15/3 o 15/3/1980.' };
  if (mes < 1 || mes > 12) return { error: `El mes va del 1 al 12 y escribiste ${mes}. Primero va el día.` };
  let anio = null;
  if (p[2]) {
    if (!/^(\d{2}|\d{4})$/.test(p[2])) return { error: 'El año va completo, por ejemplo 1980.' };
    anio = +p[2];
    if (p[2].length === 2) anio += anio > +dia.slice(2, 4) ? 1900 : 2000;
    if (anio < 1900) return { error: 'Revisá el año.' };
  }
  const d = +p[0],
    ultimo = new Date(anio ?? 2024, mes, 0).getDate();
  if (d < 1 || d > ultimo) return { error: `${NOMBRES[mes - 1]}${anio && mes === 2 ? ` de ${anio}` : ''} tiene ${ultimo} días.` };
  if (anio && `${anio}-${dos(mes)}-${dos(d)}` > dia) return { error: 'Esa fecha todavía no llegó. Revisá el año.' };
  return { dia: d, mes, anio };
}
export const escribirNacimiento = ({ dia, mes, anio }) => [dos(dia), dos(mes), anio].filter(Boolean).join('/');
export const isoNacimiento = (n) => (n?.anio ? `${n.anio}-${dos(n.mes)}-${dos(n.dia)}` : null);
export const deIso = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
// Pone las barras mientras se escriben solo números: 1503 → 15/03.
export const ponerBarras = (t) =>
  /^[\d/]+$/.test(t)
    ? t
        .replace(/\/{2,}/g, '/')
        .replace(/^(\d{2})(\d)/, '$1/$2')
        .replace(/^(\d{1,2}\/\d{2})(\d)/, '$1/$2')
        .slice(0, 10)
    : t;

export const errorNacimiento = (t) => leerNacimiento(t)?.error ?? null;
export function errorNacimientoCompleto(t) {
  const n = leerNacimiento(t);
  return n?.error ?? (n && !n.anio ? 'Falta el año. Si no lo sabés, dejalo vacío y poné la edad.' : null);
}

export function errorCelular(numero, pais = '+54') {
  if (!numero) return null;
  if (/[a-záéíóúñ]/i.test(numero)) return 'Acá van solo números.';
  let n = soloDigitos(numero);
  if (pais === '+54') {
    n = n.replace(/^0+/, '').replace(/^54(?=\d{10,})/, '');
    if (n.length === 11 && n[0] === '9') n = n.slice(1);
    if (n.length === 12) n = n.replace(/^(\d{2,4})15(\d{6,8})$/, '$1$2');
    if (n.length === 10) return null;
    const x = Math.abs(10 - n.length);
    return `${n.length < 10 ? 'Faltan' : 'Sobran'} números: con el código de área son 10 y hay ${n.length}${x === 1 ? '. Revisá si se escapó uno' : ''}.`;
  }
  return n.length < 6 || n.length > 14 ? 'Revisá el número: no tiene el largo de un teléfono.' : null;
}

export function errorDocumento(numero, tipo = 'DNI') {
  if (!numero) return null;
  const n = soloDigitos(numero);
  if (tipo === 'DNI') {
    if (/[^\d.\s]/.test(numero)) return 'El DNI lleva solo números. Si es otro documento, cambiá el tipo.';
    return n.length < 7 || n.length > 8 ? `El DNI tiene 7 u 8 números y hay ${n.length}.` : null;
  }
  if (tipo === 'CUIT/CUIL') return n.length === 11 ? null : `El CUIT tiene 11 números y hay ${n.length}.`;
  return numero.replace(/\W/g, '').length < 4 ? 'Revisá el número: es muy corto.' : null;
}
export const errorCorreo = (t) =>
  !t || /^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(t)
    ? null
    : 'Revisá el correo: falta la arroba o lo que va después, como gmail.com.';

// Fechas de una estadía. nueva: exige las fechas; al editar algo viejo no obliga a completarlas.
export function erroresEstadia(d, nueva) {
  const r = {},
    raro = (f) => f && (f < '2000' || f > '2100');
  if (nueva && d.estado !== 'consulta') {
    if (!d.ingreso) r.ingreso = 'Falta la fecha de ingreso.';
    if (!d.egreso) r.egreso = 'Falta la fecha de salida.';
  }
  if (raro(d.ingreso)) r.ingreso = 'Revisá el año.';
  if (raro(d.egreso)) r.egreso = 'Revisá el año.';
  if (d.ingreso && d.egreso && !r.ingreso && !r.egreso && d.egreso <= d.ingreso)
    r.egreso =
      d.egreso === d.ingreso
        ? 'Es el mismo día del ingreso. Tiene que haber al menos una noche.'
        : 'La salida no puede ser anterior al ingreso.';
  if (d.menores && d.cantidad_personas && +d.menores > +d.cantidad_personas)
    r.menores = `Son más que las personas en total (${d.cantidad_personas}).`;
  return r;
}
