import { crear, leer, modificar } from '../nucleo/api.js';
import { nombreCompleto, sePisan } from '../nucleo/formato.js';
import { abrirFormulario, avisar, el } from '../nucleo/interfaz.js';
import { escribirMonto, leerMonto, pesos } from '../numeros/calculos.js';
import { editarIngreso } from '../numeros/formularios.js';
import { elegirHuesped } from '../huespedes/selector.js';
import { editarHuesped } from '../huespedes/editar.js';
import { CANALES, SENALES, debe, pagado } from './estados.js';

export const ESTADOS = Object.fromEntries(
  ['reservada', 'alojada', 'finalizada', 'cancelada', 'consulta'].map((k) => [k, SENALES[k].nombre]),
);
let habitaciones;
export const leerHabitaciones = async () => (habitaciones ??= await leer('habitaciones?select=*&order=orden'));

export async function editarEstadia(e, huesped, inicial = {}) {
  const hab = await leerHabitaciones();
  const r = await abrirFormulario({
    titulo: `${e ? 'Editar' : 'Nueva'} estadía de ${nombreCompleto(huesped)}`,
    valores: e ? { ...e, importe_total: escribirMonto(e.importe_total) } : inicial,
    grupos: [
      {
        titulo: 'Fechas y habitación',
        campos: [
          { clave: 'ingreso', texto: 'Ingreso', tipo: 'date' },
          { clave: 'egreso', texto: 'Salida', tipo: 'date' },
          {
            clave: 'habitacion_id',
            texto: 'Habitación',
            opciones: [
              ['', 'Sin asignar'],
              ...hab
                .filter((h) => h.activa || h.id === e?.habitacion_id)
                .map((h) => [h.id, `N.º ${h.nombre} (hasta ${h.capacidad})`]),
            ],
          },
          { clave: 'estado', texto: 'Estado', opciones: Object.entries(ESTADOS) },
        ],
      },
      {
        titulo: 'Personas e importe',
        campos: [
          { clave: 'cantidad_personas', texto: 'Personas en total', tipo: 'number', teclado: 'numeric' },
          { clave: 'adultos', texto: 'Adultos', tipo: 'number', min: 0, teclado: 'numeric' },
          { clave: 'menores', texto: 'Menores', tipo: 'number', min: 0, teclado: 'numeric' },
          {
            clave: 'importe_total',
            texto: 'Total acordado',
            teclado: 'decimal',
            ayuda: e?.importe_origen === 'nota' ? 'Leído de la nota del Excel. Corregilo si hace falta.' : 'Por toda la estadía',
          },
          {
            clave: 'uso_interno',
            texto: 'Quién la usa',
            opciones: [
              ['false', 'Huésped'],
              ['true', 'Uso de la familia'],
            ],
          },
          { clave: 'canal', texto: 'Cómo llegó a la posada', opciones: CANALES },
          { clave: 'observaciones', texto: 'Observaciones de esta estadía', tipo: 'largo', ancho: 'completo' },
        ],
      },
    ],
    extra: (cerrar) =>
      e &&
      el(
        'div',
        { clase: 'extra' },
        pagado(e) > 0 &&
          el(
            'p',
            { clase: 'resumen-cobro' },
            `Cobrado hasta ahora: ${pesos(pagado(e))}`,
            debe(e) > 0 && el('b', {}, ` · falta ${pesos(debe(e))}`),
          ),
        e.anotacion_planilla &&
          el('section', { clase: 'nota' }, el('h3', {}, 'Anotación de la planilla'), el('p', {}, e.anotacion_planilla)),
        el(
          'div',
          { clase: 'acciones' },
          el('button', { clase: 'boton', type: 'button', onclick: () => cerrar('cobrar') }, 'Registrar cobro'),
          el('button', { clase: 'boton', type: 'button', onclick: () => cerrar('cambiar') }, 'Cambiar huésped'),
        ),
      ),
    alGuardar: async (d) => {
      if (d.ingreso && d.egreso && d.egreso < d.ingreso) throw new Error('La salida no puede ser anterior al ingreso.');
      const total = leerMonto(d.importe_total);
      if (Number.isNaN(total)) throw new Error('No se entiende el total acordado. Escribilo así: 80.000 o 80.000,50.');
      d.importe_total = total;
      if (total == null) d.importe_origen = null;
      else if (total !== Number(e?.importe_total ?? NaN)) d.importe_origen = 'cargado';
      if (!d.cantidad_personas && (d.adultos || d.menores))
        d.cantidad_personas = String(+(d.adultos || 0) + +(d.menores || 0) || '') || null;
      if (d.habitacion_id && d.ingreso && d.egreso && ['reservada', 'alojada'].includes(d.estado)) {
        const otras = await leer(
          `estadias?select=id,ingreso,egreso,huespedes(apellido,nombre)&habitacion_id=eq.${d.habitacion_id}&estado=in.(reservada,alojada)&archivado_en=is.null&ingreso=lt.${d.egreso}&egreso=gt.${d.ingreso}`,
        );
        const choque = otras.find((o) => o.id !== e?.id && sePisan(o, d));
        if (
          choque &&
          !confirm(`Esa habitación ya está ocupada por ${nombreCompleto(choque.huespedes)} en esas fechas. ¿Guardar igual?`)
        )
          return null;
      }
      const guardada = await (e ? modificar('estadias', e, d) : crear('estadias', { ...d, huesped_id: huesped.id }));
      await agrupar(guardada);
      return guardada;
    },
  });
  if (r === 'cobrar') return editarIngreso(null, { concepto: nombreCompleto(huesped), estadia_id: e.id });
  return r === 'cambiar' ? cambiarHuesped(e, huesped) : r;
}

// Si el mismo huésped toma varias habitaciones en las mismas fechas, quedan unidas como un grupo.
async function agrupar(e) {
  if (e.grupo || !e.ingreso || !e.egreso || !e.habitacion_id || e.uso_interno) return;
  try {
    const l = await leer(
      `estadias?select=id,grupo,habitacion_id,modificado_en&huesped_id=eq.${e.huesped_id}&archivado_en=is.null&estado=neq.cancelada&ingreso=lt.${e.egreso}&egreso=gt.${e.ingreso}&id=neq.${e.id}`,
    );
    const otras = l.filter((x) => x.habitacion_id && x.habitacion_id !== e.habitacion_id);
    if (!otras.length) return;
    const grupo = otras.find((x) => x.grupo)?.grupo ?? Math.min(e.id, ...otras.map((x) => x.id));
    for (const x of [e, ...otras.filter((o) => !o.grupo)]) await modificar('estadias', x, { grupo });
  } catch {
    /* la estadía ya quedó guardada; solo faltó unirla al grupo */
  }
}

export async function cambiarHuesped(e, actual) {
  let otro = await elegirHuesped({
    titulo: 'Cambiar huésped',
    texto: `La estadía pasa de ${nombreCompleto(actual)} a la ficha que elijas.`,
    excluir: actual.id,
    permitirNuevo: true,
  });
  if (otro === 'nuevo') otro = await editarHuesped();
  if (!otro) return null;
  try {
    const r = await modificar('estadias', e, { huesped_id: otro.id });
    avisar(`La estadía quedó en la ficha de ${nombreCompleto(otro)}`);
    return r;
  } catch (x) {
    avisar(x.message, true);
    return null;
  }
}
