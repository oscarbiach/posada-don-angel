export function el(etiqueta, atributos = {}, ...hijos) {
  const n = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(atributos)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'clase') n.className = v;
    else if (k === 'value') n.value = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...hijos.flat(Infinity).filter((h) => h != null && h !== false));
  return n;
}

// Reemplaza el contenido ignorando vacíos (null, false), que el navegador escribiría como texto.
export const poner = (raiz, ...hijos) => raiz.replaceChildren(...hijos.flat(Infinity).filter((h) => h != null && h !== false));

// accion: { texto, hacer } agrega un botón al aviso, por ejemplo para deshacer.
export function avisar(texto, esError = false, accion = null) {
  const a = el(
    'p',
    { clase: 'aviso' + (esError ? ' aviso-error' : '') },
    texto,
    accion &&
      el(
        'button',
        {
          onclick: () => {
            a.remove();
            accion.hacer();
          },
        },
        accion.texto,
      ),
  );
  document.getElementById('avisos').replaceChildren(a);
  setTimeout(() => a.remove(), esError || accion ? 7000 : 3200);
}

export const PAISES = [
  ['+54', 'Argentina'],
  ['+598', 'Uruguay'],
  ['+56', 'Chile'],
  ['+595', 'Paraguay'],
  ['+55', 'Brasil'],
  ['+591', 'Bolivia'],
  ['+51', 'Perú'],
  ['+57', 'Colombia'],
  ['+58', 'Venezuela'],
  ['+52', 'México'],
  ['+1', 'EE. UU. / Canadá'],
  ['+34', 'España'],
  ['+39', 'Italia'],
  ['+33', 'Francia'],
  ['+49', 'Alemania'],
  ['+41', 'Suiza'],
  ['+44', 'Reino Unido'],
  ['+353', 'Irlanda'],
];

// extra(cerrar) agrega contenido al pie del formulario y puede cerrarlo devolviendo otro resultado.
// Campo: { clave, texto, tipo, opciones, ancho, requerido, ayuda }
function campo(c, valor) {
  const id = 'c-' + c.clave;
  const comunes = { id, name: c.clave, required: c.requerido, 'aria-describedby': c.ayuda && id + '-a' };
  let control;
  if (c.crear) control = c.crear(comunes, valor);
  else if (c.opciones) {
    const ops = c.opciones.map((o) => (Array.isArray(o) ? o : [o, o]));
    if (valor && !ops.some(([v]) => String(v) === String(valor))) ops.push([valor, valor]);
    control = el(
      'select',
      comunes,
      ops.map(([v, t]) => el('option', { value: v }, t)),
    );
    control.value = valor ?? ops[0][0];
  } else if (c.tipo === 'largo') control = el('textarea', { ...comunes, rows: c.filas || 4, value: valor ?? '' });
  else
    control = el('input', {
      ...comunes,
      type: c.tipo || 'text',
      inputmode: c.teclado,
      list: c.lista,
      min: c.tipo === 'number' ? (c.min ?? 1) : null,
      max: c.tipo === 'number' ? c.max : null,
      maxlength: c.tipo === 'number' ? null : c.max,
      autocomplete: 'off',
      value: valor ?? '',
    });
  return el(
    'div',
    { clase: 'campo ' + (c.ancho || '') },
    el('label', { for: id }, c.texto),
    control,
    c.ayuda && el('small', { id: id + '-a' }, c.ayuda),
  );
}

// Un campo de medio ancho que quedaría solo en su fila pasa a ocupar la fila entera.
export function sinHuecos(campos) {
  let mitad = false;
  return campos.map((c, i) => {
    if (c.ancho === 'completo') {
      mitad = false;
      return c;
    }
    const sigue = campos[i + 1];
    if (!mitad && (!sigue || sigue.ancho === 'completo')) return { ...c, ancho: 'completo' };
    mitad = !mitad;
    return c;
  });
}

export function abrirFormulario({ titulo, grupos, valores = {}, alGuardar, extra }) {
  return new Promise((listo) => {
    const error = el('p', { clase: 'error', role: 'alert' });
    const guardar = el('button', { clase: 'boton principal', type: 'submit' }, 'Guardar');
    const form = el(
      'form',
      {},
      grupos.map((g) =>
        el(
          'fieldset',
          {},
          g.titulo && el('legend', {}, g.titulo),
          el(
            'div',
            { clase: 'campos' },
            sinHuecos(g.campos).map((c) => campo(c, valores[c.clave])),
          ),
        ),
      ),
      extra?.((r) => cerrar(r)),
      error,
    );
    const pie = el('footer', {}, el('button', { clase: 'boton', type: 'button', onclick: () => cerrar() }, 'Cancelar'), guardar);
    form.append(pie);
    const d = el('dialog', { clase: 'panel', 'aria-label': titulo }, el('header', {}, el('h2', {}, titulo)), form);
    const leerForm = () =>
      Object.fromEntries(
        grupos.flatMap((g) => g.campos).map((c) => [c.clave, form.elements[c.clave].value.trim() || (c.vacio ?? null)]),
      );
    const inicial = JSON.stringify(leerForm());
    let terminado = false;
    const fin = (r) => {
      terminado = true;
      d.close();
      d.remove();
      listo(r);
    };
    const cerrar = (r = null) => {
      if (JSON.stringify(leerForm()) === inicial || confirm('Hay cambios sin guardar. ¿Querés descartarlos?')) fin(r);
    };
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      cerrar();
    });
    d.addEventListener('close', () => {
      if (!terminado) {
        d.remove();
        listo(null);
      }
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (guardar.disabled) return;
      guardar.disabled = true;
      guardar.textContent = 'Guardando…';
      error.textContent = '';
      try {
        const r = await alGuardar(leerForm());
        if (r) {
          avisar('Guardado');
          fin(r);
          return;
        }
      } catch (x) {
        error.textContent = x.message;
      }
      guardar.disabled = false;
      guardar.textContent = 'Guardar';
    });
    document.body.append(d);
    d.showModal();
  });
}
