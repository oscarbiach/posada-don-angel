import { crear, leer, modificar } from '../nucleo/api.js';
import { nombreCompleto } from '../nucleo/formato.js';
import { abrirFormulario } from '../nucleo/interfaz.js';
import { camposGustos, gruposAcompanante, gruposHuesped } from './campos.js';

export async function editarHuesped(h) {
  return abrirFormulario({
    titulo: h ? 'Editar huésped' : 'Nuevo huésped',
    grupos: gruposHuesped,
    valores: h ? { ...h, etiquetas: (h.etiquetas || []).join(', ') } : { pais: 'Argentina' },
    alGuardar: async (datos) => {
      const d = {
        ...datos,
        etiquetas: [
          ...new Set(
            (datos.etiquetas || '')
              .split(',')
              .map((x) => x.trim())
              .filter(Boolean),
          ),
        ],
      };
      if (Boolean(d.cumple_dia) !== Boolean(d.cumple_mes)) throw new Error('Para el cumpleaños hacen falta el día y el mes.');
      if (d.cumple_dia && +d.cumple_dia > new Date(2024, +d.cumple_mes, 0).getDate())
        throw new Error('Ese día no existe en el mes elegido.');
      if (d.numero_documento && d.numero_documento !== h?.numero_documento) {
        const [otro] = await leer(
          `huespedes?select=id,apellido,nombre&numero_documento=eq.${encodeURIComponent(d.numero_documento)}&limit=1`,
        );
        if (otro && otro.id !== h?.id && !confirm(`Ya existe ${nombreCompleto(otro)} con ese documento. ¿Guardar igual?`))
          return null;
      }
      return h ? modificar('huespedes', h, d) : crear('huespedes', d);
    },
  });
}

// inicial: datos ya sabidos de alguien nuevo (de una anotación o de otra ficha).
export const editarAcompanante = (h, a, inicial = {}) =>
  abrirFormulario({
    titulo: a ? 'Editar acompañante' : 'Nuevo acompañante',
    grupos: gruposAcompanante,
    valores: a || { apellido: h.apellido, ...inicial },
    alGuardar: (d) =>
      a ? modificar('acompanantes', a, d) : crear('acompanantes', { ...d, huesped_id: h.id, ficha_id: inicial.ficha_id ?? null }),
  });

// Solo los gustos, para anotarlos rápido mientras se atiende.
export const editarGustos = (h) =>
  abrirFormulario({
    titulo: `Gustos de ${nombreCompleto(h)}`,
    grupos: [{ campos: camposGustos }],
    valores: h,
    alGuardar: (d) => modificar('huespedes', h, d),
  });
