import { icono } from '../nucleo/iconos.js?v=bc03ecee';
import { el } from '../nucleo/interfaz.js?v=bc03ecee';

export const lugar = (h) =>
  [h.ciudad, h.provincia, h.pais && h.pais !== 'Argentina' && h.pais].filter(Boolean).join(', ') || 'Ciudad sin cargar';
export function avatar(h, grande) {
  const a = (h.apellido || '').trim(),
    n = (h.nombre || '').trim(),
    partes = `${a} ${n}`.split(/[^\p{L}]+/u).filter(Boolean),
    letras = (n ? n[0] + a[0] : (partes[0]?.[0] || '?') + (partes[1]?.[0] || '')).toUpperCase();
  return el(
    'span',
    {
      clase: 'avatar' + (grande ? ' grande' : ''),
      'aria-hidden': 'true',
      style: `--tono:${[...a].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 360, 7)}`,
    },
    letras,
  );
}
// Años cumplidos hoy, a partir del nacimiento o de la edad anotada.
export function edadActual(p, dia) {
  const anios = (desde) => {
    const n = +dia.slice(0, 4) - +desde.slice(0, 4);
    return dia.slice(5) < desde.slice(5) ? n - 1 : n;
  };
  if (p.fecha_nacimiento) return { edad: anios(p.fecha_nacimiento), exacta: true };
  return p.edad == null
    ? null
    : { edad: p.edad + (p.edad_anotada_en ? Math.max(0, anios(p.edad_anotada_en)) : 0), exacta: false };
}
export function insignias(h) {
  if (h.apellido === 'Sin nombre en la planilla') return null;
  const l = [];
  if (h.estadias >= 3) l.push(['estrella', 'Habitual', 'oro']);
  else if (h.estadias === 2) l.push(['volver', 'Volvió', 'azul']);
  if (h.con_chicos) l.push(['familia', 'Con chicos', 'verde']);
  if (h.no_ofrecer) l.push(['tachar', 'Sin ofertas', 'gris']);
  const t = h.etiquetas || [];
  return l.length || t.length
    ? el(
        'span',
        { clase: 'insignias' },
        l.map(([i, x, c]) => el('span', { clase: 'insignia ' + c }, icono(i), x)),
        t.map((x) => el('span', { clase: 'insignia' }, x)),
      )
    : null;
}
