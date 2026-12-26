// Consultas y sugerencias. Lo que se envía llega a «Consultas», en el sistema. El navegador solo puede mandar: nunca lee consultas.
import { ajustes, plazo } from './ajustes.js?v=a2f2d372';
import { CLAVE_PUBLICABLE, URL_BASE } from './configuracion.js?v=a2f2d372';
import { valorDe } from './contenidos-web.js?v=a2f2d372';

const LLAVE = 'posada.consulta',
  $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const d0 = new Date(),
  HOY = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`;
const fecha = (v) => v.split('-').reverse().join('/'),
  cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`,
  digitos = (t) => String(t).replace(/\D/g, '');
const errorFechas = (a, b) =>
  !a
    ? ['llegada', 'Falta la fecha de llegada.']
    : a < HOY
      ? ['llegada', 'Esa fecha ya pasó.']
      : !b
        ? ['salida', 'Falta la fecha de salida.']
        : b <= a
          ? ['salida', 'La salida tiene que ser posterior a la llegada.']
          : null;
const whatsapp = (texto) => `https://wa.me/${digitos(valorDe(ajustes, 'whatsapp'))}?text=${encodeURIComponent(texto)}`;

async function enviar(datos) {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/enviar_consulta`, {
    method: 'POST',
    headers: { apikey: CLAVE_PUBLICABLE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ datos }),
    signal: plazo(15000),
  });
  if (!r.ok) throw new Error('no se guardó');
}

// La salida empieza a ofrecerse desde el día siguiente a la llegada.
function salidaDespues(llegada, salida) {
  if (!llegada.value) return;
  const d = new Date(llegada.value + 'T12:00:00Z');
  if (Number.isNaN(+d)) return;
  d.setUTCDate(d.getUTCDate() + 1);
  salida.min = d.toISOString().slice(0, 10);
}
// La habitación por la que pregunta queda a la vista y se puede sacar.
function mostrarElegida(f) {
  const caja = $('.elegida', f),
    n = f.elements.habitacion.value;
  caja.hidden = !n;
  $('b', caja).textContent = `Habitación ${n}`;
}
// Formularios cortos (portada y cada habitación): llevan lo elegido al formulario completo.
function corto(f) {
  const c = f.elements;
  c.llegada.min = c.salida.min = HOY;
  c.llegada.addEventListener('change', () => salidaDespues(c.llegada, c.salida));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const er = $('.error', f),
      mal = errorFechas(c.llegada.value, c.salida.value);
    er.textContent = mal ? mal[1] : '';
    if (mal) return c[mal[0]].focus();
    const datos = {
      ingreso: c.llegada.value,
      egreso: c.salida.value,
      mayores: +c.adultos.value || 1,
      menores: +c.menores.value || 0,
      habitacion: f.dataset.habitacion || '',
    };
    const largo = $('#formulario');
    if (largo) return completar(largo, datos);
    try {
      sessionStorage.setItem(LLAVE, JSON.stringify(datos));
    } catch {
      /* igual se puede completar a mano */
    }
    location.href = '../index.html#consulta';
  });
}
let esperados = 0;
function completar(f, d) {
  for (const k of ['ingreso', 'egreso', 'mayores', 'habitacion']) f.elements[k].value = d[k] ?? '';
  esperados = d.menores || 0;
  mostrarElegida(f);
  salidaDespues(f.elements.ingreso, f.elements.egreso);
  f.dispatchEvent(new Event('input'));
  $('#consulta').scrollIntoView();
  f.elements.nombre.focus({ preventScroll: true });
}

const casilla = (f, n) => $(`[name="${n}"]`, f).closest('.dato');
function marcar(f, n, texto) {
  const c = casilla(f, n),
    i = $('input,textarea', c),
    p = $('.dato-error', c);
  p.textContent = texto || '';
  c.classList.toggle('mal', Boolean(texto));
  if (texto) {
    i.setAttribute('aria-invalid', 'true');
    i.setAttribute('aria-describedby', p.id);
  } else {
    i.removeAttribute('aria-invalid');
    i.removeAttribute('aria-describedby');
  }
}
const leer = (f) => {
  const v = Object.fromEntries([...new FormData(f)].filter(([k]) => k !== 'opciones').map(([k, x]) => [k, x.trim()]));
  v.opciones = $$('[name=opciones]:checked', f).map((x) => x.value);
  return v;
};
const NUMEROS = ['mayores', 'menores_2', 'menores_5', 'menores_6'];
function errores(f, v) {
  const r = {};
  for (const i of $$('[required]', f)) if (!v[i.name]) r[i.name] = 'Completá este dato.';
  if (v.correo && !/^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(v.correo))
    r.correo = 'Revisá el correo: falta la arroba o lo que va después.';
  if (f.dataset.enviar !== 'consulta') return r;
  if (v.celular && digitos(v.celular).length < 8) r.celular = 'Faltan números. Va con el código de área.';
  if (v.telefono && digitos(v.telefono).length < 6) r.telefono = 'Faltan números.';
  const mal = errorFechas(v.ingreso, v.egreso);
  if (mal) r[mal[0] === 'llegada' ? 'ingreso' : 'egreso'] = mal[1];
  for (const k of NUMEROS) if (!/^\d{1,2}$/.test(v[k])) r[k] = 'Poné un número.';
  if (!r.mayores && +v.mayores < 1) r.mayores = 'Tiene que venir al menos un mayor.';
  return r;
}
const mensaje = (v) =>
  [
    `Hola, soy ${v.nombre}. ${v.asunto}.`,
    `Del ${fecha(v.ingreso)} al ${fecha(v.egreso)}${v.habitacion ? `, habitación ${v.habitacion}` : ''}.`,
    `Somos ${cuantos(
      NUMEROS.reduce((t, k) => t + +v[k], 0),
      'huésped',
      'huéspedes',
    )}: ${[
      cuantos(+v.mayores, 'mayor', 'mayores'),
      +v.menores_2 && `${v.menores_2} hasta 2 años`,
      +v.menores_5 && `${v.menores_5} de 2 a 5 años`,
      +v.menores_6 && `${v.menores_6} desde 6 años`,
    ]
      .filter(Boolean)
      .join(', ')}.`,
    v.opciones.length && v.opciones.join('. ') + '.',
    v.procedencia && `Venimos de ${v.procedencia}.`,
    `Mi correo es ${v.correo} y mi celular ${v.celular}${v.telefono ? ` (otro: ${v.telefono})` : ''}.`,
    v.aclaraciones,
  ]
    .filter(Boolean)
    .join('\n');

function completo(f) {
  const consulta = f.dataset.enviar === 'consulta',
    c = f.elements,
    boton = $('button.lleno', f),
    general = $('.error', f);
  let intentado = false;
  if (consulta) {
    c.ingreso.min = c.egreso.min = HOY;
    $('.elegida-sacar', f).addEventListener('click', () => {
      c.habitacion.value = '';
      mostrarElegida(f);
      c.ingreso.focus();
    });
  }
  const revisar = () => {
    const e = errores(f, leer(f));
    for (const i of $$('.dato [name]', f)) marcar(f, i.name, e[i.name]);
    return e;
  };
  f.addEventListener('input', () => {
    if (consulta) {
      const n = NUMEROS.reduce((t, k) => t + (+c[k].value || 0), 0),
        menores = n - (+c.mayores.value || 0);
      $('output', f).textContent = cuantos(n, 'huésped', 'huéspedes');
      $('.aviso-menores', f).textContent =
        esperados > menores ? `Pusiste ${cuantos(esperados, 'menor', 'menores')}: indicá en qué edades están.` : '';
      salidaDespues(c.ingreso, c.egreso);
    }
    if (intentado) revisar();
  });
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (boton.disabled) return;
    intentado = true;
    const e = revisar(),
      n = Object.keys(e).length;
    general.textContent = n ? (n === 1 ? 'Hay un dato para corregir.' : `Hay ${n} datos para corregir.`) : '';
    if (n) {
      const primera = $$('.dato.mal [name]', f)[0];
      primera.focus({ preventScroll: true });
      primera.closest('.dato').scrollIntoView({ block: 'center' });
      return;
    }
    const { sitio, ...v } = leer(f);
    boton.disabled = true;
    boton.textContent = 'Enviando…';
    let guardada = true;
    try {
      if (!sitio) await enviar({ tipo: f.dataset.enviar, ...v }); // «sitio» es una trampa: una persona no lo ve
    } catch {
      guardada = false;
    }
    boton.disabled = false;
    boton.textContent = consulta ? 'Enviar la consulta' : 'Enviar la sugerencia';
    if (!guardada && !consulta) {
      general.textContent = 'No se pudo enviar. Probá de nuevo en un rato o escribinos por WhatsApp.';
      return;
    }
    const listo = document.createElement('div'),
      h = document.createElement('h3'),
      p = document.createElement('p');
    listo.className = 'enviado';
    listo.tabIndex = -1;
    h.textContent = !guardada
      ? 'No la pudimos recibir por acá'
      : consulta
        ? `¡Gracias, ${v.nombre.split(' ')[0]}! Ya tenemos tu consulta`
        : '¡Gracias por tu sugerencia!';
    p.textContent = !guardada
      ? 'Mandala por WhatsApp: el mensaje ya está escrito con todos tus datos.'
      : consulta
        ? 'Te respondemos con la disponibilidad y la tarifa. Si querés que la veamos antes, mandala también por WhatsApp: el mensaje ya está escrito.'
        : 'La leemos nosotros mismos.';
    listo.append(h, p);
    if (consulta) {
      const a = document.createElement('a');
      a.className = 'boton lleno';
      a.href = whatsapp(mensaje(v));
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = guardada ? 'Mandarla también por WhatsApp' : 'Mandar por WhatsApp';
      listo.append(a);
    }
    if (guardada) f.replaceWith(listo);
    else {
      $('.enviado', f.parentElement)?.remove();
      f.before(listo);
    }
    listo.focus({ preventScroll: true });
    listo.scrollIntoView({ block: 'center' });
  });
}

export function consultas() {
  $$('[data-consulta]').forEach(corto);
  $$('[data-enviar]').forEach(completo);
  const f = $('#formulario');
  if (!f) return;
  try {
    const d = JSON.parse(sessionStorage.getItem(LLAVE));
    sessionStorage.removeItem(LLAVE);
    if (d) completar(f, d);
  } catch {
    /* sin datos previos */
  }
}
