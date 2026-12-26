// Eliminar una reserva la saca de todos lados, pero queda guardada en «Reservas eliminadas» y se puede recuperar.
import { leer, modificar } from '../nucleo/api.js?v=bc03ecee';
import { fecha, nombreCompleto } from '../nucleo/formato.js?v=bc03ecee';
import { avisar, el } from '../nucleo/interfaz.js?v=bc03ecee';
import { pesos } from '../numeros/calculos.js?v=bc03ecee';
import { pagado } from './estados.js?v=bc03ecee';

const repintar = () => dispatchEvent(new Event('hashchange'));
const fechas = (e) => (e.ingreso ? `del ${fecha(e.ingreso)} al ${fecha(e.egreso)}` : 'sin fechas');

async function recuperar(e) {
  const choques =
    e.habitacion_id && e.ingreso && e.egreso && ['reservada', 'alojada'].includes(e.estado)
      ? await leer(
          `estadias?select=id,huespedes(apellido,nombre)&habitacion_id=eq.${e.habitacion_id}&estado=in.(reservada,alojada)&archivado_en=is.null&ingreso=lt.${e.egreso}&egreso=gt.${e.ingreso}`,
        )
      : [];
  if (
    choques.length &&
    !confirm(`Mientras tanto, esa habitación se le dio a ${nombreCompleto(choques[0].huespedes)}. ¿Recuperar igual?`)
  )
    return null;
  return modificar('estadias', e, { archivado_en: null });
}

export async function eliminarEstadia(e, huesped) {
  const cobrado = pagado(e);
  if (
    !confirm(
      `¿Eliminar la reserva de ${nombreCompleto(huesped)}, ${fechas(e)}?\n\n${
        cobrado ? `Los cobros por ${pesos(cobrado)} no se borran: siguen sumando en Números.\n\n` : ''
      }Se puede recuperar desde Ocupación, en «Reservas eliminadas». Si avisó que no viene y querés que quede en su historia, mejor ponela «Cancelada».`,
    )
  )
    return null;
  try {
    const r = await modificar('estadias', e, { archivado_en: new Date().toISOString() });
    avisar('Reserva eliminada', false, {
      texto: 'Deshacer',
      hacer: async () => {
        try {
          if (await recuperar(r)) {
            avisar('Reserva recuperada');
            repintar();
          }
        } catch (x) {
          avisar(x.message, true);
        }
      },
    });
    return r;
  } catch (x) {
    avisar(x.message, true);
    return null;
  }
}

export async function verEliminadas() {
  // Las cargas del Excel que se deshicieron no son reservas eliminadas a mano.
  const filas = (
    await leer(
      'estadias?select=*,huespedes(apellido,nombre),habitaciones(nombre)&archivado_en=not.is.null&order=archivado_en.desc&limit=200',
    )
  ).filter((e) => !/\(deshecha \d+\)$/.test(e.origen_planilla || ''));
  const lista = el('ul', { clase: 'lista' }),
    vacio = el('p', { clase: 'suave' }, 'No hay reservas eliminadas.');
  let cambio = false;
  const contar = () => {
    vacio.hidden = lista.children.length > 0;
  };
  for (const e of filas) {
    const li = el(
      'li',
      { clase: 'con-accion' },
      el(
        'div',
        { clase: 'fila' },
        el('strong', {}, nombreCompleto(e.huespedes)),
        el(
          'span',
          { clase: 'suave' },
          `${e.habitaciones ? `Habitación ${e.habitaciones.nombre}, ` : ''}${fechas(e)} · eliminada el ${fecha(e.archivado_en)}`,
        ),
      ),
      el(
        'button',
        {
          clase: 'boton chico',
          type: 'button',
          onclick: async () => {
            try {
              if (!(await recuperar(e))) return;
              cambio = true;
              li.remove();
              contar();
              avisar('Reserva recuperada');
            } catch (x) {
              avisar(x.message, true);
            }
          },
        },
        'Recuperar',
      ),
    );
    lista.append(li);
  }
  contar();
  const d = el(
    'dialog',
    { clase: 'panel', 'aria-label': 'Reservas eliminadas' },
    el('header', {}, el('h2', {}, 'Reservas eliminadas')),
    el(
      'form',
      { method: 'dialog' },
      el('div', { clase: 'selector' }, vacio, lista),
      el('footer', {}, el('button', { clase: 'boton principal' }, 'Cerrar')),
    ),
  );
  d.addEventListener('close', () => {
    d.remove();
    if (cambio) repintar();
  });
  document.body.append(d);
  d.showModal();
}
