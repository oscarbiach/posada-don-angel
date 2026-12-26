// Cobros del Excel que no se pudieron asociar solos a una estadía: se confirman a mano.
import { ejecutar, leerConTotal, modificar } from '../nucleo/api.js?v=a2f2d372';
import { fecha } from '../nucleo/formato.js?v=a2f2d372';
import { avisar, el, poner } from '../nucleo/interfaz.js?v=a2f2d372';
import { MESES, pesos } from './calculos.js?v=a2f2d372';

const POR_PAGINA = 15;
let pagina = 0,
  cuales = 'faltan';
export async function vistaVincular(raiz) {
  const filtro = cuales === 'faltan' ? 'estadia_id=is.null' : 'vinculo=eq.automatico';
  const { filas, total } = await leerConTotal(
    `ingresos?select=*,estadias(id,ingreso,egreso,habitaciones(nombre),huespedes(id,apellido,nombre))&archivado_en=is.null&cobrado=gt.0&concepto=not.is.null&${filtro}&order=anio.desc,mes.desc,id.desc&limit=${POR_PAGINA}&offset=${pagina * POR_PAGINA}`,
  );
  const recargar = () => vistaVincular(raiz);
  const guardar = async (i, datos, texto) => {
    try {
      await modificar('ingresos', i, datos);
      avisar(texto);
      recargar();
    } catch (e) {
      avisar(e.message, true);
    }
  };
  const fila = (i) => {
    const caja = el('div', { clase: 'candidatos' }),
      cuando = i.fecha ? fecha(i.fecha) : `${MESES[i.mes - 1]} ${i.anio}`;
    const e = i.estadias;
    const buscar = async (ev) => {
      const b = ev.currentTarget;
      b.disabled = true;
      try {
        const c = await ejecutar('candidatos_cobro', { ingreso: i.id });
        caja.replaceChildren(
          ...(c.length
            ? c.map((x) =>
                el(
                  'button',
                  {
                    clase: 'boton chico',
                    onclick: () => guardar(i, { estadia_id: x.estadia_id, vinculo: 'confirmado' }, 'Cobro vinculado'),
                  },
                  `${x.huesped} · ${fecha(x.desde)} al ${fecha(x.hasta)}${x.habitacion ? ` · N.º ${x.habitacion}` : ''}${x.importe ? ` · ${pesos(x.importe)}` : ''}`,
                ),
              )
            : [
                el(
                  'p',
                  { clase: 'suave' },
                  'No hay estadías parecidas por nombre y fecha. Podés registrarlo desde la ficha del huésped.',
                ),
              ]),
        );
      } catch (x) {
        avisar(x.message, true);
        b.disabled = false;
      }
    };
    return el(
      'li',
      { clase: 'cobro' },
      el(
        'div',
        {},
        el('strong', {}, i.concepto),
        el('span', { clase: 'suave' }, `${pesos(i.cobrado)} · ${cuando}${i.comprobante ? ` · ${i.comprobante}` : ''}`),
        e &&
          el(
            'span',
            {},
            'Está en ',
            el('a', { href: `#/huesped/${e.huespedes.id}` }, e.huespedes.apellido),
            ` · ${fecha(e.ingreso)} al ${fecha(e.egreso)}`,
          ),
      ),
      e
        ? el(
            'div',
            { clase: 'acciones' },
            el(
              'button',
              { clase: 'boton chico', onclick: () => guardar(i, { vinculo: 'confirmado' }, 'Confirmado') },
              'Está bien',
            ),
            el(
              'button',
              { clase: 'boton chico', onclick: () => guardar(i, { estadia_id: null, vinculo: null }, 'Separado') },
              'No es',
            ),
          )
        : el('button', { clase: 'boton chico', onclick: buscar }, 'Buscar estadía'),
      caja,
    );
  };
  const ir = (n) => () => {
      pagina = n;
      recargar();
    },
    n = Math.ceil(total / POR_PAGINA);
  if (pagina && pagina >= n) {
    pagina = Math.max(0, n - 1);
    return recargar();
  }
  poner(
    raiz,
    el('a', { href: '#/numeros', clase: 'volver' }, '← Números'),
    el(
      'div',
      {},
      el('h1', {}, 'Cobros y estadías'),
      el(
        'p',
        { clase: 'suave' },
        'En el Excel los cobros estaban en otra hoja. Uní automáticamente los que tenían un solo candidato por nombre y fecha; el resto lo confirman ustedes.',
      ),
    ),
    el(
      'div',
      { clase: 'segmentos', role: 'group', 'aria-label': 'Cuáles ver' },
      [
        ['faltan', 'Sin vincular'],
        ['automaticos', 'Vinculados solos'],
      ].map(([k, t]) =>
        el(
          'button',
          {
            'aria-pressed': String(cuales === k),
            onclick: () => {
              cuales = k;
              pagina = 0;
              recargar();
            },
          },
          t,
        ),
      ),
    ),
    el('p', { clase: 'cuenta', role: 'status' }, `${total} ${total === 1 ? 'cobro' : 'cobros'}`),
    filas.length ? el('ul', { clase: 'lista' }, filas.map(fila)) : el('p', { clase: 'suave' }, 'No queda ninguno.'),
    n > 1 &&
      el(
        'nav',
        { clase: 'paginas', 'aria-label': 'Páginas' },
        el('button', { clase: 'boton', disabled: !pagina, onclick: ir(pagina - 1) }, '←'),
        el('span', {}, `${pagina + 1} de ${n}`),
        el('button', { clase: 'boton', disabled: pagina >= n - 1, onclick: ir(pagina + 1) }, '→'),
      ),
  );
}
