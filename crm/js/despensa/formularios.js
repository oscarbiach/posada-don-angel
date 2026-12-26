import { crear, modificar } from '../nucleo/api.js?v=bc03ecee';
import { ErrorDeCampo, avisar, abrirFormulario, el, PAISES } from '../nucleo/interfaz.js?v=bc03ecee';
import { escribirMonto, leerMonto, pesos } from '../numeros/calculos.js?v=bc03ecee';
import { errorCelular } from '../nucleo/validaciones.js?v=bc03ecee';
import { costoUnidad, sugerido } from './calculos.js?v=bc03ecee';

const monto = (d, k, nombre) => {
  const n = leerMonto(d[k]);
  if (Number.isNaN(n)) throw new Error(`No se entiende «${nombre}». Escribilo así: 80.000 o 80.000,50.`);
  return n;
};
const archivar = (tabla, x, pregunta) => (cerrar) =>
  x &&
  el(
    'button',
    {
      clase: 'enlace',
      type: 'button',
      onclick: async () => {
        if (!confirm(pregunta)) return;
        try {
          await modificar(tabla, x, { archivado_en: new Date().toISOString() });
          avisar('Archivado');
          cerrar('archivado');
        } catch (e) {
          avisar(e.message, true);
        }
      },
    },
    'Archivar',
  );
const SI_NO = [
  ['true', 'Sí'],
  ['false', 'No'],
];

export const editarProducto = (p, { proveedores, rubros, orden }) =>
  abrirFormulario({
    titulo: p ? p.nombre : 'Nuevo producto',
    valores: p
      ? {
          ...p,
          costo_pack: escribirMonto(p.costo_pack),
          precio: escribirMonto(p.precio),
          oferta_precio: escribirMonto(p.oferta_precio),
          unidades: escribirMonto(p.unidades),
          ganancia: escribirMonto(p.ganancia),
          recargo: escribirMonto(p.recargo),
        }
      : { unidades: '1', ganancia: '30', recargo: '0', se_vende: 'true', en_web: 'false' },
    grupos: [
      {
        titulo: 'Producto',
        campos: [
          { clave: 'nombre', texto: 'Nombre', requerido: true, ancho: 'completo' },
          { clave: 'detalle', texto: 'Detalle', ayuda: 'Gustos, envase', ancho: 'completo' },
          { clave: 'rubro', texto: 'Rubro', lista: 'rubros', requerido: true },
          {
            clave: 'proveedor_id',
            texto: 'Proveedor',
            opciones: [['', 'Sin proveedor'], ...proveedores.map((x) => [x.id, x.nombre])],
          },
        ],
      },
      {
        titulo: 'Cuánto cuesta',
        campos: [
          { clave: 'costo_pack', texto: 'Precio del pack', tipo: 'monto' },
          { clave: 'unidades', texto: 'Unidades por pack', tipo: 'monto', requerido: true },
          { clave: 'recargo', texto: 'Recargo de la factura, %', tipo: 'monto' },
          { clave: 'ganancia', texto: 'Ganancia buscada, %', tipo: 'monto' },
        ],
      },
      {
        titulo: 'A cuánto se vende',
        campos: [
          {
            clave: 'precio',
            texto: 'Precio de venta',
            tipo: 'monto',
            ancho: 'completo',
            ayuda: sugerido(p || {}) ? `Sugerido con el costo cargado: ${pesos(sugerido(p))}` : 'Vacío: se ve como «Consultar»',
          },
          { clave: 'oferta_cantidad', texto: 'Oferta: llevando', tipo: 'number', min: 2, max: 99 },
          { clave: 'oferta_precio', texto: 'pagan en total', tipo: 'monto' },
          { clave: 'se_vende', texto: 'Se vende esta temporada', opciones: SI_NO },
          { clave: 'en_web', texto: 'Mostrar en la página web', opciones: SI_NO },
          { clave: 'observaciones', texto: 'Observaciones', tipo: 'largo', filas: 2, ancho: 'completo' },
        ],
      },
    ],
    extra: (cerrar) => [
      el(
        'datalist',
        { id: 'rubros' },
        rubros.map((r) => el('option', { value: r })),
      ),
      archivar('productos', p, `¿Archivar ${p?.nombre}? Deja de aparecer, pero sus ventas quedan guardadas.`)(cerrar),
    ],
    alGuardar: (d) => {
      const datos = {
        ...d,
        proveedor_id: d.proveedor_id ? +d.proveedor_id : null,
        costo_pack: monto(d, 'costo_pack', 'Precio del pack'),
        unidades: monto(d, 'unidades', 'Unidades por pack') || 1,
        recargo: monto(d, 'recargo', 'Recargo') ?? 0,
        ganancia: monto(d, 'ganancia', 'Ganancia') ?? 0,
        precio: monto(d, 'precio', 'Precio de venta'),
        oferta_cantidad: d.oferta_cantidad ? +d.oferta_cantidad : null,
        oferta_precio: monto(d, 'oferta_precio', 'Oferta'),
        se_vende: d.se_vende === 'true',
        en_web: d.en_web === 'true',
      };
      if ((datos.oferta_cantidad == null) !== (datos.oferta_precio == null))
        throw new ErrorDeCampo(
          datos.oferta_cantidad == null ? 'oferta_cantidad' : 'oferta_precio',
          'Para la oferta hacen falta la cantidad y el total.',
        );
      return p ? modificar('productos', p, datos) : crear('productos', { ...datos, orden });
    },
  });

export const editarProveedor = (p) =>
  abrirFormulario({
    titulo: p ? p.nombre : 'Nuevo proveedor',
    valores: p || {},
    grupos: [
      {
        campos: [
          { clave: 'nombre', texto: 'Nombre', requerido: true, ancho: 'completo' },
          { clave: 'contacto', texto: 'Con quién se habla', ancho: 'completo' },
          { clave: 'celular_pais', texto: 'País del celular', opciones: PAISES.map(([c, n]) => [c, `${n} (${c})`]) },
          {
            clave: 'celular',
            texto: 'Celular',
            tipo: 'tel',
            ayuda: 'Área y número, sin 0 ni 15',
            validar: (v, d) => errorCelular(v, d.celular_pais),
          },
          {
            clave: 'observaciones',
            texto: 'Observaciones',
            tipo: 'largo',
            ancho: 'completo',
            ayuda: 'Qué días pasa, cómo se le paga',
          },
        ],
      },
    ],
    extra: archivar('proveedores', p, `¿Archivar a ${p?.nombre}?`),
    alGuardar: (d) => (p ? modificar('proveedores', p, d) : crear('proveedores', d)),
  });

// Llega la lista nueva del proveedor: se escriben los precios de pack y al lado aparece a cuánto habría que venderlo.
export function actualizarCostos(proveedor, productos) {
  return new Promise((listo) => {
    const error = el('p', { clase: 'error', role: 'alert' }),
      guardar = el('button', { clase: 'boton principal', type: 'submit' }, 'Guardar');
    const filas = productos.map((p) => {
      const costo = el('input', {
          inputmode: 'decimal',
          value: escribirMonto(p.costo_pack),
          'aria-label': `Precio del pack de ${p.nombre}`,
        }),
        precio = el('input', {
          inputmode: 'decimal',
          value: escribirMonto(p.precio),
          'aria-label': `Precio de venta de ${p.nombre}`,
        }),
        cuenta = el('span', { clase: 'suave' });
      const calcular = (cambio) => {
        const c = { ...p, costo_pack: leerMonto(costo.value) };
        if (c.costo_pack == null || Number.isNaN(c.costo_pack)) {
          cuenta.textContent = 'Sin costo';
          return;
        }
        cuenta.textContent = `${pesos(costoUnidad(c))} c/u · sugerido ${pesos(sugerido(c))}`;
        // Solo propone subir lo que quedó corto. Nunca baja un precio por su cuenta.
        if (cambio && p.se_vende) {
          precio.value = escribirMonto(Math.max(Number(p.precio) || 0, sugerido(c)));
          precio.classList.toggle('propuesto', leerMonto(precio.value) !== Number(p.precio));
        }
      };
      costo.addEventListener('input', () => calcular(true));
      calcular(false);
      return {
        p,
        costo,
        precio,
        fila: el(
          'li',
          {},
          el(
            'span',
            { clase: 'costo-nombre' },
            el('strong', {}, p.nombre),
            el('span', { clase: 'suave' }, `Pack de ${Number(p.unidades)}${p.se_vende ? '' : ' · hoy no se vende'}`),
          ),
          el('label', {}, 'Pack', costo),
          el('label', {}, 'Venta', precio),
          cuenta,
        ),
      };
    });
    let hecho = null;
    const d = el(
      'dialog',
      { clase: 'panel', 'aria-label': `Precios de ${proveedor.nombre}` },
      el(
        'header',
        {},
        el('h2', {}, `Precios de ${proveedor.nombre}`),
        el('p', { clase: 'suave' }, 'Escribí el precio nuevo del pack. El precio de venta se propone solo y lo podés cambiar.'),
      ),
      el(
        'form',
        {
          onsubmit: async (e) => {
            e.preventDefault();
            guardar.disabled = true;
            error.textContent = '';
            try {
              const cambios = filas
                .map(({ p, costo, precio }) => {
                  const c = leerMonto(costo.value),
                    v = leerMonto(precio.value);
                  if (Number.isNaN(c) || Number.isNaN(v)) throw new Error(`No se entiende un importe de ${p.nombre}.`);
                  return c === (p.costo_pack == null ? null : Number(p.costo_pack)) &&
                    v === (p.precio == null ? null : Number(p.precio))
                    ? null
                    : [p, { costo_pack: c, precio: v }];
                })
                .filter(Boolean);
              for (const [p, x] of cambios) Object.assign(p, await modificar('productos', p, x));
              avisar(
                cambios.length
                  ? `${cambios.length} ${cambios.length === 1 ? 'precio actualizado' : 'precios actualizados'}`
                  : 'No había cambios',
              );
              hecho = true;
              d.close();
            } catch (x) {
              error.textContent = x.message;
              guardar.disabled = false;
            }
          },
        },
        el(
          'ul',
          { clase: 'costos' },
          filas.map((f) => f.fila),
        ),
        error,
        el('footer', {}, el('button', { clase: 'boton', type: 'button', onclick: () => d.close() }, 'Cancelar'), guardar),
      ),
    );
    d.addEventListener('close', () => {
      d.remove();
      listo(hecho);
    });
    document.body.append(d);
    d.showModal();
  });
}
