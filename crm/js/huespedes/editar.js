import { crear, leer, modificar } from '../nucleo/api.js?v=edcc94a6';
import { nombreCompleto } from '../nucleo/formato.js?v=edcc94a6';
import { abrirFormulario } from '../nucleo/interfaz.js?v=edcc94a6';
import { deIso, escribirNacimiento, isoNacimiento, leerNacimiento } from '../nucleo/validaciones.js?v=edcc94a6';
import { camposGustos, gruposAcompanante, gruposHuesped } from './campos.js?v=edcc94a6';

// El cumpleaños se escribe en una sola casilla y se guarda en las tres columnas de siempre.
const cumpleDe = (h) =>
  h.fecha_nacimiento
    ? deIso(h.fecha_nacimiento)
    : h.cumple_dia && h.cumple_mes
      ? escribirNacimiento({ dia: h.cumple_dia, mes: h.cumple_mes })
      : '';
export function separarCumple({ cumple, ...d }) {
  const n = leerNacimiento(cumple);
  return { ...d, cumple_dia: n?.dia ?? null, cumple_mes: n?.mes ?? null, fecha_nacimiento: isoNacimiento(n) };
}
// true si se puede guardar: avisa cuando el documento ya está en otra ficha.
export async function documentoLibre(numero, propio) {
  if (!numero) return true;
  const [otro] = await leer(
    `huespedes?select=id,apellido,nombre&numero_documento=eq.${encodeURIComponent(numero)}&archivado_en=is.null&limit=1`,
  );
  return !otro || otro.id === propio || confirm(`Ya existe ${nombreCompleto(otro)} con ese documento. ¿Guardar igual?`);
}

export async function editarHuesped(h) {
  return abrirFormulario({
    titulo: h ? 'Editar huésped' : 'Nuevo huésped',
    grupos: gruposHuesped,
    valores: h ? { ...h, cumple: cumpleDe(h), etiquetas: (h.etiquetas || []).join(', ') } : { pais: 'Argentina' },
    alGuardar: async (datos) => {
      const d = {
        ...separarCumple(datos),
        etiquetas: [
          ...new Set(
            (datos.etiquetas || '')
              .split(',')
              .map((x) => x.trim())
              .filter(Boolean),
          ),
        ],
      };
      if (d.numero_documento !== h?.numero_documento && !(await documentoLibre(d.numero_documento, h?.id))) return null;
      return h ? modificar('huespedes', h, d) : crear('huespedes', d);
    },
  });
}

// inicial: datos ya sabidos de alguien nuevo (de una anotación o de otra ficha).
export const editarAcompanante = (h, a, inicial = {}) =>
  abrirFormulario({
    titulo: a ? 'Editar acompañante' : 'Nuevo acompañante',
    grupos: gruposAcompanante,
    valores: a ? { ...a, nacimiento: deIso(a.fecha_nacimiento) } : { apellido: h.apellido, ...inicial },
    alGuardar: ({ nacimiento, ...resto }) => {
      const d = { ...resto, fecha_nacimiento: isoNacimiento(leerNacimiento(nacimiento)) };
      return a
        ? modificar('acompanantes', a, d)
        : crear('acompanantes', { ...d, huesped_id: h.id, ficha_id: inicial.ficha_id ?? null });
    },
  });

// Solo los gustos, para anotarlos rápido mientras se atiende.
export const editarGustos = (h) =>
  abrirFormulario({
    titulo: `Gustos de ${nombreCompleto(h)}`,
    grupos: [{ campos: camposGustos }],
    valores: h,
    alGuardar: (d) => modificar('huespedes', h, d),
  });
