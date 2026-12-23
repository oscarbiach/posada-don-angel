// Fechas flojas. Se prueba en pruebas/fechas.prueba.js
const MES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
// Floja: en otros años esa semana se movía y hoy tiene menos de la mitad de aquellas noches.
export const esFloja = (s) => Number(s.habitual) >= 7 && s.reservadas < Number(s.habitual) / 2;
export const libres = (s) => Math.max(0, s.plazas - s.familia - s.reservadas);
export const tramo = (a, b) => {
  const [d1, m1] = [+a.slice(8), +a.slice(5, 7)],
    [d2, m2] = [+b.slice(8), +b.slice(5, 7)];
  return `${d1}${m1 === m2 ? '' : ` de ${MES[m1 - 1]}`} al ${d2} de ${MES[m2 - 1]}`;
};
export const invitacion = (nombre, s) =>
  `Hola ${nombre}, ¿cómo estás? Somos de la Posada Don Angel, de Mina Clavero. Nos quedó lugar en la semana del ${tramo(s.desde, s.hasta)} y nos acordamos de ustedes, que ya vinieron en esa época. ¿Querés que te pasemos la disponibilidad?`;
