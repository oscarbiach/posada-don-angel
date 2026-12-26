// El año de un vistazo: un cuadro por día, más oscuro cuantas más habitaciones ocupadas. Se prueba en pruebas/anio.prueba.js
import { leer } from '../nucleo/api.js?v=a2f2d372';
import { hoy, sumarDias } from '../nucleo/formato.js?v=a2f2d372';
import { el } from '../nucleo/interfaz.js?v=a2f2d372';
import { MESES } from '../numeros/calculos.js?v=a2f2d372';

// Habitaciones distintas ocupadas cada noche, como { '2027-01-05': 3 }.
export function ocupadasPorDia(estadias, desde, hasta) {
  const dias = new Map();
  for (const e of estadias) {
    if (['cancelada', 'consulta'].includes(e.estado) || !e.ingreso || !e.egreso) continue;
    for (let f = e.ingreso > desde ? e.ingreso : desde; f < e.egreso && f < hasta; f = sumarDias(f, 1)) {
      if (!dias.has(f)) dias.set(f, new Set());
      dias.get(f).add(e.habitacion_id ?? `sin-${e.id}`);
    }
  }
  return new Map([...dias].map(([f, s]) => [f, s.size]));
}

export async function mapaDelAnio(anio, habitaciones, alElegir) {
  const desde = `${anio}-01-01`,
    hasta = `${anio + 1}-01-01`;
  const estadias = await leer(
    `estadias?select=id,habitacion_id,ingreso,egreso,estado&archivado_en=is.null&ingreso=lt.${hasta}&egreso=gt.${desde}&order=ingreso&limit=1000`,
  );
  const dias = ocupadasPorDia(estadias, desde, hasta),
    dia = hoy();
  const mes = (nombre, m) => {
    const inicio = `${anio}-${String(m + 1).padStart(2, '0')}-01`,
      largo = new Date(Date.UTC(anio, m + 1, 0)).getUTCDate();
    const lista = Array.from({ length: largo }, (_, i) => sumarDias(inicio, i)),
      noches = lista.reduce((t, f) => t + (dias.get(f) || 0), 0);
    return el(
      'button',
      {
        clase: 'anio-mes',
        onclick: () => alElegir(inicio),
        'aria-label': `${nombre}: ${Math.round((noches / (largo * habitaciones)) * 100)} % ocupado. Ver el mes`,
      },
      el(
        'span',
        { clase: 'anio-nombre' },
        el('strong', {}, nombre),
        el('span', {}, `${Math.round((noches / (largo * habitaciones)) * 100)} %`),
      ),
      el(
        'span',
        { clase: 'anio-dias', style: `--primero:${((new Date(`${inicio}T12:00:00Z`).getUTCDay() + 6) % 7) + 1}` },
        lista.map((f) => {
          const n = dias.get(f) || 0;
          return el('i', {
            clase: f === dia ? 'es-hoy' : '',
            title: `${+f.slice(8)} de ${nombre.toLowerCase()}: ${n} de ${habitaciones} ocupadas`,
            style: `--lleno:${Math.min(1, n / habitaciones)}`,
          });
        }),
      ),
    );
  };
  return el(
    'div',
    { clase: 'anio' },
    el(
      'div',
      { clase: 'anio-escala', 'aria-hidden': 'true' },
      'Vacía',
      [0, 0.25, 0.5, 0.75, 1].map((n) => el('i', { style: `--lleno:${n}` })),
      'Completa',
    ),
    el('div', { clase: 'anio-meses' }, MESES.map(mes)),
  );
}
