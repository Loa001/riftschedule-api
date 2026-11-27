import { ErrorConflicto, ErrorValidacion } from '../../shared/errors.js'

export const ESTADOS_ENTRENAMIENTO = ['Programado', 'Realizado', 'Cancelado']
export const RESPUESTAS_JUGADOR = ['Confirmado', 'Rechazado']
export const DURACION_MINIMA = 30
export const DURACION_MAXIMA = 300

function esIdValido(valor) {
  return Number.isInteger(valor) && valor > 0
}

function esFechaValida(fecha) {
  return fecha instanceof Date && !Number.isNaN(fecha.getTime())
}

export function crearEntrenamiento(datos) {
  const entrenamiento = {
    equipoId: Number(datos?.equipoId),
    titulo: String(datos?.titulo ?? '').trim(),
    fechaHora: new Date(datos?.fechaHora ?? ''),
    duracionMinutos: Number(datos?.duracionMinutos),
    notas: String(datos?.notas ?? '').trim(),
  }

  const errores = {}

  if (!esIdValido(entrenamiento.equipoId)) {
    errores.equipoId = 'Selecciona un equipo válido.'
  }
  if (entrenamiento.titulo.length < 3 || entrenamiento.titulo.length > 60) {
    errores.titulo = 'El título debe tener entre 3 y 60 caracteres.'
  }
  if (!esFechaValida(entrenamiento.fechaHora)) {
    errores.fechaHora = 'Indica una fecha y hora válidas.'
  } else if (entrenamiento.fechaHora <= new Date()) {
    errores.fechaHora = 'El entrenamiento debe programarse en una fecha y hora futuras.'
  }
  if (
    !Number.isInteger(entrenamiento.duracionMinutos) ||
    entrenamiento.duracionMinutos < DURACION_MINIMA ||
    entrenamiento.duracionMinutos > DURACION_MAXIMA
  ) {
    errores.duracionMinutos = `La duración debe estar entre ${DURACION_MINIMA} y ${DURACION_MAXIMA} minutos.`
  }
  if (entrenamiento.notas.length > 200) {
    errores.notas = 'Las notas no pueden superar los 200 caracteres.'
  }

  if (Object.keys(errores).length > 0) {
    throw new ErrorValidacion(errores)
  }

  return entrenamiento
}

export function crearFiltros(consulta) {
  const filtros = {}
  const errores = {}

  if (consulta?.equipoId) {
    filtros.equipoId = Number(consulta.equipoId)
    if (!esIdValido(filtros.equipoId)) errores.equipoId = 'El equipo del filtro no es válido.'
  }
  if (consulta?.jugadorId) {
    filtros.jugadorId = Number(consulta.jugadorId)
    if (!esIdValido(filtros.jugadorId)) errores.jugadorId = 'El jugador del filtro no es válido.'
  }
  if (consulta?.estado) {
    filtros.estado = consulta.estado
    if (!ESTADOS_ENTRENAMIENTO.includes(filtros.estado)) errores.estado = 'El estado del filtro no es válido.'
  }
  if (consulta?.desde) {
    filtros.desde = new Date(consulta.desde)
    if (!esFechaValida(filtros.desde)) errores.desde = 'La fecha inicial no es válida.'
  }
  if (consulta?.hasta) {
    filtros.hasta = new Date(consulta.hasta)
    if (!esFechaValida(filtros.hasta)) errores.hasta = 'La fecha final no es válida.'
  }
  if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
    errores.hasta = 'La fecha final debe ser posterior a la inicial.'
  }

  if (Object.keys(errores).length > 0) {
    throw new ErrorValidacion(errores)
  }

  return filtros
}

export function crearRespuesta(datos) {
  const respuesta = {
    jugadorId: Number(datos?.jugadorId),
    respuesta: datos?.respuesta,
  }

  const errores = {}
  if (!esIdValido(respuesta.jugadorId)) errores.jugadorId = 'El jugador no es válido.'
  if (!RESPUESTAS_JUGADOR.includes(respuesta.respuesta)) {
    errores.respuesta = 'La respuesta debe ser Confirmado o Rechazado.'
  }

  if (Object.keys(errores).length > 0) {
    throw new ErrorValidacion(errores)
  }

  return respuesta
}

export function crearRegistroAsistencia(datos) {
  const registros = Array.isArray(datos?.registros) ? datos.registros : []

  if (registros.length === 0) {
    throw new ErrorValidacion({ registros: 'Envía la asistencia de al menos un jugador.' })
  }

  const limpios = registros.map((registro) => ({
    jugadorId: Number(registro?.jugadorId),
    asistio: registro?.asistio,
  }))

  if (limpios.some((r) => !esIdValido(r.jugadorId) || typeof r.asistio !== 'boolean')) {
    throw new ErrorValidacion({ registros: 'Cada registro necesita un jugador válido y si asistió (sí o no).' })
  }

  return limpios
}

// ----- Reglas sobre el estado del entrenamiento -----

export function verificarEditable(entrenamiento) {
  if (entrenamiento.estado !== 'Programado') {
    throw new ErrorConflicto(`No se puede modificar un entrenamiento ${entrenamiento.estado.toLowerCase()}.`)
  }
}

export function verificarRespuestaPermitida(entrenamiento, ahora = new Date()) {
  verificarEditable(entrenamiento)
  if (new Date(entrenamiento.fechaHora) <= ahora) {
    throw new ErrorConflicto('El entrenamiento ya comenzó: ya no se puede confirmar ni rechazar.')
  }
}

export function verificarAsistenciaPermitida(entrenamiento, ahora = new Date()) {
  if (entrenamiento.estado === 'Cancelado') {
    throw new ErrorConflicto('No se registra asistencia de un entrenamiento cancelado.')
  }
  if (new Date(entrenamiento.fechaHora) > ahora) {
    throw new ErrorConflicto('La asistencia se registra cuando el entrenamiento ya comenzó.')
  }
}