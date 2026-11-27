import { ErrorValidacion } from '../../shared/errors.js'

const HORAS_POR_SEMANA = 7 * 24
const MAXIMO_VENTANAS = 5

function esEnteroEntre(valor, minimo, maximo) {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo
}

// Valida la lista de franjas { dia: 0-6, hora: 0-23 } y elimina las repetidas.
export function crearFranjas(datos) {
  if (!Array.isArray(datos?.franjas)) {
    throw new ErrorValidacion({ franjas: 'Envía la lista de franjas horarias.' })
  }

  const unicas = new Map()

  for (const franja of datos.franjas) {
    const dia = Number(franja?.dia)
    const hora = Number(franja?.hora)

    if (!esEnteroEntre(dia, 0, 6) || !esEnteroEntre(hora, 0, 23)) {
      throw new ErrorValidacion({ franjas: 'Cada franja necesita un día (0 a 6) y una hora (0 a 23).' })
    }
    unicas.set(dia * 24 + hora, { dia, hora })
  }

  if (unicas.size > HORAS_POR_SEMANA) {
    throw new ErrorValidacion({ franjas: 'Hay más franjas que horas en una semana.' })
  }

  return [...unicas.values()]
}

// Une las franjas consecutivas (misma cantidad máxima de jugadores) en ventanas de varias horas.
function agruparVentanas(franjas) {
  const ventanas = []

  for (const franja of franjas) {
    const indice = franja.dia * 24 + franja.hora
    const ultima = ventanas.at(-1)

    if (ultima && ultima.indiceFinal + 1 === indice) {
      ultima.horas += 1
      ultima.indiceFinal = indice
    } else {
      ventanas.push({ dia: franja.dia, horaInicio: franja.hora, horas: 1, indiceFinal: indice, disponibles: franja.disponibles })
    }
  }

  return ventanas
    .sort((a, b) => b.horas - a.horas || a.dia - b.dia || a.horaInicio - b.horaInicio)
    .slice(0, MAXIMO_VENTANAS)
    .map(({ indiceFinal, ...ventana }) => ventana)
}

// registros: [{ jugadorId, nombre, dia, hora }] · integrantes: [{ jugadorId, nombre, posicion }]
export function calcularCoincidencias(registros, integrantes) {
  const porFranja = new Map()

  for (const registro of registros) {
    const indice = registro.dia * 24 + registro.hora
    if (!porFranja.has(indice)) {
      porFranja.set(indice, { dia: registro.dia, hora: registro.hora, jugadores: [] })
    }
    porFranja.get(indice).jugadores.push(registro.nombre)
  }

  const franjas = [...porFranja.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, franja]) => ({ ...franja, disponibles: franja.jugadores.length }))

  const maximo = franjas.reduce((mayor, franja) => Math.max(mayor, franja.disponibles), 0)
  const conDisponibilidad = new Set(registros.map((registro) => registro.jugadorId))

  return {
    totalIntegrantes: integrantes.length,
    sinDisponibilidad: integrantes.filter((i) => !conDisponibilidad.has(i.jugadorId)).map((i) => i.nombre),
    maximo,
    franjas,
    ventanas: maximo === 0 ? [] : agruparVentanas(franjas.filter((franja) => franja.disponibles === maximo)),
  }
}