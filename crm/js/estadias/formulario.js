import { crear, leer, modificar } from '../nucleo/api.js?v=bc03ecee';
import { fecha, hoy, nombreCompleto, noches, normalizar, sePisan, sumarDias } from '../nucleo/formato.js?v=bc03ecee';
import { abrirFormulario, avisar, el } from '../nucleo/interfaz.js?v=bc03ecee';
import { escribirMonto, leerMonto, pesos } from '../numeros/calculos.js?v=bc03ecee';
import { editarIngreso } from '../numeros/formularios.js?v=bc03ecee';
import { erroresEstadia } from '../nucleo/validaciones.js?v=bc03ecee';
import { celular, celularPais, correo, cumple, documento } from '../huespedes/campos.js?v=bc03ecee';
import { campoHuesped, elegirHuesped } from '../huespedes/selector.js?v=bc03ecee';
import { documentoLibre, editarHuesped, separarCumple } from '../huespedes/editar.js?v=bc03ecee';
import { campoColor } from './colores.js?v=bc03ecee';
import { eliminarEstadia } from './eliminadas.js?v=bc03ecee';
import { CANALES, SENALES, debe, pagado } from './estados.js?v=bc03ecee';

export const ESTADOS = Object.fromEntries(
  ['reservada', 'alojada', 'finalizada', 'cancelada', 'consulta'].map((k) => [k, SENALES[k].nombre]),
);
let habitaciones;
export const leerHabitaciones = async () => (habitaciones ??= await leer('habitaciones?select=*&order=orden'));

const MAS_HUESPED = [...documento, cumple, { clave: 'ciudad', texto: 'Ciudad' }, correo];
const DEL_HUESPED = ['apellido', 'nombre', 'celular', 'celular_pais', ...MAS_HUESPED.map((c) => c.clave)];
const vieneNuevo = (d) => d.huesped_id === 'nuevo';
// Lo escrito en el buscador es la misma persona de la consulta: parte de su nombre, un número o nada.
const esParteDe = (escrito, nombre) => {
  const palabras = (t) =>
      normalizar(t)
        .split(/[\s,]+/)
        .filter(Boolean),
    de = palabras(nombre);
  return !/\p{L}/u.test(escrito) || palabras(escrito).every((x) => de.some((y) => y.startsWith(x)));
};
const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;

// Una sola ventana para cargar o cambiar una reserva. huesped: ya elegido, o null para buscarlo ahí mismo.
export async function editarEstadia(e, huesped, inicial = {}) {
  const hab = (await leerHabitaciones()).filter((h) => h.activa || h.id === e?.habitacion_id);
  // Quién ocupa cada habitación en las fechas elegidas.
  let ocupadas = [],
    consultadas = '',
    creado = null;
  const elegida = (d) => hab.find((h) => h.id === +d.habitacion_id);
  const quien = (id) => ocupadas.find((o) => o.habitacion_id === +id);
  async function mirarOcupacion(d, ayudas) {
    const clave = d.ingreso && d.egreso && d.ingreso < d.egreso && d.ingreso > '2000' ? `${d.ingreso} ${d.egreso}` : '';
    if (clave === consultadas) return;
    consultadas = clave;
    let l = [];
    if (clave)
      try {
        l = await leer(
          `estadias?select=id,habitacion_id,ingreso,egreso,huespedes(apellido,nombre)&estado=in.(reservada,alojada)&archivado_en=is.null&ingreso=lt.${d.egreso}&egreso=gt.${d.ingreso}`,
        );
      } catch {
        /* se vuelve a mirar al guardar */
      }
    if (clave !== consultadas) return;
    ocupadas = l.filter((o) => o.id !== e?.id);
    for (const o of ayudas.casilla('habitacion_id').options) {
      const h = hab.find((x) => x.id === +o.value);
      if (h) o.textContent = nombreHabitacion(h, clave && (quien(h.id) ? 'ocupada' : 'libre'));
    }
    ayudas.revisar();
  }
  const nombreHabitacion = (h, libre) => [`N.º ${h.nombre}`, libre, `hasta ${h.capacidad}`].filter(Boolean).join(' · ');
  const estado = { clave: 'estado', texto: 'Estado', opciones: Object.entries(ESTADOS), aviso: avisoEstado };
  let anterior = { ...inicial },
    ayudasForm;
  // Aprovecha lo que ya se escribió al buscar.
  function alElegir(h, escrito) {
    if (h) return ayudasForm.poner('canal', h.estadias?.[0]?.count ? 'Ya vino antes' : (inicial.canal ?? ''));
    ayudasForm.poner('canal', inicial.canal ?? '');
    // Lo que la persona escribió en la web: el último nombre es el apellido; se puede corregir.
    if (inicial.persona) {
      const { nombre, ...contacto } = inicial.persona;
      for (const [k, v] of Object.entries(contacto)) ayudasForm.poner(k, v);
      if (esParteDe(escrito, nombre)) {
        const p = nombre.trim().split(/\s+/),
          apellido = p.pop();
        ayudasForm.poner('apellido', apellido);
        ayudasForm.poner('nombre', p.join(' '));
        return;
      }
    }
    if (/^[\d\s+().-]{6,}$/.test(escrito)) ayudasForm.poner('celular', escrito);
    else {
      const [apellido, ...nombre] = escrito.includes(',') ? escrito.split(',') : escrito.split(/\s+/);
      ayudasForm.poner('apellido', apellido.trim());
      ayudasForm.poner('nombre', nombre.join(' ').trim());
    }
  }

  const r = await abrirFormulario({
    titulo: huesped ? `${e ? 'Reserva' : 'Nueva reserva'} de ${nombreCompleto(huesped)}` : 'Nueva reserva',
    listo: '',
    textoGuardar: e ? 'Guardar' : 'Guardar reserva',
    valores: e ? { ...e, importe_total: escribirMonto(e.importe_total) } : { estado: 'reservada', ...inicial },
    grupos: [
      ...(huesped
        ? []
        : [
            {
              campos: [
                {
                  clave: 'huesped_id',
                  texto: 'Quién viene',
                  ancho: 'completo',
                  requerido: true,
                  falta: 'Buscá al huésped o tocá «Es alguien nuevo».',
                  crear: (comunes) => campoHuesped(comunes, alElegir, inicial.persona?.nombre),
                },
              ],
            },
            {
              si: vieneNuevo,
              campos: [
                { clave: 'apellido', texto: 'Apellido', requerido: true, vacio: '', falta: 'Falta el apellido.' },
                { clave: 'nombre', texto: 'Nombre', vacio: '' },
                celular,
                celularPais,
              ],
            },
            { titulo: 'Más datos del huésped', plegado: true, si: vieneNuevo, campos: MAS_HUESPED },
          ]),
      {
        campos: [
          {
            clave: 'ingreso',
            texto: 'Ingreso',
            tipo: 'date',
            requerido: !e && ((d) => d.estado !== 'consulta'),
            falta: 'Falta la fecha de ingreso.',
            aviso: avisoIngreso,
          },
          {
            clave: 'egreso',
            texto: 'Salida',
            tipo: 'date',
            requerido: !e && ((d) => d.estado !== 'consulta'),
            falta: 'Falta la fecha de salida.',
            ayuda: (d) => {
              const n = noches(d.ingreso, d.egreso);
              return n > 0 ? cuantas(n, 'noche', 'noches') : 'Se completa sola con una noche';
            },
          },
          {
            clave: 'habitacion_id',
            texto: 'Habitación',
            opciones: [['', 'Sin asignar'], ...hab.map((h) => [h.id, nombreHabitacion(h)])],
            aviso: (v) => {
              const o = v && quien(v);
              return o && `Ya la tiene ${nombreCompleto(o.huespedes)}, del ${fecha(o.ingreso)} al ${fecha(o.egreso)}.`;
            },
          },
          {
            clave: 'cantidad_personas',
            texto: 'Personas',
            tipo: 'number',
            max: 40,
            teclado: 'numeric',
            aviso: (v, d) => {
              const h = elegida(d);
              return h && +v > h.capacidad && `La habitación es para ${h.capacidad}.`;
            },
          },
          {
            clave: 'importe_total',
            texto: 'Total acordado',
            tipo: 'monto',
            ayuda: (d) => {
              const n = noches(d.ingreso, d.egreso),
                t = leerMonto(d.importe_total);
              if (t > 0 && n > 0) return `${pesos(t / n)} por noche`;
              return e?.importe_origen === 'nota'
                ? 'Leído de la nota del Excel. Corregilo si hace falta.'
                : 'Por toda la estadía';
            },
          },
          estado,
        ],
      },
      {
        titulo: 'Más datos de la reserva',
        plegado: true,
        campos: [
          { clave: 'menores', texto: 'Menores', tipo: 'number', min: 0, max: 40, teclado: 'numeric' },
          {
            clave: 'uso_interno',
            texto: 'Quién la usa',
            opciones: [
              ['false', 'Huésped'],
              ['true', 'Uso de la familia'],
            ],
          },
          { clave: 'canal', texto: 'Cómo llegó a la posada', opciones: CANALES, ancho: 'completo' },
          { clave: 'observaciones', texto: 'Observaciones de esta estadía', tipo: 'largo', filas: 3, ancho: 'completo' },
          { clave: 'color', texto: 'Color en el calendario', ancho: 'completo', crear: campoColor },
        ],
      },
    ],
    validar: (d) => erroresEstadia(d, !e),
    alCambiar: (clave, d, ayudas) => {
      // Al mover el ingreso, la salida lo sigue y conserva la cantidad de noches.
      if (clave === 'ingreso' && d.ingreso > '2000' && (!d.egreso || d.egreso <= d.ingreso)) {
        const n = noches(anterior.ingreso, anterior.egreso);
        d.egreso = sumarDias(d.ingreso, n > 0 ? n : 1);
        ayudas.poner('egreso', d.egreso);
      }
      if (d.ingreso && d.egreso > d.ingreso) anterior = { ingreso: d.ingreso, egreso: d.egreso };
      mirarOcupacion(d, ayudas);
    },
    extra: (cerrar, ayudas) => {
      ayudasForm = ayudas;
      mirarOcupacion(e || inicial, ayudas);
      return e && pieReserva(e, huesped, cerrar);
    },
    alGuardar: async (todo) => {
      const d = { ...todo },
        ficha = {};
      if (!huesped)
        for (const k of DEL_HUESPED) {
          ficha[k] = d[k];
          delete d[k];
        }
      const nuevo = vieneNuevo(d);
      d.importe_total = leerMonto(d.importe_total);
      if (d.importe_total == null) d.importe_origen = null;
      else if (d.importe_total !== Number(e?.importe_total ?? NaN)) d.importe_origen = 'cargado';
      // Los adultos salen de la cuenta: total menos menores.
      if (!e || +d.cantidad_personas !== +(e.cantidad_personas ?? 0) || (d.menores ?? '') !== String(e.menores ?? ''))
        d.adultos = d.cantidad_personas && d.menores ? d.cantidad_personas - d.menores : null;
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
      if (nuevo) {
        // Si la reserva falla después de crear la ficha, el segundo intento no la repite.
        if (!creado && !(await documentoLibre(ficha.numero_documento))) return null;
        const datos = separarCumple(ficha);
        creado = creado ? await modificar('huespedes', creado, datos) : await crear('huespedes', { pais: 'Argentina', ...datos });
        d.huesped_id = creado.id;
      } else if (huesped) d.huesped_id = huesped.id;
      const guardada = await (e ? modificar('estadias', e, d) : crear('estadias', d));
      await agrupar(guardada);
      avisar(
        nuevo ? 'Reserva guardada y ficha creada' : 'Reserva guardada',
        false,
        nuevo ? { texto: 'Completar la ficha', hacer: () => (location.hash = `#/huesped/${creado.id}`) } : null,
      );
      return guardada;
    },
  });
  if (r === 'cobrar')
    return editarIngreso(null, {
      concepto: nombreCompleto(huesped),
      estadia_id: e.id,
      total: Number(e.importe_total) || 0,
      pagado: pagado(e),
    });
  if (r === 'eliminar') return eliminarEstadia(e, huesped);
  return r === 'cambiar' ? cambiarHuesped(e, huesped) : r;
}

function avisoEstado(v, d) {
  const dia = hoy();
  if (['alojada', 'finalizada'].includes(v) && d.ingreso > dia) return 'Todavía no llegó la fecha de ingreso.';
  if (v === 'alojada' && d.egreso && d.egreso < dia) return 'La salida ya pasó. ¿Está finalizada?';
  return v === 'reservada' && d.ingreso && d.ingreso < dia && d.egreso > dia ? '¿Ya llegó? Entonces poné «Alojada».' : null;
}
const avisoIngreso = (v, d) =>
  v && v > '2000' && ['reservada', 'consulta'].includes(d.estado) && v < sumarDias(hoy(), -30)
    ? 'Es una fecha de hace más de un mes. Revisá el año.'
    : null;

const pieReserva = (e, huesped, cerrar) =>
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
      { clase: 'acciones acciones-reserva' },
      el('button', { clase: 'boton chico', type: 'button', onclick: () => cerrar('cobrar') }, 'Registrar cobro'),
      el('button', { clase: 'boton chico', type: 'button', onclick: () => cerrar('cambiar') }, 'Cambiar huésped'),
      el('button', { clase: 'boton chico riesgo', type: 'button', onclick: () => cerrar('eliminar') }, 'Eliminar reserva'),
    ),
  );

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
