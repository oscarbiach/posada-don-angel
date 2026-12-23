// Portada: al deslizar cae la tarde. El título baja como el sol y se esconde detrás de las sierras.
// Usa GSAP (recursos/gsap.min.js), que se descarga solo si el dispositivo puede con la escena. Sin GSAP queda la foto de día, quieta.
export const ESCENA = {
  titulo: [0, 0.5],
  cielo: [0.14, 0.5],
  arboles: [0.26, 0.5],
  texto: [0.05, 0.2],
  tarde: [0.56, 0.74],
  bajarVista: 0.15,
  noche: [0.86, 1],
  acercar: { cielo: 1.05, arboles: 1.12, agua: 1.24 },
  seguirMouse: { fondo: 7, frente: 16 },
};

export const liviano = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  navigator.connection?.saveData ||
  /2g/.test(navigator.connection?.effectiveType || '') ||
  (navigator.deviceMemory || 8) <= 2 ||
  (navigator.hardwareConcurrency || 8) <= 2;
const guion = (nombre) =>
  new Promise((si, no) => {
    const s = document.createElement('script');
    s.src = new URL(`../recursos/${nombre}`, import.meta.url);
    s.onload = si;
    s.onerror = no;
    document.head.append(s);
  });

let pedido; // GSAP se pide una sola vez, la primera que hace falta
export const cargarGsap = () =>
  (pedido ??= guion('gsap.min.js')
    .then(() => guion('ScrollTrigger.min.js'))
    .then(() => {
      window.gsap.registerPlugin(window.ScrollTrigger);
      return window.gsap;
    }));

export async function escena(p) {
  if (liviano()) {
    p.classList.add('quieta');
    return;
  }
  const $ = (s) => p.querySelector(s),
    tardes = [...p.querySelectorAll('img[data-src]')],
    celular = matchMedia('(max-width: 759px)').matches;
  try {
    if (document.readyState !== 'complete') await new Promise((r) => addEventListener('load', r, { once: true })); // primero, lo que ya se ve
    await cargarGsap();
    await Promise.all(
      tardes.map((i) => {
        i.src = celular ? i.dataset.src.replace('.webp', '-celular.webp') : i.dataset.src;
        return i.decode();
      }),
    );
  } catch {
    p.classList.add('quieta');
    return;
  }
  if (p.classList.contains('con-fotos')) return;
  const { gsap, ScrollTrigger } = window,
    E = ESCENA;
  const contexto = gsap.context(() => {
    const t = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: p, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
    });
    // Siempre con punto de partida explícito: si la página cambia de tamaño a mitad de camino, al volver arriba todo queda como al principio.
    const en = (que, [a, b], de, hasta) => t.fromTo(que, de, { ...hasta, duration: b - a, immediateRender: true }, a);
    // El título recorre justo lo que le falta para quedar entero detrás del horizonte.
    const bajada = () => {
      const m = $('.frente').getBoundingClientRect(),
        h = $('.escena-titulo');
      return m.top - $('.escena').getBoundingClientRect().top + m.height * 0.43 - h.offsetTop;
    };
    en('.escena-titulo', E.titulo, { y: 0 }, { y: bajada, ease: 'power1.in' });
    en('.escena-titulo h1', [0.14, 0.4], { color: '#ffffff' }, { color: '#ffd27a' });
    en('[data-capa=cielo]', [0, 1], { scale: 1 }, { scale: E.acercar.cielo });
    en('[data-capa=arboles]', [0, 1], { scale: 1 }, { scale: E.acercar.arboles });
    en('[data-capa=agua]', [0, 1], { scale: 1 }, { scale: E.acercar.agua });
    en('.fondo .tarde', E.cielo, { opacity: 0 }, { opacity: 1 });
    en('.frente .tarde', E.arboles, { opacity: 0 }, { opacity: 1 });
    en('.frente .dia', [E.arboles[1] - 0.06, E.arboles[1] + 0.06], { opacity: 1 }, { opacity: 0 });
    en('.portada-texto, .portada-consulta', E.texto, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24 });
    // La vista baja hacia la pileta, sin pasarse del borde de la foto.
    en(
      '.marco',
      [0.05, 0.75],
      { yPercent: 0 },
      {
        yPercent: () => {
          const m = $('.frente'),
            e = $('.escena').offsetHeight;
          return (-100 * Math.max(0, Math.min(E.bajarVista * e, m.offsetTop + m.offsetHeight - e - 12))) / m.offsetHeight;
        },
        ease: 'sine.inOut',
      },
    );
    en('.escena-tarde', E.tarde, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, ease: 'power2.out' });
    en('.escena-velo', E.noche, { opacity: 0 }, { opacity: 0.55 });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches)
      for (const [k, n] of Object.entries(E.seguirMouse)) {
        const x = gsap.quickTo('.' + k, 'x', { duration: 0.9, ease: 'power3' }),
          y = gsap.quickTo('.' + k, 'y', { duration: 0.9, ease: 'power3' });
        p.addEventListener(
          'pointermove',
          (e) => {
            x((0.5 - e.clientX / innerWidth) * 2 * n);
            y((0.5 - e.clientY / innerHeight) * n);
          },
          { passive: true },
        );
      }
  }, p);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  p.classList.add('viva');
  p.addEventListener('modo-portada', () => {
    if (p.classList.contains('con-fotos')) contexto.revert();
  });
}
