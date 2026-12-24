// Código de colores de las estadías. El relleno dice el estado; siempre va con icono y texto. Se prueba en pruebas/estados.prueba.js
export const SENALES = {
  consulta: { nombre: 'Consulta', detalle: 'Preguntó, sin confirmar', icono: 'consulta' },
  reservada: { nombre: 'Reservada', detalle: 'Confirmada, sin seña', icono: 'reloj' },
  senada: { nombre: 'Señada', detalle: 'Reservada y con algún pago', icono: 'dinero' },
  alojada: { nombre: 'Alojada', detalle: 'Está en la posada', icono: 'cama' },
  finalizada: { nombre: 'Finalizada', detalle: 'Ya se fue', icono: 'listo' },
  cancelada: { nombre: 'Cancelada', detalle: 'No viene', icono: 'tachar' },
  familia: { nombre: 'Familia', detalle: 'Uso de ustedes', icono: 'familia' },
};
// De dónde vino la reserva: la fuente, no el medio por el que escribió.
export const CANALES = [
  ['', 'Sin anotar'],
  'Ya vino antes',
  'Recomendación',
  'Google',
  'Página web',
  'Instagram',
  'Facebook',
  'Booking u otra página',
  'Pasó por la puerta',
  'WhatsApp, sin saber de dónde',
  'Otro',
];
export const pagado = (e) => (e.ingresos || []).filter((i) => !i.archivado_en).reduce((t, i) => t + Number(i.cobrado), 0);
export const senal = (e) => (e.uso_interno ? 'familia' : e.estado === 'reservada' && pagado(e) > 0 ? 'senada' : e.estado);
// Solo en estadías cargadas en el sistema: en las del Excel no siempre se sabe qué se cobró.
export const debe = (e) =>
  !e.origen_planilla && !e.uso_interno && !['cancelada', 'consulta'].includes(e.estado) && Number(e.importe_total) > pagado(e)
    ? Number(e.importe_total) - pagado(e)
    : 0;
// Tinta legible sobre un color cualquiera del Excel.
export function tinta(color) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? '#17130f' : '#ffffff';
}
// Dos colores que en el calendario se confundirían.
export const seParecen = (a, b) => {
  const c = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)),
    [p, q] = [c(a), c(b)];
  return Math.hypot(...p.map((v, i) => v - q[i])) < 30;
};
// La temporada va de julio a junio: 2025/26.
export const temporada = (iso) => {
  const i = +iso.slice(5, 7) >= 7 ? +iso.slice(0, 4) : +iso.slice(0, 4) - 1;
  return `${i}/${String(i + 1).slice(2)}`;
};
export const inicioTemporada = (t) => `${t.slice(0, 4)}-07-01`;
export const otraTemporada = (t, n) => {
  const i = +t.slice(0, 4) + n;
  return `${i}/${String(i + 1).slice(2)}`;
};
