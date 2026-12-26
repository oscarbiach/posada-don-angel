// Aplica en la página los contenidos guardados desde el panel. Si no hay cambios o falla la conexión, queda el contenido original.
import { CLAVE_PUBLICABLE, URL_BASE } from './configuracion.js?v=a2f2d372';
import {
  completar,
  leerComidas,
  leerBloques,
  leerPreguntas,
  mostrarTelefono,
  personas,
  renglones,
  textoDe,
  urlFoto,
  valorDe,
} from './contenidos-web.js?v=a2f2d372';

// Corta un pedido que tarda demasiado. AbortSignal.timeout no existe en iPhone con iOS 15.
export const plazo = (ms) => {
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
};
const LLAVE = 'posada.web',
  RAIZ = new URL('../', import.meta.url);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nodo = (etiqueta, texto) => {
  const n = document.createElement(etiqueta);
  if (texto != null) n.textContent = texto;
  return n;
};
const ruta = (v) => new URL(v, RAIZ).href;
const digitos = (t) => String(t).replace(/\D/g, '');
export let ajustes = {};

// Texto con **negrita** y [enlace](dirección), sin interpretar HTML.
function enLinea(destino, texto) {
  for (const p of texto.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/)) {
    const n = p.match(/^\*\*([^*]+)\*\*$/),
      e = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (n) destino.append(nodo('strong', n[1]));
    else if (e && /^(https?:|mailto:|tel:|[\w./#-]+$)/i.test(e[2])) {
      const a = nodo('a', e[1]);
      a.href = /^[a-z]+:|^#/i.test(e[2]) ? e[2] : new URL(e[2], new URL('guia/', RAIZ)).href;
      if (/^http/i.test(e[2])) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      destino.append(a);
    } else destino.append(e ? e[1] : p);
  }
  return destino;
}
function prosa(texto) {
  return leerBloques(texto).map((b) => {
    if (b.fotos) {
      const u = nodo('ul');
      u.className = `galeria en-texto de-${Math.min(b.fotos.length, 3)}`;
      u.dataset.galeria = '';
      u.append(
        ...b.fotos
          .filter(([s]) => urlFoto(s))
          .map(([s, alt]) => {
            const l = nodo('li'),
              a = nodo('a'),
              i = nodo('img');
            a.href = i.src = ruta(s);
            i.alt = alt;
            i.loading = 'lazy';
            a.append(i);
            l.append(a);
            return l;
          }),
      );
      return u;
    }
    if (b.texto != null) return enLinea(nodo(b.tipo), b.texto);
    if (b.items) {
      const u = nodo('ul');
      u.append(...b.items.map((x) => enLinea(nodo('li'), x)));
      return u;
    }
    if (b.filas) {
      const d = nodo('div'),
        t = nodo('table');
      d.className = 'tabla';
      t.append(
        ...b.filas.map((f) => {
          const r = nodo('tr');
          r.append(...f.map((c) => enLinea(nodo('td'), c)));
          return r;
        }),
      );
      d.append(t);
      return d;
    }
    const p = nodo('p');
    b.lineas.forEach((l, i) => {
      if (i) p.append(nodo('br'));
      enLinea(p, l);
    });
    return p;
  });
}
function enlaces() {
  const v = (k) => valorDe(ajustes, k),
    tel = (t) => {
      const d = digitos(t).replace(/^0/, '');
      return 'tel:+' + (d.startsWith('54') ? d : '54' + d);
    };
  const mensaje = '?text=' + encodeURIComponent('Hola, quería consultar por una estadía en la posada.');
  const casos = {
    whatsapp: [`https://wa.me/${digitos(v('whatsapp'))}${mensaje}`, `WhatsApp ${mostrarTelefono(v('whatsapp'))}`],
    whatsapp2: [`https://wa.me/${digitos(v('whatsapp2'))}`, `WhatsApp alternativo ${mostrarTelefono(v('whatsapp2'))}`],
    llamar: ['tel:+' + digitos(v('whatsapp')), mostrarTelefono(v('whatsapp'))],
    telefono: [tel(v('telefono')), `Teléfono fijo ${v('telefono')}`],
    correo: ['mailto:' + v('correo'), v('correo')],
    instagram: ['https://www.instagram.com/' + encodeURIComponent(v('instagram')) + '/'],
    facebook: ['https://www.facebook.com/' + encodeURIComponent(v('facebook'))],
    mapa: [v('mapa')],
    resenas: [v('resenas')],
    resena_nueva: [v('resena_nueva')],
    agenda: [v('agenda')],
  };
  for (const a of $$('[data-enlace]')) {
    const [h, t] = casos[a.dataset.enlace];
    if (/^(https:|tel:|mailto:)/.test(h)) a.href = h;
    if (t && !a.classList.contains('flotante') && !('fijo' in a.dataset)) a.textContent = t;
  }
}
function aplicar(nuevos) {
  ajustes = nuevos;
  const v = (k) => valorDe(ajustes, k);
  $$('[data-guia]').forEach((g) => {
    const propio = ajustes['guia_' + g.dataset.guia];
    if (propio) g.replaceChildren(...prosa(completar(ajustes, propio)));
  });
  $$('[data-web]').forEach((n) => {
    n.textContent = textoDe(ajustes, n.dataset.web);
  });
  $$('[data-foto]').forEach((i) => {
    const f = ajustes[i.dataset.foto];
    if (!f || !urlFoto(f)) return;
    i.closest('picture')
      ?.querySelectorAll('source')
      .forEach((s) => s.remove());
    i.src = ruta(f);
  });
  // Fotos de cada lugar, elegidas en el sistema: la primera es la tapa y las demás van al pie de su ficha. «ninguna» la deja sin foto.
  $$('[data-foto-lugar]').forEach((marco) => {
    const v = ajustes[`lugar_${marco.dataset.fotoLugar}_fotos`];
    if (!v) return;
    const f = renglones(v).filter(urlFoto),
      nombre = marco.closest('.lugar').querySelector('.lugar-datos b').textContent,
      ficha = document.querySelector(`[data-guia="lugar-${marco.dataset.fotoLugar}"]`);
    const imagen = (x, i) =>
      Object.assign(nodo('img'), { src: ruta(x), alt: `${nombre}${i ? `, foto ${i + 1}` : ''}`, loading: 'lazy' });
    marco.replaceChildren(...f.slice(0, 1).map(imagen));
    ficha?.querySelectorAll('.galeria').forEach((g) => g.remove());
    if (f.length > 1) {
      const u = nodo('ul');
      u.className = `galeria en-texto de-${Math.min(f.length - 1, 3)}`;
      u.dataset.galeria = '';
      u.append(
        ...f.slice(1).map((x, i) => {
          const l = nodo('li'),
            a = nodo('a');
          a.href = ruta(x);
          a.append(imagen(x, i + 1));
          l.append(a);
          return l;
        }),
      );
      ficha?.append(u);
    }
  });
  {
    const p = document.querySelector('.portada'),
      fotos = v('portada_modo') === 'fotos';
    if (p && p.classList.contains('con-fotos') !== fotos) {
      p.classList.toggle('con-fotos', fotos);
      p.dispatchEvent(new Event('modo-portada'));
    }
  }
  if (ajustes.portada_fotos) {
    const f = renglones(ajustes.portada_fotos).filter(urlFoto),
      c = document.querySelector('.portada-fotos');
    if (c && f.length) {
      c.replaceChildren(
        ...f.map((x, i) => {
          const p = nodo('picture'),
            m = nodo('img');
          m.src = ruta(x);
          m.alt = '';
          if (i) m.loading = 'lazy';
          p.append(m);
          return p;
        }),
      );
      c.parentElement.dispatchEvent(new Event('fotos-cambiadas'));
    }
  }
  if (ajustes.hab_incluye)
    $$('.incluye').forEach((u) => u.replaceChildren(...renglones(v('hab_incluye')).map((x) => nodo('li', x))));
  $$('.preguntas').forEach((p) =>
    p.replaceChildren(
      ...leerPreguntas(v('preguntas')).map((x) => {
        const d = nodo('details');
        d.append(nodo('summary', completar(ajustes, x.pregunta)), nodo('p', completar(ajustes, x.respuesta)));
        return d;
      }),
    ),
  );
  if (ajustes.galeria_fotos)
    $$('.tira').forEach((u) =>
      u.replaceChildren(
        ...renglones(v('galeria_fotos'))
          .filter(urlFoto)
          .map((x, i) => {
            const l = nodo('li'),
              b = nodo('button'),
              m = nodo('img');
            b.dataset.ampliar = '';
            m.src = ruta(x);
            m.alt = `Posada Don Angel, foto ${i + 1}`;
            m.loading = 'lazy';
            b.append(m);
            l.append(b);
            return l;
          }),
      ),
    );
  $$('[data-cuarto]').forEach((l) => {
    const k = l.dataset.cuarto;
    if (!l.matches('article')) l.hidden = v(k + '_visible') === 'no';
    if (l.dataset.capacidad) l.dataset.capacidad = v(k + '_personas');
    const f = renglones(ajustes[k + '_fotos'] || '').filter(urlFoto),
      i = l.querySelector('[data-tapa] img') || (l.matches('.hab-otras a') && l.querySelector('img'));
    if (f.length && i) i.src = ruta(f[0]);
  });
  $$('[data-personas]').forEach((n) => {
    n.textContent = personas(v(n.dataset.personas + '_personas'));
  });
  $$('[data-fotos-de]').forEach((u) => {
    const f = renglones(ajustes[u.dataset.fotosDe + '_fotos'] || '').filter(urlFoto);
    if (!f.length) return;
    u.replaceChildren(
      ...f.map((x, i) => {
        const l = nodo('li'),
          m = nodo('img');
        m.src = ruta(x);
        m.alt = `${u.dataset.titulo}, foto ${i + 1}`;
        l.append(m);
        return l;
      }),
    );
    u.dispatchEvent(new Event('fotos-cambiadas'));
  });
  // Fotos que se suman a una página cuando los dueños las suben.
  $$('[data-fotos-nuevas]').forEach((u) => {
    const f = renglones(v(u.dataset.fotosNuevas)).filter(urlFoto);
    u.hidden = !f.length;
    u.replaceChildren(
      ...f.map((x, i) => {
        const l = nodo('li'),
          a = nodo('a');
        a.href = ruta(x);
        a.append(Object.assign(nodo('img'), { src: ruta(x), alt: `Asadores, foto ${i + 1}`, loading: 'lazy' }));
        l.append(a);
        return l;
      }),
    );
  });
  if (ajustes.comidas)
    $$('[data-comidas]').forEach((u) =>
      u.replaceChildren(
        ...leerComidas(v('comidas')).map((c) => {
          const l = nodo('li');
          l.append(nodo('b', c.nombre), nodo('span', c.direccion));
          for (const t of c.telefonos) {
            const p = nodo('p'),
              n = nodo('span', t.texto);
            n.className = 'numero';
            p.append(n);
            for (const [texto, href, clase] of [
              t.celular && ['WhatsApp', `https://wa.me/${t.numero}`, 'boton lleno'],
              ['Llamar', `tel:+${t.numero}`, 'boton borde'],
            ].filter(Boolean)) {
              const a = Object.assign(nodo('a', texto), { href, className: clase });
              a.setAttribute('aria-label', `${texto === 'Llamar' ? 'Llamar' : 'WhatsApp'} a ${c.nombre}`);
              if (href.startsWith('http')) Object.assign(a, { target: '_blank', rel: 'noopener' });
              p.append(a);
            }
            l.append(p);
          }
          return l;
        }),
      ),
    );
  const aviso = document.querySelector('.aviso-web');
  aviso.hidden = v('aviso_activo') !== 'si' || !v('aviso_texto');
  aviso.textContent = textoDe(ajustes, 'aviso_texto');
  enlaces();
}
export async function cargarAjustes() {
  let guardado = null;
  try {
    guardado = localStorage.getItem(LLAVE);
    if (guardado && guardado !== '{}') aplicar(JSON.parse(guardado));
  } catch {
    /* sin almacenamiento, se sigue con la red */
  }
  try {
    const r = await fetch(`${URL_BASE}/rest/v1/web_ajustes?select=clave,valor`, {
      headers: { apikey: CLAVE_PUBLICABLE },
      signal: plazo(8000),
    });
    if (!r.ok) return;
    const nuevo = Object.fromEntries(
        (await r.json()).filter((x) => typeof x.valor === 'string' && x.valor).map((x) => [x.clave, x.valor]),
      ),
      texto = JSON.stringify(nuevo);
    if (texto !== (guardado ?? '{}')) aplicar(nuevo);
    try {
      localStorage.setItem(LLAVE, texto);
    } catch {
      /* igual se ve bien */
    }
  } catch {
    /* sin conexión: queda lo que había */
  }
}
