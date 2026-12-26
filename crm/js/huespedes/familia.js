// Panel «Familia y con quién viaja»: pareja primero, después hijos y el resto. Cada uno puede tener también su propia ficha.
import { leer, modificar } from '../nucleo/api.js?v=a2f2d372';
import { fecha, hoy, nombreCompleto } from '../nucleo/formato.js?v=a2f2d372';
import { icono } from '../nucleo/iconos.js?v=a2f2d372';
import { avisar, el } from '../nucleo/interfaz.js?v=a2f2d372';
import { editarAcompanante } from './editar.js?v=a2f2d372';
import { edadActual } from './insignias.js?v=a2f2d372';
import { pistas, porVinculo } from './parentesco.js?v=a2f2d372';
import { elegirHuesped } from './selector.js?v=a2f2d372';

// Fichas donde este huésped figura como familiar de otro.
export async function leerParientes(id) {
  const l = await leer(`acompanantes?select=id,vinculo,huesped_id&ficha_id=eq.${id}&archivado_en=is.null`);
  if (!l.length) return [];
  const f = await leer(`huespedes_resumen?select=id,apellido,nombre&id=in.(${l.map((x) => x.huesped_id).join(',')})`);
  return l.map((x) => ({ ...x, de: f.find((h) => h.id === x.huesped_id) })).filter((x) => x.de);
}

export function panelFamilia(h, acompanantes, estadias, parientes, recargar) {
  const dia = hoy(),
    y = (f) => async () => {
      if (await f()) recargar();
    };
  const relacionar = async () => {
    const otra = await elegirHuesped({
      titulo: 'Relacionar con otra ficha',
      texto: `Elegí a la persona que es familiar o amiga de ${nombreCompleto(h)}. Las dos fichas quedan enlazadas.`,
      excluir: h.id,
    });
    return (
      otra && editarAcompanante(h, null, { apellido: otra.apellido, nombre: otra.nombre || otra.apellido, ficha_id: otra.id })
    );
  };
  const archivar = async (a) => {
    if (
      !confirm(
        a.ficha_id
          ? `¿Quitar a ${nombreCompleto(a)} de esta familia? Su ficha propia no se toca.`
          : `¿Archivar a ${nombreCompleto(a)}? Los datos quedan guardados.`,
      )
    )
      return;
    try {
      await modificar('acompanantes', a, { archivado_en: new Date().toISOString() });
      avisar('Archivado');
      recargar();
    } catch (e) {
      avisar(e.message, true);
    }
  };
  const detalle = (a) => {
    const e = edadActual(a, dia);
    return (
      [
        e && (e.edad < 1 ? 'menos de un año' : `${e.exacta ? '' : 'unos '}${e.edad} ${e.edad === 1 ? 'año' : 'años'}`),
        a.fecha_nacimiento && fecha(a.fecha_nacimiento),
        a.numero_documento && `${a.tipo_documento || 'DNI'} ${a.numero_documento}`,
        a.profesion,
        a.celular && `${a.celular_pais} ${a.celular}`,
      ]
        .filter(Boolean)
        .join(' · ') || 'Sin más datos'
    );
  };
  const { frases, personas } = pistas(estadias, h, acompanantes);
  return el(
    'section',
    { clase: 'familia' },
    el(
      'div',
      { clase: 'encabezado' },
      el('h2', {}, `Familia y con quién viaja (${acompanantes.length + parientes.length})`),
      el('button', { clase: 'boton chico', onclick: y(() => editarAcompanante(h)) }, 'Agregar'),
    ),
    acompanantes.length + parientes.length > 0
      ? el(
          'ul',
          { clase: 'lista' },
          porVinculo(acompanantes).map((a) =>
            el(
              'li',
              { clase: 'con-accion' },
              el(
                'button',
                { clase: 'fila pariente', onclick: y(() => editarAcompanante(h, a)) },
                el('span', { clase: 'insignia ' + (a.vinculo ? 'azul' : 'gris') }, a.vinculo || 'Falta el vínculo'),
                el('strong', {}, nombreCompleto(a)),
                el('span', { clase: 'suave detalle' }, detalle(a)),
                a.observaciones && el('span', { clase: 'suave detalle' }, a.observaciones),
              ),
              el(
                'div',
                { clase: 'acciones' },
                a.ficha_id && el('a', { clase: 'enlace', href: `#/huesped/${a.ficha_id}` }, 'Su ficha'),
                el('button', { clase: 'enlace', onclick: () => archivar(a) }, a.ficha_id ? 'Quitar de acá' : 'Archivar'),
              ),
            ),
          ),
          parientes.map((x) =>
            el(
              'li',
              {},
              el(
                'a',
                { href: `#/huesped/${x.de.id}` },
                el('strong', {}, nombreCompleto(x.de)),
                el('span', { clase: 'suave' }, `Figura como ${(x.vinculo || 'acompañante').toLowerCase()} en su ficha`),
              ),
            ),
          ),
        )
      : el('p', { clase: 'suave' }, 'Agregá pareja, hijos o amigos. Las edades se actualizan solas.'),
    (frases.length > 0 || personas.length > 0) &&
      el(
        'div',
        { clase: 'pistas' },
        el('h3', {}, 'En las anotaciones dice'),
        frases.map((f) =>
          el('p', {}, `«${f.texto}»`, f.ingreso && el('span', { clase: 'suave' }, ` ${fecha(f.ingreso).slice(3)}`)),
        ),
        personas.length > 0 &&
          el(
            'p',
            { clase: 'acciones' },
            personas.map((p) =>
              el(
                'button',
                { clase: 'boton chico', onclick: y(() => editarAcompanante(h, null, p)) },
                icono('mas'),
                `${p.nombre} ${p.apellido}`,
              ),
            ),
          ),
      ),
    el('button', { clase: 'enlace', onclick: y(relacionar) }, 'Relacionar con otra ficha del libro'),
  );
}
