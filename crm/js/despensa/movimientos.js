// Compras, ventas, consumo de la casa y conteos de la despensa.
import { crear, leer } from '../nucleo/api.js?v=a2f2d372';

// Los tres productos que más compró un huésped, para ofrecérselos o tenerlos fríos.
export async function sueleComprar(id) {
  const l = await leer(
    `movimientos_productos?select=cantidad,productos(nombre)&huesped_id=eq.${id}&tipo=eq.venta&archivado_en=is.null&limit=300`,
  );
  const r = new Map();
  for (const m of l) if (m.productos) r.set(m.productos.nombre, (r.get(m.productos.nombre) || 0) + Number(m.cantidad));
  return [...r]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([n]) => n)
    .join(', ');
}

export const guardarMovimientos = (l) => crear('movimientos_productos', l);

// Quiénes están alojados hoy, para anotar a quién se le vendió.
export async function alojados(dia) {
  const l = await leer(
    `estadias?select=id,huesped_id,ingreso,huespedes(id,apellido,nombre),habitaciones(nombre)&archivado_en=is.null&uso_interno=is.false&estado=in.(alojada,reservada)&ingreso=lte.${dia}&egreso=gte.${dia}&order=habitacion_id&limit=60`,
  );
  return l.filter((e) => e.huespedes);
}
