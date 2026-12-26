// Carga rápida al llegar: solo lo necesario para volver a encontrar al huésped.
import { leer, modificar } from '../nucleo/api.js?v=edcc94a6';
import { abrirFormulario } from '../nucleo/interfaz.js?v=edcc94a6';
import { nombreCompleto } from '../nucleo/formato.js?v=edcc94a6';
import { contactos } from '../datos/comparar.js?v=edcc94a6';
import { CANALES } from '../estadias/estados.js?v=edcc94a6';
import { celular, celularPais, correo } from './campos.js?v=edcc94a6';

export const SIN_NOMBRE = 'Sin nombre en la planilla';

export async function cargarContacto(id, estadia) {
  const [h] = await leer(`huespedes?id=eq.${id}&select=*,estadias(id,anotacion_planilla,archivado_en)`);
  if (!h) return null;
  const nota = contactos(
      (h.estadias || [])
        .filter((e) => !e.archivado_en)
        .map((e) => e.anotacion_planilla || '')
        .join('\n'),
    ),
    leido = (k) => !h[k] && nota[k];
  return abrirFormulario({
    titulo: `Contacto de ${nombreCompleto(h)}`,
    valores: { ...h, celular: h.celular || nota.celular, correo: h.correo || nota.correo, canal: estadia?.canal },
    grupos: [
      {
        campos: [
          {
            ...celular,
            ayuda: leido('celular') ? 'Leído de una nota del Excel. Revisalo antes de guardar.' : 'Área y número, sin 0 ni 15',
          },
          celularPais,
          {
            ...correo,
            ayuda: leido('correo') && 'Leído de una nota del Excel. Revisalo antes de guardar.',
          },
          { clave: 'ciudad', texto: 'Ciudad' },
          { clave: 'provincia', texto: 'Provincia' },
          ...(estadia ? [{ clave: 'canal', texto: 'Cómo llegó a la posada', opciones: CANALES, ancho: 'completo' }] : []),
        ],
      },
    ],
    alGuardar: async ({ canal, ...d }) => {
      if (!d.celular && !d.correo && !d.ciudad && !canal) throw new Error('Cargá al menos un dato.');
      const r = await modificar('huespedes', h, d);
      if (estadia && canal !== (estadia.canal ?? null)) await modificar('estadias', estadia, { canal });
      return r;
    },
  });
}
