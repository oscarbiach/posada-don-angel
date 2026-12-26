import { ejecutar, leer } from '../nucleo/api.js?v=a2f2d372';
import { fecha, hoy } from '../nucleo/formato.js?v=a2f2d372';
import { el, poner, turno } from '../nucleo/interfaz.js?v=a2f2d372';
import { columnas } from '../nucleo/graficos.js?v=a2f2d372';
import { indicadores, pesos, porciento, porConcepto, porMes, resumenCanales } from './calculos.js?v=a2f2d372';
import { editarGasto, editarIngreso } from './formularios.js?v=a2f2d372';

let elegido,
  mesAbierto = null;
const celda = (n) => el('td', { clase: 'monto' + (n < 0 ? ' negativo' : '') }, n ? pesos(n) : '');
const tabla = (cabeza, filas, pie) =>
  el(
    'div',
    { clase: 'tabla', tabindex: '0' },
    el(
      'table',
      {},
      el(
        'thead',
        {},
        el(
          'tr',
          {},
          cabeza.map((c, i) => el('th', { scope: 'col', clase: i ? 'monto' : '' }, c)),
        ),
      ),
      el('tbody', {}, filas),
      pie && el('tfoot', {}, pie),
    ),
  );

export async function vistaNumeros(raiz) {
  const vigente = turno(raiz);
  const anios = await ejecutar('resumen_anual', {});
  const actual = new Date().getFullYear();
  if (!anios.some((a) => a.anio === actual))
    anios.unshift({ anio: actual, cobrado: 0, facturado: 0, gastos: 0, noches: 0, noches_internas: 0 });
  elegido ??= actual;
  const r = anios.find((a) => a.anio === elegido) || anios[0];
  elegido = r.anio;
  const k = indicadores(r, hoy());
  const filtro = `anio=eq.${elegido}&archivado_en=is.null&limit=1000`;
  const [ingresos, gastos, canales] = await Promise.all([
    leer(`ingresos?select=*&${filtro}&order=mes,fecha,id`),
    leer(`gastos?select=*&${filtro}&order=mes,concepto,id`),
    ejecutar('por_canal', { anio: elegido }),
  ]);
  const q = resumenCanales(canales),
    corto = (x) => x.toLocaleString('es-AR', { maximumFractionDigits: 1 });
  const recargar = () => vistaNumeros(raiz);
  const y = (f) => async () => {
    if (await f()) recargar();
  };
  const meses = porMes(ingresos, gastos),
    conceptos = porConcepto(gastos);
  const nombres = conceptos.map((c) => c.concepto);
  const ultimo = meses.filter((m) => m.mes && m.cobrado).at(-1);
  const dato = (t, v, d) => el('div', {}, el('dt', {}, t), el('dd', {}, v), d && el('small', { clase: 'suave' }, d));
  const abrirMes = (m) => () => {
    mesAbierto = mesAbierto === m ? null : m;
    pintar();
  };
  const detalle = el('section', { 'aria-live': 'polite' });
  const cuerpo = el('tbody');
  const lista = (titulo, filas, vacio) =>
    el('div', {}, el('h3', {}, titulo), filas.length ? el('ul', { clase: 'lista' }, filas) : el('p', { clase: 'suave' }, vacio));
  function pintar() {
    cuerpo.replaceChildren(
      ...meses.map((m) =>
        el(
          'tr',
          { clase: mesAbierto === m.mes ? 'elegida' : '' },
          el(
            'th',
            { scope: 'row' },
            el('button', { clase: 'enlace', 'aria-expanded': String(mesAbierto === m.mes), onclick: abrirMes(m.mes) }, m.nombre),
          ),
          celda(m.cobrado),
          celda(m.gasto),
          celda(m.resultado),
        ),
      ),
    );
    if (mesAbierto === null) {
      detalle.replaceChildren(el('p', { clase: 'suave' }, 'Tocá un mes para ver y corregir sus movimientos.'));
      return;
    }
    const I = ingresos.filter((x) => x.mes === mesAbierto),
      G = gastos.filter((x) => (x.mes || 0) === mesAbierto);
    detalle.replaceChildren(
      el('h2', {}, `${meses.find((m) => m.mes === mesAbierto)?.nombre ?? ''} ${elegido}`),
      el(
        'div',
        { clase: 'columnas' },
        lista(
          `Ingresos (${I.length})`,
          I.map((x) =>
            el(
              'li',
              {},
              el(
                'button',
                { clase: 'fila', onclick: y(() => editarIngreso(x)) },
                el('strong', {}, x.concepto || x.comprobante || 'Sin detalle'),
                el('span', {}, pesos(x.cobrado)),
                el(
                  'span',
                  { clase: 'detalle suave' },
                  [x.fecha && fecha(x.fecha), x.comprobante, Number(x.facturado) > 0 && `facturado ${pesos(x.facturado)}`, x.nota]
                    .filter(Boolean)
                    .join(' · '),
                ),
              ),
            ),
          ),
          'Sin ingresos.',
        ),
        lista(
          `Gastos (${G.length})`,
          G.map((x) =>
            el(
              'li',
              {},
              el(
                'button',
                { clase: 'fila', onclick: y(() => editarGasto(x, nombres)) },
                el('strong', {}, x.concepto),
                el('span', {}, pesos(x.importe)),
                (x.kwh || x.nota) &&
                  el('span', { clase: 'detalle suave' }, [x.kwh && `${Number(x.kwh)} kWh`, x.nota].filter(Boolean).join(' · ')),
              ),
            ),
          ),
          'Sin gastos.',
        ),
      ),
    );
  }
  pintar();
  const maximo = conceptos[0]?.importe || 1;
  if (!vigente()) return;
  poner(
    raiz,
    el(
      'div',
      { clase: 'encabezado' },
      el('h1', {}, 'Números'),
      el(
        'div',
        { clase: 'acciones' },
        el(
          'select',
          {
            'aria-label': 'Año',
            onchange: (e) => {
              elegido = +e.target.value;
              mesAbierto = null;
              recargar();
            },
          },
          anios.map((a) => el('option', { value: a.anio, selected: a.anio === elegido }, a.anio)),
        ),
        el('button', { clase: 'boton', onclick: y(() => editarGasto(null, nombres)) }, 'Cargar gasto'),
        el('button', { clase: 'boton principal', onclick: y(() => editarIngreso(null)) }, 'Cargar ingreso'),
      ),
    ),
    el(
      'dl',
      { clase: 'cifras' },
      dato('Cobrado', pesos(r.cobrado), ultimo && `último ingreso cargado: ${ultimo.nombre.toLowerCase()}`),
      dato('Gastos', pesos(r.gastos)),
      dato('Resultado', pesos(k.resultado)),
      dato('Facturado', pesos(r.facturado), r.cobrado > 0 && `${porciento(r.facturado, r.cobrado)} de lo cobrado`),
      dato('Noches de huéspedes', r.noches.toLocaleString('es-AR'), `${k.ocupacion || '0 %'} de ocupación en el año`),
      dato('Cobrado por noche', k.cobradoPorNoche ? pesos(k.cobradoPorNoche) : 'Sin datos'),
      dato('Gasto por noche', k.gastoPorNoche ? pesos(k.gastoPorNoche) : 'Sin datos'),
      dato(
        'Por habitación y por día',
        k.porHabitacionYDia ? pesos(k.porHabitacionYDia) : 'Sin datos',
        'contando los días vacíos',
      ),
      dato('Estadía promedio', q.promedio ? `${corto(q.promedio)} noches` : 'Sin datos'),
      dato(
        'Reservan con',
        q.anticipacion == null ? 'Sin datos' : `${Math.round(q.anticipacion)} días antes`,
        q.con
          ? `en ${q.con} ${q.con === 1 ? 'reserva cargada' : 'reservas cargadas'} a mano`
          : 'cuenta las reservas cargadas a mano',
      ),
    ),
    el(
      'section',
      { clase: 'panel-blanco' },
      el('h2', {}, `Cobrado y gastado en ${elegido}`),
      columnas({
        titulo: 'Cobrado y gastos por mes',
        etiquetas: meses.filter((m) => m.mes).map((m) => m.nombre.slice(0, 3).toLowerCase()),
        formato: pesos,
        series: [
          { nombre: 'Cobrado', clase: 'c-pino', valores: meses.filter((m) => m.mes).map((m) => m.cobrado) },
          { nombre: 'Gastos', clase: 'c-sol', valores: meses.filter((m) => m.mes).map((m) => m.gasto) },
        ],
      }),
    ),
    el(
      'section',
      {},
      el('h2', {}, 'Mes a mes'),
      el(
        'div',
        { clase: 'tabla', tabindex: '0' },
        el(
          'table',
          {},
          el(
            'thead',
            {},
            el(
              'tr',
              {},
              ['Mes', 'Cobrado', 'Gastos', 'Resultado'].map((c, i) => el('th', { scope: 'col', clase: i ? 'monto' : '' }, c)),
            ),
          ),
          cuerpo,
        ),
      ),
    ),
    detalle,
    conceptos.length > 0 &&
      el(
        'section',
        {},
        el('h2', {}, 'En qué se gastó'),
        tabla(
          ['Concepto', 'Importe', 'Parte'],
          conceptos.map((c) =>
            el(
              'tr',
              {},
              el(
                'th',
                { scope: 'row' },
                c.concepto,
                el('span', { clase: 'medida', style: `--parte:${Math.max(0, (c.importe / maximo) * 100)}%` }),
              ),
              celda(c.importe),
              el('td', { clase: 'monto' }, porciento(c.importe, r.gastos)),
            ),
          ),
        ),
      ),
    q.estadias > 0 &&
      el(
        'section',
        {},
        el('h2', {}, `Cómo llegaron en ${elegido}`),
        el(
          'p',
          { clase: 'suave' },
          q.anotadas.length
            ? `Falta anotarlo en ${q.sinAnotar} de ${q.estadias} estadías.`
            : 'Todavía no está anotado en ninguna estadía. Se elige al cargar la reserva o el contacto, y acá se ve qué trae más gente.',
        ),
        q.anotadas.length > 0 &&
          tabla(
            ['Origen', 'Estadías', 'Noches', 'Importe'],
            q.anotadas.map((f) =>
              el(
                'tr',
                {},
                el(
                  'th',
                  { scope: 'row' },
                  f.canal,
                  el('span', { clase: 'medida', style: `--parte:${(f.estadias / q.anotadas[0].estadias) * 100}%` }),
                ),
                el('td', { clase: 'monto' }, String(f.estadias)),
                el('td', { clase: 'monto' }, String(f.noches)),
                celda(Number(f.importe)),
              ),
            ),
          ),
      ),
    el(
      'section',
      {},
      el('h2', {}, 'Todos los años'),
      el(
        'p',
        { clase: 'suave' },
        'En pesos de cada momento, sin ajustar por inflación. Las noches no cuentan el uso de la familia.',
      ),
      tabla(
        ['Año', 'Cobrado', 'Gastos', 'Resultado', 'Noches', 'Cobrado por noche'],
        anios.map((a) => {
          const q = indicadores(a);
          return el(
            'tr',
            {},
            el('th', { scope: 'row' }, String(a.anio)),
            celda(a.cobrado),
            celda(a.gastos),
            celda(q.resultado),
            el('td', { clase: 'monto' }, a.noches.toLocaleString('es-AR')),
            celda(q.cobradoPorNoche || 0),
          );
        }),
      ),
    ),
    el(
      'p',
      { clase: 'acciones' },
      el('a', { clase: 'boton', href: '#/cobros' }, 'Vincular cobros con estadías'),
      el('a', { clase: 'boton', href: '#/planilla' }, 'Ver las hojas originales de la planilla'),
    ),
  );
}

const ANIOS = Array.from({ length: new Date().getFullYear() - 2012 }, (_, i) => new Date().getFullYear() - 1999 - i);
const HOJAS = [
  ['Res', 'Resumen de gastos'],
  ['Pan', 'Panadería'],
  ['Des', 'Desayunos'],
  ['Limp', 'Limpieza'],
  ['Dul', 'Dulces'],
  ['Inf', 'Infusiones'],
  ['Cont', 'Control de insumos'],
  ['Costos dulces', 'Costo de los dulces'],
  ['R-M-GV', 'Reposición, mantenimiento y gastos varios'],
  ['Ob.', 'Obras'],
  ['Viajes', 'Viajes'],
  ...ANIOS.map((a) => [`F${a}`, `Facturación 20${a}`]),
  ...ANIOS.map((a) => [`R${a}`, `Reservas 20${a}`]),
];
const numeroColumna = (c) => [...c].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0);
let hoja = 'Res';
export async function vistaPlanilla(raiz) {
  const cuerpo = el('tbody'),
    estado = el('p', { clase: 'suave', role: 'status' }),
    mas = el('button', { clase: 'boton', hidden: true, onclick: () => cargar() }, 'Ver más filas');
  let desde = 0,
    vez = 0;
  async function cargar() {
    const mia = ++vez;
    estado.textContent = 'Cargando…';
    const filas = await leer(
      `planilla_original?select=fila,datos&hoja=eq.${encodeURIComponent(hoja)}&order=fila&limit=200&offset=${desde}`,
    );
    if (mia !== vez) return;
    desde += filas.length;
    mas.hidden = filas.length < 200;
    estado.textContent = `${desde} ${desde === 1 ? 'fila' : 'filas'}`;
    cuerpo.append(
      ...filas.map((f) => {
        const cs = Object.entries(f.datos).sort((a, b) => numeroColumna(a[0]) - numeroColumna(b[0])),
          tds = [];
        let n = 0;
        for (const [c, d] of cs) {
          const i = numeroColumna(c);
          while (++n < i) tds.push(el('td'));
          tds.push(
            el(
              'td',
              { title: [d.nota, d.formula && `=${d.formula}`].filter(Boolean).join('\n') || null },
              d.texto,
              d.nota && el('span', { clase: 'suave' }, ' ✎'),
            ),
          );
        }
        return el('tr', {}, el('th', { scope: 'row' }, String(f.fila)), tds);
      }),
    );
  }
  poner(
    raiz,
    el('a', { href: '#/numeros', clase: 'volver' }, '← Números'),
    el(
      'div',
      { clase: 'encabezado' },
      el('h1', {}, 'Planilla original'),
      el(
        'select',
        {
          'aria-label': 'Hoja',
          onchange: (e) => {
            hoja = e.target.value;
            vistaPlanilla(raiz);
          },
        },
        HOJAS.map(([v, t]) => el('option', { value: v, selected: v === hoja }, t)),
      ),
    ),
    el('p', { clase: 'suave' }, 'Copia para consultar, tal como estaba en el Excel. No se puede modificar.'),
    estado,
    el('div', { clase: 'tabla original', tabindex: '0' }, el('table', {}, cuerpo)),
    mas,
  );
  await cargar();
}
