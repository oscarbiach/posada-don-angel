// Consultas y sugerencias que llegan desde la página web, propuestas y tarifas.
import { leer, modificar } from '../nucleo/api.js?v=bc03ecee';
import { enlaceWhatsApp, fecha, noches } from '../nucleo/formato.js?v=bc03ecee';
import { icono } from '../nucleo/iconos.js?v=bc03ecee';
import { avisar, el, poner } from '../nucleo/interfaz.js?v=bc03ecee';
import { nuevaReserva, verFecha } from '../estadias/vistas.js?v=bc03ecee';
import { leerHabitaciones } from '../estadias/formulario.js?v=bc03ecee';
import { ESCALERA, sugerir } from './calculos.js?v=bc03ecee';
import { armarPropuesta, editarTextoFijo, ocupadasEntre } from './propuesta.js?v=bc03ecee';
import { leerTarifas, panelTarifas } from './tarifas.js?v=bc03ecee';

const VISTAS = [
  ['nuevas', 'Sin responder'],
  ['respondidas', 'Respondidas'],
  ['sugerencias', 'Sugerencias'],
  ['tarifas', 'Tarifas'],
];
let vista = 'nuevas';
const contar = (tipo) => async () =>
  (await leer(`consultas?select=id&tipo=eq.${tipo}&estado=eq.nueva&archivado_en=is.null&limit=200`)).length;
export const contarNuevas = contar('consulta');
export const contarSugerencias = contar('sugerencia');

const cuando = (iso) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}, ${d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}`;
};
const grupo = (c) =>
  [
    `${c.mayores} ${c.mayores === 1 ? 'mayor' : 'mayores'}`,
    c.menores_2 && `${c.menores_2} hasta 2 años`,
    c.menores_5 && `${c.menores_5} de 2 a 5 años`,
    c.menores_6 && `${c.menores_6} desde 6 años`,
  ]
    .filter(Boolean)
    .join(', ');
const nombres = (l) => l.map((h) => h.nombre).join(' + ');

export async function vistaConsultas(raiz) {
  const repintar = () => vistaConsultas(raiz),
    [todas, tarifas, habitaciones] = await Promise.all([
      leer('consultas?select=*&archivado_en=is.null&order=creado_en.desc&limit=300'),
      leerTarifas(),
      leerHabitaciones(),
    ]);
  const de = {
    nuevas: todas.filter((c) => c.tipo === 'consulta' && c.estado === 'nueva'),
    respondidas: todas.filter((c) => c.tipo === 'consulta' && c.estado !== 'nueva'),
    sugerencias: todas.filter((c) => c.tipo === 'sugerencia'),
  };
  const y = (f) => async () => {
    try {
      if (await f()) {
        repintar();
        dispatchEvent(new Event('alertas-cambiaron'));
      }
    } catch (e) {
      avisar(e.message, true);
    }
  };
  const cambiar = (c, datos, texto) =>
    y(async () => {
      const r = await modificar('consultas', c, datos);
      avisar(texto);
      return r;
    });
  const reservar = (c) =>
    y(async () => {
      const r = await nuevaReserva({
        ingreso: c.ingreso,
        egreso: c.egreso,
        habitacion_id: habitaciones.find((h) => h.nombre === c.habitacion)?.id ?? '',
        cantidad_personas: c.total,
        menores: c.total - c.mayores || null,
        canal: 'Página web',
        observaciones: [c.opciones.join('. '), c.aclaraciones].filter(Boolean).join('\n') || null,
        persona: { nombre: c.nombre, celular: c.celular, correo: c.correo, ciudad: c.procedencia },
      });
      return r && modificar('consultas', c, { estado: 'cerrada', estadia_id: r.id });
    });
  const contacto = (c) => {
    const wa = c.celular && enlaceWhatsApp('+54', c.celular);
    return el(
      'p',
      { clase: 'consulta-contacto' },
      c.correo && el('a', { href: `mailto:${encodeURIComponent(c.correo).replace('%40', '@')}` }, c.correo),
      wa && el('a', { href: wa, target: '_blank', rel: 'noopener' }, `WhatsApp ${c.celular}`),
      c.telefono && el('a', { href: `tel:${c.telefono.replace(/[^\d+]/g, '')}` }, `Otro teléfono: ${c.telefono}`),
    );
  };
  const tarjeta = (c) => {
    const lugar = el('p', { clase: 'consulta-lugar', role: 'status' }, 'Buscando qué hay libre…'),
      sinEscalera = c.opciones.includes(ESCALERA);
    if (c.estado === 'nueva')
      ocupadasEntre(c.ingreso, c.egreso)
        .then((o) => {
          const l = sugerir({ personas: c.total, sinEscalera }, habitaciones, o),
            pedida = c.habitacion && habitaciones.find((h) => h.nombre === c.habitacion);
          lugar.replaceChildren(
            icono(l.length ? 'cama' : 'tachar'),
            el(
              'span',
              {},
              el(
                'b',
                {},
                l.length ? `Para ofrecer: ${l.slice(0, 4).map(nombres).join(', ')}` : 'No hay lugar para todos en esas fechas',
              ),
              sinEscalera && ' (solo planta baja)',
              pedida &&
                ` · Preguntó por la ${pedida.nombre}, que está ${o.has(pedida.id) ? 'ocupada' : 'libre'}${sinEscalera && !pedida.planta_baja ? ', pero va por escalera' : ''}`,
            ),
          );
          lugar.classList.toggle('sin-lugar', !l.length);
        })
        .catch((e) => {
          lugar.textContent = e.message;
        });
    const n = noches(c.ingreso, c.egreso);
    return el(
      'li',
      { clase: 'tarjeta-consulta' },
      el(
        'div',
        { clase: 'consulta-cabeza' },
        el('h3', {}, c.nombre),
        el('span', { clase: 'suave' }, cuando(c.creado_en)),
        c.estado === 'cerrada' && el('span', { clase: 'insignia verde' }, 'Con reserva'),
      ),
      el(
        'p',
        { clase: 'consulta-fechas' },
        el('strong', {}, `${fecha(c.ingreso)} al ${fecha(c.egreso)}`),
        ` · ${n} ${n === 1 ? 'noche' : 'noches'} · ${c.total} ${c.total === 1 ? 'huésped' : 'huéspedes'} (${grupo(c)})`,
      ),
      c.opciones.length > 0 &&
        el(
          'p',
          { clase: 'insignias' },
          c.opciones.map((o) => el('span', { clase: 'insignia ' + (o === ESCALERA || /vidente/.test(o) ? 'rojo' : 'azul') }, o)),
        ),
      c.asunto && c.asunto !== 'Disponibilidad y tarifa' && el('p', {}, el('b', {}, c.asunto)),
      c.aclaraciones && el('p', { clase: 'consulta-texto' }, c.aclaraciones),
      c.procedencia && el('p', { clase: 'suave' }, `Viene de ${c.procedencia}`),
      contacto(c),
      c.estado === 'nueva' && lugar,
      c.propuesta && el('details', {}, el('summary', {}, 'Ver la propuesta que se le hizo'), el('pre', {}, c.propuesta)),
      el(
        'div',
        { clase: 'acciones' },
        c.estado !== 'cerrada' &&
          el(
            'button',
            { clase: `boton chico ${c.estado === 'nueva' ? 'principal' : ''}`, onclick: y(() => armarPropuesta(c)) },
            c.propuesta ? 'Rehacer la propuesta' : 'Armar propuesta',
          ),
        c.estado !== 'cerrada' && el('button', { clase: 'boton chico', onclick: reservar(c) }, 'Pasar a reserva'),
        c.estadia_id && el('button', { clase: 'boton chico', onclick: () => verFecha(c.ingreso) }, 'Ver en Ocupación'),
        c.estado === 'nueva'
          ? el(
              'button',
              { clase: 'enlace', onclick: cambiar(c, { estado: 'respondida' }, 'Marcada como respondida') },
              'Ya le respondí',
            )
          : c.estado === 'respondida' &&
              el(
                'button',
                { clase: 'enlace', onclick: cambiar(c, { estado: 'nueva' }, 'Volvió a «Sin responder»') },
                'Marcar sin responder',
              ),
        archivar(c),
      ),
    );
  };
  const archivar = (c) =>
    el(
      'button',
      {
        clase: 'enlace',
        onclick: () =>
          confirm(`¿Archivar lo que mandó ${c.nombre}? Deja de verse acá, pero queda guardado.`) &&
          cambiar(c, { archivado_en: new Date().toISOString() }, 'Archivada')(),
      },
      'Archivar',
    );
  const sugerencia = (c) =>
    el(
      'li',
      { clase: 'tarjeta-consulta' },
      el(
        'div',
        { clase: 'consulta-cabeza' },
        el('h3', {}, c.nombre),
        el('span', { clase: 'suave' }, cuando(c.creado_en)),
        c.estado === 'nueva' && el('span', { clase: 'insignia azul' }, 'Nueva'),
      ),
      el('p', { clase: 'consulta-texto' }, c.aclaraciones),
      contacto(c),
      el(
        'div',
        { clase: 'acciones' },
        c.estado === 'nueva' &&
          el(
            'button',
            { clase: 'boton chico', onclick: cambiar(c, { estado: 'respondida' }, 'Marcada como leída') },
            'Ya la leí',
          ),
        archivar(c),
      ),
    );
  const lista = (l, dibujar, vacio) =>
    l.length ? el('ul', { clase: 'consultas' }, l.map(dibujar)) : el('p', { clase: 'nota' }, vacio);
  poner(
    raiz,
    el(
      'div',
      { clase: 'encabezado' },
      el('h1', {}, 'Consultas'),
      el(
        'div',
        { clase: 'acciones' },
        el('button', { clase: 'boton', onclick: y(editarTextoFijo) }, 'Texto fijo'),
        el('button', { clase: 'boton principal', onclick: y(() => armarPropuesta()) }, icono('mas'), 'Nueva propuesta'),
      ),
    ),
    el(
      'div',
      { clase: 'segmentos', role: 'group', 'aria-label': 'Qué ver' },
      VISTAS.map(([k, t]) => {
        const n = k === 'sugerencias' ? de[k].filter((c) => c.estado === 'nueva').length : k === 'nuevas' ? de[k].length : 0;
        return el(
          'button',
          {
            'aria-pressed': String(vista === k),
            onclick: () => {
              vista = k;
              repintar();
            },
          },
          n ? `${t} (${n})` : t,
        );
      }),
    ),
    vista === 'tarifas'
      ? panelTarifas(tarifas, repintar)
      : vista === 'sugerencias'
        ? lista(
            de.sugerencias,
            sugerencia,
            'Todavía no hay sugerencias. Se dejan desde la página web, en «Tu opinión nos sirve».',
          )
        : lista(
            de[vista],
            tarjeta,
            vista === 'nuevas'
              ? 'No hay consultas sin responder. Llegan solas desde el formulario de la página web.'
              : 'Todavía no hay consultas respondidas.',
          ),
  );
}
