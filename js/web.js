import { ajustes, cargarAjustes } from './ajustes.js?v=bc03ecee';
import { aparecer, cabecera, conTransicion, portada, unDia } from './animaciones.js?v=bc03ecee';
import { escena } from './escena.js?v=bc03ecee';
import { abrirHabitacion, mapa } from './mapa.js?v=bc03ecee';
import { parejo } from './parejo.js?v=bc03ecee';
import { explorador, habitaciones, pasador } from './recorridos.js?v=bc03ecee';
import { consultas } from './consulta.js?v=bc03ecee';
import { renglones, urlFoto } from './contenidos-web.js?v=bc03ecee';

cargarAjustes();
if (document.querySelector('[data-precios]'))
  import('./precios.js?v=bc03ecee').then((m) => m.precios(document.querySelector('[data-precios]')));
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Menú del celular
const menu = $('.menu'),
  nav = $('#nav');
const abrirMenu = (si) => {
  menu.setAttribute('aria-expanded', si);
  nav.classList.toggle('abierto', si);
};
menu.addEventListener('click', () => abrirMenu(menu.getAttribute('aria-expanded') !== 'true'));
const cuartos = $('.nav-cuartos', nav);
nav.addEventListener('click', (e) => {
  if (!e.target.closest('a')) return;
  abrirMenu(false);
  cuartos.open = false;
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.nav-cuartos')) cuartos.open = false;
});
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (nav.classList.contains('abierto')) menu.focus();
  abrirMenu(false);
  cuartos.open = false;
});

// Movimiento: ver animaciones.js
document.documentElement.classList.add('con-js');
aparecer();
const hero = $('.portada'),
  hechas = new Set(); // la portada tiene dos modos, que se eligen en el panel
const armarPortada = () => {
  const m = hero.classList.contains('con-fotos') ? portada : escena;
  if (!hechas.has(m)) {
    hechas.add(m);
    m(hero);
  }
};
if (hero) {
  armarPortada();
  hero.addEventListener('modo-portada', armarPortada);
}
cabecera($('.cabecera'), $('.portada'));
unDia($$('.dia-fotos img'), $$('.dia-pasos li'));

// Visor de fotos
const visor = $('.visor'),
  foto = $('img', visor),
  texto = $('p', visor);
let lista = [],
  n = 0,
  titulo = '';
const mostrar = (i) => {
  n = (i + lista.length) % lista.length;
  foto.src = lista[n];
  foto.alt = `${titulo}, foto ${n + 1}`;
  texto.textContent = `${titulo} · ${n + 1} de ${lista.length}`;
};
const abrir = (fotos, t, i = 0) => {
  lista = fotos;
  titulo = t;
  mostrar(i);
  visor.showModal();
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-galeria] a');
  if (!a) return;
  e.preventDefault();
  const g = a.closest('[data-galeria]'),
    l = $$('a', g);
  abrir(
    l.map((x) => x.href),
    $('img', a).alt.replace(/, foto \d+$/, '') || $('h1').textContent,
    l.indexOf(a),
  );
});
// «Lo que vas a encontrar»: cada foto abre la galería de ese lugar.
document.addEventListener('click', (e) => {
  const b = e.target.closest('.abrir-album');
  if (!b) return;
  const propias = renglones(ajustes[b.dataset.album] || '').filter(urlFoto),
    fotos = propias.length ? propias : b.dataset.fotos.split(' ');
  abrir(
    fotos.map((x) => new URL(x, document.baseURI).href),
    $('figcaption b', b.parentElement).textContent,
  );
});
parejo([
  ['.lugares', innerWidth < 900 ? 9.5 : 14],
  ['.tapas', innerWidth < 600 ? 9 : 13, true],
  ['.galeria:not(.planos)', 9.5, true],
  ['.origenes', 9],
  ['.comidas', 17],
]);
habitaciones($('[data-habitaciones]'));
pasador($('[data-pasador]'), abrir);
mapa($('[data-mapa]'));
abrirHabitacion($('[data-habitaciones]'));
$$('[data-explorador]').forEach((x) => explorador(x, conTransicion));
// La foto de la habitación elegida viaja a la página nueva.
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-vt]');
  if (a) $('.cuarto-foto', a).style.setProperty('--foto-cuarto', a.dataset.vt);
});
// El botón de WhatsApp se corre mientras está a la vista el formulario de la habitación, para no taparlo.
const lateral = $('.hab-consulta');
if (lateral)
  new IntersectionObserver(([x]) => $('.flotante').classList.toggle('escondido', x.isIntersecting), { threshold: 0.4 }).observe(
    lateral,
  );
$('.tira')?.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ampliar]');
  if (b)
    abrir(
      $$('.tira img').map((x) => x.dataset.grande || x.src),
      'La posada',
      $$('.tira button').indexOf(b),
    );
});
$('.ant', visor).addEventListener('click', () => mostrar(n - 1));
$('.sig', visor).addEventListener('click', () => mostrar(n + 1));
$('.cerrar', visor).addEventListener('click', () => visor.close());
visor.addEventListener('click', (e) => {
  if (e.target === visor) visor.close();
});
visor.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') mostrar(n - 1);
  if (e.key === 'ArrowRight') mostrar(n + 1);
});
let x0 = 0;
foto.addEventListener(
  'touchstart',
  (e) => {
    x0 = e.touches[0].clientX;
  },
  { passive: true },
);
foto.addEventListener('touchend', (e) => {
  const d = e.changedTouches[0].clientX - x0;
  if (Math.abs(d) > 45) mostrar(n + (d < 0 ? 1 : -1));
});

consultas();
