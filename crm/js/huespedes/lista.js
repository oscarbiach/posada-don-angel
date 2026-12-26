// Lista de huéspedes: buscador, filtros por temporada, orden, páginas, tarjetas o tabla, y ranking.
import { leer, leerConTotal } from '../nucleo/api.js?v=edcc94a6';
import { familiaCorta } from './parentesco.js?v=edcc94a6';
import { enlaceWhatsApp, fecha, filtroBusqueda, hoy, nombreCompleto } from '../nucleo/formato.js?v=edcc94a6';
import { icono } from '../nucleo/iconos.js?v=edcc94a6';
import { el, poner } from '../nucleo/interfaz.js?v=edcc94a6';
import { MESES, pesos } from '../numeros/calculos.js?v=edcc94a6';
import { otraTemporada, temporada } from '../estadias/estados.js?v=edcc94a6';
import { editarHuesped } from './editar.js?v=edcc94a6';
import { avatar, insignias, lugar } from './insignias.js?v=edcc94a6';

const ORDENES = {
  ultima: ['Última visita', 'ultima.desc.nullslast'],
  estadias: ['Más estadías', 'estadias.desc'],
  noches: ['Más noches', 'noches.desc'],
  cobrado: ['Más cobrado', 'cobrado.desc'],
  equivalente: ['Más cobrado, sin inflación', 'equivalente.desc'],
  nombre: ['Nombre', 'apellido.asc,nombre.asc'],
  ciudad: ['Ciudad', 'ciudad.asc.nullslast'],
};
const RANKING = {
  estadias: ['Por estadías', (h) => `${h.estadias} ${h.estadias === 1 ? 'estadía' : 'estadías'}`],
  noches: ['Por noches', (h) => `${h.noches} noches`],
  cobrado: ['Por lo cobrado', (h) => pesos(h.cobrado)],
  equivalente: ['Por lo cobrado, sin inflación', (h) => `${Number(h.equivalente).toLocaleString('es-AR')} noches promedio`],
};
const F = {
  texto: '',
  temporada: '',
  estadias: '',
  habitacion: '',
  ciudad: '',
  etiqueta: '',
  celular: '',
  chicos: false,
  orden: 'ultima',
  alReves: false,
  pagina: 0,
  vista: 'tarjetas',
  ranking: '',
};
const POR_PAGINA = 24;
export const filtrarPorTemporada = (t) => {
  Object.assign(F, {
    texto: '',
    temporada: t,
    estadias: '',
    habitacion: '',
    ciudad: '',
    etiqueta: '',
    celular: '',
    chicos: false,
    pagina: 0,
    ranking: '',
  });
  location.hash = '#/huespedes';
};
export const filtrarPorCiudad = (c) => {
  filtrarPorTemporada('');
  F.ciudad = c;
};
const DAR_VUELTA = { asc: 'desc', desc: 'asc' };
const ordenDe = (f) => (f.alReves ? ORDENES[f.orden][1].replace(/\b(asc|desc)\b/g, (x) => DAR_VUELTA[x]) : ORDENES[f.orden][1]);
const comillas = (t) => encodeURIComponent(`{"${t.replace(/["\\{}]/g, '')}"}`);

export function consulta(f = F) {
  let q = `huespedes_resumen?select=*&archivado_en=is.null&familia=is.false${filtroBusqueda(f.texto)}`;
  if (f.temporada) q += `&temporadas=cs.${comillas(f.temporada)}`;
  if (f.habitacion) q += `&habitaciones=cs.${comillas(f.habitacion)}`;
  if (f.etiqueta) q += `&etiquetas=cs.${comillas(f.etiqueta)}`;
  if (f.estadias) q += `&estadias=gte.${+f.estadias}`;
  if (f.ciudad) q += f.ciudad === '-' ? '&ciudad=is.null' : `&ciudad=eq.${encodeURIComponent(f.ciudad)}`;
  if (f.celular) q += `&celular=${f.celular === 'si' ? 'not.is.null' : 'is.null'}`;
  if (f.chicos) q += '&con_chicos=is.true';
  return f.ranking
    ? `${q}&apellido=neq.${encodeURIComponent('Sin nombre en la planilla')}&${f.ranking}=gt.0&order=${f.ranking}.desc,ultima.desc&limit=30`
    : `${q}&order=${ordenDe(f)},id&limit=${POR_PAGINA}&offset=${f.pagina * POR_PAGINA}`;
}

const tarjeta = (h) =>
  el(
    'li',
    {},
    el(
      'a',
      { clase: 'tarjeta-huesped', href: `#/huesped/${h.id}` },
      avatar(h),
      el(
        'span',
        { clase: 'th-datos' },
        el('strong', {}, nombreCompleto(h)),
        el('span', { clase: 'suave' }, lugar(h)),
        familiaCorta(h) && el('span', { clase: 'suave' }, familiaCorta(h)),
        insignias(h),
      ),
      el(
        'dl',
        {},
        [
          ['Estadías', h.estadias],
          ['Noches', h.noches],
          ['Última', h.ultima ? fecha(h.ultima).slice(3) : 'Nunca'],
          ['Cobrado', Number(h.cobrado) ? pesos(h.cobrado) : 'Sin datos'],
        ].map(([t, v]) => el('div', {}, el('dt', {}, t), el('dd', {}, String(v)))),
      ),
    ),
  );
// Solo muestra Ciudad y Contacto si alguien de la página los tiene cargados. Los títulos ordenan.
function enTabla(l, ordenar) {
  const ciudad = l.some((h) => h.ciudad),
    contacto = l.some((h) => h.celular),
    plata = l.some((h) => Number(h.cobrado)),
    mes = (f) => `${MESES[+f.slice(5, 7) - 1].slice(0, 3).toLowerCase()} ${f.slice(0, 4)}`;
  const titulo = (k, t, clase) => {
    const activo = F.orden === k,
      baja = ORDENES[k][1].includes('desc') !== F.alReves;
    return el(
      'th',
      { scope: 'col', clase, 'aria-sort': activo && (baja ? 'descending' : 'ascending') },
      el(
        'button',
        { onclick: () => ordenar(k, activo && !F.alReves) },
        t,
        activo && el('span', { 'aria-hidden': 'true' }, baja ? '↓' : '↑'),
      ),
    );
  };
  const fila = (h) => {
    const wa = enlaceWhatsApp(h.celular_pais, h.celular);
    return el(
      'tr',
      {},
      el(
        'th',
        { scope: 'row' },
        el(
          'a',
          { href: `#/huesped/${h.id}` },
          avatar(h),
          el(
            'span',
            {},
            el('strong', {}, nombreCompleto(h)),
            familiaCorta(h) && el('small', { clase: 'suave' }, familiaCorta(h)),
            insignias(h),
          ),
        ),
      ),
      ciudad && el('td', {}, h.ciudad || ''),
      el(
        'td',
        { clase: 'en-celular' },
        h.ultima ? mes(h.ultima) : 'Nunca vino',
        h.habitacion && el('span', { clase: 'suave' }, `Habitación ${h.habitacion}`),
      ),
      el('td', { clase: 'monto fuerte' }, String(h.estadias)),
      el('td', { clase: 'monto' }, String(h.noches)),
      (plata || F.orden === 'cobrado') &&
        el('td', { clase: 'monto fuerte en-celular' }, Number(h.cobrado) ? pesos(h.cobrado) : ''),
      contacto &&
        el(
          'td',
          { clase: 'monto' },
          wa &&
            el(
              'a',
              { clase: 'contacto', href: wa, target: '_blank', rel: 'noopener', 'aria-label': `WhatsApp a ${nombreCompleto(h)}` },
              icono('mensaje'),
            ),
        ),
    );
  };
  return el(
    'div',
    { clase: 'tabla lista-tabla' },
    el(
      'table',
      {},
      el(
        'thead',
        {},
        el(
          'tr',
          {},
          titulo('nombre', 'Huésped'),
          ciudad && titulo('ciudad', 'Ciudad'),
          titulo('ultima', 'Última visita'),
          titulo('estadias', 'Estadías', 'monto'),
          titulo('noches', 'Noches', 'monto'),
          (plata || F.orden === 'cobrado') && titulo('cobrado', 'Cobrado', 'monto'),
          contacto && el('th', { scope: 'col', clase: 'monto' }, el('span', {}, 'Contacto')),
        ),
      ),
      el('tbody', {}, l.map(fila)),
    ),
  );
}
function puestos(l) {
  const k = F.ranking,
    max = Number(l[0]?.[k]) || 1;
  return el(
    'ol',
    { clase: 'ranking' },
    l.map((h, i) =>
      el(
        'li',
        {},
        el(
          'a',
          { href: `#/huesped/${h.id}` },
          el('b', { clase: 'puesto' }, String(i + 1)),
          avatar(h),
          el(
            'span',
            { clase: 'th-datos' },
            el('strong', {}, nombreCompleto(h)),
            el('span', { clase: 'riel' }, el('i', { style: `--parte:${(Number(h[k]) / max) * 100}%` })),
          ),
          el('span', { clase: 'puesto-valor' }, RANKING[k][1](h)),
        ),
      ),
    ),
  );
}

export async function vistaHuespedes(raiz) {
  const actual = temporada(hoy()),
    temporadas = Array.from({ length: +actual.slice(0, 4) - 2012 }, (_, i) => otraTemporada(actual, -i));
  const [hab, ciudades, conEtiqueta] = await Promise.all([
    leer('habitaciones?select=nombre&order=orden'),
    leer('huespedes?select=ciudad&ciudad=not.is.null&archivado_en=is.null&order=ciudad&limit=1000'),
    leer(`huespedes?select=etiquetas&etiquetas=neq.${encodeURIComponent('{}')}&archivado_en=is.null&limit=1000`),
  ]);
  const resultado = el('div', { clase: 'resultado' }),
    cuenta = el('p', { clase: 'cuenta', role: 'status' }),
    notas = el('section', { hidden: true }),
    paginas = el('nav', { clase: 'paginas', 'aria-label': 'Páginas' });
  let turno = 0,
    espera;
  const cambiar = (d) => {
    Object.assign(F, { pagina: 0 }, d);
    pintarFiltros();
    cargar();
  };
  async function cargar() {
    const mio = ++turno;
    try {
      const { filas, total } = await leerConTotal(consulta());
      if (mio !== turno) return;
      cuenta.textContent = F.ranking
        ? `Los ${filas.length} primeros${F.temporada ? ` entre quienes vinieron en ${F.temporada}` : ''}`
        : total
          ? `${total} ${total === 1 ? 'huésped' : 'huéspedes'}`
          : 'No hay huéspedes con esos filtros.';
      resultado.replaceChildren(
        ...(filas.length
          ? [
              F.ranking
                ? puestos(filas)
                : F.vista === 'tabla'
                  ? enTabla(filas, (orden, alReves) => cambiar({ orden, alReves }))
                  : el('ul', { clase: 'tarjetas-huespedes' }, filas.map(tarjeta)),
            ]
          : F.temporada === actual && !F.texto
            ? [
                el(
                  'div',
                  { clase: 'vacio' },
                  icono('ocupacion'),
                  el('p', {}, `Todavía no hay estadías cargadas en la temporada ${actual}.`),
                ),
              ]
            : []),
      );
      const n = F.ranking ? 0 : Math.ceil(total / POR_PAGINA),
        ir = (p) => () => {
          F.pagina = p;
          cargar();
          scrollTo({ top: 0, behavior: 'smooth' });
        };
      const cerca = [...new Set([0, F.pagina - 1, F.pagina, F.pagina + 1, n - 1])].filter((p) => p >= 0 && p < n);
      paginas.hidden = n < 2;
      paginas.replaceChildren(
        el(
          'button',
          { clase: 'boton', disabled: F.pagina === 0, onclick: ir(F.pagina - 1), 'aria-label': 'Página anterior' },
          '←',
        ),
        ...cerca
          .flatMap((p, i) => [
            i > 0 && p - cerca[i - 1] > 1 && el('span', {}, '…'),
            el(
              'button',
              { clase: 'boton', 'aria-current': p === F.pagina && 'page', 'aria-label': `Página ${p + 1}`, onclick: ir(p) },
              String(p + 1),
            ),
          ])
          .filter(Boolean),
        el(
          'button',
          { clase: 'boton', disabled: F.pagina >= n - 1, onclick: ir(F.pagina + 1), 'aria-label': 'Página siguiente' },
          '→',
        ),
      );
      const texto = F.texto.trim(),
        est =
          texto.length < 3
            ? []
            : await leer(
                `estadias?select=id,ingreso,egreso,anotacion_planilla,observaciones,huespedes!inner(id,apellido,nombre)&archivado_en=is.null${filtroBusqueda(texto)}&order=ingreso.desc&limit=30`,
              );
      if (mio !== turno) return;
      notas.hidden = !est.length;
      notas.replaceChildren(
        el('h2', {}, 'También en las anotaciones de estadías'),
        el(
          'ul',
          { clase: 'lista' },
          est.map((e) =>
            el(
              'li',
              {},
              el(
                'a',
                { href: `#/huesped/${e.huespedes.id}` },
                el('strong', {}, nombreCompleto(e.huespedes)),
                el('span', { clase: 'suave' }, `${fecha(e.ingreso)} al ${fecha(e.egreso)}`),
                el('span', { clase: 'detalle corto' }, [e.anotacion_planilla, e.observaciones].filter(Boolean).join('\n')),
              ),
            ),
          ),
        ),
      );
    } catch (e) {
      if (mio === turno) cuenta.textContent = e.message;
    }
  }
  const elegir = (k, texto, opciones) =>
    el(
      'label',
      { clase: 'filtro' },
      texto,
      el(
        'select',
        { 'aria-label': texto, onchange: (e) => cambiar({ [k]: e.target.value, ...(k === 'orden' && { alReves: false }) }) },
        opciones.map(([v, t]) => el('option', { value: v, selected: String(F[k]) === String(v) }, t)),
      ),
    );
  const barraFiltros = el('div', { clase: 'panel-filtros' });
  function pintarFiltros() {
    const rapidas = [
      ['', 'Todas'],
      [actual, 'Esta temporada'],
      [otraTemporada(actual, -1), 'La anterior'],
      [otraTemporada(actual, -2), otraTemporada(actual, -2)],
    ];
    const activos = ['estadias', 'habitacion', 'ciudad', 'etiqueta', 'celular'].filter((k) => F[k]).length + (F.chicos ? 1 : 0);
    // Al rehacer los filtros se conserva lo que estaba abierto y dónde estaba parado quien usa el teclado.
    const abierto = barraFiltros.querySelector('details')?.open,
      controles = () => [...barraFiltros.querySelectorAll('button,select,summary')],
      nombre = (x) => x.getAttribute('aria-label') || x.id || x.textContent,
      foco = controles().find((x) => x === document.activeElement);
    barraFiltros.replaceChildren(
      ...[
        el(
          'div',
          { clase: 'filtros', role: 'group', 'aria-label': 'Temporada' },
          rapidas.map(([v, t]) =>
            el(
              'button',
              { clase: 'ficha-filtro', 'aria-pressed': String(F.temporada === v), onclick: () => cambiar({ temporada: v }) },
              t,
            ),
          ),
          el(
            'select',
            { 'aria-label': 'Otra temporada', onchange: (e) => cambiar({ temporada: e.target.value }) },
            el('option', { value: '' }, 'Otra temporada'),
            temporadas.map((t) => el('option', { value: t, selected: F.temporada === t }, t)),
          ),
        ),
        el(
          'details',
          { open: abierto ?? activos > 0 },
          el('summary', {}, activos ? `Más filtros (${activos})` : 'Más filtros'),
          el(
            'div',
            { clase: 'rejilla-filtros' },
            elegir('estadias', 'Cuántas veces vino', [
              ['', 'Cualquiera'],
              [2, '2 o más'],
              [3, '3 o más'],
              [5, '5 o más'],
            ]),
            elegir('habitacion', 'Habitación', [['', 'Cualquiera'], ...hab.map((h) => [h.nombre, `N.º ${h.nombre}`])]),
            elegir('ciudad', 'Ciudad', [
              ['', 'Cualquiera'],
              ['-', 'Sin cargar'],
              ...[...new Set(ciudades.map((c) => c.ciudad))].map((c) => [c, c]),
            ]),
            elegir('etiqueta', 'Etiqueta', [
              ['', 'Cualquiera'],
              ...[...new Set(conEtiqueta.flatMap((h) => h.etiquetas))].sort().map((t) => [t, t]),
            ]),
            elegir('celular', 'Celular', [
              ['', 'Todos'],
              ['si', 'Con celular'],
              ['no', 'Sin celular'],
            ]),
            elegir('chicos', 'Con chicos', [
              ['', 'Todos'],
              ['true', 'Viajan con chicos'],
            ]),
          ),
          activos > 0 &&
            el(
              'button',
              {
                clase: 'enlace',
                onclick: () => cambiar({ estadias: '', habitacion: '', ciudad: '', etiqueta: '', celular: '', chicos: false }),
              },
              'Quitar estos filtros',
            ),
        ),
        el(
          'div',
          { clase: 'barra-orden' },
          el(
            'div',
            { clase: 'segmentos', role: 'group', 'aria-label': 'Vista' },
            [
              ['tarjetas', 'Tarjetas'],
              ['tabla', 'Tabla'],
              ['ranking', 'Ranking'],
            ].map(([v, t]) =>
              el(
                'button',
                {
                  'aria-pressed': String(v === 'ranking' ? Boolean(F.ranking) : !F.ranking && F.vista === v),
                  onclick: () => cambiar(v === 'ranking' ? { ranking: F.ranking || 'estadias' } : { ranking: '', vista: v }),
                },
                t,
              ),
            ),
          ),
          F.ranking
            ? elegir(
                'ranking',
                'Ordenar',
                Object.entries(RANKING).map(([k, [t]]) => [k, t]),
              )
            : F.vista === 'tarjetas' &&
                elegir(
                  'orden',
                  'Ordenar',
                  Object.entries(ORDENES).map(([k, [t]]) => [k, t]),
                ),
        ),
        F.ranking === 'cobrado' &&
          el('p', { clase: 'suave' }, 'Suma pesos de distintos años. Para comparar mejor, usá «sin inflación».'),
        F.ranking === 'equivalente' &&
          el(
            'p',
            { clase: 'suave' },
            'Convierte lo cobrado en noches al precio promedio de cada año. Así 2015 y 2026 se pueden comparar.',
          ),
      ].filter(Boolean),
    );
    if (foco)
      controles()
        .find((x) => nombre(x) === nombre(foco))
        ?.focus();
  }
  const buscador = el('input', {
    type: 'search',
    clase: 'buscador',
    placeholder: 'Nombre, documento, celular o ciudad',
    'aria-label': 'Buscar huésped',
    value: F.texto,
  });
  buscador.addEventListener('input', () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      F.texto = buscador.value;
      F.pagina = 0;
      cargar();
    }, 250);
  });
  pintarFiltros();
  poner(
    raiz,
    el(
      'div',
      { clase: 'encabezado' },
      el('h1', {}, 'Huéspedes'),
      el(
        'div',
        { clase: 'acciones' },
        el('a', { clase: 'boton', href: '#/origenes' }, icono('ruta'), 'De dónde vienen'),
        el('a', { clase: 'boton', href: '#/repetidas' }, 'Fichas repetidas'),
        el(
          'button',
          {
            clase: 'boton principal',
            onclick: async () => {
              const h = await editarHuesped();
              if (h) location.hash = `#/huesped/${h.id}`;
            },
          },
          icono('mas'),
          'Nuevo huésped',
        ),
      ),
    ),
    buscador,
    barraFiltros,
    cuenta,
    resultado,
    paginas,
    notas,
  );
  await cargar();
}
