// Colores del calendario: los generales (uno por estado, iguales para los dos dueños) y la paleta para una reserva puntual.
import { crear, leer, modificar } from '../nucleo/api.js?v=edcc94a6';
import { abrirFormulario, el } from '../nucleo/interfaz.js?v=edcc94a6';
import { SENALES, seParecen, tinta } from './estados.js?v=edcc94a6';

const LLAVE = 'posada.colores',
  raiz = document.documentElement;
const token = (n) => getComputedStyle(raiz).getPropertyValue(n).trim().toLowerCase();
// Los de fábrica viven en tema.css. Se leen antes de aplicar los elegidos.
const originales = Object.fromEntries(Object.keys(SENALES).map((k) => [k, token('--est-' + k)]));
const PALETA = ['Rojo', 'Naranja', 'Amarillo', 'Verde', 'Celeste', 'Azul', 'Violeta', 'Rosa'];
const paleta = () => PALETA.map((nombre, i) => [token(`--reserva-${i + 1}`), nombre]);
const HEX = /^#[0-9a-f]{6}$/;

let elegidos = {};
function aplicar(c) {
  elegidos = Object.fromEntries(Object.entries(c || {}).filter(([k, v]) => SENALES[k] && HEX.test(v)));
  for (const k of Object.keys(SENALES)) {
    if (elegidos[k]) {
      raiz.style.setProperty('--est-' + k, elegidos[k]);
      raiz.style.setProperty('--tin-' + k, tinta(elegidos[k]));
    } else {
      raiz.style.removeProperty('--est-' + k);
      raiz.style.removeProperty('--tin-' + k);
    }
  }
  localStorage.setItem(LLAVE, JSON.stringify(elegidos));
}
try {
  aplicar(JSON.parse(localStorage.getItem(LLAVE) || '{}'));
} catch {
  aplicar({});
}
const leerGuardado = async () => (await leer('ajustes_crm?select=*&clave=eq.colores'))[0];
export async function cargarColores() {
  try {
    aplicar((await leerGuardado())?.valor);
  } catch {
    /* quedan los últimos conocidos */
  }
}

export async function cambiarColores() {
  const guardado = await leerGuardado();
  aplicar(guardado?.valor);
  const estados = Object.entries(SENALES);
  return abrirFormulario({
    titulo: 'Colores del calendario',
    listo: 'Colores guardados',
    valores: { ...originales, ...elegidos },
    grupos: [
      {
        campos: estados.map(([k, s]) => ({
          clave: k,
          texto: s.nombre,
          tipo: 'color',
          ayuda: s.detalle,
          aviso: (v, d) => {
            const otro = estados.find(([o]) => o !== k && seParecen(v, d[o]));
            return otro && `Se parece mucho a «${otro[1].nombre}».`;
          },
        })),
      },
    ],
    extra: (_, ayudas) =>
      el(
        'div',
        { clase: 'extra' },
        el('p', { clase: 'suave' }, 'Se cambian para los dos usuarios. Cada estado conserva su dibujo.'),
        el(
          'button',
          {
            clase: 'boton chico',
            type: 'button',
            onclick: () => {
              for (const [k] of estados) ayudas.poner(k, originales[k]);
              ayudas.revisar();
            },
          },
          'Volver a los colores originales',
        ),
      ),
    alGuardar: async (d) => {
      const valor = Object.fromEntries(estados.map(([k]) => [k, d[k]]).filter(([k, v]) => v !== originales[k]));
      const r = guardado
        ? await modificar('ajustes_crm', guardado, { valor })
        : await crear('ajustes_crm', { clave: 'colores', valor });
      aplicar(valor);
      return r;
    },
  });
}

// Casilla para darle un color propio a una reserva. Vacío: el del estado.
export function campoColor(comunes, inicial) {
  const valor = el('input', { type: 'hidden', name: comunes.name, value: inicial || '' });
  // El id va en el grupo: si fuera del primer botón, tocar el título de la casilla borraría el color elegido.
  const grupo = el('div', { id: comunes.id, clase: 'muestras', role: 'group', 'aria-label': 'Color de esta reserva' });
  const otro = el('input', {
    type: 'color',
    id: comunes.id + '-otro',
    'aria-label': 'Otro color',
    onchange: () => elegir(otro.value),
  });
  function elegir(c) {
    valor.value = c;
    pintar();
    valor.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function pintar() {
    const p = paleta(),
      propio = valor.value && !p.some(([c]) => c === valor.value);
    otro.value = valor.value || originales.reservada;
    grupo.replaceChildren(
      el(
        'button',
        {
          type: 'button',
          clase: 'boton chico',
          'aria-pressed': String(!valor.value),
          onclick: () => elegir(''),
        },
        'El del estado',
      ),
      el('label', { clase: 'boton chico otro-color' + (propio ? ' elegido' : ''), for: otro.id }, 'Otro', otro),
      ...p.map(([c, nombre]) =>
        el('button', {
          type: 'button',
          clase: 'color-reserva',
          style: `--muestra:${c};--tilde:${tinta(c)}`,
          'aria-label': nombre,
          title: nombre,
          'aria-pressed': String(valor.value === c),
          onclick: () => elegir(c),
        }),
      ),
    );
  }
  pintar();
  return el('div', { clase: 'campo-color' }, valor, grupo);
}
