// Fechas flojas: las próximas diez semanas y a quién invitar en cada una. Ningún mensaje sale solo.
import { crear, ejecutar } from '../nucleo/api.js?v=a2f2d372';
import { enlaceWhatsApp, fecha, hoy, nombreCompleto } from '../nucleo/formato.js?v=a2f2d372';
import { icono } from '../nucleo/iconos.js?v=a2f2d372';
import { avisar, el, poner } from '../nucleo/interfaz.js?v=a2f2d372';
import { nombreCorto } from '../alertas/textos.js?v=a2f2d372';
import { cargarContacto } from '../huespedes/contacto.js?v=a2f2d372';
import { esFloja, invitacion, libres, tramo } from './calculos.js?v=a2f2d372';

export const leerSemanas = () => ejecutar('semanas', { dia: hoy() });
const n = (x) => Number(x).toLocaleString('es-AR', { maximumFractionDigits: 0 }),
  noches = (x) => `${n(x)} ${Math.round(x) === 1 ? 'noche' : 'noches'}`;
let elegida,
  todos = false,
  bajar = false; // bajar: en pantallas angostas la gente queda debajo de las semanas
export const abrirSemana = (desde) => {
  elegida = desde;
  todos = false;
  bajar = true;
  location.hash = '#/fechas';
};

export async function vistaFechas(raiz) {
  const semanas = await leerSemanas();
  const s = semanas.find((x) => x.desde === elegida) || semanas.find(esFloja) || semanas[0];
  elegida = s.desde;
  const gente = await ejecutar('para_invitar', { dia: hoy(), desde: s.desde, hasta: s.hasta });
  const con = gente.filter((h) => enlaceWhatsApp(h.celular_pais, h.celular)),
    sin = gente.filter((h) => !con.includes(h));
  const recargar = () => vistaFechas(raiz),
    max = Math.max(1, ...semanas.map((x) => Math.max(x.reservadas, x.habitual)));
  const semana = (x) =>
    el(
      'li',
      {},
      el(
        'button',
        {
          clase: 'semana',
          'aria-pressed': String(x.desde === s.desde),
          onclick: () => {
            elegida = x.desde;
            todos = false;
            bajar = true;
            recargar();
          },
        },
        el(
          'span',
          { clase: 'semana-cabeza' },
          el('strong', {}, tramo(x.desde, x.hasta)),
          esFloja(x) && el('span', { clase: 'insignia oro' }, 'Floja'),
        ),
        el(
          'span',
          { clase: 'riel', style: `--habitual:${(x.habitual / max) * 100}%` },
          el('i', { style: `--parte:${(x.reservadas / max) * 100}%` }),
        ),
        el(
          'span',
          { clase: 'suave' },
          `${noches(x.reservadas)} ${Math.round(x.reservadas) === 1 ? 'reservada' : 'reservadas'} · en otros años, ${n(x.habitual)}`,
        ),
      ),
    );
  const persona = (h) => {
    const wa = enlaceWhatsApp(h.celular_pais, h.celular);
    return el(
      'li',
      { clase: 'invitado' },
      el(
        'div',
        {},
        el('a', { href: `#/huesped/${h.id}` }, nombreCompleto(h)),
        el(
          'span',
          { clase: 'suave' },
          `${h.veces === 1 ? 'Vino una vez' : `Vino ${h.veces} veces`} en estas fechas · última visita ${fecha(h.ultima)}`,
        ),
      ),
      el(
        'div',
        { clase: 'acciones' },
        wa
          ? [
              el(
                'a',
                {
                  clase: 'boton chico verde',
                  href: `${wa}?text=${encodeURIComponent(invitacion(nombreCorto(nombreCompleto(h)), s))}`,
                  target: '_blank',
                  rel: 'noopener',
                },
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
                      await crear('seguimientos', {
                        clave: `invitar:${h.id}:${s.desde}`,
                        tipo: 'invitar',
                        huesped_id: h.id,
                        estado: 'hecho',
                        nota: `Semana del ${tramo(s.desde, s.hasta)}`,
                      });
                      avisar('Anotado');
                      recargar();
                    } catch (e) {
                      avisar(e.message, true);
                      b.disabled = false;
                    }
                  },
                },
                'Ya le escribí',
              ),
            ]
          : el(
              'button',
              {
                clase: 'boton chico',
                onclick: async () => {
                  if (await cargarContacto(h.id)) recargar();
                },
              },
              'Cargar contacto',
            ),
      ),
    );
  };
  const visibles = todos ? sin : sin.slice(0, 8);
  poner(
    raiz,
    el('a', { href: '#/ocupacion', clase: 'volver' }, '← Ocupación'),
    el(
      'div',
      {},
      el('h1', {}, 'Fechas flojas'),
      el(
        'p',
        { clase: 'suave' },
        'La barra es lo reservado hoy. La marca es con cuántas noches terminaron esas fechas, en promedio, en los últimos cuatro años.',
      ),
    ),
    el(
      'div',
      { clase: 'fechas' },
      el('ul', { clase: 'semanas', 'aria-label': 'Semanas' }, semanas.map(semana)),
      el(
        'div',
        { clase: 'invitar' },
        el(
          'section',
          {},
          el('h2', {}, `Semana del ${tramo(s.desde, s.hasta)}`),
          el(
            'p',
            { clase: 'suave' },
            `Quedan ${noches(libres(s))} de habitación libres. Estas personas vinieron en otros años por esas fechas y no tienen nada reservado.`,
          ),
        ),
        con.length
          ? el('ul', { clase: 'lista' }, con.map(persona))
          : el(
              'p',
              { clase: 'nota' },
              gente.length
                ? 'Nadie de esas fechas tiene el celular cargado.'
                : 'No hay huéspedes de otros años para estas fechas.',
            ),
        sin.length > 0 &&
          el('section', {}, el('h3', {}, `Sin celular (${sin.length})`), el('ul', { clase: 'lista' }, visibles.map(persona))),
        visibles.length < sin.length &&
          el(
            'button',
            {
              clase: 'boton',
              onclick: () => {
                todos = true;
                recargar();
              },
            },
            `Ver los ${sin.length}`,
          ),
      ),
    ),
  );
  if (bajar && innerWidth < 1200) raiz.querySelector('.invitar').scrollIntoView();
  bajar = false;
}
