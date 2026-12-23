// Habitaciones (carrusel, «¿Cuántos son?» y fotos) y lugares (filtros y ficha). El movimiento está en animaciones.js y animaciones.css
import { alCentro } from './animaciones.js';
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const visibles = (l) => l.filter((x) => !x.hidden);

export function habitaciones(raiz) {
  if (!raiz) return;
  const pista = $('.cuartos', raiz),
    todas = () => visibles($$('.cuarto', pista)),
    avance = $('.cuartos-avance span', raiz),
    estado = $('.somos p', raiz);
  let actual = 0;
  const ir = (i) => {
    const l = todas();
    if (!l.length) return;
    const x = l[Math.max(0, Math.min(l.length - 1, i))];
    pista.scrollTo({ left: x.offsetLeft - (pista.clientWidth - x.offsetWidth) / 2, behavior: 'smooth' });
  };
  alCentro(pista, todas, (i, l) => {
    actual = i;
    avance.style.transform = `scaleX(${(i + 1) / l.length})`;
  });
  $('.cuartos-ant', raiz).addEventListener('click', () => ir(actual - 1));
  $('.cuartos-sig', raiz).addEventListener('click', () => ir(actual + 1));
  $$('[data-somos]', raiz).forEach((b) =>
    b.addEventListener('click', () => {
      const quitar = b.getAttribute('aria-pressed') === 'true',
        n = quitar ? 0 : +b.dataset.somos;
      $$('[data-somos]', raiz).forEach((x) => x.setAttribute('aria-pressed', x === b && !quitar));
      const l = todas();
      const sirven = l.filter((x) => +x.dataset.capacidad >= n);
      l.forEach((x) => x.classList.toggle('no-alcanza', n > 0 && +x.dataset.capacidad < n));
      estado.textContent = n
        ? `${sirven.length === 1 ? 'Hay una habitación' : `Hay ${sirven.length} habitaciones`} para ${n === 1 ? 'una persona' : `${n} personas`}. También se pueden combinar.`
        : '';
      if (n) {
        const justa = sirven.toSorted((x, y) => x.dataset.capacidad - y.dataset.capacidad)[0];
        if (justa) ir(l.indexOf(justa));
      }
    }),
  );
}

export function pasador(p, ampliar) {
  if (!p) return;
  const pista = $('.pasador-pista', p),
    cuenta = $('.pasador-cuenta', p),
    fotos = () => $$('li', pista);
  let n = 0;
  const ir = (i) => {
    const f = fotos();
    n = (i + f.length) % f.length;
    pista.scrollTo({ left: f[n].offsetLeft - (pista.clientWidth - f[n].offsetWidth) / 2, behavior: 'smooth' });
  };
  alCentro(pista, fotos, (i, l) => {
    n = i;
    cuenta.textContent = `${i + 1} de ${l.length}`;
  });
  $('.pasador-ant', p).addEventListener('click', () => ir(n - 1));
  $('.pasador-sig', p).addEventListener('click', () => ir(n + 1));
  const abrir = (i) =>
    ampliar(
      fotos().map((x) => $('img', x).src),
      pista.dataset.titulo,
      i,
    );
  $('.pasador-ampliar', p).addEventListener('click', () => abrir(n));
  pista.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (li) {
      const i = fotos().indexOf(li);
      if (i === n) abrir(i);
      else ir(i);
    }
  });
  pista.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      ir(n + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
}

export function explorador(raiz, conTransicion) {
  const lugares = $$('.lugar', raiz),
    botones = $$('[data-tema]', raiz),
    cuenta = $('.filtros-cuenta', raiz);
  const ficha = document.createElement('dialog');
  ficha.className = 'ficha-lugar';
  ficha.innerHTML =
    '<div class="ficha-barra"><button type="button" class="ficha-ant" aria-label="Lugar anterior">←</button><button type="button" class="ficha-sig" aria-label="Lugar siguiente">→</button><button type="button" class="ficha-cerrar">Cerrar</button></div><div class="ficha-foto"></div><div class="ficha-cuerpo"></div>';
  document.body.append(ficha);
  let abierto = null,
    origen = null;
  const abrir = (l) => {
    devolver();
    abierto = l;
    const img = $('.lugar-foto img', l),
      marco = $('.ficha-foto', ficha);
    marco.replaceChildren(...(img ? [Object.assign(img.cloneNode(), { loading: 'eager' })] : []));
    marco.hidden = !img;
    $('.ficha-cuerpo', ficha).append($('.lugar-texto', l));
    ficha.setAttribute('aria-label', $('b', l).textContent);
    if (!ficha.open) ficha.showModal();
    ficha.scrollTop = 0;
  };
  const devolver = () => {
    if (abierto) {
      abierto.append($('.lugar-texto', ficha));
      abierto = null;
    }
  };
  const mover = (d) => {
    const l = visibles(lugares);
    abrir(l[(l.indexOf(abierto) + d + l.length) % l.length]);
  };
  $('.ficha-ant', ficha).addEventListener('click', () => mover(-1));
  $('.ficha-sig', ficha).addEventListener('click', () => mover(1));
  $('.ficha-cerrar', ficha).addEventListener('click', () => ficha.close());
  ficha.addEventListener('click', (e) => {
    if (e.target === ficha) ficha.close();
  });
  ficha.addEventListener('close', () => {
    const b = origen || (abierto && $('.lugar-abrir', abierto));
    origen = null;
    devolver();
    b?.focus();
  });
  lugares.forEach((l) => $('.lugar-abrir', l).addEventListener('click', () => abrir(l)));
  const filtrar = (t) =>
    conTransicion(() => {
      botones.forEach((b) => b.setAttribute('aria-pressed', b.dataset.tema === t));
      lugares.forEach((l) => {
        l.hidden = Boolean(t) && !l.dataset.temas.split(' ').includes(t);
      });
      const n = visibles(lugares).length;
      cuenta.textContent = t ? `${n} ${n === 1 ? 'lugar' : 'lugares'}` : '';
    });
  botones.forEach((b) => b.addEventListener('click', () => filtrar(b.dataset.tema)));
  $$('[data-ir], .mapa-ver').forEach((a) =>
    a.addEventListener('click', (e) => {
      const l = lugares.find((x) => x.id === a.dataset.ir);
      if (l) {
        e.preventDefault();
        origen = a;
        abrir(l);
      }
    }),
  );
  const directo = lugares.find((l) => '#' + l.id === location.hash);
  if (directo) abrir(directo);
}
