import { escribirMonto, leerMonto } from '../numeros/calculos.js?v=edcc94a6';
import { errorNacimiento, escribirNacimiento, leerNacimiento, ponerBarras } from './validaciones.js?v=edcc94a6';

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

// Cada vez que una pantalla se vuelve a pedir toma un número: con internet lento, la respuesta vieja no pisa a la nueva.
export function turno(raiz) {
  const mio = (raiz.dataset.turno = String(+(raiz.dataset.turno || 0) + 1));
  return () => raiz.dataset.turno === mio;
}
// Reemplaza el contenido ignorando vacíos (null, false), que el navegador escribiría como texto.
export const poner = (raiz, ...hijos) => raiz.replaceChildren(...hijos.flat(Infinity).filter((h) => h != null && h !== false));

let cajaAvisos;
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
  // Con una ventana abierta el aviso va adentro, porque si no queda tapado. Al cerrarla vuelve a su lugar.
  cajaAvisos ??= document.getElementById('avisos');
  const ventana = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (cajaAvisos.parentNode !== (ventana || document.body)) {
    (ventana || document.body).append(cajaAvisos);
    ventana?.addEventListener('close', () => document.body.append(cajaAvisos), { once: true });
  }
  cajaAvisos.replaceChildren(a);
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

// Error de un dato puntual: el formulario lo muestra en rojo en esa casilla.
export class ErrorDeCampo extends Error {
  constructor(clave, texto) {
    super(texto);
    this.clave = clave;
  }
}

// Campo: { clave, texto, tipo, opciones, ancho, requerido, falta, ayuda, validar, aviso, ordenar, crear }
//   tipo: además de los del navegador, 'largo', 'monto' y 'nacimiento'
//   ayuda: texto, o función de los valores · validar(valor, valores): error en rojo · aviso(valor, valores): advertencia que deja guardar
//   ordenar(valor): cómo queda escrito al salir de la casilla
const MONTO = {
  teclado: 'decimal',
  validar: (v) => (Number.isNaN(leerMonto(v)) ? 'No se entiende el importe. Escribilo así: 80.000 o 80.000,50.' : null),
  ordenar: (v) => escribirMonto(leerMonto(v)),
};
const NACIMIENTO = {
  teclado: 'numeric',
  marca: '15/3 o 15/3/1980',
  validar: errorNacimiento,
  mientras: ponerBarras,
  ordenar: (v) => escribirNacimiento(leerNacimiento(v)),
};
function campo(original, valor) {
  const c = { ...{ monto: MONTO, nacimiento: NACIMIENTO }[original.tipo], ...original };
  const id = 'c-' + c.clave,
    tipo = { monto: 'text', nacimiento: 'text' }[c.tipo] || c.tipo || 'text';
  const comunes = { id, name: c.clave, 'aria-required': c.requerido && 'true' };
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
      type: tipo,
      inputmode: c.teclado,
      list: c.lista,
      placeholder: c.marca,
      min: tipo === 'number' ? (c.min ?? 1) : null,
      max: tipo === 'number' ? c.max : null,
      maxlength: tipo === 'number' ? null : c.max,
      autocomplete: 'off',
      value: valor ?? '',
    });
  const ayuda = c.ayuda && el('small', { id: id + '-a' }),
    aviso = el('p', { clase: 'campo-aviso', id: id + '-v', role: 'status' }),
    error = el('p', { clase: 'campo-error', id: id + '-e' });
  // En los campos compuestos, el que se marca es la primera casilla visible.
  const casilla = () =>
    control.matches('input,select,textarea') ? control : control.querySelector('input:not([type=hidden]),button') || control;
  const nodo = el(
    'div',
    { clase: `campo ${c.ancho || ''}${c.requerido ? ' obligatorio' : ''}` },
    el('label', { for: id }, c.texto),
    control,
    error,
    aviso,
    ayuda,
  );
  const describir = () =>
    casilla().setAttribute(
      'aria-describedby',
      [error, aviso, ayuda]
        .filter((x) => x?.textContent)
        .map((x) => x.id)
        .join(' '),
    );
  return {
    c,
    nodo,
    casilla,
    tocado: false,
    conError: () => Boolean(error.textContent),
    marcar(texto) {
      error.textContent = texto || '';
      nodo.classList.toggle('mal', Boolean(texto));
      if (texto) casilla().setAttribute('aria-invalid', 'true');
      else casilla().removeAttribute('aria-invalid');
      describir();
    },
    comentar(v) {
      if (ayuda) ayuda.textContent = (typeof c.ayuda === 'function' ? c.ayuda(v) : c.ayuda) || '';
      const t = c.aviso?.(v[c.clave], v) || '';
      if (aviso.textContent !== t) aviso.textContent = t;
      describir();
    },
  };
}

// Lo que el navegador ya sabe revisar, dicho en español.
function errorBasico({ c, casilla }) {
  const x = casilla().validity;
  if (x?.badInput) return c.tipo === 'date' ? 'La fecha está incompleta.' : 'Acá van solo números.';
  if (x?.rangeUnderflow) return `Tiene que ser ${c.min ?? 1} o más.`;
  if (x?.rangeOverflow) return `Tiene que ser ${c.max} o menos.`;
  if (x?.stepMismatch) return 'Tiene que ser un número entero.';
  return null;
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

// Grupo: { titulo, campos, plegado, si(valores) }. Plegado: se abre al tocarlo y dice cuántos datos tiene. si: cuándo se muestra.
// validar(valores) devuelve { clave: error } para lo que depende de dos casillas.
// alCambiar(clave, valores, ayudas): ayudas.poner(clave, valor) completa otra casilla y ayudas.revisar() vuelve a mirar todo.
// extra(cerrar, ayudas) agrega contenido al pie y puede cerrar el formulario devolviendo otro resultado.
export function abrirFormulario({
  titulo,
  grupos,
  valores = {},
  alGuardar,
  extra,
  validar,
  alCambiar,
  // Dice si hay algo escrito fuera de las casillas que se perdería al cerrar.
  sinGuardar,
  textoGuardar = 'Guardar',
  listo: textoListo = 'Guardado',
}) {
  return new Promise((listo) => {
    const error = el('p', { clase: 'error', role: 'alert' });
    const guardar = el('button', { clase: 'boton principal', type: 'submit' }, textoGuardar);
    const partes = grupos.map((g) => {
      const items = sinHuecos(g.campos).map((c) => campo(c, valores[c.clave])),
        campos = el(
          'div',
          { clase: 'campos' },
          items.map((i) => i.nodo),
        ),
        cuenta = g.plegado && el('span', { clase: 'cuenta-datos' });
      const nodo = g.plegado
        ? el('details', { clase: 'mas-datos' }, el('summary', {}, el('span', {}, g.titulo), cuenta), campos)
        : el('fieldset', {}, g.titulo && el('legend', {}, g.titulo), campos);
      return { g, items, nodo, cuenta };
    });
    const form = el(
      'form',
      { novalidate: true },
      partes.map((p) => p.nodo),
    );
    const todos = partes.flatMap((p) => p.items);
    const uno = (c) => form.elements[c.clave].value.trim() || (c.vacio ?? null);
    const escrito = () => Object.fromEntries(todos.map(({ c }) => [c.clave, uno(c)]));
    // Lo de un grupo que no se muestra no cuenta.
    const leerForm = () => {
      const v = escrito();
      for (const { g } of partes) if (g.si && !g.si(v)) for (const c of g.campos) v[c.clave] = c.vacio ?? null;
      return v;
    };
    const inicial = {};
    const externos = {};
    let intentado = false;
    function problemas(v) {
      const r = {};
      for (const { g, items } of partes) {
        if (g.si && !g.si(v)) continue;
        for (const i of items) {
          const { c } = i,
            valor = v[c.clave];
          let e = errorBasico(i);
          if (!e && !valor && (typeof c.requerido === 'function' ? c.requerido(v) : c.requerido))
            e = c.falta || 'Completá este dato.';
          // Un dato viejo que nadie tocó no frena el guardado.
          if (!e && valor && valor !== inicial[c.clave]) e = c.validar?.(valor, v);
          if ((e ||= externos[c.clave])) r[c.clave] = e;
        }
      }
      for (const [k, e] of Object.entries(validar?.(v) || {})) if (e) r[k] ??= e;
      return r;
    }
    // escribiendo: solo corrige errores ya marcados; los nuevos aparecen al salir de la casilla o al guardar.
    function revisar(escribiendo = false) {
      const v = leerForm(),
        p = problemas(v);
      for (const { g, items, nodo, cuenta } of partes) {
        if (g.si) nodo.hidden = !g.si(v);
        if (cuenta) {
          const n = items.filter(({ c }) => {
            const x = v[c.clave],
              primera = c.opciones && String([c.opciones[0]].flat()[0]);
            return x && x !== primera && x !== c.habitual;
          }).length;
          cuenta.textContent = n ? `${n} ${n === 1 ? 'cargado' : 'cargados'}` : '';
        }
        for (const i of items) {
          i.comentar(v);
          const toca = intentado || i.tocado;
          if (escribiendo && !i.conError()) continue;
          i.marcar(toca ? p[i.c.clave] : '');
        }
      }
      if (intentado) resumir(p);
      return p;
    }
    function resumir(p) {
      const mal = todos.filter(({ c }) => p[c.clave]).map(({ c }) => c.texto);
      error.textContent = mal.length
        ? `${mal.length === 1 ? 'Hay un dato para corregir' : `Hay ${mal.length} datos para corregir`}: ${mal.join(', ')}.`
        : '';
    }
    function irAlPrimero(p) {
      const i = todos.find(({ c }) => p[c.clave]);
      if (!i) return;
      const plegado = i.nodo.closest('details');
      if (plegado) plegado.open = true;
      i.casilla().focus({ preventScroll: true });
      i.nodo.scrollIntoView({ block: 'center' });
    }
    const buscarItem = (clave) => todos.find(({ c }) => c.clave === clave);
    const ayudas = {
      form,
      revisar: () => revisar(true),
      casilla: (clave) => buscarItem(clave).casilla(),
      poner(clave, valor) {
        form.elements[clave].value = valor ?? '';
        delete externos[clave];
      },
    };
    const terceros = extra?.((r) => cerrar(r), ayudas);
    form.append(
      ...[terceros].flat(Infinity).filter(Boolean),
      el('footer', {}, error, el('button', { clase: 'boton', type: 'button', onclick: () => cerrar() }, 'Cancelar'), guardar),
    );
    const d = el('dialog', { clase: 'panel', 'aria-label': titulo }, el('header', {}, el('h2', {}, titulo)), form);
    Object.assign(inicial, escrito());
    const primero = JSON.stringify(inicial);
    let terminado = false;
    const fin = (r) => {
      terminado = true;
      d.close();
      d.remove();
      listo(r);
    };
    const cerrar = (r = null) => {
      if ((JSON.stringify(escrito()) === primero && !sinGuardar?.()) || confirm('Hay cambios sin guardar. ¿Querés descartarlos?'))
        fin(r);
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
    form.addEventListener('input', (e) => {
      const i = todos.find((x) => x.nodo.contains(e.target));
      if (!i) return;
      delete externos[i.c.clave];
      if (i.c.mientras && !e.inputType?.startsWith('delete') && e.target.selectionStart === e.target.value.length)
        e.target.value = i.c.mientras(e.target.value);
      if (e.target.name === i.c.clave) alCambiar?.(i.c.clave, leerForm(), ayudas);
      revisar(true);
    });
    form.addEventListener('focusout', (e) => {
      const i = todos.find((x) => x.nodo.contains(e.target));
      if (!i || terminado || i.nodo.contains(e.relatedTarget)) return;
      const v = uno(i.c);
      if (v && i.c.ordenar && v !== inicial[i.c.clave] && !i.c.validar?.(v, leerForm()))
        form.elements[i.c.clave].value = i.c.ordenar(v);
      if (v || i.casilla().validity?.badInput) i.tocado = true;
      revisar();
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (guardar.disabled) return;
      intentado = true;
      const p = revisar();
      if (Object.keys(p).length) return irAlPrimero(p);
      guardar.disabled = true;
      guardar.textContent = 'Guardando…';
      try {
        const r = await alGuardar(leerForm());
        if (r) {
          if (textoListo) avisar(textoListo);
          fin(r);
          return;
        }
      } catch (x) {
        if (x.clave && buscarItem(x.clave)) {
          externos[x.clave] = x.message;
          irAlPrimero(revisar());
        } else error.textContent = x.message;
      }
      guardar.disabled = false;
      guardar.textContent = textoGuardar;
    });
    revisar();
    document.body.append(d);
    d.showModal();
  });
}
