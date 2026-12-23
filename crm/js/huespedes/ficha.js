// Ficha del huésped: arriba lo que hay que saber al atenderlo; abajo, toda la historia.
import { ejecutar, leer, modificar } from '../nucleo/api.js';
import { enlaceWhatsApp, fecha, hoy, noches, nombreCompleto, soloDigitos } from '../nucleo/formato.js';
import { icono } from '../nucleo/iconos.js';
import { avisar, el, poner } from '../nucleo/interfaz.js';
import { MESES, pesos } from '../numeros/calculos.js';
import { avisoFicha, leerAlertas } from '../alertas/vistas.js';
import { TIPOS, frecuencia } from '../alertas/textos.js';
import { debe, otraTemporada, pagado, senal, temporada } from '../estadias/estados.js';
import { editarEstadia } from '../estadias/formulario.js';
import { etiqueta } from '../estadias/vistas.js';
import { editarAcompanante, editarHuesped } from './editar.js';
import { avatar, edadActual, insignias, lugar } from './insignias.js';
import { tarjetaViaje } from '../viaje/vistas.js';
import { cargarContacto, SIN_NOMBRE } from './contacto.js';
import { elegirHuesped } from './selector.js';

const dato = (t, v) => v && el('div', {}, el('dt', {}, t), el('dd', {}, v));
const cumple = (h) => {
  const d = h.cumple_dia ?? (h.fecha_nacimiento && +h.fecha_nacimiento.slice(8, 10)),
    m = h.cumple_mes ?? (h.fecha_nacimiento && +h.fecha_nacimiento.slice(5, 7));
  return d && m ? `${d} de ${MESES[m - 1].toLowerCase()}` : null;
};

// Una columna por temporada desde la primera visita: de un vistazo se ve si viene siempre, cada tanto o dejó de venir.
function historia(estadias) {
  const cuantas = new Map();
  for (const e of estadias)
    if (e.ingreso)
      cuantas.set(temporada(e.ingreso), (cuantas.get(temporada(e.ingreso)) || 0) + (noches(e.ingreso, e.egreso) || 0));
  if (cuantas.size < 2) return null;
  const primera = [...cuantas.keys()].sort()[0],
    ultima = [temporada(hoy()), ...cuantas.keys()].sort().at(-1),
    max = Math.max(...cuantas.values()),
    todas = [];
  for (let t = primera; t <= ultima; t = otraTemporada(t, 1)) todas.push(t);
  return el(
    'div',
    { clase: 'historia', role: 'img', 'aria-label': `Vino en ${cuantas.size} de ${todas.length} temporadas` },
    todas.map((t) =>
      el(
        'span',
        { title: `${t}: ${cuantas.get(t) || 0} noches` },
        el('i', { style: `--parte:${Math.max(0.12, (cuantas.get(t) || 0) / max)}`, clase: cuantas.has(t) ? 'vino' : '' }),
        t.slice(2, 4),
      ),
    ),
  );
}

export async function vistaFicha(raiz, id) {
  const [[h], [r], alertas, seguimientos] = await Promise.all([
    leer(
      `huespedes?id=eq.${id}&select=*,acompanantes(*),estadias(*,habitaciones(nombre),ingresos(id,fecha,anio,mes,cobrado,vinculo,archivado_en))`,
    ),
    leer(`huespedes_resumen?select=*&id=eq.${id}`),
    leerAlertas(`?huesped_id=eq.${id}`),
    leer(`seguimientos?select=*&huesped_id=eq.${id}&tipo=neq.repetida&order=modificado_en.desc&limit=20`),
  ]);
  if (!h) {
    poner(raiz, el('p', {}, 'No se encontró este huésped.'), el('a', { href: '#/huespedes' }, 'Volver a huéspedes'));
    return;
  }
  const recargar = () => vistaFicha(raiz, id),
    y = (f) => async () => {
      if (await f()) recargar();
    };
  const dia = hoy();
  const acomp = h.acompanantes.filter((a) => !a.archivado_en),
    est = h.estadias.filter((e) => !e.archivado_en).sort((a, b) => (b.ingreso || '').localeCompare(a.ingreso || ''));
  const wa = enlaceWhatsApp(h.celular_pais, h.celular);
  const archivar = (tabla, x, texto) => async () => {
    if (!confirm(texto)) return;
    try {
      await modificar(tabla, x, { archivado_en: new Date().toISOString() });
      avisar('Archivado');
      if (tabla === 'huespedes') location.hash = '#/huespedes';
      else recargar();
    } catch (e) {
      avisar(e.message, true);
    }
  };
  const unir = async () => {
    const otra = await elegirHuesped({
      titulo: 'Unir con otra ficha',
      texto: `Elegí la ficha que va a quedar. Recibe las estadías y los acompañantes de ${nombreCompleto(h)}.`,
      excluir: h.id,
    });
    if (
      !otra ||
      !confirm(
        `¿Unir ${nombreCompleto(h)} con ${nombreCompleto(otra)}? Queda la ficha de ${nombreCompleto(otra)}, con sus datos y los que le falten. La otra se archiva.`,
      )
    )
      return;
    try {
      await ejecutar('unir_huespedes', { origen: h.id, destino: otra.id });
      avisar('Fichas unidas');
      location.hash = `#/huesped/${otra.id}`;
    } catch (e) {
      avisar(e.message, true);
    }
  };
  const cuentan = est.filter((e) => !['cancelada', 'consulta'].includes(e.estado)),
    total = Number(r?.cobrado || 0),
    deben = est.reduce((t, e) => t + debe(e), 0);
  const promedio = r?.noches && total ? total / r.noches : 0;
  const cifras = [
    ['Estadías', r?.estadias ?? 0],
    ['Noches', r?.noches ?? 0],
    ['Última visita', r?.ultima ? fecha(r.ultima) : 'Todavía no vino'],
    ['Pagó en total', total ? pesos(total) : 'Sin datos'],
    ['Promedio por noche', promedio ? pesos(promedio) : 'Sin datos'],
    ['Vuelve', r?.cada_dias ? frecuencia(r.cada_dias) : 'Vino una vez'],
    ['Habitación más usada', r?.habitacion ? `N.º ${r.habitacion}` : 'Sin datos'],
    ['Grupo más grande', r?.personas ? `${r.personas} ${r.personas === 1 ? 'persona' : 'personas'}` : 'Sin datos'],
  ];
  const linea = (e) => {
    const n = noches(e.ingreso, e.egreso),
      p = pagado(e),
      falta = debe(e),
      auto = (e.ingresos || []).some((i) => !i.archivado_en && i.vinculo === 'automatico');
    const plata = p
      ? `${pesos(p)} cobrado${auto ? ' (vinculado por nombre y fecha)' : ''}`
      : e.importe_total
        ? `${pesos(e.importe_total)}${e.importe_origen === 'nota' ? ' (leído de la nota)' : ' acordado'}`
        : null;
    return el(
      'li',
      { clase: 'hito ' + senal(e) },
      el(
        'button',
        { onclick: y(() => editarEstadia(e, h)) },
        el(
          'span',
          { clase: 'hito-cabeza' },
          el('strong', {}, `${fecha(e.ingreso)} al ${fecha(e.egreso)}`),
          etiqueta(e),
          falta > 0 && el('span', { clase: 'insignia rojo' }, `Falta ${pesos(falta)}`),
        ),
        el(
          'span',
          { clase: 'suave' },
          [
            e.habitaciones ? `Habitación ${e.habitaciones.nombre}` : 'Sin habitación',
            n && `${n} ${n === 1 ? 'noche' : 'noches'}`,
            e.cantidad_personas && `${e.cantidad_personas} pers.`,
            e.menores && `${e.menores} ${e.menores === 1 ? 'menor' : 'menores'}`,
            e.canal,
          ]
            .filter(Boolean)
            .join(' · '),
        ),
        plata && el('span', { clase: 'hito-plata' }, plata),
        e.anotacion_planilla && el('span', { clase: 'detalle corto suave' }, e.anotacion_planilla),
        e.observaciones && el('span', { clase: 'detalle' }, e.observaciones),
      ),
    );
  };
  const porTemporada = Map.groupBy
    ? Map.groupBy(est, (e) => (e.ingreso ? temporada(e.ingreso) : 'Sin fecha'))
    : est.reduce((m, e) => {
        const t = e.ingreso ? temporada(e.ingreso) : 'Sin fecha';
        return m.set(t, [...(m.get(t) || []), e]);
      }, new Map());
  const temporadas = [...porTemporada],
    enTemporada = ([t, l]) =>
      el(
        'div',
        { clase: 'temporada' },
        el('h3', {}, t === 'Sin fecha' ? t : `Temporada ${t}`),
        el('ol', { clase: 'linea-tiempo' }, l.map(linea)),
      );
  poner(
    raiz,
    el('a', { href: '#/huespedes', clase: 'volver' }, '← Huéspedes'),
    el(
      'section',
      { clase: 'ficha-cabeza' },
      avatar(h, true),
      el(
        'div',
        {},
        el('h1', {}, nombreCompleto(h)),
        el('p', {}, [lugar(h), cumple(h) && `cumple el ${cumple(h)}`].filter(Boolean).join(' · ')),
        r && insignias(r),
      ),
      el(
        'div',
        { clase: 'acciones' },
        wa && el('a', { clase: 'boton verde', href: wa, target: '_blank', rel: 'noopener' }, icono('mensaje'), 'WhatsApp'),
        (h.celular || h.telefono) &&
          el(
            'a',
            {
              clase: 'boton',
              href: `tel:${h.celular ? h.celular_pais + soloDigitos(h.celular) : h.telefono_pais + soloDigitos(h.telefono)}`,
            },
            icono('telefono'),
            'Llamar',
          ),
        !h.celular &&
          h.apellido !== SIN_NOMBRE &&
          el('button', { clase: 'boton', onclick: y(() => cargarContacto(h.id)) }, icono('telefono'), 'Cargar contacto'),
        el('button', { clase: 'boton', onclick: y(() => editarHuesped(h)) }, 'Editar'),
        el(
          'button',
          {
            clase: 'boton principal',
            onclick: y(() => editarEstadia(null, h, { estado: 'reservada', canal: cuentan.length ? 'Ya vino antes' : '' })),
          },
          icono('mas'),
          'Agregar estadía',
        ),
      ),
    ),
    (h.observaciones || h.preferencias) &&
      el(
        'section',
        { clase: 'nota' },
        el('h2', {}, 'Para tener en cuenta'),
        h.preferencias && el('p', {}, el('b', {}, 'Prefiere: '), h.preferencias),
        h.observaciones && el('p', {}, h.observaciones),
      ),
    el(
      'dl',
      { clase: 'cifras' },
      cifras.map(([t, v]) => el('div', {}, el('dt', {}, t), el('dd', {}, String(v)))),
      deben > 0 && el('div', { clase: 'debe' }, el('dt', {}, 'Falta cobrar'), el('dd', {}, pesos(deben))),
    ),
    alertas.length > 0 &&
      el(
        'ul',
        { clase: 'avisos-ficha', 'aria-label': 'Avisos' },
        alertas.map((a) => avisoFicha(a, recargar)),
      ),
    h.apellido !== SIN_NOMBRE && tarjetaViaje(h, recargar),
    el(
      'div',
      { clase: 'ficha-cuerpo' },
      el(
        'section',
        {},
        el('h2', {}, `Estadías (${est.length})`),
        est.length
          ? [
              historia(cuentan),
              ...temporadas.slice(0, 2).map(enTemporada),
              temporadas.length > 2 &&
                el(
                  'details',
                  { clase: 'mas-temporadas' },
                  el(
                    'summary',
                    {},
                    `Ver ${temporadas.length - 2} ${temporadas.length === 3 ? 'temporada anterior' : 'temporadas anteriores'}`,
                  ),
                  temporadas.slice(2).map(enTemporada),
                ),
            ]
          : el('p', { clase: 'suave' }, 'Sin estadías registradas.'),
      ),
      el(
        'div',
        {},
        el(
          'section',
          {},
          el(
            'div',
            { clase: 'encabezado' },
            el('h2', {}, `Con quién viaja (${acomp.length})`),
            el('button', { clase: 'boton chico', onclick: y(() => editarAcompanante(h)) }, 'Agregar'),
          ),
          acomp.length
            ? el(
                'ul',
                { clase: 'lista' },
                acomp.map((a) => {
                  const e = edadActual(a, dia);
                  return el(
                    'li',
                    { clase: 'con-accion' },
                    el(
                      'button',
                      { clase: 'fila', onclick: y(() => editarAcompanante(h, a)) },
                      el('strong', {}, nombreCompleto(a)),
                      el(
                        'span',
                        { clase: 'suave' },
                        [
                          a.vinculo,
                          e &&
                            (e.edad < 1
                              ? 'menos de un año'
                              : `${e.exacta ? '' : 'unos '}${e.edad} ${e.edad === 1 ? 'año' : 'años'}`),
                          a.fecha_nacimiento && fecha(a.fecha_nacimiento),
                          a.numero_documento && `${a.tipo_documento} ${a.numero_documento}`,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Sin más datos',
                      ),
                    ),
                    el(
                      'button',
                      {
                        clase: 'enlace',
                        onclick: archivar('acompanantes', a, `¿Archivar a ${nombreCompleto(a)}? Los datos quedan guardados.`),
                      },
                      'Archivar',
                    ),
                  );
                }),
              )
            : el('p', { clase: 'suave' }, 'Agregá pareja, hijos o amigos. Las edades se actualizan solas.'),
        ),
        el(
          'section',
          {},
          el('h2', {}, 'Datos'),
          el(
            'dl',
            { clase: 'datos' },
            dato(h.tipo_documento, h.numero_documento),
            dato('Cumpleaños', cumple(h)),
            dato('Nacimiento', h.fecha_nacimiento && fecha(h.fecha_nacimiento)),
            dato('Nacionalidad', h.nacionalidad),
            dato('Estado civil', h.estado_civil),
            dato('Profesión', h.profesion),
            dato('Celular', h.celular && `${h.celular_pais} ${h.celular}`),
            dato('Teléfono', h.telefono && `${h.telefono_pais} ${h.telefono}`),
            dato('Correo', h.correo),
            dato(
              'Domicilio',
              [h.domicilio, h.codigo_postal && `CP ${h.codigo_postal}`, h.ciudad, h.provincia, h.pais].filter(Boolean).join(', '),
            ),
            dato('Vehículo', [h.vehiculo, h.patente].filter(Boolean).join(' · ')),
            dato('Nos conoció por', h.conocio),
            dato('Primera visita', cuentan.length > 0 && r?.primera && fecha(r.primera)),
          ),
        ),
        seguimientos.length > 0 &&
          el(
            'section',
            {},
            el('h2', {}, 'Seguimiento'),
            el(
              'ul',
              { clase: 'lista' },
              seguimientos.map((s) =>
                el(
                  'li',
                  { clase: 'fila' },
                  el('strong', {}, TIPOS[s.tipo]?.[0] ?? { invitar: 'Invitación a volver' }[s.tipo] ?? s.tipo),
                  el(
                    'span',
                    { clase: 'suave' },
                    `${{ hecho: 'Hecha', pospuesto: `Pospuesta al ${fecha(s.hasta)}`, descartado: 'Descartada' }[s.estado]} · ${fecha(s.modificado_en)}`,
                  ),
                ),
              ),
            ),
          ),
      ),
    ),
    el(
      'div',
      { clase: 'ficha-opciones' },
      el('button', { clase: 'boton', onclick: unir }, icono('unir'), 'Unir con otra ficha'),
      el(
        'button',
        {
          clase: 'boton riesgo',
          onclick: archivar(
            'huespedes',
            h,
            `¿Archivar a ${nombreCompleto(h)}? Deja de aparecer en la lista, pero sus datos quedan guardados.`,
          ),
        },
        icono('archivar'),
        'Archivar huésped',
      ),
    ),
  );
}
