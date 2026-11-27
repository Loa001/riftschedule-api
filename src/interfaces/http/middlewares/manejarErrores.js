import { ErrorAplicacion } from '../../../shared/errors.js'

const ERRORES_POSTGRES = {
  23505: { estado: 409, mensaje: 'Ya existe un registro con esos datos.' },
  23503: { estado: 409, mensaje: 'El registro está relacionado con otro que no existe o fue eliminado.' },
  23514: { estado: 400, mensaje: 'Algún dato no cumple las reglas de la base de datos.' },
}

function describirPeticion(req) {
  return `[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`
}

export function manejarErrores(error, req, res, _next) {
  if (error instanceof ErrorAplicacion) {
    return res.status(error.estado).json({
      mensaje: error.message,
      errores: error.detalles ?? null,
    })
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      mensaje: 'El cuerpo de la petición no es un JSON válido.',
      errores: null,
    })
  }

  const errorPostgres = ERRORES_POSTGRES[error.code]
  if (errorPostgres) {
    console.warn(`${describirPeticion(req)} → ${errorPostgres.estado} (PostgreSQL ${error.code}: ${error.detail ?? error.message})`)
    return res.status(errorPostgres.estado).json({
      mensaje: errorPostgres.mensaje,
      errores: null,
    })
  }

  console.error(`${describirPeticion(req)} → 500`)
  console.error(error)
  res.status(500).json({
    mensaje: 'Ocurrió un error interno en el servidor.',
    errores: null,
  })
}