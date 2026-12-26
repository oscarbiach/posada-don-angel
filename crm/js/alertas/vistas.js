import { crear, ejecutar, leer, modificar } from '../nucleo/api.js?v=a2f2d372';
import { enlaceWhatsApp, hoy, sumarDias } from '../nucleo/formato.js?v=a2f2d372';
import { icono } from '../nucleo/iconos.js?v=a2f2d372';
import { avisar, el, poner } from '../nucleo/interfaz.js?v=a2f2d372';
import { TIPOS, describir, mensaje } from './textos.js?v=a2f2d372';

export const leerAlertas = (filtro = '') => ejecutar('alertas' + filtro, { dia: hoy() });

async function marcar(a, estado, dias, texto, alCambiar) {
  const datos = { estado, hasta: dias ? sumarDias(hoy(), dias) : null };
  const [previo] = await leer(`seguimientos?select=*&clave=eq.${encodeURIComponent(a.clave)}`);
  const guardado = await (previo
    ? modificar('seguimientos', previo, datos)
    : crear('seguimientos', { ...datos, clave: a.clave, tipo: a.tipo, huesped_id: a.huesped_id, estadia_id: a.estadia_id }));
  dispatchEvent(new Event('alertas-cambiaron'));
  // Pospuesta hasta hoy vuelve a aparecer enseguida: así se deshace sin borrar nada.
  avisar(texto, false, {
    texto: 'Deshacer',
    hacer: async () => {
      try {
        await modificar('seguimientos', guardado, { estado: 'pospuesto', hasta: hoy() });
        dispatchEvent(new Event('alertas-cambiaron'));
        alCambiar();
      } catch (e) {
        avisar(e.message, true);
      }
    },
  });
}

// Versión de una línea para la ficha del huésped.
export function avisoFicha(a, alCambiar) {
  const [titulo, detalle] = describir(a, hoy()),
    [, ico, tono] = TIPOS[a.tipo],
    m = mensaje(a),
    wa = m && enlaceWhatsApp(a.datos.celular_pais || '+54', a.datos.celular);
  return el(
    'li',
    { clase: tono },
    icono(ico),
    el('div', {}, el('strong', {}, titulo), el('span', { clase: 'suave' }, ` · ${detalle}`)),
    wa &&
      el(
        'a',
        { clase: 'boton chico verde', href: `${wa}?text=${encodeURIComponent(m)}`, target: '_blank', rel: 'noopener' },
        icono('mensaje'),
        'Escribir',
      ),
    el(
      'button',
      {
        clase: 'boton chico',
        onclick: async (ev) => {
          const b = ev.currentTarget;
          b.disabled = true;
          try {
            await marcar(a, 'hecho', 0, 'Listo, no vuelve a aparecer', alCambiar);
            alCambiar();
          } catch (e) {
            avisar(e.message, true);
            b.disabled = false;
          }
        },
      },
      icono('listo'),
      'Ya me ocupé',
    ),
  );
}

export function tarjetaAlerta(a, alCambiar, conNombre = true) {
  const [titulo, detalle] = describir(a, hoy()),
    [, ico, tono] = TIPOS[a.tipo],
    m = mensaje(a),
    wa = m && enlaceWhatsApp(a.datos.celular_pais || '+54', a.datos.celular);
  const al =
    (...x) =>
    async (ev) => {
      const b = ev.currentTarget;
      b.disabled = true;
      try {
        await marcar(a, ...x, alCambiar);
        alCambiar();
      } catch (e) {
        avisar(e.message, true);
        b.disabled = false;
      }
    };
  return el(
    'li',
    { clase: 'alerta ' + tono },
    el('span', { clase: 'alerta-icono' }, icono(ico)),
    el(
      'div',
      { clase: 'alerta-texto' },
      conNombre && el('a', { href: `#/huesped/${a.huesped_id}` }, a.huesped),
      el('strong', {}, titulo),
      el('span', { clase: 'suave' }, detalle),
    ),
    el(
      'div',
      { clase: 'alerta-acciones' },
      wa &&
        el(
          'a',
          { clase: 'boton chico verde', href: `${wa}?text=${encodeURIComponent(m)}`, target: '_blank', rel: 'noopener' },
          icono('mensaje'),
          'Escribir',
        ),
      el(
        'button',
        {
          clase: 'boton chico',
          title: 'Ya está resuelto: no vuelve a aparecer',
          onclick: al('hecho', 0, 'Listo, no vuelve a aparecer'),
        },
        icono('listo'),
        'Ya me ocupé',
      ),
      el(
        'button',
        {
          clase: 'boton chico',
          title: 'Se esconde y vuelve a aparecer en una semana',
          onclick: al('pospuesto', 7, 'Te la recuerdo en una semana'),
        },
        icono('reloj'),
        'Recordar en 7 días',
      ),
      el(
        'button',
        { clase: 'enlace', title: 'No corresponde: no vuelve a aparecer', onclick: al('descartado', 0, 'Descartada') },
        'No hace falta',
      ),
    ),
  );
}

let elegido = '';
export async function vistaAlertas(raiz) {
  const todas = await leerAlertas();
  const recargar = () => vistaAlertas(raiz),
    cuenta = (t) => todas.filter((a) => a.tipo === t).length;
  if (elegido && !cuenta(elegido)) elegido = '';
  const tipos = Object.keys(TIPOS).filter(cuenta);
  const elegir = (t) => () => {
    elegido = t;
    recargar();
  };
  poner(
    raiz,
    el(
      'div',
      { clase: 'encabezado' },
      el('div', {}, el('h1', {}, 'Alertas'), el('p', { clase: 'suave' }, 'Son avisos para ustedes. Ningún mensaje sale solo.')),
    ),
    todas.length
      ? [
          el(
            'div',
            { clase: 'filtros', role: 'group', 'aria-label': 'Tipo de alerta' },
            el(
              'button',
              { clase: 'ficha-filtro', 'aria-pressed': String(!elegido), onclick: elegir('') },
              `Todas ${todas.length}`,
            ),
            tipos.map((t) =>
              el(
                'button',
                { clase: 'ficha-filtro ' + TIPOS[t][2], 'aria-pressed': String(elegido === t), onclick: elegir(t) },
                icono(TIPOS[t][1]),
                `${TIPOS[t][0]} ${cuenta(t)}`,
              ),
            ),
          ),
          tipos
            .filter((t) => !elegido || t === elegido)
            .map((t) => {
              const l = todas.filter((a) => a.tipo === t),
                n = elegido ? l.length : 5;
              return el(
                'section',
                {},
                el('h2', {}, TIPOS[t][0]),
                el(
                  'ul',
                  { clase: 'alertas' },
                  l.slice(0, n).map((a) => tarjetaAlerta(a, recargar)),
                ),
                l.length > n && el('button', { clase: 'boton', onclick: elegir(t) }, `Ver las ${l.length}`),
              );
            }),
        ]
      : el(
          'div',
          { clase: 'vacio' },
          icono('listo'),
          el('h2', {}, 'Todo al día'),
          el('p', {}, 'No hay nada para seguir por ahora.'),
        ),
  );
}
