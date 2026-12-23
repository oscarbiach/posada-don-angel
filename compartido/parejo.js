// Reparte los cuadros de una grilla en filas siempre completas: 7 cuadros se ven como 4 y 3, nunca como 6 y 1 con un hueco.
// Lo usan la web y el CRM. Sin JavaScript queda la grilla común.
const mcd = (a, b) => (b ? mcd(b, a % b) : a);

// Cuántos cuadros van en cada fila. Las filas más llenas van primero.
export function filas(n, entran) {
  if (n < 1) return [];
  const f = Math.ceil(n / Math.max(1, entran)),
    base = Math.floor(n / f),
    sobran = n % f;
  return Array.from({ length: f }, (_, i) => base + (i < sobran ? 1 : 0));
}

function acomodar(g, minimo, suelta) {
  const hijos = [...g.children].filter((x) => getComputedStyle(x).display !== 'none'),
    e = getComputedStyle(g),
    ancho = g.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight);
  if (!hijos.length || ancho <= 0) return;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize),
    hueco = parseFloat(e.columnGap) || 0,
    entran = Math.max(1, Math.floor((ancho + hueco) / (minimo * rem + hueco)));
  // Una sola fila de fotos o fichas no se estira: conserva su tamaño normal.
  const reparto = suelta && hijos.length < entran ? [entran] : filas(hijos.length, entran),
    distintos = [...new Set(reparto)],
    total = distintos.reduce((a, b) => (a * b) / mcd(a, b), 1);
  g.style.gridTemplateColumns = `repeat(${total}, minmax(0, 1fr))`;
  let i = 0;
  for (const c of reparto) for (let k = 0; k < c && i < hijos.length; k++) hijos[i++].style.gridColumn = `span ${total / c}`;
}

// reglas: [[selector, ancho mínimo en rem, suelta]]
export function parejo(reglas, raiz = document.body) {
  const vistas = new Map();
  const tamano = new ResizeObserver((l) =>
    l.forEach(({ target: g }) => {
      const v = vistas.get(g);
      if (v && v.ancho !== g.clientWidth) {
        v.ancho = g.clientWidth;
        acomodar(g, v.minimo, v.suelta);
      }
    }),
  );
  const buscar = () => {
    for (const g of vistas.keys())
      if (!g.isConnected) {
        tamano.unobserve(g);
        vistas.delete(g);
      }
    for (const [s, minimo, suelta] of reglas)
      for (const g of raiz.querySelectorAll(s)) {
        if (!vistas.has(g)) {
          vistas.set(g, { minimo, suelta, ancho: -1 });
          tamano.observe(g);
        }
        acomodar(g, vistas.get(g).minimo, vistas.get(g).suelta);
      }
  };
  new MutationObserver((l) => {
    if (l.some((m) => m.type === 'childList' || m.attributeName === 'hidden' || m.attributeName === 'open')) buscar();
  }).observe(raiz, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] });
  buscar();
}
