// Salida y puesta del sol en Mina Clavero, calculadas acá. Precisión de un par de minutos. Se prueba en pruebas/sol.prueba.js
const LATITUD = -31.72,
  LONGITUD = -64.997,
  RAD = Math.PI / 180,
  DIA = 864e5;

function posicion(ms) {
  const d = ms / DIA - 10957.5,
    g = (357.529 + 0.98560028 * d) * RAD,
    q = 280.459 + 0.98564736 * d;
  const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD,
    e = 23.439 * RAD;
  return {
    declinacion: Math.asin(Math.sin(e) * Math.sin(l)),
    ascension: Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / RAD,
    d,
  };
}

// Altura del sol sobre el horizonte, en grados.
export function alturaSol(ms) {
  const { declinacion, ascension, d } = posicion(ms),
    sideral = (280.46061837 + 360.98564736629 * d + LONGITUD) % 360,
    h = (sideral - ascension) * RAD,
    la = LATITUD * RAD;
  return Math.asin(Math.sin(la) * Math.sin(declinacion) + Math.cos(la) * Math.cos(declinacion) * Math.cos(h)) / RAD;
}

// Devuelve { sale, seEsconde } en milisegundos para el día argentino que contiene ese instante.
export function horasDeSol(ms) {
  const inicio = Math.floor((ms - 3 * 36e5) / DIA) * DIA + 3 * 36e5,
    minutos = Array.from({ length: 1441 }, (_, i) => alturaSol(inicio + i * 6e4) > -0.833);
  const cambio = (hacia) => inicio + minutos.findIndex((v, i) => i > 0 && v === hacia && minutos[i - 1] !== hacia) * 6e4;
  return { sale: cambio(true), seEsconde: cambio(false) };
}
export const horaArgentina = (ms) => new Date(ms - 3 * 36e5).toISOString().slice(11, 16).replace(/^0/, '');

// Colores del cielo [arriba, abajo] según la altura del sol.
const CIELOS = [
  [-14, '#0b1833', '#22365f'],
  [-5, '#1f3263', '#c56a5a'],
  [2, '#2f66a8', '#f5a864'],
  [14, '#2468b4', '#bfe0f7'],
  [90, '#1f64b3', '#c9e6f9'],
];
export function cielo(altura) {
  const i = Math.max(
      1,
      CIELOS.findIndex(([a]) => a >= altura),
    ),
    [a0, ...c0] = CIELOS[i - 1],
    [a1, ...c1] = CIELOS[i];
  const k = Math.min(1, Math.max(0, (altura - a0) / (a1 - a0))),
    canal = (c, n) => parseInt(c.slice(n, n + 2), 16);
  return c0.map(
    (c, j) => `rgb(${[1, 3, 5].map((n) => Math.round(canal(c, n) + (canal(c1[j], n) - canal(c, n)) * k)).join(' ')})`,
  );
}
