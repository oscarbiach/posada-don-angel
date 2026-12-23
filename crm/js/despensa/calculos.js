// Cuentas de la despensa, con el mismo método de la planilla de bebidas: costo del pack, por unidad, ganancia y redondeo.
// Funciones puras: se prueban en pruebas/despensa.prueba.js
const num = (v) => (v == null || v === '' ? null : Number(v));

export const costoUnidad = (p) =>
  num(p.costo_pack) == null ? null : (num(p.costo_pack) / num(p.unidades || 1)) * (1 + num(p.recargo || 0) / 100);

// Hacia arriba, de a 100: 4.486 se vende a 4.500.
export const redondear = (n) => Math.ceil(Math.round(n) / 100) * 100;
export const sugerido = (p) => {
  const c = costoUnidad(p);
  return c == null ? null : redondear(c * (1 + num(p.ganancia || 0) / 100));
};
export const gananciaReal = (p) => {
  const c = costoUnidad(p);
  return !c || num(p.precio) == null ? null : (num(p.precio) / c - 1) * 100;
};
// 'pierde': se vende por debajo del costo. 'baja': quedó por debajo de lo sugerido porque el costo subió.
export function estadoPrecio(p) {
  const c = costoUnidad(p),
    v = num(p.precio);
  if (v == null) return p.se_vende ? 'sin' : null;
  if (c == null) return null;
  return v < c ? 'pierde' : v < sugerido(p) ? 'baja' : 'bien';
}

// Precio de una cantidad, usando la oferta las veces que entre: 4 hielos con «3 x 2.000» = 2.000 + 800.
export function importeVenta(p, cantidad) {
  const v = num(p.precio) || 0,
    de = num(p.oferta_cantidad),
    o = num(p.oferta_precio);
  if (!de || o == null) return Math.round(v * cantidad * 100) / 100;
  const veces = Math.floor(cantidad / de);
  return Math.round((veces * o + (cantidad - veces * de) * v) * 100) / 100;
}
// En una compra la cantidad va en packs: paga el pack con su recargo y entran las unidades.
export const importeCompra = (p, packs) =>
  Math.round(packs * (num(p.costo_pack) || 0) * (1 + num(p.recargo || 0) / 100) * 100) / 100;

const vivos = (l) => l.filter((m) => !m.archivado_en).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id);
// Cuánto queda de cada producto. Un conteo de la heladera corrige todo lo anterior.
export function existencias(movimientos) {
  const r = new Map();
  for (const m of vivos(movimientos)) {
    const q = r.get(m.producto_id) || 0,
      n = num(m.cantidad);
    r.set(m.producto_id, m.tipo === 'conteo' ? n : m.tipo === 'compra' ? q + n : q - n);
  }
  return r;
}

// Resultado de la temporada como en «Compras y ventas»: vendido menos (compras menos lo que sobró y lo que consumió la casa).
export function resultado(movimientos, productos, desde, hasta) {
  const p = new Map(productos.map((x) => [x.id, x])),
    l = vivos(movimientos).filter((m) => m.fecha >= desde && m.fecha < hasta),
    antes = existencias(movimientos.filter((m) => m.fecha < desde)),
    quedan = existencias(movimientos.filter((m) => m.fecha < hasta));
  const valor = (stock) => [...stock].reduce((t, [id, n]) => t + Math.max(0, n) * (costoUnidad(p.get(id) || {}) || 0), 0),
    sumar = (tipo, f) => l.filter((m) => m.tipo === tipo).reduce((t, m) => t + f(m), 0);
  const ventas = sumar('venta', (m) => num(m.importe)),
    compras = sumar('compra', (m) => num(m.importe)),
    casa = sumar('consumo', (m) => num(m.cantidad) * (costoUnidad(p.get(m.producto_id) || {}) || 0)),
    habia = valor(antes),
    sobra = valor(quedan);
  return { ventas, compras, casa, habia, sobra, ganancia: ventas - (habia + compras - sobra - casa) };
}

// Qué conviene seguir vendiendo: lo más pedido primero, con lo que dejó.
export function masVendidos(movimientos, productos, desde, hasta) {
  const p = new Map(productos.map((x) => [x.id, x])),
    r = new Map();
  for (const m of vivos(movimientos)) {
    if (m.tipo !== 'venta' || m.fecha < desde || m.fecha >= hasta || !p.has(m.producto_id)) continue;
    const x = r.get(m.producto_id) || { producto: p.get(m.producto_id), unidades: 0, ventas: 0, dejo: 0 },
      c = costoUnidad(x.producto);
    x.unidades += num(m.cantidad);
    x.ventas += num(m.importe);
    x.dejo = c == null ? null : (x.dejo ?? 0) + num(m.importe) - num(m.cantidad) * c;
    r.set(m.producto_id, x);
  }
  return [...r.values()].sort((a, b) => b.unidades - a.unidades || b.ventas - a.ventas);
}

export const porRubro = (l) => {
  const r = new Map();
  for (const p of [...l].sort((a, b) => a.orden - b.orden || a.id - b.id)) r.set(p.rubro, [...(r.get(p.rubro) || []), p]);
  return [...r];
};

// Texto del pedido, listo para revisar y mandar por WhatsApp.
export const textoPedido = (renglones, unidad = (p) => (num(p.unidades) > 1 ? `pack x ${num(p.unidades)}` : 'unidad')) =>
  [
    'Hola, les paso el pedido de la Posada Don Angel:',
    ...renglones.map(
      ([p, n]) =>
        `- ${n} ${n > 1 ? unidad(p).replace(/^(pack|unidad)/, (x) => (x === 'pack' ? 'packs' : 'unidades')) : unidad(p)} de ${p.nombre}`,
    ),
    '¡Gracias!',
  ].join('\n');
