// Calendario de ocupación por habitación, con el código de colores y la opción de ver los del Excel.
import { leer } from '../nucleo/api.js?v=bc03ecee';
import { diasDelMes, fecha, hoy, nombreCompleto, sumarDias } from '../nucleo/formato.js?v=bc03ecee';
import { icono } from '../nucleo/iconos.js?v=bc03ecee';
import { avisar, el, poner, turno } from '../nucleo/interfaz.js?v=bc03ecee';
import { pesos } from '../numeros/calculos.js?v=bc03ecee';
import { mapaDelAnio } from './anio.js?v=bc03ecee';
import { cambiarColores } from './colores.js?v=bc03ecee';
import { verEliminadas } from './eliminadas.js?v=bc03ecee';
import { SENALES, debe, senal, tinta } from './estados.js?v=bc03ecee';
import { editarEstadia, leerHabitaciones } from './formulario.js?v=bc03ecee';

export const CAMPOS =
  'select=*,huespedes!inner(id,apellido,nombre,celular,celular_pais,ciudad,provincia,pais),habitaciones(nombre),ingresos(cobrado,archivado_en)&archivado_en=is.null';

// Todo en una ventana: el huésped se busca o se crea ahí mismo.
export const nuevaReserva = (inicial = {}) => editarEstadia(null, null, inicial);

export const etiqueta = (e) => {
  const s = senal(e);
  return el('span', { clase: 'estado ' + s }, icono(SENALES[s].icono), SENALES[s].nombre);
};
// Cerrada al entrar. Recuerda si quedó abierta mientras se cambia de fechas.
let leyendaAbierta = false;
export const leyenda = () =>
  el(
    'details',
    {
      clase: 'leyenda',
      open: leyendaAbierta,
      ontoggle: (ev) => {
        leyendaAbierta = ev.currentTarget.open;
      },
    },
    el('summary', {}, icono('paleta'), 'Qué significa cada color'),
    el(
      'ul',
      {},
      Object.entries(SENALES).map(([k, s]) =>
        el('li', { title: s.detalle }, el('span', { clase: 'estado ' + k }, icono(s.icono), s.nombre)),
      ),
      el(
        'li',
        { title: 'Las estadías con el mismo borde son del mismo grupo' },
        el('span', { clase: 'muestra-grupo' }, 'Mismo grupo'),
      ),
      el('li', {}, el('span', { clase: 'punto-debe' }), 'Falta cobrar'),
    ),
  );

let desde,
  excel = false,
  dias,
  porAnio = false;
// Abre Ocupación en una fecha, desde cualquier pantalla.
export function verFecha(iso) {
  porAnio = false;
  dias ??= matchMedia('(max-width: 700px)').matches ? 7 : 31;
  desde = dias === 31 ? iso.slice(0, 8) + '01' : iso;
  if (location.hash === '#/ocupacion') dispatchEvent(new Event('hashchange'));
  else location.hash = '#/ocupacion';
}
export async function vistaCalendario(raiz) {
  const vigente = turno(raiz);
  const compacto = matchMedia('(max-width: 700px)').matches;
  dias ??= compacto ? 7 : 31;
  const porMes = dias === 31;
  desde ??= porMes ? hoy().slice(0, 8) + '01' : hoy();
  const n = porMes ? diasDelMes(desde) : dias,
    hasta = sumarDias(desde, n),
    repintar = () => vistaCalendario(raiz);
  const vistas = () =>
    el(
      'div',
      { clase: 'segmentos', role: 'group', 'aria-label': 'Cuántos días ver' },
      [
        [7, 'Semana'],
        [14, 'Quincena'],
        [31, 'Mes'],
        [365, 'Año'],
      ].map(([k, t]) =>
        el(
          'button',
          {
            'aria-pressed': String(porAnio ? k === 365 : dias === k),
            onclick: () => {
              porAnio = k === 365;
              if (!porAnio) {
                dias = k;
                if (k === 31) desde = desde.slice(0, 8) + '01';
              }
              repintar();
            },
          },
          t,
        ),
      ),
    );
  const reservar = () =>
    el(
      'button',
      {
        clase: 'boton principal',
        onclick: async () => {
          if (await nuevaReserva({ estado: 'reservada' })) repintar();
        },
      },
      icono('mas'),
      'Nueva reserva',
    );
  if (porAnio) {
    const anio = +desde.slice(0, 4),
      activas = (await leerHabitaciones()).filter((h) => h.activa).length,
      irAnio = (a) => () => {
        desde = `${a}-01-01`;
        repintar();
      };
    const mapa = await mapaDelAnio(anio, activas, (inicio) => {
      porAnio = false;
      dias = 31;
      desde = inicio;
      repintar();
    });
    if (!vigente()) return;
    poner(
      raiz,
      el(
        'div',
        { clase: 'cal-cabecera' },
        el('h1', {}, 'Ocupación'),
        el(
          'div',
          { clase: 'cal-periodo' },
          el('button', { clase: 'boton', onclick: irAnio(anio - 1), 'aria-label': 'Año anterior' }, '←'),
          el('strong', {}, String(anio)),
          el('button', { clase: 'boton', onclick: irAnio(anio + 1), 'aria-label': 'Año siguiente' }, '→'),
          el(
            'button',
            {
              clase: 'boton',
              onclick: () => {
                desde = hoy();
                repintar();
              },
            },
            'Hoy',
          ),
        ),
        vistas(),
        reservar(),
      ),
      mapa,
      el('p', { clase: 'suave' }, 'Cuenta huéspedes y familia. Tocá un mes para abrirlo.'),
    );
    return;
  }
  const [hab, est] = await Promise.all([
    leerHabitaciones(),
    leer(`estadias?${CAMPOS}&ingreso=lt.${hasta}&egreso=gt.${desde}&order=ingreso&limit=500`),
  ]);
  const ir = (f) => () => {
    desde = f;
    repintar();
  };
  const mes = (k) => {
    const d = new Date(desde.slice(0, 8) + '01T12:00:00Z');
    d.setUTCMonth(d.getUTCMonth() + k);
    return d.toISOString().slice(0, 10);
  };
  const paso = (k) => (porMes ? mes(k) : sumarDias(desde, k * n));
  const col = (f) => Math.min(n, Math.max(0, Math.round((Date.parse(f) - Date.parse(desde)) / 864e5)));
  const lista = Array.from({ length: n }, (_, i) => sumarDias(desde, i));
  const abrir = (e) => async (ev) => {
    ev.stopPropagation();
    if (await editarEstadia(e, e.huespedes)) repintar();
  };
  const con = (abrirPanel, refresca) => async () => {
    try {
      if ((await abrirPanel()) && refresca) repintar();
    } catch (x) {
      avisar(x.message, true);
    }
  };
  const barra = (e, piso) => {
    const s = senal(e),
      falta = debe(e),
      nombre = nombreCompleto(e.huespedes),
      color = excel ? e.color_planilla : e.color;
    const texto = [
      `${nombre}: ${fecha(e.ingreso)} al ${fecha(e.egreso)}`,
      SENALES[s].nombre,
      e.cantidad_personas && `${e.cantidad_personas} personas`,
      e.importe_total && `total ${pesos(e.importe_total)}`,
      falta && `falta cobrar ${pesos(falta)}`,
    ]
      .filter(Boolean)
      .join(' · ');
    return el(
      'button',
      {
        clase: `barra ${excel ? 'excel' : s}${e.grupo ? ' de-grupo' : ''}`,
        style: `grid-column:${col(e.ingreso) + 1}/${Math.max(col(e.egreso), col(e.ingreso) + 1) + 1};grid-row:${piso}${e.grupo ? `;--grupo:hsl(${(e.grupo * 137) % 360} 70% 42%)` : ''}${color ? `;--fondo-est:${color};--tinta-est:${tinta(color)}` : ''}`,
        title: texto,
        'aria-label': texto,
        onclick: abrir(e),
      },
      !excel && icono(SENALES[s].icono),
      el('span', {}, nombre),
      falta > 0 && el('i', { clase: 'punto-debe' }),
    );
  };
  const barras = (l) => {
    const pisos = [];
    return l.map((e) => {
      let p = pisos.findIndex((f) => f <= e.ingreso);
      if (p < 0) p = pisos.length;
      pisos[p] = e.egreso;
      return barra(e, p + 1);
    });
  };
  const nueva = (h) => async (ev) => {
    const r = ev.currentTarget.getBoundingClientRect(),
      i = Math.min(n - 1, Math.floor(((ev.clientX - r.left) / r.width) * n));
    if (
      await nuevaReserva({ habitacion_id: h?.id ?? '', ingreso: lista[i], egreso: sumarDias(lista[i], 1), estado: 'reservada' })
    )
      repintar();
  };
  const fila = (titulo, detalle, l, h) =>
    el(
      'div',
      { clase: 'cal-fila' },
      el('div', { clase: 'cal-hab' }, el('strong', {}, titulo), el('span', { clase: 'suave' }, detalle)),
      el(
        'div',
        { clase: 'cal-dias', onclick: nueva(h) },
        lista.map(
          (f, i) =>
            ([0, 6].includes(new Date(f + 'T12:00').getDay()) || f === hoy()) &&
            el('i', { clase: f === hoy() ? 'col-hoy' : 'finde', style: `grid-column:${i + 1}/${i + 2}` }),
        ),
        barras(l),
      ),
    );
  const activas = est.filter((e) => !['cancelada', 'consulta'].includes(e.estado));
  const noches = (l) => l.reduce((t, e) => t + col(e.egreso) - col(e.ingreso), 0);
  const nh = noches(activas.filter((e) => !e.uso_interno)),
    nf = noches(activas.filter((e) => e.uso_interno)),
    plazas = n * hab.filter((h) => h.activa).length;
  const sin = est.filter((e) => !e.habitacion_id),
    titulo = porMes
      ? new Date(desde + 'T12:00').toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
      : `${fecha(desde).slice(0, 5)} al ${fecha(sumarDias(hasta, -1)).slice(0, 5)}`;
  const cifras = el(
    'dl',
    { clase: 'cifras' },
    [
      ['Ocupación de huéspedes', `${Math.round((nh / plazas) * 100)} %`],
      ['Noches de huéspedes', nh],
      ['Noches de la familia', nf],
      ['Noches libres', Math.max(0, plazas - nh - nf)],
    ].map(([t, v]) => el('div', {}, el('dt', {}, t), el('dd', {}, String(v)))),
  );
  if (!vigente()) return;
  poner(
    raiz,
    el(
      'div',
      { clase: 'cal-cabecera' },
      el('h1', {}, 'Ocupación'),
      el(
        'div',
        { clase: 'cal-periodo' },
        el('button', { clase: 'boton', onclick: ir(paso(-1)), 'aria-label': 'Fechas anteriores' }, '←'),
        el('strong', {}, titulo),
        el('button', { clase: 'boton', onclick: ir(paso(1)), 'aria-label': 'Fechas siguientes' }, '→'),
        el('button', { clase: 'boton', onclick: ir(porMes ? hoy().slice(0, 8) + '01' : hoy()) }, 'Hoy'),
      ),
      vistas(),
      reservar(),
    ),
    el(
      'div',
      { clase: 'cal-marco', tabindex: '0' },
      el(
        'div',
        { clase: 'calendario', style: `--dias:${n}` },
        el(
          'div',
          { clase: 'cal-fila cal-cabeza' },
          el('div', { clase: 'cal-hab' }),
          el(
            'div',
            { clase: 'cal-dias' },
            lista.map((f) =>
              el(
                'span',
                { clase: f === hoy() ? 'es-hoy' : '' },
                new Date(f + 'T12:00').toLocaleDateString('es-AR', { weekday: n > 14 ? 'narrow' : 'short' }),
                el('b', {}, String(+f.slice(8)), n <= 14 && el('small', {}, `/${+f.slice(5, 7)}`)),
              ),
            ),
          ),
        ),
        hab
          .filter((h) => h.activa)
          .map((h) =>
            fila(
              `N.º ${h.nombre}`,
              `${h.capacidad} pers.`,
              est.filter((e) => e.habitacion_id === h.id),
              h,
            ),
          ),
        sin.length > 0 && fila('Sin asignar', '', sin),
      ),
    ),
    excel
      ? el(
          'p',
          { clase: 'nota' },
          'En el Excel los colores no indicaban un estado: servían para distinguir a un grupo del siguiente. El naranja era casi siempre de la familia. Lo que se carga acá no tiene color de Excel y aparece en gris.',
        )
      : leyenda(),
    el(
      'div',
      { clase: 'cal-pie' },
      el('p', { clase: 'suave' }, 'Tocá una estadía para editarla o un día libre para reservar.'),
      el(
        'div',
        { clase: 'acciones' },
        el('input', {
          type: 'date',
          'aria-label': 'Ir a una fecha',
          value: desde,
          onchange: (ev) => {
            if (ev.target.value) ir(porMes ? ev.target.value.slice(0, 8) + '01' : ev.target.value)();
          },
        }),
        el('a', { clase: 'boton', href: '#/fechas' }, 'Fechas flojas'),
        el(
          'button',
          {
            clase: 'boton',
            'aria-pressed': String(excel),
            onclick: () => {
              excel = !excel;
              repintar();
            },
          },
          excel ? 'Ver por estado' : 'Ver colores del Excel',
        ),
        el('button', { clase: 'boton', onclick: con(cambiarColores, true) }, icono('paleta'), 'Cambiar colores'),
        el('button', { clase: 'boton', onclick: con(verEliminadas) }, icono('archivar'), 'Reservas eliminadas'),
      ),
    ),
    cifras,
  );
}
