// El viaje de cada huésped (en su ficha) y el mapa de dónde vienen todos (#/origenes).
import { leer, leerConTotal, modificar } from '../nucleo/api.js?v=edcc94a6';
import { nombreCompleto, normalizar } from '../nucleo/formato.js?v=edcc94a6';
import { barras } from '../nucleo/graficos.js?v=edcc94a6';
import { icono } from '../nucleo/iconos.js?v=edcc94a6';
import { avisar, el, poner } from '../nucleo/interfaz.js?v=edcc94a6';
import { filtrarPorCiudad } from '../huespedes/lista.js?v=edcc94a6';
import { agrupar, duracion, origen, salida } from './calculos.js?v=edcc94a6';
import { LOCALIDADES } from './localidades.js?v=edcc94a6';
import { mapaOrigenes } from './mapa.js?v=edcc94a6';

const EXTRANJERAS = ['Uruguay', 'Chile'];
const numero = (n) => n.toLocaleString('es-AR');
const cantidad = (n, uno, varios) => `${numero(n)} ${n === 1 ? uno : varios}`;

async function guardarOrigen(id, { ciudad, provincia }) {
  const [h] = await leer(`huespedes?id=eq.${id}&select=*`);
  const afuera = EXTRANJERAS.includes(provincia);
  const cambios = afuera ? { ciudad, provincia: null, pais: provincia } : { ciudad, provincia };
  // Si había otra ciudad escrita, queda anotada: esta es solo la más cercana para calcular el viaje.
  if (h.ciudad && normalizar(h.ciudad) !== normalizar(ciudad))
    cambios.observaciones = [h.observaciones, `Ciudad anotada antes: ${h.ciudad}`].filter(Boolean).join('\n');
  await modificar('huespedes', h, cambios);
}

const conAviso = (accion) => async (ev) => {
  const boton = ev.currentTarget;
  boton.disabled = true;
  try {
    await accion();
  } catch (e) {
    avisar(e.message, true);
    boton.disabled = false;
  }
};

function elegirCiudad(h, alCambiar, texto = 'Elegí la ciudad') {
  const ordenadas = [...LOCALIDADES].sort((a, b) => a.ciudad.localeCompare(b.ciudad, 'es'));
  const guardar = async (ev) => {
    const l = ordenadas[ev.target.value];
    if (!l) return;
    try {
      await guardarOrigen(h.id, l);
      avisar(`Anotado: ${l.ciudad}`);
      alCambiar();
    } catch (e) {
      avisar(e.message, true);
    }
  };
  return el(
    'select',
    { 'aria-label': 'Ciudad de donde viene', onchange: guardar },
    el('option', { value: '' }, texto),
    ordenadas.map((l, i) => el('option', { value: i }, `${l.ciudad} (${l.provincia})`)),
  );
}

export function resumenViaje(h) {
  const o = origen(h);
  return o && `${o.seguro ? 'viene de' : 'quizás viene de'} ${o.localidad.ciudad}, ${duracion(o.localidad.minutos)} de ruta`;
}

export function tarjetaViaje(h, alCambiar) {
  const o = origen(h);
  if (!o) {
    return el(
      'section',
      { clase: 'viaje sin-origen' },
      el(
        'div',
        { clase: 'viaje-datos' },
        el('h2', {}, '¿De dónde viene?'),
        el(
          'p',
          {},
          h.ciudad
            ? `${h.ciudad} no está entre las ciudades con distancia calculada. Podés elegir la más cercana: la que escribiste queda en observaciones.`
            : 'Con la ciudad, acá aparecen el camino, los kilómetros y a qué hora tiene que salir.',
        ),
        elegirCiudad(h, alCambiar),
      ),
    );
  }
  const { localidad: l, seguro, prefijo } = o,
    s = salida(l.minutos);
  return el(
    'section',
    { clase: 'viaje' },
    el(
      'div',
      { clase: 'viaje-datos' },
      el('h2', {}, `${seguro ? 'Viene' : 'Quizás viene'} de ${l.ciudad}`),
      el(
        'dl',
        {},
        el('div', {}, el('dt', {}, 'Por ruta'), el('dd', {}, `${numero(l.km)} km`)),
        el('div', {}, el('dt', {}, 'Manejando'), el('dd', {}, duracion(l.minutos))),
        el(
          'div',
          {},
          el('dt', {}, 'Para llegar a las 13'),
          el('dd', {}, `Salir ${s.vispera ? 'el día antes, ' : ''}a las ${s.hora}`),
        ),
      ),
      el('p', { clase: 'viaje-nota' }, 'La hora de salida cuenta 20 minutos de parada cada 3 horas.'),
      !seguro &&
        el(
          'div',
          { clase: 'viaje-pista' },
          el('p', {}, `Es una suposición: el celular empieza con ${prefijo}.`),
          el(
            'div',
            { clase: 'acciones' },
            el(
              'button',
              {
                clase: 'boton chico',
                onclick: conAviso(async () => {
                  await guardarOrigen(h.id, l);
                  avisar('Ciudad confirmada');
                  alCambiar();
                }),
              },
              icono('listo'),
              `Sí, es de ${l.ciudad}`,
            ),
            elegirCiudad(h, alCambiar, 'Es de otra ciudad'),
          ),
        ),
    ),
    mapaOrigenes([{ localidad: l, peso: 1, nota: `${l.km} km` }], { titulo: `Camino desde ${l.ciudad} hasta la posada` }),
  );
}

export async function vistaOrigenes(raiz) {
  const base = 'huespedes_resumen?archivado_en=is.null&familia=is.false';
  const [conDatos, { total }] = await Promise.all([
    leer(
      `${base}&or=(ciudad.not.is.null,celular.not.is.null)&select=id,apellido,nombre,ciudad,provincia,pais,celular_pais,celular,estadias,noches&order=apellido&limit=1000`,
    ),
    leerConTotal(`${base}&select=id&limit=1`),
  ]);
  const repintar = () => vistaOrigenes(raiz);
  const { grupos } = agrupar(conDatos),
    ubicados = grupos.reduce((t, g) => t + g.huespedes.length, 0);
  const pistas = conDatos.map((h) => ({ h, o: origen(h) })).filter(({ o }) => o && !o.seguro);
  const max = grupos[0]?.huespedes.length || 1,
    km = grupos.reduce((t, g) => t + g.localidad.km * g.huespedes.length, 0) / (ubicados || 1);
  const lejos = [...grupos].sort((a, b) => b.localidad.km - a.localidad.km)[0]?.localidad;
  const cifras = [
    ['Con ciudad o pista', `${numero(ubicados)} de ${numero(total)}`],
    ['Viajan en promedio', `${numero(Math.round(km))} km`],
    ['Vienen más de', grupos[0]?.localidad.ciudad],
    ['El viaje más largo', lejos && `${lejos.ciudad}, ${numero(lejos.km)} km`],
  ];
  poner(
    raiz,
    el('a', { href: '#/huespedes', clase: 'volver' }, '← Huéspedes'),
    el(
      'div',
      { clase: 'encabezado' },
      el(
        'div',
        {},
        el('h1', {}, 'De dónde vienen'),
        el('p', { clase: 'suave' }, 'Los caminos reales hasta la posada. Cuanto más grande el punto, más huéspedes.'),
      ),
    ),
    !grupos.length &&
      el(
        'div',
        { clase: 'vacio' },
        icono('ruta'),
        el('h2', {}, 'Todavía no hay ciudades'),
        el('p', {}, 'Cargá la ciudad o el celular en las fichas y el mapa se arma solo.'),
      ),
    grupos.length > 0 && [
      el(
        'div',
        { clase: 'origenes-mapa' },
        mapaOrigenes(
          grupos.map((g) => ({
            localidad: g.localidad,
            peso: g.huespedes.length / max,
            nota: cantidad(g.huespedes.length, 'huésped', 'huéspedes'),
          })),
          { titulo: 'Mapa con las ciudades de donde vienen los huéspedes', alTocar: (l) => filtrarPorCiudad(l.ciudad) },
        ),
      ),
      el(
        'dl',
        { clase: 'cifras' },
        cifras.map(([t, v]) => el('div', {}, el('dt', {}, t), el('dd', {}, String(v)))),
      ),
      el(
        'div',
        { clase: 'columnas' + (pistas.length ? '' : ' una') },
        el(
          'section',
          { clase: 'panel-blanco' },
          el('h2', {}, 'Por ciudad'),
          barras(grupos.slice(0, 12).map((g) => ({ nombre: g.localidad.ciudad, valor: g.huespedes.length }))),
        ),
        pistas.length > 0 &&
          el(
            'section',
            { clase: 'panel-blanco' },
            el('h2', {}, `Ciudades para confirmar (${pistas.length})`),
            el('p', { clase: 'suave' }, 'La pista sale del prefijo del celular. Confirmá solo si estás seguro.'),
            el(
              'ul',
              { clase: 'movimientos' },
              pistas.slice(0, 12).map(({ h, o }) =>
                el(
                  'li',
                  {},
                  el(
                    'a',
                    { href: `#/huesped/${h.id}` },
                    el('strong', {}, nombreCompleto(h)),
                    el('span', { clase: 'suave' }, `${o.localidad.ciudad}, por el ${o.prefijo}`),
                  ),
                  el(
                    'button',
                    {
                      clase: 'boton chico',
                      'aria-label': `Confirmar que ${nombreCompleto(h)} es de ${o.localidad.ciudad}`,
                      onclick: conAviso(async () => {
                        await guardarOrigen(h.id, o.localidad);
                        avisar('Ciudad confirmada');
                        repintar();
                      }),
                    },
                    icono('listo'),
                    'Confirmar',
                  ),
                ),
              ),
            ),
            pistas.length > 12 &&
              el('p', { clase: 'suave' }, `Quedan ${pistas.length - 12} más: aparecen a medida que confirmás.`),
          ),
      ),
    ],
    el(
      'p',
      { clase: 'suave credito' },
      'Caminos: © colaboradores de OpenStreetMap. Relieve: NASA SRTM. Los datos de los huéspedes no salen del sistema.',
    ),
  );
}
