// Qué dice cada alerta y qué se puede hacer. Nada se envía solo: WhatsApp se abre con el mensaje escrito para revisarlo.
import { fecha } from '../nucleo/formato.js?v=a2f2d372';
import { pesos } from '../numeros/calculos.js?v=a2f2d372';

// tipo: [título, icono, tono]
export const TIPOS = {
  llega: ['Llegan', 'entra', 'urgente'],
  sin_sena: ['Reservas sin seña', 'dinero', 'urgente'],
  saldo: ['Saldos pendientes', 'dinero', 'urgente'],
  estado: ['Estadías para actualizar', 'reloj', 'urgente'],
  consulta: ['Consultas sin cerrar', 'consulta', 'atencion'],
  cumple: ['Cumpleaños', 'torta', 'atencion'],
  anio_pasado: ['Vinieron el año pasado', 'volver', 'oportunidad'],
  no_vuelve: ['Habituales que no vuelven', 'huespedes', 'oportunidad'],
  hito: ['Visitas especiales', 'estrella', 'oportunidad'],
  resena: ['Pedir reseña', 'estrella', 'oportunidad'],
  completar: ['Fichas para completar', 'ficha', 'tarea'],
};
const personas = (n) => (n ? `${n} ${+n === 1 ? 'persona' : 'personas'}` : null);
const lista = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]);
const unir = (...x) => x.filter(Boolean).join(' · ');
export const nombreCorto = (h) => {
  const [a, n] = h.split(', ');
  return (n || a).split(' ')[0];
};
export function cuando(iso, dia) {
  const n = Math.round((Date.parse(iso) - Date.parse(dia)) / 864e5);
  return n === 0 ? 'hoy' : n === 1 ? 'mañana' : n === -1 ? 'ayer' : n > 0 ? `en ${n} días` : `hace ${-n} días`;
}
const cada = (dias) => (dias > 540 ? `cada ${Math.round(dias / 365)} años` : dias > 300 ? 'todos los años' : `cada ${dias} días`);
export const frecuencia = cada;

export function describir(a, dia) {
  const d = a.datos;
  switch (a.tipo) {
    case 'llega':
      return [
        `Llega ${cuando(a.fecha, dia)}${d.habitacion ? ` a la habitación ${d.habitacion}` : ''}`,
        unir(personas(d.personas), d.preferencias, d.notas) || 'Sin notas en la ficha',
      ];
    case 'sin_sena':
      return [
        `Llega ${cuando(a.fecha, dia)} y no tiene seña`,
        unir(`Ingreso ${fecha(d.desde)}`, d.habitacion && `habitación ${d.habitacion}`),
      ];
    case 'saldo':
      return [`Falta cobrar ${pesos(d.total - d.pagado)}`, `Total ${pesos(d.total)}, pagó ${pesos(d.pagado)}`];
    case 'estado':
      return [
        d.estado === 'reservada' && d.hasta >= dia ? '¿Ya llegó?' : '¿Terminó la estadía?',
        `Figura como ${d.estado} del ${fecha(d.desde)} al ${fecha(d.hasta)}`,
      ];
    case 'consulta':
      return [`Preguntó ${cuando(a.fecha, dia)} y sigue abierta`, d.desde ? `Para el ${fecha(d.desde)}` : 'Sin fechas'];
    case 'cumple':
      return [
        `${d.quien === a.huesped ? 'Cumple años' : `${d.quien} cumple años`} ${cuando(a.fecha, dia)}`,
        `El ${fecha(a.fecha).slice(0, 5)}`,
      ];
    case 'anio_pasado':
      return [
        `El año pasado llegó el ${fecha(d.desde)}`,
        unir(personas(d.personas), d.cobrado && `pagó ${pesos(d.cobrado)}`, d.habitacion && `habitación ${d.habitacion}`) ||
          'Ofrecele volver',
      ];
    case 'no_vuelve':
      return [`Vino ${d.estadias} veces y no vuelve desde el ${fecha(d.ultima)}`, `Solía volver ${cada(d.cada_dias)}`];
    case 'hito':
      return [`Esta es su visita número ${d.estadias}`, `Viene desde ${d.primera.slice(0, 4)}. Un detalle lo va a recordar`];
    case 'resena':
      return [`Se fue ${cuando(d.hasta, dia)}`, 'Buen momento para agradecer y pedir una reseña'];
    case 'completar':
      return [`Falta ${lista(d.falta)}`, `Vino ${d.estadias} veces`];
    default:
      return ['', ''];
  }
}

export function mensaje(a) {
  const n = nombreCorto(a.huesped),
    posada = 'la Posada Don Angel, de Mina Clavero';
  switch (a.tipo) {
    case 'anio_pasado':
      return `Hola ${n}, ¿cómo estás? Somos de ${posada}. El año pasado por estas fechas estuvieron con nosotros y nos encantaría recibirlos de nuevo. ¿Querés que te pasemos disponibilidad?`;
    case 'no_vuelve':
      return `Hola ${n}, ¿cómo estás? Somos de ${posada}. Hace un tiempo que no los vemos y nos acordamos de ustedes. Si están pensando en unos días en las sierras, avisanos.`;
    case 'cumple':
      return a.datos.quien === a.huesped
        ? `¡Feliz cumpleaños, ${n}! Te mandamos un abrazo desde ${posada}.`
        : `Hola ${n}, ¡feliz cumpleaños para ${a.datos.quien}! Un abrazo desde ${posada}.`;
    case 'resena':
      return `Hola ${n}, gracias por habernos visitado. Si la pasaron bien, nos ayudaría mucho una reseña en Google. ¡Los esperamos cuando quieran!`;
    default:
      return null;
  }
}

// Fechas fuertes del año. Pascua por el algoritmo de Meeus.
export function pascua(a) {
  const g = a % 19,
    c = Math.floor(a / 100),
    b = a % 100,
    d = Math.floor(c / 4),
    e = c % 4,
    f = Math.floor((c + 8) / 25),
    k = Math.floor((c - f + 1) / 3),
    h = (19 * g + c - d - k + 15) % 30,
    i = Math.floor(b / 4),
    j = b % 4,
    l = (32 + 2 * e + 2 * i - h - j) % 7,
    m = Math.floor((g + 11 * h + 22 * l) / 451),
    n = h + l - 7 * m + 114;
  return `${a}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`;
}
const mover = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
export function fechasFuertes(dia) {
  const a = +dia.slice(0, 4);
  return [a, a + 1]
    .flatMap((y) => {
      const p = pascua(y);
      return [
        ['Primera quincena de enero', `${y}-01-02`, `${y}-01-16`],
        ['Segunda quincena de enero', `${y}-01-16`, `${y}-02-01`],
        ['Carnaval', mover(p, -50), mover(p, -46)],
        ['Semana Santa', mover(p, -3), p],
        ['Vacaciones de julio', `${y}-07-08`, `${y}-07-22`],
      ];
    })
    .map(([nombre, desde, hasta]) => ({ nombre, desde, hasta }))
    .filter((f) => f.hasta > dia)
    .slice(0, 4);
}
