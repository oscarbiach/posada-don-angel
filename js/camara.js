// Cámara del mapa de paseos. Recalcula cada corte del terreno en perspectiva: lo cercano crece más que lo lejano y el trazo queda nítido.
// Durante el vuelo las sierras bajan y vuelven a subir en ola, igual que cuando el mapa aparece.
export const CAMARA = { aumento: 2.3, distancia: 270, relieve: 1.2, alto: 300, vuelo: 2.4 };
const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mezclar = (a, b, k) => a + (b - a) * k;

export function crearCamara(m, gsap) {
  const filas = [...m.querySelectorAll('.mapa-sierras g')].map((n) => ({ n, suelo: +n.dataset.base }));
  const rutas = [...m.querySelectorAll('[data-ruta]')].map((n) => {
    const suelos = n.dataset.suelo.split(' ').map(Number);
    return {
      n,
      original: n.getAttribute('d'),
      puntos: [...n.getAttribute('d').matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((p, i) => ({
        x: +p[1],
        y: +p[2],
        suelo: suelos[i],
      })),
    };
  });
  const marcas = [...m.querySelectorAll('.mapa-punto, .mapa-posada')].map((n) => ({
    n,
    left: n.style.left,
    top: n.style.top,
    x: parseFloat(n.style.left) * 10,
    y: parseFloat(n.style.top) * 6.4,
    suelo: +n.dataset.suelo,
  }));
  // zoom: 0 lejos, 1 cerca. (x, suelo): a dónde mira. centro: dónde queda en el dibujo. ola: avance del movimiento de las sierras.
  const c = { zoom: 0, x: 500, suelo: 400, centro: 500, alto: 400, ola: 1 };
  const escala = (suelo) =>
    mezclar(1, (CAMARA.aumento * CAMARA.distancia) / Math.max(70, CAMARA.distancia + c.suelo - suelo), c.zoom);
  const visible = (suelo) => c.zoom < 0.02 || CAMARA.distancia + c.suelo - suelo > 95;
  const relieve = (suelo) => {
    const p = limitar((c.ola - (Math.abs(suelo - c.suelo) / 440) * 0.4) / 0.6);
    return mezclar(1, CAMARA.relieve, c.zoom) * (1 - 0.75 * Math.sin(Math.PI * p));
  };
  const proyectar = ({ x, y, suelo }) => {
    const s = escala(suelo);
    return [
      mezclar(c.x, c.centro, c.zoom) + (x - c.x) * s,
      mezclar(c.suelo, c.alto, c.zoom) + (suelo - c.suelo) * s - (suelo - y) * s * relieve(suelo),
    ];
  };
  function dibujar() {
    for (const { n, suelo } of filas) {
      if (!visible(suelo)) {
        n.style.display = 'none';
        continue;
      }
      const s = escala(suelo),
        [x, y] = proyectar({ x: 0, y: suelo, suelo });
      n.style.display = '';
      n.style.setProperty('--fino', mezclar(1, 1.35, c.zoom) / s);
      n.setAttribute(
        'transform',
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(4)} ${(s * relieve(suelo)).toFixed(4)}) translate(0 ${-suelo})`,
      );
    }
    for (const r of rutas) {
      let d = '',
        sigue = false;
      for (const p of r.puntos) {
        if (!visible(p.suelo)) {
          sigue = false;
          continue;
        }
        const [x, y] = proyectar(p);
        d += `${sigue ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        sigue = true;
      }
      r.n.setAttribute('d', d || 'M0 0');
      r.n.style.setProperty('--fino', mezclar(1, 1.5, c.zoom));
    }
    for (const k of marcas) {
      const [x, y] = proyectar(k);
      k.n.style.left = `${x / 10}%`;
      k.n.style.top = `${y / 6.4}%`;
      k.n.toggleAttribute('data-fuera', c.zoom > 0.02 && (!visible(k.suelo) || x < 15 || x > 985 || y < 20 || y > 600));
    }
  }
  function volverAlOriginal() {
    filas.forEach(({ n }) => {
      n.removeAttribute('transform');
      n.style.removeProperty('--fino');
      n.style.display = '';
    });
    rutas.forEach((r) => {
      r.n.setAttribute('d', r.original);
      r.n.style.removeProperty('--fino');
    });
    marcas.forEach((k) => {
      k.n.style.left = k.left;
      k.n.style.top = k.top;
      k.n.removeAttribute('data-fuera');
    });
  }
  let vuelo;
  // destino: el botón del lugar, o null para volver a ver todo.
  function ir(destino, centro, alLlegar) {
    vuelo?.kill();
    const lugar = destino && marcas.find((k) => k.n === destino),
      desdeLejos = c.zoom < 0.02;
    if (lugar && desdeLejos) Object.assign(c, { x: lugar.x, suelo: lugar.suelo, centro: lugar.x });
    c.ola = 0;
    vuelo = gsap.timeline({
      onUpdate: dibujar,
      onComplete: () => {
        if (!lugar) volverAlOriginal();
        alLlegar();
      },
    });
    const t = CAMARA.vuelo;
    vuelo.to(c, { ola: 1, duration: t, ease: 'none' }, 0);
    if (!lugar) vuelo.to(c, { zoom: 0, duration: t * 0.85, ease: 'power3.inOut' }, 0);
    else {
      // Los lugares del borde no quedan en el medio, para que siempre haya terreno a los dos lados.
      const enCuadro = centro + (lugar.x - 500) * (centro === 500 ? 0.72 : 0.42);
      // Apunta a la altura real del lugar, no a la base del terreno.
      const alto = CAMARA.alto + (lugar.suelo - lugar.y) * CAMARA.aumento * CAMARA.relieve;
      if (desdeLejos) c.alto = alto;
      vuelo.to(c, { x: lugar.x, suelo: lugar.suelo, centro: enCuadro, alto, duration: t, ease: 'power3.inOut' }, 0);
      if (desdeLejos) vuelo.to(c, { zoom: 1, duration: t, ease: 'power3.inOut' }, 0);
      else
        vuelo
          .to(c, { zoom: 0.55, duration: t / 2, ease: 'power2.inOut' }, 0)
          .to(c, { zoom: 1, duration: t / 2, ease: 'power2.inOut' }, t / 2);
    }
  }
  return { ir };
}
