import { haySesion, ingresar, salir, tomarRecuperacion } from './nucleo/api.js?v=edcc94a6';
import { abrirCambioDeClave, abrirClaveNueva, botonOlvide } from './nucleo/clave.js?v=edcc94a6';
import { avisar, el, poner } from './nucleo/interfaz.js?v=edcc94a6';
import { icono } from './nucleo/iconos.js?v=edcc94a6';
import { parejo } from '../../compartido/parejo.js?v=edcc94a6';
import { leerAlertas, vistaAlertas } from './alertas/vistas.js?v=edcc94a6';
import { vistaFicha } from './huespedes/ficha.js?v=edcc94a6';
import { vistaHuespedes } from './huespedes/lista.js?v=edcc94a6';
import { vistaTablero } from './tablero/vistas.js?v=edcc94a6';
import { vistaVincular } from './numeros/vincular.js?v=edcc94a6';
import { vistaNumeros, vistaPlanilla } from './numeros/vistas.js?v=edcc94a6';
import { vistaDespensa } from './despensa/vistas.js?v=edcc94a6';
import { vistaWeb } from './web/vistas.js?v=edcc94a6';
import { contarNuevas, vistaConsultas } from './consultas/vistas.js?v=edcc94a6';
import { vistaDatos } from './datos/vistas.js?v=edcc94a6';
import { vistaFechas } from './fechas/vistas.js?v=edcc94a6';
import { vistaRepetidas } from './huespedes/repetidas.js?v=edcc94a6';
import { nuevaReserva, verFecha, vistaCalendario } from './estadias/vistas.js?v=edcc94a6';
import { cargarColores } from './estadias/colores.js?v=edcc94a6';
import { vistaAyuda } from './nucleo/ayuda.js?v=edcc94a6';
import { abrirBuscador } from './nucleo/buscador.js?v=edcc94a6';
import { vistaOrigenes } from './viaje/vistas.js?v=edcc94a6';

const app = document.getElementById('app');
// Nadie puede mostrar el sistema dentro de otra página para robar toques o claves.
if (window.top !== window.self) {
  app.textContent = 'Abrí el sistema en su propia ventana.';
  throw new Error('El sistema no funciona dentro de otra página');
}
// Grillas que siempre se ven en filas completas: [selector, ancho mínimo en rem, si una sola fila conserva su tamaño]
parejo([
  ['.cifras', 10.5],
  ['.piezas', 7.4],
  ['.tarjetas.tres', 9],
  ['.rejilla-filtros', 10],
  ['.tarjetas-huespedes', 20],
  ['.fotos', 8.5, true],
  ['.fotos-lugares', innerWidth < 600 ? 9 : 11],
]);
const SECCIONES = [
  ['#/', 'Inicio', 'inicio', vistaTablero],
  ['#/huespedes', 'Huéspedes', 'huespedes', vistaHuespedes],
  ['#/ocupacion', 'Ocupación', 'ocupacion', vistaCalendario],
  ['#/consultas', 'Consultas', 'mensaje', vistaConsultas],
  ['#/alertas', 'Alertas', 'alertas', vistaAlertas],
  ['#/despensa', 'Despensa', 'despensa', vistaDespensa],
  ['#/numeros', 'Números', 'numeros', vistaNumeros],
  ['#/web', 'Web', 'web', vistaWeb],
];
const OTRAS = {
  '#/planilla': [vistaPlanilla, '#/numeros'],
  '#/cobros': [vistaVincular, '#/numeros'],
  '#/datos': [vistaDatos, '#/datos'],
  '#/ayuda': [vistaAyuda, '#/ayuda'],
  '#/fechas': [vistaFechas, '#/ocupacion'],
  '#/repetidas': [vistaRepetidas, '#/huespedes'],
  '#/origenes': [vistaOrigenes, '#/huespedes'],
};

function pantallaIngreso() {
  const error = el('p', { clase: 'error', role: 'alert' });
  const boton = el('button', { clase: 'boton principal' }, 'Ingresar');
  const correo = el('input', { id: 'correo', type: 'email', autocomplete: 'username', required: true });
  const clave = el('input', { id: 'clave', type: 'password', autocomplete: 'current-password', required: true });
  app.replaceChildren(
    el(
      'main',
      { clase: 'ingreso' },
      el('img', { src: '../compartido/logo-color.svg', alt: 'Posada Don Angel' }),
      el(
        'form',
        {
          onsubmit: async (e) => {
            e.preventDefault();
            boton.disabled = true;
            boton.textContent = 'Ingresando…';
            error.textContent = '';
            try {
              await ingresar(correo.value.trim(), clave.value);
              mostrar();
            } catch (x) {
              error.textContent = x.message;
              boton.disabled = false;
              boton.textContent = 'Ingresar';
            }
          },
        },
        el('h1', {}, 'Libro de huéspedes'),
        el('div', { clase: 'campo' }, el('label', { for: 'correo' }, 'Correo'), correo),
        el('div', { clase: 'campo' }, el('label', { for: 'clave' }, 'Contraseña'), clave),
        error,
        boton,
        botonOlvide(correo, error),
      ),
    ),
  );
}

async function contar(selector, que, pedir) {
  try {
    const n = await pedir(),
      m = document.querySelector(selector);
    if (m) {
      m.hidden = !n;
      m.textContent = n > 99 ? '99+' : String(n);
      m.setAttribute('aria-label', `${n} ${que}`);
    }
  } catch {
    /* la cuenta es solo una ayuda */
  }
}
function contarAlertas() {
  contar(
    '.cuenta-alertas:not(.cuenta-consultas)',
    'alertas',
    async () => (await leerAlertas('?tipo=neq.completar&select=clave')).length,
  );
  contar('.cuenta-consultas', 'consultas sin responder', contarNuevas);
}

// Barra lateral: se achica a una franja de iconos y recuerda la elección en esta computadora. También con Ctrl + B.
const LLAVE_BARRA = 'posada.barra';
const barraAngosta = () => localStorage.getItem(LLAVE_BARRA) === 'angosta';
function cambiarBarra() {
  localStorage.setItem(LLAVE_BARRA, barraAngosta() ? 'ancha' : 'angosta');
  pintarBarra();
}
function pintarBarra() {
  const angosta = barraAngosta(),
    boton = app.querySelector('.boton-barra');
  app.classList.toggle('barra-angosta', angosta);
  boton?.setAttribute('aria-expanded', String(!angosta));
  boton?.setAttribute('aria-label', angosta ? 'Mostrar la barra lateral' : 'Achicar la barra lateral');
  boton?.setAttribute('title', `${angosta ? 'Mostrar' : 'Achicar'} la barra (Ctrl + B)`);
}

const DESTINOS = [
  {
    texto: 'Nueva reserva',
    detalle: 'Cargar una estadía',
    icono: 'mas',
    ir: async () => {
      if (await nuevaReserva({ estado: 'reservada' })) mostrar();
    },
  },
  { texto: 'Cambiar mi contraseña', detalle: 'Solo cambia la tuya', icono: 'huespedes', ir: abrirCambioDeClave },
  ...SECCIONES.map(([h, texto, icono]) => ({
    texto,
    detalle: 'Ir a la sección',
    icono,
    ir: () => {
      location.hash = h;
    },
  })),
  ...[
    ['#/origenes', 'De dónde vienen', 'ruta'],
    ['#/fechas', 'Fechas flojas', 'ocupacion'],
    ['#/repetidas', 'Fichas repetidas', 'huespedes'],
    ['#/cobros', 'Vincular cobros', 'numeros'],
    ['#/datos', 'Excel y copias', 'excel'],
    ['#/ayuda', 'Cómo se usa', 'consulta'],
  ].map(([h, texto, icono]) => ({
    texto,
    detalle: 'Ir a la sección',
    icono,
    ir: () => {
      location.hash = h;
    },
  })),
];
const buscar = () => abrirBuscador(DESTINOS, verFecha);

function marco(seccion) {
  const enlace = (h, texto, dibujo, extra) =>
    el('a', { href: h, title: texto, 'aria-current': seccion === h && 'page' }, icono(dibujo), el('span', {}, texto), extra);
  return el(
    'header',
    { clase: 'barra-superior' },
    el(
      'div',
      { clase: 'barra-cabeza' },
      el(
        'a',
        { href: '#/', 'aria-label': 'Inicio' },
        el('img', { src: '../compartido/logo-color.svg', alt: 'Posada Don Angel' }),
      ),
      el('button', { clase: 'boton-barra', onclick: cambiarBarra }, icono('barra')),
    ),
    el(
      'button',
      { clase: 'boton-buscar', onclick: buscar, 'aria-label': 'Buscar en todo el sistema', title: 'Buscar (Ctrl + K)' },
      icono('lupa'),
      el('span', {}, 'Buscar'),
      el('kbd', {}, 'Ctrl K'),
    ),
    el(
      'nav',
      { 'aria-label': 'Secciones' },
      SECCIONES.map(([h, t, i]) =>
        enlace(
          h,
          t,
          i,
          (i === 'alertas' || i === 'mensaje') &&
            el('b', { clase: `cuenta-alertas ${i === 'mensaje' ? 'cuenta-consultas' : ''}`, hidden: true }),
        ),
      ),
    ),
    el(
      'div',
      { clase: 'utilidades' },
      enlace('#/ayuda', 'Cómo se usa', 'consulta'),
      enlace('#/datos', 'Excel y copias', 'excel'),
      el('button', { title: 'Salir', onclick: salir }, icono('salir'), el('span', {}, 'Salir')),
    ),
  );
}

let vez = 0,
  coloresAlDia = false;
async function mostrar() {
  if (!haySesion()) {
    app.classList.remove('barra-angosta');
    pantallaIngreso();
    return;
  }
  if (!coloresAlDia) {
    coloresAlDia = true;
    cargarColores();
  }
  const mia = ++vez,
    ruta = location.hash || '#/',
    ficha = ruta.match(/^#\/huesped\/(\d+)$/);
  const seccion = ficha ? '#/huespedes' : (OTRAS[ruta]?.[1] ?? (SECCIONES.some(([h]) => h === ruta) ? ruta : '#/'));
  const vista = ficha ? (r) => vistaFicha(r, ficha[1]) : (OTRAS[ruta]?.[0] ?? SECCIONES.find(([h]) => h === seccion)[3]);
  const raiz = el('main', { tabindex: '-1' }, el('p', { clase: 'cargando' }, 'Cargando…'));
  app.replaceChildren(marco(seccion), raiz);
  pintarBarra();
  contarAlertas();
  scrollTo(0, 0);
  try {
    await vista(raiz);
  } catch (e) {
    if (mia === vez && haySesion())
      poner(raiz, el('p', { clase: 'error' }, e.message), el('button', { clase: 'boton', onclick: mostrar }, 'Reintentar'));
  }
}

addEventListener('keydown', (e) => {
  if (!haySesion() || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
  const accion = { k: buscar, b: cambiarBarra }[e.key.toLowerCase()];
  if (accion && !(e.key.toLowerCase() === 'b' && document.querySelector('dialog[open]'))) {
    e.preventDefault();
    accion();
  }
});
addEventListener('hashchange', mostrar);
addEventListener('sesion-cerrada', mostrar);
addEventListener('alertas-cambiaron', contarAlertas);
// Una pantalla que se refresca sola y falla lo dice, en vez de quedar como si nada.
addEventListener('unhandledrejection', (e) => {
  if (!haySesion() || !(e.reason instanceof Error)) return;
  avisar(e.reason.message, true);
});
const vuelta = tomarRecuperacion();
mostrar();
if (vuelta === 'nueva') abrirClaveNueva();
if (vuelta === 'vencido') avisar('Ese enlace ya se usó o venció. Tocá «Olvidé mi contraseña» para pedir otro.', true);
