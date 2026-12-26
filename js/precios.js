// Lista de precios de la página de bebidas. Los precios se cargan una sola vez, en Despensa, dentro del sistema.
import { plazo } from './ajustes.js?v=edcc94a6';
import { CLAVE_PUBLICABLE, URL_BASE } from './configuracion.js?v=edcc94a6';

const pesos = (n) => '$ ' + Math.round(n).toLocaleString('es-AR');
const nodo = (etiqueta, ...hijos) => {
  const n = document.createElement(etiqueta);
  n.append(...hijos.filter(Boolean));
  return n;
};
export async function precios(caja) {
  let l;
  try {
    const r = await fetch(
      `${URL_BASE}/rest/v1/productos?select=rubro,nombre,detalle,precio,oferta_cantidad,oferta_precio,precio_fecha&order=orden`,
      { headers: { apikey: CLAVE_PUBLICABLE }, signal: plazo(8000) },
    );
    if (!r.ok) return;
    l = await r.json();
  } catch {
    return; // Sin conexión queda la frase que invita a preguntar.
  }
  if (!l.length) return;
  const rubros = new Map();
  for (const p of l) rubros.set(p.rubro, [...(rubros.get(p.rubro) || []), p]);
  const fecha = l
    .map((p) => p.precio_fecha)
    .filter(Boolean)
    .sort()
    .at(-1);
  caja.replaceChildren(
    ...(fecha ? [nodo('p', nodo('strong', `Precios actualizados el ${fecha.split('-').reverse().join('/')}`))] : []),
    ...[...rubros].map(([r, ps]) =>
      nodo(
        'section',
        nodo('h2', r),
        nodo(
          'ul',
          ...ps.map((p) =>
            nodo(
              'li',
              nodo('span', p.nombre, p.detalle && nodo('small', p.detalle)),
              nodo('b', pesos(p.precio), p.oferta_precio && nodo('small', `${p.oferta_cantidad} x ${pesos(p.oferta_precio)}`)),
            ),
          ),
        ),
      ),
    ),
  );
}
