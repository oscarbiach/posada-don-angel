// Funciones puras: fechas, teléfonos y búsqueda. Se prueban en pruebas/formato.prueba.js
export const hoy = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Cuántos días tiene el mes de esa fecha.
export const diasDelMes = (iso) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7), 0)).getUTCDate();
export const sumarDias = (iso, n) => {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const noches = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : null);
export const fecha = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : 'Sin fecha');
export const nombreCompleto = (p) => [p.apellido, p.nombre].filter(Boolean).join(', ');
export const soloDigitos = (t) => String(t ?? '').replace(/\D/g, '');

// En Argentina, WhatsApp necesita 54 + 9 + área + número, sin 0 ni 15.
export function enlaceWhatsApp(pais, numero) {
  const p = soloDigitos(pais);
  let n = soloDigitos(numero).replace(/^0+/, '');
  if (n.length < 6) return null;
  if (p === '54') {
    n = n.replace(/^54(?=\d{10,})/, '').replace(/^9(?=\d{10}$)/, '');
    if (n.length === 12) n = n.replace(/^(\d{2,4})15(\d{6,8})$/, (m, a, b) => (a.length + b.length === 10 ? a + b : m));
    n = '9' + n;
  }
  return `https://wa.me/${p}${n}`;
}

export const normalizar = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
export const filtroBusqueda = (texto) => {
  const palabras = normalizar(texto)
    .replace(/[^\p{L}\p{N}@.\-\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);
  return palabras.map((p) => `&busqueda=ilike.${encodeURIComponent(`*${p}*`)}`).join('');
};

// Dos estadías se pisan si comparten al menos una noche.
export const sePisan = (a, b) =>
  Boolean(a.ingreso && a.egreso && b.ingreso && b.egreso && a.ingreso < b.egreso && b.ingreso < a.egreso);
