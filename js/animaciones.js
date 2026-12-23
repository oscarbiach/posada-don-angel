// Movimiento de la web. El aspecto de cada animación está en ../animaciones.css; acá solo se decide cuándo ocurre.
export const TIEMPOS = { cambioPortada: 6500, margenAparicion: '0px 0px -8% 0px' };
export const seMueve = () => document.documentElement.classList.contains('con-movimiento'); // lo decide movimiento.js

// data-aparece: el elemento entra cuando se lo ve. data-aparece="grupo": entran sus hijos de a uno.
export function aparecer(raiz = document) {
  const ver = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('visto');
          ver.unobserve(e.target);
        }
      }),
    { rootMargin: TIEMPOS.margenAparicion },
  );
  raiz.querySelectorAll('[data-aparece]').forEach((n) => {
    if (n.dataset.aparece === 'grupo') [...n.children].forEach((h, i) => h.style.setProperty('--orden', i));
    ver.observe(n);
  });
}

// Portada: pasa las fotos solas; se puede pausar y elegir una.
export function portada(p) {
  if (!p) return;
  const fotos = () => [...p.querySelectorAll('.portada-fotos > *')],
    marcas = p.querySelector('.portada-marcas'),
    pausa = p.querySelector('.portada-pausa');
  let n = 0,
    reloj,
    frenada = !seMueve();
  const ir = (i) => {
    const f = fotos();
    if (!f.length) return;
    n = (i + f.length) % f.length;
    const sig = f[(n + 1) % f.length].querySelector('img');
    sig.loading = 'eager';
    f[n].querySelector('img').loading = 'eager';
    f.forEach((x, k) => x.classList.toggle('activa', k === n));
    [...marcas.children].forEach((x, k) => x.setAttribute('aria-current', k === n));
    programar();
  };
  const programar = () => {
    clearTimeout(reloj);
    if (!frenada && fotos().length > 1 && !document.hidden) reloj = setTimeout(() => ir(n + 1), TIEMPOS.cambioPortada);
  };
  const pintarPausa = () => {
    p.classList.toggle('en-pausa', frenada);
    pausa.textContent = frenada ? 'Reanudar' : 'Pausar';
    pausa.setAttribute('aria-label', frenada ? 'Reanudar el cambio de fotos' : 'Pausar el cambio de fotos');
  };
  const armar = () => {
    const f = fotos();
    marcas.replaceChildren(
      ...f.map((_, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Ver foto ${i + 1} de ${f.length}`);
        b.addEventListener('click', () => ir(i));
        return b;
      }),
    );
    p.querySelector('.portada-control').hidden = f.length < 2;
    ir(0);
  };
  pausa.addEventListener('click', () => {
    frenada = !frenada;
    pintarPausa();
    programar();
  });
  document.addEventListener('visibilitychange', programar);
  p.addEventListener('fotos-cambiadas', armar);
  pintarPausa();
  armar();
}

// La cabecera es transparente mientras se ve la portada.
export function cabecera(c, p) {
  if (!p) {
    c.classList.add('solida');
    return;
  }
  new IntersectionObserver(([e]) => c.classList.toggle('solida', !e.isIntersecting), {
    rootMargin: '-72px 0px 0px 0px',
    threshold: 0.12,
  }).observe(p);
}

// Un día en la posada: la foto fija acompaña al paso que se está leyendo.
export function unDia(fotos, pasos) {
  const o = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (e.isIntersecting) {
          const i = pasos.indexOf(e.target);
          fotos.forEach((f, n) => f.classList.toggle('activa', n === i));
        }
      }),
    { rootMargin: '-45% 0px -45% 0px' },
  );
  pasos.forEach((x) => o.observe(x));
}

// Carruseles: avisa qué elemento quedó en el centro y le pone la clase «al-centro».
export function alCentro(pista, elementos, avisar) {
  let marco;
  const medir = () => {
    marco = 0;
    const l = elementos();
    if (!l.length) return;
    const c = pista.scrollLeft + pista.clientWidth / 2;
    let m = 0,
      d = Infinity;
    l.forEach((x, i) => {
      const q = Math.abs(x.offsetLeft + x.offsetWidth / 2 - c);
      if (q < d) {
        d = q;
        m = i;
      }
    });
    if (pista.scrollLeft < 8) m = 0;
    else if (pista.scrollLeft + pista.clientWidth > pista.scrollWidth - 8) m = l.length - 1;
    l.forEach((x, i) => x.classList.toggle('al-centro', i === m));
    avisar(m, l);
  };
  const pedir = () => {
    marco ||= requestAnimationFrame(medir);
  };
  pista.addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  pista.addEventListener('fotos-cambiadas', medir);
  medir();
}

// Reacomodo suave al filtrar (si el navegador no lo permite, cambia sin animar).
export const conTransicion = (cambio) => {
  if (document.startViewTransition && seMueve()) {
    const t = document.startViewTransition(cambio);
    for (const p of [t.ready, t.finished]) p.catch(() => {});
  } else cambio();
};
