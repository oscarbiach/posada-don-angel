// Función pura: de dos fichas, cuál queda [la que queda, la que se une]. Gana el nombre con más palabras; si empatan, la de más estadías y después la más vieja.
const palabras = (h) => `${h.apellido} ${h.nombre || ''}`.split(/[^\p{L}]+/u).filter((x) => x.length > 2).length;
export const queda = (a, b) => ((palabras(a) - palabras(b) || a.estadias - b.estadias || b.id - a.id) > 0 ? [a, b] : [b, a]);
