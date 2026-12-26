import { crear, leer, modificar } from '../nucleo/api.js?v=a2f2d372';
import { ErrorDeCampo, abrirFormulario, el, poner } from '../nucleo/interfaz.js?v=a2f2d372';
import { GRUPOS, leerPreguntas, renglones, urlFoto } from '../../../compartido/contenidos-web.js?v=a2f2d372';
import { campoFotos } from './campos.js?v=a2f2d372';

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
        for (const [k, v] of Object.entries(d))
          if (v && revisar[k] && !revisar[k][0].test(v)) throw new ErrorDeCampo(k, revisar[k][1]);
        if (d.preguntas && !leerPreguntas(d.preguntas).length)
          throw new ErrorDeCampo('preguntas', 'Escribí cada pregunta en un renglón y su respuesta en el siguiente.');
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
  // Fotos de cada paseo o balneario: la primera es la tapa. Sin fotos queda un color de fondo.
  const lugares = guia
    .filter((p) => p.slug.startsWith('lugar-'))
    .map((p) => {
      const clave = `lugar_${p.slug.slice(6)}_fotos`,
        original = [...new Set([p.foto, ...[...p.texto.matchAll(/^!\[[^\]]*\]\(([^)\s]+)\)$/gm)].map((m) => m[1])])].filter(
          Boolean,
        ),
        valor = filas[clave]?.valor;
      return {
        clave,
        nombre: p.titulo,
        original,
        fotos: valor ? renglones(valor).filter(urlFoto) : original,
        propia: Boolean(valor),
      };
    });
  async function editarFotos(l) {
    const guardar = async (valor) => {
      const f = filas[l.clave];
      return f ? modificar('web_ajustes', f, { valor }) : crear('web_ajustes', { clave: l.clave, valor });
    };
    const listo = await abrirFormulario({
      titulo: `Fotos de ${l.nombre}`,
      valores: { fotos: l.fotos.join('\n') },
      grupos: [
        {
          campos: [
            {
              clave: 'fotos',
              texto: 'Agregar fotos',
              ancho: 'completo',
              ayuda: 'La primera es la que se ve en la tarjeta. Si alguna no es de acá, tocá «Quitar».',
              crear: (comunes, v) => campoFotos(comunes, v, true),
            },
          ],
        },
      ],
      extra: (cerrar) =>
        l.propia &&
        el(
          'button',
          {
            clase: 'enlace',
            type: 'button',
            onclick: async () => {
              await guardar('');
              cerrar('original');
            },
          },
          'Volver a las fotos originales',
        ),
      alGuardar: async (d) => {
        await guardar(d.fotos || 'ninguna');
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
    el(
      'p',
      { clase: 'suave' },
      'Lo que guardás acá se ve enseguida en la web. Las tarifas de las habitaciones no aparecen. Los precios de bebidas se cambian en Despensa.',
    ),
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
    lugares.length > 0 &&
      el(
        'section',
        {},
        el('h2', {}, 'Fotos de los lugares'),
        el(
          'p',
          { clase: 'suave' },
          `Tocá un lugar para cambiar su foto o agregar otras. Faltan fotos en ${lugares.filter((l) => !l.fotos.length).length}.`,
        ),
        el(
          'ul',
          { clase: 'fotos-lugares' },
          [...lugares]
            .sort((a, b) => Boolean(a.fotos.length) - Boolean(b.fotos.length))
            .map((l) =>
              el(
                'li',
                {},
                el(
                  'button',
                  { onclick: () => editarFotos(l) },
                  l.fotos[0]
                    ? el('img', {
                        src: l.fotos[0].startsWith('https:') ? l.fotos[0] : '../' + l.fotos[0],
                        alt: '',
                        loading: 'lazy',
                      })
                    : el('span', { clase: 'sin-foto' }, 'Falta la foto'),
                  el('strong', {}, l.nombre),
                  el(
                    'span',
                    { clase: 'suave' },
                    l.fotos.length > 1 ? `${l.fotos.length} fotos` : l.fotos.length ? '1 foto' : 'Agregar',
                  ),
                ),
              ),
            ),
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
