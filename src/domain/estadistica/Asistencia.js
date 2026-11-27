export function calcularPorcentaje(asistencias, ausencias) {
  const sesiones = asistencias + ausencias
  if (sesiones === 0) return null
  return Math.round((asistencias / sesiones) * 1000) / 10
}

export function resumirAsistencia(asistencias, ausencias) {
  return {
    asistencias,
    ausencias,
    sesiones: asistencias + ausencias,
    porcentaje: calcularPorcentaje(asistencias, ausencias),
  }
}