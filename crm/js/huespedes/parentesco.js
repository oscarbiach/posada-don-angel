// Quién es quién en la familia de un huésped. Funciones puras: se prueban en pruebas/parentesco.prueba.js
import { normalizar } from '../nucleo/formato.js?v=bc03ecee';
import { edadActual } from './insignias.js?v=bc03ecee';

export const VINCULOS = [
  'Esposo/a',
  'Pareja',
  'Hijo/a',
  'Madre/Padre',
  'Hermano/a',
  'Nieto/a',
  'Abuelo/a',
  'Cuñado/a',
  'Familiar',
  'Amigo/a',
  'Otro',
];
const esPareja = (a) => ['Esposo/a', 'Pareja'].includes(a.vinculo);
const orden = (a) => (VINCULOS.includes(a.vinculo) ? VINCULOS.indexOf(a.vinculo) : VINCULOS.length);
export const porVinculo = (l) => [...l].sort((a, b) => orden(a) - orden(b) || a.id - b.id);
const comoSeLlama = (a) => [a.nombre, a.apellido].filter(Boolean).join(' ');

// Una línea para atender el teléfono: «En pareja con Luis Prueba · 2 hijos: Juan (8) y Ana (5)».
export function resumenFamilia(acompanantes, dia) {
  const pareja = acompanantes.filter(esPareja).at(-1),
    hijos = acompanantes.filter((a) => a.vinculo === 'Hijo/a');
  const nombres = hijos.map((a) => {
    const e = edadActual(a, dia);
    return (a.nombre || a.apellido) + (e ? ` (${e.edad})` : '');
  });
  const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0];
  return [
    pareja && `${pareja.vinculo === 'Pareja' ? 'En pareja' : 'Matrimonio'} con ${comoSeLlama(pareja)}`,
    hijos.length && `${hijos.length === 1 ? 'Hijo/a' : `${hijos.length} hijos`}: ${lista}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

// Lo mismo, con lo poco que trae la lista de huéspedes.
export const familiaCorta = (r) =>
  [r.pareja && `con ${r.pareja}`, r.hijos && `${r.hijos} ${r.hijos === 1 ? 'hijo/a' : 'hijos'}`].filter(Boolean).join(' y ');

// Las anotaciones viejas suelen decir quién vino. Devuelve frases sobre la familia y personas con nombre y documento, para agregarlas de un toque.
const FAMILIA =
  /\b(matr[io]monii?o|pareja|espos[oa]s?|marido|hij[oa]s?|novi[oa]|herman[oa]s?|cunad[oa]s?|madre|padres?|niet[oa]s?|abuel[oa]s?|bebes?|sobrin[oa]s?|suegr[oa]s?|familia)\b/;
const PERSONA =
  /^\s*(\p{Lu}[\p{L}'.]+(?:\s+[\p{L}'.]+){1,4}?)\s*[-–:,]?\s*(?:DNI\s*[:.]?\s*)?(\d{1,2}\.?\d{3}\.?\d{3})(?![\d.])/u;
export function pistas(estadias, huesped, acompanantes) {
  const conocidos = [huesped, ...acompanantes],
    documentos = new Set(conocidos.map((x) => x.numero_documento?.replace(/\D/g, '')).filter(Boolean)),
    nombres = conocidos.map((x) =>
      normalizar(`${x.nombre || ''} ${x.apellido || ''}`)
        .split(/\s+/)
        .filter(Boolean),
    );
  const yaEsta = (n) => {
    const p = normalizar(n).split(/\s+/);
    return nombres.some((c) => c.length > 1 && p.filter((x) => c.includes(x)).length >= 2);
  };
  const frases = new Map(),
    personas = new Map();
  for (const e of estadias)
    for (const linea of String(e.anotacion_planilla || '').split('\n')) {
      const m = linea.match(PERSONA);
      if (m) {
        const documento = m[2].replace(/\D/g, ''),
          partes = m[1].trim().split(/\s+/);
        if (!documentos.has(documento) && !yaEsta(m[1]) && documento.length >= 7)
          personas.set(documento, {
            nombre: partes.slice(0, -1).join(' '),
            apellido: partes.at(-1),
            numero_documento: documento,
          });
      } else if (FAMILIA.test(normalizar(linea))) {
        const texto = linea.trim();
        if (!frases.has(normalizar(texto))) frases.set(normalizar(texto), { texto, ingreso: e.ingreso });
      }
    }
  return { frases: [...frases.values()].slice(0, 4), personas: [...personas.values()].slice(0, 6) };
}

// Gustos con las palabras que se usan en la ficha.
export const gustos = (h) =>
  [
    ['Desayuno', h.desayuno],
    ['Asador', { Siempre: 'Lo usa siempre', 'A veces': 'Lo usa a veces', No: 'No lo usa' }[h.asador] ?? h.asador],
    ['Comidas', h.comidas],
    ['Prefiere', h.preferencias],
    ['Para tener en cuenta', h.observaciones],
  ].filter(([, v]) => v);
