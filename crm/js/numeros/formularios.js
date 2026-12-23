import { crear, modificar } from '../nucleo/api.js';
import { hoy } from '../nucleo/formato.js';
import { abrirFormulario, avisar, el } from '../nucleo/interfaz.js';
import { MESES, escribirMonto, leerMonto } from './calculos.js';

const monto = (d, clave, nombre) => {
  const n = leerMonto(d[clave]);
  if (Number.isNaN(n)) throw new Error(`No se entiende el importe de «${nombre}». Escribilo así: 80.000 o 80.000,50.`);
  return n ?? 0;
};
const archivar = (tabla, m) => (cerrar) =>
  m &&
  el(
    'button',
    {
      clase: 'enlace',
      type: 'button',
      onclick: async () => {
        if (!confirm('¿Archivar este movimiento? Deja de sumar, pero queda guardado.')) return;
        try {
          await modificar(tabla, m, { archivado_en: new Date().toISOString() });
          avisar('Archivado');
          cerrar('archivado');
        } catch (e) {
          avisar(e.message, true);
        }
      },
    },
    'Archivar movimiento',
  );
const periodo = (d) => {
  if (!d.fecha) throw new Error('Falta la fecha.');
  return { anio: +d.fecha.slice(0, 4), mes: +d.fecha.slice(5, 7) };
};
const fechaDe = (m) => m.fecha || `${m.anio}-${String(m.mes || 12).padStart(2, '0')}-01`;

export const editarIngreso = (m, inicial = {}) =>
  abrirFormulario({
    titulo: m ? 'Editar ingreso' : 'Cargar ingreso',
    valores: m
      ? { ...m, fecha: fechaDe(m), cobrado: escribirMonto(m.cobrado), facturado: escribirMonto(m.facturado) }
      : { fecha: hoy(), ...inicial },
    grupos: [
      {
        campos: [
          { clave: 'fecha', texto: 'Fecha', tipo: 'date' },
          { clave: 'comprobante', texto: 'Factura o comprobante' },
          { clave: 'cobrado', texto: 'Cobrado', teclado: 'decimal', requerido: true },
          { clave: 'facturado', texto: 'Facturado', teclado: 'decimal' },
          { clave: 'concepto', texto: 'De quién o por qué', ancho: 'completo' },
          { clave: 'nota', texto: 'Nota', tipo: 'largo', ancho: 'completo' },
        ],
      },
    ],
    extra: archivar('ingresos', m),
    alGuardar: (d) => {
      const datos = {
        ...d,
        cobrado: monto(d, 'cobrado', 'Cobrado'),
        facturado: monto(d, 'facturado', 'Facturado'),
        ...periodo(d),
      };
      return m
        ? modificar('ingresos', m, datos)
        : crear('ingresos', {
            ...datos,
            estadia_id: inicial.estadia_id ?? null,
            vinculo: inicial.estadia_id ? 'confirmado' : null,
          });
    },
  });

export const editarGasto = (m, conceptos = []) =>
  abrirFormulario({
    titulo: m ? 'Editar gasto' : 'Cargar gasto',
    valores: m
      ? { ...m, anio: m.anio, mes: m.mes ?? '', importe: escribirMonto(m.importe) }
      : { anio: +hoy().slice(0, 4), mes: +hoy().slice(5, 7) },
    grupos: [
      {
        campos: [
          { clave: 'concepto', texto: 'Concepto', lista: 'conceptos', requerido: true, ancho: 'completo' },
          { clave: 'importe', texto: 'Importe', teclado: 'decimal', requerido: true },
          { clave: 'kwh', texto: 'kWh, si es luz', tipo: 'number', min: 0 },
          { clave: 'mes', texto: 'Mes', opciones: [...MESES.map((n, i) => [i + 1, n]), ['', 'Todo el año']] },
          { clave: 'anio', texto: 'Año', tipo: 'number', min: 2000, max: 2100, requerido: true },
          { clave: 'nota', texto: 'Nota', tipo: 'largo', ancho: 'completo' },
        ],
      },
    ],
    extra: (cerrar) => [
      el(
        'datalist',
        { id: 'conceptos' },
        conceptos.map((c) => el('option', { value: c })),
      ),
      archivar('gastos', m)(cerrar),
    ],
    alGuardar: (d) => {
      const datos = { ...d, anio: +d.anio, mes: d.mes ? +d.mes : null, importe: monto(d, 'importe', 'Importe') };
      return m ? modificar('gastos', m, datos) : crear('gastos', datos);
    },
  });
