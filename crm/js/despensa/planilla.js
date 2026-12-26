// Una sola pantalla para anotar cantidades: vender, comprar, contar la heladera o armar un pedido. Se toca + o se escribe el número.
import { hoy, nombreCompleto } from '../nucleo/formato.js?v=edcc94a6';
import { avisar, el } from '../nucleo/interfaz.js?v=edcc94a6';
import { pesos } from '../numeros/calculos.js?v=edcc94a6';
import { porRubro } from './calculos.js?v=edcc94a6';

// importe(p, n): cuánto suma cada renglón. ceros: un 0 escrito también cuenta (para el conteo). pie: botones extra.
export function planillaCantidades({
  titulo,
  texto,
  productos,
  unidad,
  importe,
  personas,
  guardar = 'Guardar',
  ceros,
  iniciales,
  extra,
  alGuardar,
}) {
  return new Promise((listo) => {
    const cantidades = new Map(Object.entries(iniciales || {}).map(([k, v]) => [+k, v]));
    const total = el('strong', { clase: 'total-planilla', role: 'status' }),
      error = el('p', { clase: 'error', role: 'alert' }),
      dia = el('input', { type: 'date', value: hoy(), max: hoy(), id: 'pl-fecha' });
    const quien =
      personas &&
      el(
        'select',
        { id: 'pl-quien' },
        el('option', { value: '' }, 'Sin anotar a quién'),
        personas.map((e) =>
          el(
            'option',
            { value: e.huesped_id },
            `${e.habitaciones ? `Hab. ${e.habitaciones.nombre}: ` : ''}${nombreCompleto(e.huespedes)}`,
          ),
        ),
      );
    const elegidos = () =>
      productos.filter((p) => cantidades.has(p.id) && (ceros || cantidades.get(p.id) > 0)).map((p) => [p, cantidades.get(p.id)]);
    const boton = el('button', { clase: 'boton principal', type: 'submit' }, guardar);
    const sumar = () => {
      const l = elegidos();
      total.textContent = !l.length
        ? 'Nada elegido'
        : `${l.length} ${l.length === 1 ? 'producto' : 'productos'}${importe ? ` · ${pesos(l.reduce((t, [p, n]) => t + importe(p, n), 0))}` : ''}`;
      boton.disabled = !l.length;
    };
    const renglon = (p) => {
      const n = el('input', {
        type: 'number',
        min: 0,
        max: 9999,
        step: 'any',
        inputmode: 'decimal',
        value: cantidades.get(p.id) ?? '',
        'aria-label': `Cantidad de ${p.nombre}`,
        oninput: () => {
          if (n.value === '' || !(+n.value >= 0)) cantidades.delete(p.id);
          else cantidades.set(p.id, +n.value);
          li.classList.toggle('con-cantidad', ceros ? cantidades.has(p.id) : cantidades.get(p.id) > 0);
          sumar();
        },
      });
      const mover = (d) => () => {
        n.value = Math.max(0, (+n.value || 0) + d);
        n.dispatchEvent(new Event('input'));
      };
      const li = el(
        'li',
        { clase: cantidades.get(p.id) > 0 ? 'con-cantidad' : '' },
        el('span', {}, el('strong', {}, p.nombre), el('span', { clase: 'suave' }, unidad(p))),
        el(
          'span',
          { clase: 'pasos' },
          el('button', { type: 'button', 'aria-label': `Quitar uno de ${p.nombre}`, onclick: mover(-1) }, '−'),
          n,
          el('button', { type: 'button', 'aria-label': `Sumar uno de ${p.nombre}`, onclick: mover(1) }, '+'),
        ),
      );
      return li;
    };
    let resultado = null;
    const d = el(
      'dialog',
      { clase: 'panel planilla', 'aria-label': titulo },
      el('header', {}, el('h2', {}, titulo), texto && el('p', { clase: 'suave' }, texto)),
      el(
        'form',
        {
          onsubmit: async (e) => {
            e.preventDefault();
            boton.disabled = true;
            error.textContent = '';
            try {
              await alGuardar(elegidos(), { fecha: dia.value || hoy(), huesped_id: quien?.value ? +quien.value : null });
              avisar('Guardado');
              resultado = true;
              cantidades.clear();
              d.close();
            } catch (x) {
              error.textContent = x.message;
              boton.disabled = false;
            }
          },
        },
        el(
          'div',
          { clase: 'campos' },
          el('div', { clase: 'campo' + (quien ? '' : ' completo') }, el('label', { for: 'pl-fecha' }, 'Fecha'), dia),
          quien && el('div', { clase: 'campo' }, el('label', { for: 'pl-quien' }, 'Para quién'), quien),
        ),
        porRubro(productos).map(([r, l]) =>
          el('div', { clase: 'rubro-planilla' }, el('h3', {}, r), el('ul', {}, l.map(renglon))),
        ),
        error,
        el(
          'footer',
          {},
          total,
          extra?.(elegidos),
          el('button', { clase: 'boton', type: 'button', onclick: () => cerrar() }, 'Cancelar'),
          boton,
        ),
      ),
    );
    const antes = JSON.stringify([...cantidades]);
    const cerrar = () => {
      if (JSON.stringify([...cantidades]) === antes || confirm('Hay cantidades sin guardar. ¿Querés descartarlas?')) d.close();
    };
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      cerrar();
    });
    d.addEventListener('close', () => {
      d.remove();
      listo(resultado);
    });
    document.body.append(d);
    sumar();
    d.showModal();
  });
}
