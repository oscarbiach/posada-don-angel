import { ajustes, cargarAjustes } from './ajustes.js';
import { aparecer, cabecera, conTransicion, portada, unDia } from './animaciones.js';
import { escena } from './escena.js';
import { abrirHabitacion, mapa } from './mapa.js';
import { parejo } from './parejo.js';
import { explorador, habitaciones, pasador } from './recorridos.js';
import { valorDe } from './contenidos-web.js';

cargarAjustes();
if (document.querySelector('[data-precios]'))
  import('./precios.js').then((m) => m.precios(document.querySelector('[data-precios]')));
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
nav.addEventListener('click', (e) => {
  if (e.target.closest('a')) abrirMenu(false);
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') abrirMenu(false);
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
parejo([
  ['.lugares', innerWidth < 900 ? 9.5 : 14],
  ['.tapas', innerWidth < 600 ? 9 : 13, true],
  ['.galeria:not(.planos)', 9.5, true],
  ['.origenes', 9],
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
$('.tira')?.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ampliar]');
  if (b)
    abrir(
      $$('.tira img').map((x) => x.src),
      'La posada',
      $$('.tira button').indexOf(b),
    );
});
$$('[data-galeria]').forEach((g) => {
  const enlaces = $$('a', g);
  enlaces.forEach((a, i) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      abrir(
        enlaces.map((x) => x.href),
        $('h1').textContent,
        i,
      );
    }),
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

// Consulta: arma el mensaje, no guarda ni envía datos por su cuenta.
for (const f of $$('[data-consulta]')) {
  const d = new Date(),
    iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    c = f.elements;
  c.llegada.min = c.salida.min = iso;
  c.llegada.addEventListener('change', () => {
    c.salida.min = c.llegada.value || iso;
  });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const er = $('.error', f);
    er.textContent = '';
    if (c.salida.value <= c.llegada.value) {
      er.textContent = 'La salida tiene que ser posterior a la llegada.';
      c.salida.focus();
      return;
    }
    const fecha = (v) => v.split('-').reverse().join('/'),
      men = +c.menores.value,
      ad = +c.adultos.value;
    const m = `Hola, quería consultar disponibilidad${f.dataset.habitacion ? ` de la habitación ${f.dataset.habitacion}` : ''} del ${fecha(c.llegada.value)} al ${fecha(c.salida.value)} para ${ad} ${ad === 1 ? 'adulto' : 'adultos'}${men ? ` y ${men} ${men === 1 ? 'menor' : 'menores'}` : ''}.${c.nota?.value.trim() ? ' ' + c.nota.value.trim() : ''}`;
    open(`https://wa.me/${valorDe(ajustes, 'whatsapp').replace(/\D/g, '')}?text=` + encodeURIComponent(m), '_blank', 'noopener');
  });
}
