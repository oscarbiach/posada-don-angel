import { crear, leer, modificar } from '../nucleo/api.js';
import { abrirFormulario, el, poner } from '../nucleo/interfaz.js';
import { GRUPOS, leerPreguntas, urlFoto } from '../../../compartido/contenidos-web.js';
import { campoFotos } from './campos.js';

const revisar = {
  whatsapp: [/^\d{10,15}$/, 'El WhatsApp va solo con números, con 54 9 adelante.'],
  whatsapp2: [/^\d{10,15}$/, 'El WhatsApp alternativo va solo con números.'],
  mapa: [/^https:\/\//, 'El enlace del mapa tiene que empezar con https://'],
  instagram: [/^[\w.]+$/, 'De Instagram va solo el usuario, sin @.'],
  facebook: [/^[\w.]+$/, 'De Facebook va solo el usuario.'],
};

export async function vistaWeb(raiz) {
  const filas = Object.fromEntries((await leer('web_ajustes?select=*&limit=1000')).map((f) => [f.clave, f]));
  const guia = await fetch('../guia/textos.json')
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => []);
  const cambiado = (c) => Boolean(filas[c.clave]?.valor);
  const recargar = () => vistaWeb(raiz);
  async function editar(g) {
    const campos = g.campos.map((c) => ({
      ...c,
      crear: c.tipo === 'foto' || c.tipo === 'fotos' ? (comunes, v) => campoFotos(comunes, v, c.tipo === 'fotos') : null,
    }));
    const listo = await abrirFormulario({
      titulo: g.titulo,
      valores: Object.fromEntries(g.campos.map((c) => [c.clave, filas[c.clave]?.valor || c.original])),
      grupos: [{ campos }],
      extra: () => el('p', { clase: 'suave' }, 'Si dejás un dato vacío, vuelve el original.'),
      alGuardar: async (d) => {
        for (const [k, v] of Object.entries(d)) if (v && revisar[k] && !revisar[k][0].test(v)) throw new Error(revisar[k][1]);
        if (d.preguntas && !leerPreguntas(d.preguntas).length)
          throw new Error('Escribí cada pregunta en un renglón y su respuesta en el siguiente.');
        for (const c of g.campos) {
          const v = d[c.clave] || '',
            valor = v === c.original.trim() ? '' : v,
            f = filas[c.clave];
          if ((f?.valor || '') === valor) continue;
          filas[c.clave] = f
            ? await modificar('web_ajustes', f, { valor })
            : await crear('web_ajustes', { clave: c.clave, valor });
        }
        return true;
      },
    });
    if (listo) recargar();
  }
  const fila = (g, detalle) =>
    el(
      'li',
      {},
      el(
        'button',
        { clase: 'fila', onclick: () => editar(g) },
        el('strong', {}, g.titulo),
        g.campos.some(cambiado)
          ? el('span', { clase: 'estado reservada' }, 'Modificado')
          : el('span', { clase: 'suave' }, detalle || 'Original'),
      ),
    );
  const oculta = (g) => (filas[g.id + '_visible']?.valor === 'no' ? 'Oculta' : '');
  const aviso = filas.aviso_activo?.valor === 'si' && filas.aviso_texto?.valor;
  const paginas = guia.map((p) => ({
    titulo: p.titulo,
    grupo: p.grupo,
    campos: [
      {
        clave: 'guia_' + p.slug,
        texto: 'Texto de la página',
        tipo: 'largo',
        filas: 22,
        ancho: 'completo',
        original: p.texto,
        ayuda:
          '## es un título, - una lista, **así** queda en negrita y [texto](dirección) es un enlace. Los horarios entre llaves salen de la sección Horarios.',
      },
    ],
  }));
  poner(
    raiz,
    el(
      'div',
      { clase: 'encabezado' },
      el('h1', {}, 'Página web'),
      el('a', { clase: 'boton', href: '../', target: '_blank', rel: 'noopener' }, 'Ver la web'),
    ),
    el('p', { clase: 'suave' }, 'Lo que guardás acá se ve enseguida en la web. Los precios no aparecen en ninguna sección.'),
    aviso && el('section', { clase: 'nota' }, el('h2', {}, 'Aviso visible ahora'), el('p', {}, aviso)),
    el(
      'section',
      {},
      el('h2', {}, 'Página de inicio'),
      el(
        'ul',
        { clase: 'lista' },
        GRUPOS.map((g) => fila(g, oculta(g))),
      ),
    ),
    paginas.length > 0 &&
      [...new Set(paginas.map((p) => p.grupo))].map((n) =>
        el(
          'details',
          {},
          el('summary', {}, `Guía: ${n}`),
          el(
            'ul',
            { clase: 'lista' },
            paginas.filter((p) => p.grupo === n).map((p) => fila(p)),
          ),
        ),
      ),
  );
}
