// Mapa en relieve de los paseos. Al llegar, las sierras se levantan y se trazan los caminos; al elegir un lugar, un punto hace el viaje.
import { crearCamara } from './camara.js?v=a2f2d372';
import { seMueve } from './animaciones.js?v=a2f2d372';
import { cargarGsap } from './escena.js?v=a2f2d372';
export const MAPA = { sierras: 1.3, escalon: 0.02, camino: 1.4, viaje: 1.8 };

export function mapa(m) {
  if (!m) return;
  const $ = (s) => m.querySelector(s),
    puntos = [...m.querySelectorAll('[data-lugar]')],
    nombre = $('.mapa-nombre'),
    detalle = $('.mapa-detalle'),
    ver = $('.mapa-ver');
  let elegido,
    viaje,
    gsap,
    cerca = false,
    camara;
  const botonCerca = $('.mapa-cerca'),
    LARGO = 1000;
  const ruta = (k) => $(`[data-ruta="${k}"]`),
    nodo = (k) => m.querySelector(`.mapa-punto[data-lugar="${k}"]`);
  function volar(k) {
    if (!camara) return;
    const d = $('.mapa-dibujo'),
      corrido = parseFloat(d.style.getPropertyValue('--correr')) || 0,
      centro = innerWidth < 900 ? ((m.clientWidth / 2 - corrido) / d.offsetWidth) * 1000 : 500;
    m.classList.toggle('de-cerca', cerca);
    botonCerca.setAttribute('aria-pressed', String(cerca));
    botonCerca.querySelector('span').textContent = cerca ? 'Ver todo el mapa' : 'Acercarse';
    m.dataset.zoom = 'volando';
    camara.ir(cerca ? nodo(k) : null, centro, () => {
      if (cerca) m.dataset.zoom = 'cerca';
      else delete m.dataset.zoom;
    });
  }
  function elegir(k, animar = true) {
    if (!ruta(k)) return;
    const otro = elegido !== k;
    elegido = k;
    const b = nodo(k),
      km = +b.dataset.km,
      r = ruta(k),
      v = $('.mapa-viajero');
    viaje?.kill();
    puntos.forEach((p) => p.setAttribute('aria-pressed', p.dataset.lugar === k));
    m.querySelectorAll('[data-ruta]').forEach((x) => x.classList.toggle('elegida', x === r));
    r.parentNode.append(r);
    nombre.textContent = b.dataset.nombre;
    ver.dataset.ir = k;
    ver.href = '#' + k;
    ver.setAttribute('aria-label', `Ver ${b.dataset.nombre}`);
    // En el celular el dibujo es más ancho que la pantalla: se corre hasta que entren la posada y el lugar.
    const d = $('.mapa-dibujo'),
      sobra = d.offsetWidth - m.clientWidth,
      medio = ((parseFloat(b.style.left) + parseFloat($('.mapa-posada').style.left)) / 200) * d.offsetWidth;
    d.style.setProperty(
      '--correr',
      sobra > 4 && innerWidth < 900 ? `${Math.min(0, Math.max(-sobra, m.clientWidth / 2 - medio))}px` : '0px',
    );
    const mover = (p) => {
        const q = r.getPointAtLength(r.getTotalLength() * p);
        v.setAttribute('cx', q.x);
        v.setAttribute('cy', q.y);
      },
      texto = (n) => {
        detalle.textContent = km ? `${n} km desde la posada` : b.dataset.detalle;
      };
    if (cerca && otro) volar(k);
    if (!gsap || !animar) {
      v.style.opacity = 0;
      texto(km);
      return;
    }
    const s = { p: 0 };
    v.style.opacity = 1;
    viaje = gsap
      .timeline({
        onComplete: () => {
          v.style.opacity = 0;
        },
      })
      .fromTo(
        r,
        { strokeDasharray: LARGO, strokeDashoffset: LARGO },
        { strokeDashoffset: 0, duration: MAPA.viaje, ease: 'power2.inOut' },
        0,
      )
      .to(
        s,
        {
          p: 1,
          duration: MAPA.viaje,
          ease: 'power2.inOut',
          onUpdate: () => {
            mover(s.p);
            texto(Math.round(km * s.p));
          },
        },
        0,
      )
      .set(r, { clearProps: 'strokeDasharray,strokeDashoffset' });
  }
  async function traer() {
    const r = await fetch(new URL('../recursos/mapa.svg', import.meta.url));
    if (!r.ok) throw new Error();
    const d = new DOMParser().parseFromString(await r.text(), 'image/svg+xml').documentElement;
    $('.mapa-dibujo').prepend(document.importNode(d, true));
    if (seMueve())
      await cargarGsap()
        .then((g) => {
          gsap = g;
        })
        .catch(() => {});
    puntos.forEach((p) => p.addEventListener('click', () => elegir(p.dataset.lugar)));
    m.querySelectorAll('[data-ruta]').forEach((r) => r.setAttribute('pathLength', LARGO));
    botonCerca.addEventListener('click', () => {
      cerca = !cerca;
      volar(elegido);
    });
    m.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && cerca) {
        cerca = false;
        volar(elegido);
      }
    });
    // En el celular, esconder la barra del navegador también cuenta como cambio de tamaño: solo importa el ancho.
    let ancho = innerWidth,
      espera;
    addEventListener('resize', () => {
      if (innerWidth === ancho) return;
      ancho = innerWidth;
      clearTimeout(espera);
      espera = setTimeout(() => m.dataset.zoom === 'cerca' && volar(elegido), 200);
    });
    elegir(puntos[0].dataset.lugar, false);
    if (!gsap) {
      m.classList.add('lista');
      return;
    }
    const filas = [...m.querySelectorAll('.mapa-sierras g')],
      rutas = [...m.querySelectorAll('[data-ruta]')];
    m.classList.add('lista');
    filas.forEach((f) => gsap.set(f, { scaleY: 0, svgOrigin: `0 ${f.dataset.base}` }));
    rutas.forEach((x) => {
      gsap.set(x, { strokeDasharray: LARGO, strokeDashoffset: LARGO });
    });
    gsap.set(m.querySelectorAll('.mapa-punto, .mapa-posada'), { opacity: 0, scale: 0.4 });
    gsap
      .timeline({
        scrollTrigger: { trigger: $('.mapa-dibujo'), start: 'top 72%', once: true },
        onComplete: () => {
          gsap.set(rutas, { clearProps: 'strokeDasharray,strokeDashoffset' });
          gsap.set(filas, { clearProps: 'transform' });
          m.dataset.estado = 'dibujado';
          camara = crearCamara(m, gsap);
          botonCerca.hidden = false;
        },
      })
      .to(filas, { scaleY: 1, duration: MAPA.sierras, ease: 'power3.out', stagger: MAPA.escalon })
      .to('.mapa-posada', { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }, '-=.5')
      .to(rutas, { strokeDashoffset: 0, duration: MAPA.camino, ease: 'power2.inOut', stagger: 0.08 }, '-=.2')
      .to(m.querySelectorAll('.mapa-punto'), { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(2)', stagger: 0.07 }, '-=.7');
  }
  const o = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        o.disconnect();
        traer().catch(() => {
          m.hidden = true;
        });
      }
    },
    { rootMargin: '900px 0px' },
  );
  o.observe(m);
}

// Habitaciones: la primera se abre como quien cruza un arco de la posada; las de al lado entran detrás.
export function abrirHabitacion(raiz) {
  const pista = raiz?.querySelector('.cuartos');
  if (!pista || !seMueve()) return;
  const o = new IntersectionObserver(
    async ([e]) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      const gsap = await cargarGsap().catch(() => null);
      if (!gsap || pista.scrollLeft > 8 || pista.getBoundingClientRect().top < innerHeight * 0.5) return;
      const l = [...pista.querySelectorAll('.cuarto:not([hidden])')],
        marco = l[0].querySelector('a');
      gsap
        .timeline({
          scrollTrigger: { trigger: pista, start: 'top 92%', end: 'top 22%', scrub: 0.5 },
          defaults: { ease: 'none' },
          onComplete: () => gsap.set(marco, { clearProps: 'clipPath' }),
        })
        .fromTo(
          marco,
          { clipPath: 'inset(8% 34% 0% 34% round 400px 400px 0px 0px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 16px 16px 16px 16px)', duration: 1 },
          0,
        )
        .fromTo(marco.querySelector('img'), { scale: 1.25 }, { scale: 1, duration: 1 }, 0)
        .fromTo(l.slice(1, 3), { x: 220 }, { x: 0, duration: 1 }, 0);
    },
    { rootMargin: '400px 0px' },
  );
  o.observe(pista);
}
