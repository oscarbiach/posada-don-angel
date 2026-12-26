// Fichas que podrían ser la misma persona. El sistema propone; los dueños deciden, y una unión se puede deshacer.
import { crear, ejecutar, leer } from '../nucleo/api.js?v=edcc94a6';
import { fecha, nombreCompleto } from '../nucleo/formato.js?v=edcc94a6';
import { icono } from '../nucleo/iconos.js?v=edcc94a6';
import { avisar, el, poner } from '../nucleo/interfaz.js?v=edcc94a6';
import { queda } from './comparar-fichas.js?v=edcc94a6';

const DE_A = 10;
let cuantas = DE_A;
export async function vistaRepetidas(raiz) {
  const [pares, unidas] = await Promise.all([
    ejecutar('posibles_repetidas', {}),
    leer(
      'huespedes?select=id,apellido,nombre,archivado_en,datos_extra&datos_extra->union=not.is.null&order=archivado_en.desc&limit=10',
    ),
  ]);
  const recargar = () => vistaRepetidas(raiz);
  const y = (f, texto) => async (ev) => {
    const b = ev.currentTarget;
    b.disabled = true;
    try {
      await f();
      avisar(texto);
      await recargar();
    } catch (e) {
      avisar(e.message, true);
      b.disabled = false;
    }
  };
  const ficha = (h) =>
    el(
      'div',
      { clase: 'par-ficha' },
      el('a', { href: `#/huesped/${h.id}` }, nombreCompleto(h)),
      el(
        'span',
        { clase: 'suave' },
        `${h.estadias} ${h.estadias === 1 ? 'estadía' : 'estadías'}${h.ultima ? ` · última ${fecha(h.ultima)}` : ''}`,
      ),
      el(
        'span',
        { clase: 'suave' },
        [
          h.habitaciones?.length && `Habitación ${h.habitaciones.join(', ')}`,
          h.personas && `${h.personas} pers.`,
          h.celular,
          h.ciudad,
        ]
          .filter(Boolean)
          .join(' · '),
      ),
    );
  const par = (p) => {
    const [va, vuelve] = queda(p.a, p.b);
    return el(
      'li',
      { clase: 'par' },
      el('span', { clase: 'insignia ' + ['', 'verde', 'azul', ''][p.nivel] }, p.motivo),
      el('div', { clase: 'par-fichas' }, ficha(p.a), ficha(p.b)),
      el(
        'div',
        { clase: 'acciones' },
        el(
          'button',
          {
            clase: 'boton principal chico',
            onclick: y(
              () => ejecutar('unir_huespedes', { origen: vuelve.id, destino: va.id }),
              `Unidas en la ficha de ${nombreCompleto(va)}`,
            ),
          },
          'Es la misma persona',
        ),
        el(
          'button',
          {
            clase: 'boton chico',
            onclick: y(
              () => crear('seguimientos', { clave: p.clave, tipo: 'repetida', huesped_id: p.a.id, estado: 'descartado' }),
              'Quedan separadas',
            ),
          },
          'Son distintas',
        ),
      ),
    );
  };
  poner(
    raiz,
    el('a', { href: '#/huespedes', clase: 'volver' }, '← Huéspedes'),
    el(
      'div',
      {},
      el('h1', {}, 'Fichas repetidas'),
      el(
        'p',
        { clase: 'suave' },
        'En el Excel la misma persona puede estar anotada de varias formas. Al unir dos fichas, queda la más completa con las estadías de las dos. Si no estás seguro, dejala para después.',
      ),
    ),
    el(
      'p',
      { clase: 'cuenta', role: 'status' },
      pares.length
        ? `${pares.length} ${pares.length === 1 ? 'par para revisar' : 'pares para revisar'}`
        : 'No quedan pares para revisar.',
    ),
    pares.length > 0 && el('ul', { clase: 'pares' }, pares.slice(0, cuantas).map(par)),
    pares.length > cuantas &&
      el(
        'button',
        {
          clase: 'boton',
          onclick: () => {
            cuantas += DE_A;
            recargar();
          },
        },
        'Ver más',
      ),
    unidas.length > 0 &&
      el(
        'section',
        {},
        el('h2', {}, 'Últimas uniones'),
        el(
          'ul',
          { clase: 'lista' },
          unidas.map((h) =>
            el(
              'li',
              { clase: 'con-accion' },
              el(
                'a',
                { href: `#/huesped/${h.datos_extra.union.destino}` },
                el('strong', {}, nombreCompleto(h)),
                el('span', { clase: 'suave' }, 'Ver la ficha que quedó'),
              ),
              el(
                'button',
                { clase: 'boton chico', onclick: y(() => ejecutar('separar_huesped', { origen: h.id }), 'Fichas separadas') },
                icono('volver'),
                'Separar',
              ),
            ),
          ),
        ),
      ),
  );
}
