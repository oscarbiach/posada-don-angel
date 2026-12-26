// Tarifas por huésped y por noche. Se usan solo en las propuestas: nunca se publican en la web.
import { crear, leer, modificar } from '../nucleo/api.js?v=a2f2d372';
import { fecha } from '../nucleo/formato.js?v=a2f2d372';
import { abrirFormulario, avisar, el } from '../nucleo/interfaz.js?v=a2f2d372';
import { escribirMonto, leerMonto, pesos } from '../numeros/calculos.js?v=a2f2d372';

export const leerTarifas = () => leer('tarifas?select=*&archivado_en=is.null&order=desde.asc.nullslast,id&limit=500');

const editar = (t) =>
  abrirFormulario({
    titulo: t ? 'Editar tarifa' : 'Nueva tarifa',
    valores: t ? { ...t, precio: escribirMonto(t.precio) } : {},
    grupos: [
      {
        campos: [
          { clave: 'nombre', texto: 'Nombre', requerido: true, ancho: 'completo', ayuda: 'Por ejemplo: Semana Santa 2028' },
          { clave: 'desde', texto: 'Primera noche', tipo: 'date' },
          { clave: 'hasta', texto: 'Última noche', tipo: 'date', ayuda: 'Sin fechas, se elige a mano en la propuesta' },
          {
            clave: 'precio',
            texto: 'Por huésped y por noche',
            tipo: 'monto',
            requerido: true,
            ancho: 'completo',
            validar: (v) => (leerMonto(v) > 0 ? null : 'Escribilo así: 45.000.'),
          },
        ],
      },
    ],
    validar: (d) =>
      Boolean(d.desde) !== Boolean(d.hasta)
        ? { [d.desde ? 'hasta' : 'desde']: 'Van las dos fechas, o ninguna.' }
        : d.desde && d.hasta < d.desde
          ? { hasta: 'No puede ser anterior a la primera noche.' }
          : {},
    extra: (cerrar) =>
      t &&
      el(
        'button',
        {
          clase: 'boton chico riesgo',
          type: 'button',
          onclick: async () => {
            if (!confirm(`¿Archivar la tarifa «${t.nombre}»? Deja de usarse en las propuestas nuevas.`)) return;
            try {
              await modificar('tarifas', t, { archivado_en: new Date().toISOString() });
              cerrar('archivada');
            } catch (e) {
              avisar(e.message, true);
            }
          },
        },
        'Archivar tarifa',
      ),
    alGuardar: (d) => {
      const datos = { ...d, precio: leerMonto(d.precio) };
      return t ? modificar('tarifas', t, datos) : crear('tarifas', datos);
    },
  });

export function panelTarifas(tarifas, recargar) {
  const y = (f) => async () => {
    if (await f()) recargar();
  };
  return el(
    'section',
    {},
    el(
      'div',
      { clase: 'encabezado' },
      el('h2', {}, 'Tarifas'),
      el('button', { clase: 'boton chico', onclick: y(() => editar()) }, 'Agregar'),
    ),
    el(
      'p',
      { clase: 'suave' },
      'Por huésped y por noche, base dos huéspedes, con desayuno. No se ven en la página web. Si dos se superponen, vale la más corta.',
    ),
    el(
      'ul',
      { clase: 'lista' },
      tarifas.map((t) =>
        el(
          'li',
          {},
          el(
            'button',
            { clase: 'fila tarifa', onclick: y(() => editar(t)) },
            el('strong', {}, t.nombre),
            el('b', {}, pesos(t.precio)),
            el('span', { clase: 'suave' }, t.desde ? `${fecha(t.desde)} al ${fecha(t.hasta)}` : 'Se elige a mano'),
          ),
        ),
      ),
    ),
  );
}
