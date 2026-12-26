// Despensa: precios, compras y ventas de bebidas, cafetería y todo lo que se vende en la posada.
import { leer, leerTodo, modificar } from '../nucleo/api.js?v=bc03ecee';
import { enlaceWhatsApp, fecha, hoy, normalizar } from '../nucleo/formato.js?v=bc03ecee';
import { icono } from '../nucleo/iconos.js?v=bc03ecee';
import { avisar, el, poner } from '../nucleo/interfaz.js?v=bc03ecee';
import { pesos } from '../numeros/calculos.js?v=bc03ecee';
import { inicioTemporada, otraTemporada, temporada } from '../estadias/estados.js?v=bc03ecee';
import {
  costoUnidad,
  estadoPrecio,
  existencias,
  gananciaReal,
  importeCompra,
  importeVenta,
  masVendidos,
  porRubro,
  resultado,
  sugerido,
  textoPedido,
} from './calculos.js?v=bc03ecee';
import { actualizarCostos, editarProducto, editarProveedor } from './formularios.js?v=bc03ecee';
import { alojados, guardarMovimientos } from './movimientos.js?v=bc03ecee';
import { planillaCantidades } from './planilla.js?v=bc03ecee';

const SOLAPAS = [
  ['precios', 'Precios'],
  ['movimientos', 'Compras y ventas'],
  ['proveedores', 'Proveedores'],
  ['cartel', 'Lista para imprimir'],
];
const TIPOS = { compra: ['Compra', 'verde'], venta: ['Venta', 'azul'], consumo: ['Nuestro', 'gris'], conteo: ['Conteo', 'gris'] };
const cantidad = (n) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: 1 });
let solapa = 'precios',
  elegida = null,
  verTodo = false,
  texto = '';

export async function vistaDespensa(raiz) {
  const [productos, proveedores, movimientos] = await Promise.all([
    leer('productos?select=*&archivado_en=is.null&order=orden,id&limit=1000'),
    leer('proveedores?select=*&archivado_en=is.null&order=nombre&limit=200'),
    leerTodo('movimientos_productos'),
  ]);
  const recargar = () => vistaDespensa(raiz),
    y = (f) => async () => {
      try {
        if (await f()) recargar();
      } catch (e) {
        avisar(e.message, true);
      }
    };
  const hay = existencias(movimientos),
    enVenta = productos.filter((p) => p.se_vende),
    deProveedor = new Map(proveedores.map((p) => [p.id, p.nombre]));
  const unidadVenta = (p) =>
      p.precio == null
        ? 'Sin precio'
        : `${pesos(p.precio)}${p.oferta_precio ? ` · ${p.oferta_cantidad} x ${pesos(p.oferta_precio)}` : ''}`,
    pack = (p) =>
      `${Number(p.unidades) > 1 ? `Pack de ${Number(p.unidades)}` : 'Por unidad'}${p.costo_pack == null ? ', sin costo cargado' : ` · ${pesos(p.costo_pack)}`}`;

  const vender = async () =>
    planillaCantidades({
      titulo: 'Anotar una venta',
      productos: enVenta.filter((p) => p.precio != null),
      unidad: unidadVenta,
      importe: importeVenta,
      personas: await alojados(hoy()),
      alGuardar: (l, d) =>
        guardarMovimientos(
          l.map(([p, n]) => ({ ...d, tipo: 'venta', producto_id: p.id, cantidad: n, importe: importeVenta(p, n) })),
        ),
    });
  const comprar = (l = productos, iniciales) =>
    planillaCantidades({
      titulo: 'Cargar una compra',
      texto: 'Las cantidades van en packs, como vienen del proveedor.',
      productos: l,
      iniciales,
      unidad: pack,
      importe: importeCompra,
      alGuardar: (r, d) =>
        guardarMovimientos(
          r.map(([p, n]) => ({
            fecha: d.fecha,
            tipo: 'compra',
            producto_id: p.id,
            cantidad: n * Number(p.unidades),
            importe: importeCompra(p, n),
          })),
        ),
    });
  const contar = () =>
    planillaCantidades({
      titulo: 'Contar lo que hay',
      texto: 'Escribí cuántas unidades quedan. Lo que dejes vacío no cambia; 0 es que no queda ninguna.',
      productos: enVenta,
      ceros: true,
      unidad: (p) => (hay.has(p.id) ? `Según lo cargado: ${cantidad(hay.get(p.id))}` : 'Sin contar todavía'),
      alGuardar: (l, d) =>
        guardarMovimientos(l.map(([p, n]) => ({ fecha: d.fecha, tipo: 'conteo', producto_id: p.id, cantidad: n, importe: 0 }))),
    });
  const paraNosotros = () =>
    planillaCantidades({
      titulo: 'Consumo nuestro',
      texto: 'Lo que toma la casa se descuenta de lo que hay y no cuenta como venta.',
      productos: enVenta,
      unidad: (p) => (costoUnidad(p) == null ? 'Sin costo cargado' : `Cuesta ${pesos(costoUnidad(p))}`),
      alGuardar: (l, d) =>
        guardarMovimientos(l.map(([p, n]) => ({ fecha: d.fecha, tipo: 'consumo', producto_id: p.id, cantidad: n, importe: 0 }))),
    });
  const pedir = (prov) => {
    const l = productos.filter((p) => p.proveedor_id === prov.id);
    return planillaCantidades({
      titulo: `Pedido a ${prov.nombre}`,
      texto: 'Armá el pedido y mandalo. Cuando llegue la mercadería, guardalo como compra.',
      productos: l,
      unidad: (p) => `${pack(p)}${hay.has(p.id) ? ` · quedan ${cantidad(hay.get(p.id))}` : ''}`,
      importe: importeCompra,
      guardar: 'Ya llegó: guardar compra',
      extra: (elegidos) => [
        el(
          'button',
          {
            clase: 'boton verde',
            type: 'button',
            onclick: async () => {
              const r = elegidos();
              if (!r.length) return avisar('Elegí al menos un producto.', true);
              const t = textoPedido(r),
                wa = enlaceWhatsApp(prov.celular_pais, prov.celular || '');
              if (wa) open(`${wa}?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
              else {
                await navigator.clipboard.writeText(t);
                avisar('Pedido copiado. Este proveedor no tiene celular cargado.');
              }
            },
          },
          icono('mensaje'),
          'Mandar pedido',
        ),
      ],
      alGuardar: (r, d) =>
        guardarMovimientos(
          r.map(([p, n]) => ({
            fecha: d.fecha,
            tipo: 'compra',
            producto_id: p.id,
            cantidad: n * Number(p.unidades),
            importe: importeCompra(p, n),
          })),
        ),
    });
  };
  const opciones = {
    proveedores,
    rubros: [...new Set(productos.map((p) => p.rubro))],
    orden: Math.max(0, ...productos.map((p) => p.orden)) + 10,
  };

  // ---- Precios ----
  function precios() {
    const cortos = enVenta.filter((p) => ['baja', 'pierde'].includes(estadoPrecio(p))),
      caja = el('div', { clase: 'rubros' });
    const pintar = () => {
      const n = normalizar(texto),
        l = (verTodo ? productos : enVenta).filter(
          (p) =>
            !n || normalizar(`${p.nombre} ${p.detalle || ''} ${p.rubro} ${deProveedor.get(p.proveedor_id) || ''}`).includes(n),
        );
      poner(
        caja,
        l.length
          ? porRubro(l).map(([rubro, ps]) =>
              el(
                'section',
                { clase: 'panel-blanco' },
                el('h2', {}, rubro),
                el(
                  'ul',
                  { clase: 'productos' },
                  ps.map((p) => {
                    const e = estadoPrecio(p),
                      g = gananciaReal(p),
                      c = costoUnidad(p);
                    return el(
                      'li',
                      { clase: p.se_vende ? '' : 'no-se-vende' },
                      el(
                        'button',
                        { onclick: y(() => editarProducto(p, opciones)) },
                        el(
                          'span',
                          { clase: 'producto-nombre' },
                          el('strong', {}, p.nombre),
                          el(
                            'span',
                            { clase: 'suave' },
                            [p.detalle, deProveedor.get(p.proveedor_id)].filter(Boolean).join(' · '),
                          ),
                        ),
                        el(
                          'span',
                          { clase: 'producto-costo suave' },
                          c == null ? 'Sin costo' : `Cuesta ${pesos(c)}`,
                          g != null && el('span', { clase: e }, ` · deja ${Math.round(g)}\u00a0%`),
                        ),
                        el(
                          'span',
                          { clase: 'producto-precio' },
                          el('strong', {}, p.precio == null ? 'Sin precio' : pesos(p.precio)),
                          e === 'baja' || e === 'pierde'
                            ? el('span', { clase: 'insignia rojo' }, `Sugerido ${pesos(sugerido(p))}`)
                            : p.oferta_precio &&
                                el('span', { clase: 'insignia' }, `${p.oferta_cantidad} x ${pesos(p.oferta_precio)}`),
                        ),
                        el(
                          'span',
                          { clase: 'producto-extra suave' },
                          hay.has(p.id) && `Quedan ${cantidad(hay.get(p.id))}`,
                          p.en_web &&
                            p.se_vende &&
                            el('span', { title: 'Se muestra en la página web' }, icono('web'), 'En la web'),
                          !p.se_vende && 'No se vende',
                        ),
                      ),
                    );
                  }),
                ),
              ),
            )
          : el('p', { clase: 'suave' }, 'No hay productos con ese nombre.'),
      );
    };
    pintar();
    return [
      cortos.length > 0 &&
        el(
          'section',
          { clase: 'nota' },
          el('h2', {}, cortos.length === 1 ? 'Un precio quedó corto' : `${cortos.length} precios quedaron cortos`),
          el('p', {}, `El costo subió y ya no dejan la ganancia buscada: ${cortos.map((p) => p.nombre).join(', ')}.`),
        ),
      el(
        'div',
        { clase: 'barra-despensa' },
        el('input', {
          type: 'search',
          value: texto,
          placeholder: 'Buscar producto o proveedor',
          'aria-label': 'Buscar en la despensa',
          oninput: (e) => {
            texto = e.target.value;
            pintar();
          },
        }),
        el(
          'button',
          {
            clase: 'ficha-filtro',
            'aria-pressed': String(verTodo),
            onclick: (e) => {
              verTodo = !verTodo;
              e.currentTarget.setAttribute('aria-pressed', String(verTodo));
              pintar();
            },
          },
          `También lo que no se vende (${productos.length - enVenta.length})`,
        ),
        el('button', { clase: 'boton', onclick: y(() => editarProducto(null, opciones)) }, icono('mas'), 'Nuevo producto'),
      ),
      caja,
    ];
  }

  // ---- Compras y ventas ----
  function compraVenta() {
    const actual = temporada(hoy()),
      todas = [...new Set([actual, ...movimientos.map((m) => temporada(m.fecha))])].sort().reverse(),
      t = (elegida ??= actual),
      desde = inicioTemporada(t),
      hasta = inicioTemporada(otraTemporada(t, 1));
    const r = resultado(movimientos, productos, desde, hasta),
      ranking = masVendidos(movimientos, productos, desde, hasta),
      ultimos = movimientos
        .filter((m) => !m.archivado_en && m.fecha >= desde && m.fecha < hasta)
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id)
        .slice(0, 60),
      nombre = new Map(productos.map((p) => [p.id, p]));
    const dato = (k, v, d) => el('div', {}, el('dt', {}, k), el('dd', {}, v), d && el('small', { clase: 'suave' }, d));
    return [
      el(
        'div',
        { clase: 'barra-despensa' },
        el(
          'select',
          {
            'aria-label': 'Temporada',
            onchange: (e) => {
              elegida = e.target.value;
              pintarSolapa();
            },
          },
          todas.map((x) => el('option', { value: x, selected: x === t }, `Temporada ${x}`)),
        ),
        el('button', { clase: 'boton', onclick: y(contar) }, 'Contar lo que hay'),
        el('button', { clase: 'boton', onclick: y(paraNosotros) }, 'Consumo nuestro'),
      ),
      el(
        'dl',
        { clase: 'cifras' },
        dato('Vendido', pesos(r.ventas)),
        dato('Comprado', pesos(r.compras), r.habia > 0 && `más ${pesos(r.habia)} que ya había`),
        dato('Lo que queda', pesos(r.sobra), 'a precio de costo'),
        dato('Ganancia', pesos(r.ganancia), 'vendido menos lo gastado en lo que se fue'),
      ),
      el(
        'section',
        { clase: 'panel-blanco' },
        el('h2', {}, 'Lo más vendido'),
        ranking.length
          ? el(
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
                    ['Producto', 'Unidades', 'Vendido', 'Dejó'].map((c, i) =>
                      el('th', { scope: 'col', clase: i ? 'monto' : '' }, c),
                    ),
                  ),
                ),
                el(
                  'tbody',
                  {},
                  ranking.map((x) =>
                    el(
                      'tr',
                      {},
                      el(
                        'th',
                        { scope: 'row' },
                        x.producto.nombre,
                        el('span', { clase: 'medida', style: `--parte:${(x.unidades / ranking[0].unidades) * 100}%` }),
                      ),
                      el('td', { clase: 'monto' }, cantidad(x.unidades)),
                      el('td', { clase: 'monto' }, pesos(x.ventas)),
                      el(
                        'td',
                        { clase: 'monto' + (x.dejo < 0 ? ' negativo' : '') },
                        x.dejo == null ? 'Sin costo' : pesos(x.dejo),
                      ),
                    ),
                  ),
                ),
              ),
            )
          : el(
              'p',
              { clase: 'suave' },
              'Cuando anotes ventas, acá se ve qué sale más y qué deja más. Sirve para decidir qué comprar el año que viene.',
            ),
      ),
      el(
        'section',
        { clase: 'panel-blanco' },
        el('h2', {}, 'Últimos movimientos'),
        ultimos.length
          ? el(
              'ul',
              { clase: 'lista' },
              ultimos.map((m) =>
                el(
                  'li',
                  { clase: 'con-accion' },
                  el(
                    'div',
                    { clase: 'fila movimiento' },
                    el('span', { clase: 'insignia ' + TIPOS[m.tipo][1] }, TIPOS[m.tipo][0]),
                    el('strong', {}, `${cantidad(m.cantidad)} ${nombre.get(m.producto_id)?.nombre ?? 'Producto archivado'}`),
                    el(
                      'span',
                      { clase: 'suave' },
                      [fecha(m.fecha), Number(m.importe) > 0 && pesos(m.importe)].filter(Boolean).join(' · '),
                    ),
                  ),
                  el(
                    'button',
                    {
                      clase: 'enlace',
                      onclick: y(
                        async () =>
                          confirm('¿Quitar este movimiento? Queda guardado, pero deja de contar.') &&
                          modificar('movimientos_productos', m, { archivado_en: new Date().toISOString() }),
                      ),
                    },
                    'Quitar',
                  ),
                ),
              ),
            )
          : el('p', { clase: 'suave' }, 'Todavía no hay nada cargado en esta temporada.'),
      ),
      el(
        'p',
        { clase: 'suave' },
        'Estas cuentas son aparte de Números: si ya cargás los gastos de bebidas ahí, no se suman dos veces.',
      ),
    ];
  }

  // ---- Proveedores ----
  const vistaProveedores = () => [
    el(
      'div',
      { clase: 'barra-despensa' },
      el('button', { clase: 'boton', onclick: y(() => editarProveedor(null)) }, icono('mas'), 'Nuevo proveedor'),
    ),
    el(
      'ul',
      { clase: 'proveedores' },
      proveedores.map((p) => {
        const suyos = productos.filter((x) => x.proveedor_id === p.id),
          ultima = suyos
            .map((x) => x.costo_fecha)
            .filter(Boolean)
            .sort()
            .at(-1),
          wa = enlaceWhatsApp(p.celular_pais, p.celular || '');
        return el(
          'li',
          { clase: 'panel-blanco' },
          el(
            'div',
            { clase: 'encabezado' },
            el('h2', {}, p.nombre),
            el('button', { clase: 'enlace', onclick: y(() => editarProveedor(p)) }, 'Editar'),
          ),
          el(
            'p',
            {},
            [
              p.contacto,
              `${suyos.length} ${suyos.length === 1 ? 'producto' : 'productos'}`,
              ultima && `costos del ${fecha(ultima)}`,
            ]
              .filter(Boolean)
              .join(' · '),
          ),
          p.observaciones && el('p', { clase: 'suave' }, p.observaciones),
          el(
            'p',
            { clase: 'acciones' },
            suyos.length > 0 && el('button', { clase: 'boton principal', onclick: y(() => pedir(p)) }, 'Armar pedido'),
            suyos.length > 0 &&
              el('button', { clase: 'boton', onclick: y(() => actualizarCostos(p, suyos)) }, 'Llegó lista nueva'),
            wa && el('a', { clase: 'boton verde', href: wa, target: '_blank', rel: 'noopener' }, icono('mensaje'), 'WhatsApp'),
          ),
        );
      }),
    ),
  ];

  // ---- Cartel ----
  const cartel = () => {
    const ultima = enVenta
      .map((p) => p.precio_fecha)
      .filter(Boolean)
      .sort()
      .at(-1);
    return [
      el(
        'div',
        { clase: 'barra-despensa' },
        el('p', { clase: 'suave' }, 'La lista para el desayunador y las habitaciones, siempre con los precios de hoy.'),
        el('button', { clase: 'boton principal', onclick: () => print() }, 'Imprimir'),
      ),
      el(
        'article',
        { clase: 'cartel' },
        el(
          'header',
          {},
          el('img', { src: '../compartido/logo-color.svg', alt: 'Posada Don Angel' }),
          el('h2', {}, 'Lista de precios'),
        ),
        el(
          'div',
          { clase: 'cartel-rubros' },
          porRubro(enVenta.filter((p) => p.precio != null)).map(([r, l]) =>
            el(
              'section',
              {},
              el('h3', {}, r),
              el(
                'ul',
                {},
                l.map((p) =>
                  el(
                    'li',
                    {},
                    el('span', {}, p.nombre, p.detalle && el('small', {}, ` ${p.detalle}`)),
                    el(
                      'b',
                      {},
                      pesos(p.precio),
                      p.oferta_precio && el('small', {}, ` ${p.oferta_cantidad} x ${pesos(p.oferta_precio)}`),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        el(
          'footer',
          {},
          `${ultima ? `Precios del ${fecha(ultima)}. ` : ''}Pueden cambiar sin aviso: dependen de nuestros proveedores.`,
        ),
      ),
    ];
  };

  const cuerpo = el('div', { clase: 'despensa-cuerpo' }),
    botones = el('div', { clase: 'segmentos', role: 'group', 'aria-label': 'Qué ver' });
  function pintarSolapa() {
    botones.replaceChildren(
      ...SOLAPAS.map(([k, t]) =>
        el(
          'button',
          {
            'aria-pressed': String(solapa === k),
            onclick: () => {
              solapa = k;
              pintarSolapa();
            },
          },
          t,
        ),
      ),
    );
    poner(cuerpo, { precios, movimientos: compraVenta, proveedores: vistaProveedores, cartel }[solapa]());
  }
  poner(
    raiz,
    el(
      'div',
      { clase: 'encabezado' },
      el('h1', {}, 'Despensa'),
      el(
        'div',
        { clase: 'acciones' },
        el('button', { clase: 'boton', onclick: y(() => comprar()) }, 'Cargar compra'),
        el('button', { clase: 'boton principal', onclick: y(vender) }, icono('mas'), 'Anotar venta'),
      ),
    ),
    botones,
    cuerpo,
  );
  pintarSolapa();
}
