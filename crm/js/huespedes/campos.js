import { PAISES } from '../nucleo/interfaz.js';
import { MESES } from '../numeros/calculos.js';
const documentos = ['DNI', 'Pasaporte', 'Cédula', 'LE', 'LC', 'CUIT/CUIL', 'Otro'];
const paises = PAISES.map(([c, n]) => [c, `${n} (${c})`]);
const celular = { clave: 'celular', texto: 'Celular', tipo: 'tel', ayuda: 'Área y número, sin 0 ni 15' };

export const gruposHuesped = [
  {
    titulo: 'Datos personales',
    campos: [
      { clave: 'apellido', texto: 'Apellido', requerido: true, vacio: '' },
      { clave: 'nombre', texto: 'Nombre', vacio: '' },
      { clave: 'tipo_documento', texto: 'Documento', opciones: documentos },
      { clave: 'numero_documento', texto: 'Número' },
      { clave: 'cumple_dia', texto: 'Cumpleaños: día', tipo: 'number', max: 31, teclado: 'numeric' },
      { clave: 'cumple_mes', texto: 'Cumpleaños: mes', opciones: [['', 'Sin cargar'], ...MESES.map((m, i) => [i + 1, m])] },
      { clave: 'fecha_nacimiento', texto: 'Nacimiento, si sabés el año', tipo: 'date' },
      { clave: 'nacionalidad', texto: 'Nacionalidad' },
      { clave: 'estado_civil', texto: 'Estado civil' },
      { clave: 'profesion', texto: 'Profesión' },
    ],
  },
  {
    titulo: 'Contacto',
    campos: [
      { clave: 'celular_pais', texto: 'País del celular', opciones: paises },
      celular,
      { clave: 'telefono_pais', texto: 'País del teléfono', opciones: paises },
      { clave: 'telefono', texto: 'Teléfono', tipo: 'tel' },
      { clave: 'correo', texto: 'Correo', tipo: 'email', ancho: 'completo' },
    ],
  },
  {
    titulo: 'Domicilio',
    campos: [
      { clave: 'domicilio', texto: 'Dirección', ancho: 'completo' },
      { clave: 'ciudad', texto: 'Ciudad' },
      { clave: 'codigo_postal', texto: 'Código postal' },
      { clave: 'provincia', texto: 'Provincia' },
      { clave: 'pais', texto: 'País' },
    ],
  },
  {
    titulo: 'Vehículo',
    campos: [
      { clave: 'vehiculo', texto: 'Marca y modelo' },
      { clave: 'patente', texto: 'Patente' },
    ],
  },
  {
    titulo: 'Para conocerlo mejor',
    campos: [
      {
        clave: 'preferencias',
        texto: 'Qué prefiere',
        tipo: 'largo',
        filas: 2,
        ancho: 'completo',
        ayuda: 'Habitación, camas, desayuno, horarios',
      },
      { clave: 'observaciones', texto: 'Para tener en cuenta', tipo: 'largo', ancho: 'completo' },
      {
        clave: 'etiquetas',
        texto: 'Etiquetas',
        ancho: 'completo',
        ayuda: 'Separadas por coma: amigos, ciclistas, viene por trabajo',
      },
      { clave: 'conocio', texto: 'Cómo nos conoció' },
      {
        clave: 'no_ofrecer',
        texto: 'Ofertas',
        opciones: [
          ['false', 'Le interesan'],
          ['true', 'No ofrecerle'],
        ],
      },
    ],
  },
];

export const gruposAcompanante = [
  {
    titulo: 'Datos personales',
    campos: [
      { clave: 'apellido', texto: 'Apellido', vacio: '' },
      { clave: 'nombre', texto: 'Nombre', requerido: true, vacio: '' },
      {
        clave: 'vinculo',
        texto: 'Vínculo',
        opciones: [['', 'Sin especificar'], 'Hijo/a', 'Pareja', 'Familiar', 'Amigo/a', 'Otro'],
      },
      { clave: 'nacionalidad', texto: 'Nacionalidad' },
      { clave: 'fecha_nacimiento', texto: 'Nacimiento', tipo: 'date' },
      { clave: 'edad', texto: 'Edad', tipo: 'number', teclado: 'numeric', min: 0, max: 120, ayuda: 'Si no sabés la fecha' },
      { clave: 'tipo_documento', texto: 'Documento', opciones: documentos },
      { clave: 'numero_documento', texto: 'Número' },
      { clave: 'estado_civil', texto: 'Estado civil' },
      { clave: 'profesion', texto: 'Profesión' },
    ],
  },
  {
    titulo: 'Contacto',
    campos: [
      { clave: 'celular_pais', texto: 'País del celular', opciones: paises },
      celular,
      { clave: 'telefono_pais', texto: 'País del teléfono', opciones: paises },
      { clave: 'telefono', texto: 'Teléfono', tipo: 'tel' },
      { clave: 'correo', texto: 'Correo', tipo: 'email', ancho: 'completo' },
    ],
  },
  {
    titulo: 'Domicilio',
    campos: [
      { clave: 'domicilio', texto: 'Dirección', ancho: 'completo' },
      { clave: 'ciudad', texto: 'Ciudad' },
      { clave: 'codigo_postal', texto: 'Código postal' },
      { clave: 'provincia', texto: 'Provincia', ancho: 'completo' },
    ],
  },
  {
    titulo: 'Observaciones',
    campos: [{ clave: 'observaciones', texto: 'Para tener en cuenta', tipo: 'largo', ancho: 'completo' }],
  },
];
