// Compara las reservas del Excel con las que ya están en el sistema. Funciones puras: se prueban en pruebas/importar.prueba.js
const limpio = (t) =>
  String(t ?? '')
    .replace(/\s+/g, ' ')
    .trim();
const llano = (t) =>
  limpio(t)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export const nombreDe = (t) =>
  limpio(
    t
      .replace(/[\d][\d\s()\-]{6,}\d/g, ' ')
      .replace(/\(?\d[\d\s+a-z]*\)/gi, ' ')
      .replace(/\b\d+(\s*\+\s*\d+)*\b/g, ' ')
      .replace(/[()]/g, ' '),
  ).replace(/^[\s,.\-–/+]+|[\s,\-–/+]+$/g, '');
const personasDe = (t) => {
  const m = t.match(/\(\s*(\d+(?:\s*\+\s*\d+)*)/) || t.match(/(?:^|\s)(\d(?:\s*\+\s*\d)*)\s*\)?$/);
  if (!m) return null;
  const n = m[1].split('+').reduce((a, b) => a + +b, 0);
  return n > 0 && n <= 12 ? n : null;
};
const sinAutor = (t) => t.replace(/^\s*(?:Oscar(?: G\.| Gabriel)?(?: Bianchi)?|User|Usuario\S*)\s*:\s*/i, '').trim();
const claveDe = (n) => {
  const k = llano(n)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return /[a-z]/.test(k) ? k : '';
};
const COMUNES = new Set(
  'saldo reserva sena cuenta abonado abonada abona pagado debito credito para solo estadia transferencia tarjeta noche noches dias user oscar gabriel total resta pesos efectivo huesped huespedes mayores menores matrimonio hijos'.split(
    ' ',
  ),
);
const palabras = (t) =>
  new Set(
    claveDe(t)
      .split(' ')
      .filter((x) => x.length > 2 && !COMUNES.has(x)),
  );
const comparten = (a, b) => [...a].some((x) => b.has(x));
// Nombres de la familia guardados como huellas, porque este archivo es público.
const huella = (t) => [...t].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
const FAMILIA = new Set([1176159896, 9808559, -805164151, 306439113, 745248793, 1018151932, -2094832530, 10266]);
const pisan = (a, b) => a.ingreso < b.egreso && b.ingreso < a.egreso;

const numero = (s) => +s.replace(/[.,]/g, '');
const N = '(\\d{1,3}(?:[.,]\\d{3})+|\\d+)(?:[.,]\\d{1,2})?(?!\\d)';
// Mismas reglas que se usaron al cargar la planilla por primera vez.
export function importeDeNota(t, noches) {
  const v = (re) => {
    const m = t.match(new RegExp(re, 'i'));
    return m && numero(m[1]);
  };
  if (!/\$/.test(t)) return null;
  const directo = v(`total[^$\\d]{0,14}\\$\\s*${N}`) ?? v(`\\$\\s*${N}\\s*(?:x|por)\\s*\\d+\\s*(?:noche|d[ií]a)`);
  if (directo != null) return directo;
  const noche = v(`\\$\\s*${N}\\s*(?:x|por)\\s*(?:noche|d[ií]a)`);
  if (noche != null && noches > 0) return noche * noches;
  const estadia = v(`estad[ií]a[^$\\d]{0,8}\\$\\s*${N}`);
  if (estadia != null) return estadia;
  const sena = v(`(?:se[ñn]a|reserva|a cuenta|dep[oó]sito)[^$\\d]{0,8}\\$\\s*${N}`),
    saldo = v(`saldo[^$\\d]{0,8}\\$\\s*${N}`);
  if (sena != null && saldo != null) return sena + saldo;
  if ((t.match(/\$\s*\d/g) || []).length === 1 && !/hu[eé]sped|persona|se[ñn]a|reserva|cuenta|saldo/i.test(t)) {
    const x = v(`\\$\\s*${N}`);
    return x >= 100 ? x : null;
  }
  return null;
}
export const contactos = (t) => {
  const tel = new Set();
  for (const m of t.matchAll(/(?:\+?54[\s-]*)?(?:\(?0?\d{2,4}\)?[\s-]*)(?:\(?15\)?[\s-]*)?\d{2,4}[\s-]?\d{4,8}/g)) {
    if (
      /\$\s*$/.test(t.slice(Math.max(0, m.index - 3), m.index)) ||
      /(cuit|cuil|dni|cbu)[^a-z]{0,6}$/i.test(t.slice(Math.max(0, m.index - 10), m.index))
    )
      continue;
    let d = m[0].replace(/\D/g, '');
    if (d.length > 11 && d.startsWith('54')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('9')) d = d.slice(1);
    d = d.replace(/^0/, '');
    if (d.length === 12) d = d.replace(/^(\d{2,4})15(\d{6,8})$/, (x, a, b) => (a.length + b.length === 10 ? a + b : x));
    if (d.length === 10 && /^[1-3]/.test(d)) tel.add(d);
  }
  const mail = [...new Set((t.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []).map((x) => x.toLowerCase()))];
  return { celular: tel.size === 1 ? [...tel][0] : null, correo: mail.length === 1 ? mail[0] : null };
};

// Une las estadías cortadas entre dos calendarios y las repetidas en dos hojas.
export function ordenar(celdas) {
  let l = celdas.map((e) => {
    const texto = limpio(e.texto),
      nombre = nombreDe(texto);
    return {
      ...e,
      texto,
      nombre,
      personas: personasDe(texto),
      nota: sinAutor(e.nota),
      celdas: [`${e.hoja}!${e.celda}`],
      clave: claveDe(nombre),
    };
  });
  const sumar = (a, b) => {
    a.celdas.push(...b.celdas);
    if (b.nota && !a.nota.includes(b.nota)) a.nota = [a.nota, b.nota].filter(Boolean).join('\n---\n');
    a.personas ??= b.personas;
    a.textos = [...new Set([...(a.textos || [a.texto]), ...(b.textos || [b.texto])])];
  };
  l.sort(
    (a, b) => a.hoja.localeCompare(b.hoja) || a.habitacion.localeCompare(b.habitacion) || a.ingreso.localeCompare(b.ingreso),
  );
  l = l.reduce((r, e) => {
    const p = r.at(-1);
    if (
      p &&
      p.hoja === e.hoja &&
      p.habitacion === e.habitacion &&
      p.tocaFin &&
      e.tocaInicio &&
      p.egreso === e.ingreso &&
      p.clave &&
      p.clave === e.clave
    ) {
      sumar(p, e);
      p.egreso = e.egreso;
      p.tocaFin = e.tocaFin;
    } else r.push(e);
    return r;
  }, []);
  l.sort((a, b) => b.hoja.localeCompare(a.hoja));
  const r = [],
    porCuarto = new Map();
  for (const e of l) {
    const k = e.habitacion + '|' + e.clave,
      vistos = porCuarto.get(k) || porCuarto.set(k, []).get(k),
      p = vistos.find((x) => x.hoja !== e.hoja && pisan(x, e));
    if (p) {
      sumar(p, e);
      if (e.ingreso < p.ingreso && p.tocaInicio) p.ingreso = e.ingreso;
      if (e.egreso > p.egreso && p.tocaFin) p.egreso = e.egreso;
    } else {
      vistos.push(e);
      r.push(e);
    }
  }
  return r.sort((a, b) => a.ingreso.localeCompare(b.ingreso) || a.habitacion.localeCompare(b.habitacion));
}

// existentes: [{ id, habitacion, ingreso, egreso, origen, anotacion, huesped, huesped_id }]
// hojas: si se indican, también devuelve las que vinieron de esas hojas y ya no figuran.
export function comparar(celdas, existentes, huespedes, hoy, hojas) {
  const porCuarto = Map.groupBy
    ? Map.groupBy(existentes, (e) => e.habitacion)
    : existentes.reduce((m, e) => m.set(e.habitacion, [...(m.get(e.habitacion) || []), e]), new Map());
  const datos = new Map(
    existentes.map((e) => [
      e,
      {
        celdas: new Set((e.origen || '').replace(/ \(.*\)$/, '').split(', ')),
        pal: palabras(`${e.huesped} ${(e.anotacion || '').split('\n')[0]}`),
        clave: claveDe(nombreDe((e.anotacion || '').split('\n')[0].split(' / ')[0])),
      },
    ]),
  );
  const r = { iguales: [], nuevas: [], cambiadas: [], superpuestas: [], ausentes: [] };
  const vistas = new Set();
  for (const e of ordenar(celdas)) {
    const pal = palabras(e.nombre),
      cerca = (porCuarto.get(e.habitacion) || []).filter((x) => pisan(e, x));
    const mismo = (x) => {
      const d = datos.get(x);
      return (
        (e.clave ? comparten(pal, d.pal) || d.clave === e.clave : !d.clave) ||
        (x.ingreso === e.ingreso && x.egreso === e.egreso && e.celdas.some((c) => d.celdas.has(c)))
      );
    };
    const suyas = cerca.filter(mismo);
    suyas.forEach((x) => vistas.add(x));
    const exacta = suyas.find((x) => x.ingreso === e.ingreso && x.egreso === e.egreso);
    if (exacta) r.iguales.push({ ...e, ya: exacta });
    else if (suyas.length) r.cambiadas.push({ ...e, ya: suyas[0] });
    else (cerca.length ? r.superpuestas : r.nuevas).push({ ...e, ya: cerca[0] });
  }
  if (hojas) r.ausentes = existentes.filter((x) => !vistas.has(x) && x.origen && hojas.has(x.origen.split('!')[0]));
  for (const e of [...r.nuevas, ...r.superpuestas]) completar(e, huespedes, hoy);
  return r;
}

function completar(e, huespedes, hoy) {
  const todo = `${e.texto}\n${e.nota}`,
    pal = palabras(e.nombre),
    noches = Math.round((Date.parse(e.egreso) - Date.parse(e.ingreso)) / 864e5);
  Object.assign(e, contactos(e.texto.replace(/\(\d(?:\+\d)*\)/g, ' ') + '\n' + e.nota));
  e.noches = noches;
  e.anotacion = [(e.textos || [e.texto]).filter(Boolean).join(' / '), e.nota].filter(Boolean).join('\n');
  e.importe = importeDeNota(todo, noches);
  e.menores = +(todo.match(/([1-9])\s*(?:menor|hij|ni[ñn]|chic|nen)/i)?.[1] || 0) || null;
  e.familia = FAMILIA.has(huella(e.clave || ''));
  e.estado = /cancel|suspend|anulad|no vin/i.test(todo)
    ? 'cancelada'
    : e.egreso <= hoy
      ? 'finalizada'
      : e.ingreso <= hoy
        ? 'alojada'
        : 'reservada';
  const completo = (n) =>
    claveDe(n)
      .split(' ')
      .filter((x) => x.length > 2).length > 1;
  e.candidatos = !e.clave
    ? huespedes.filter((h) => h.nombre === 'Sin nombre en la planilla')
    : huespedes
        .map((h) => {
          const c = claveDe(h.nombre),
            tel = e.celular && h.celular && h.celular.replace(/\D/g, '').endsWith(e.celular);
          return {
            ...h,
            igual: c === e.clave,
            puntos: (tel ? 4 : 0) + (c === e.clave ? 2 : 0) + (comparten(pal, palabras(h.nombre)) ? 1 : 0),
          };
        })
        .filter((h) => h.puntos)
        .sort((a, b) => b.puntos - a.puntos)
        .slice(0, 12);
  // Solo se elige una ficha existente si no hay dudas; un apellido suelto puede ser otra persona.
  const seguros = e.candidatos.filter((h) => !e.clave || h.puntos >= 5 || (h.igual && (e.familia || completo(e.nombre))));
  e.huesped_id = seguros.length === 1 ? seguros[0].id : seguros.length > 1 && e.familia ? seguros[0].id : null;
}

// Junta en una sola ficha nueva las reservas del mismo grupo: mismo nombre y fechas que se tocan.
export function paraGuardar(elegidas) {
  const fichas = [];
  return elegidas.map((e) => {
    let ref = null;
    if (!e.huesped_id) {
      ref = fichas.findIndex(
        (f) =>
          e.clave &&
          f.clave === e.clave &&
          f.l.some((x) => Math.abs(Date.parse(x.egreso) - Date.parse(e.ingreso)) <= 864e5 || pisan(x, e)),
      );
      if (ref < 0) ref = fichas.push({ clave: e.clave, l: [] }) - 1;
      fichas[ref].l.push(e);
    }
    return {
      habitacion: e.habitacion,
      ingreso: e.ingreso,
      egreso: e.egreso,
      personas: e.personas,
      menores: e.menores,
      estado: e.estado,
      importe: e.importe,
      familia: e.familia,
      color: /^[0-9a-f]{6,8}$/i.test(e.color || '') ? '#' + e.color.slice(-6).toLowerCase() : null,
      anotacion: e.anotacion,
      origen: e.celdas.join(', '),
      huesped_id: e.huesped_id,
      ref,
      nombre: e.nombre || 'Sin nombre en la planilla',
      celular: e.celular,
      correo: e.correo,
    };
  });
}
