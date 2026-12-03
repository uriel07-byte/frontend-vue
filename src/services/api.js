const API_BASE = '/api'

function normalizarRuta(tabla) {
  return String(tabla).trim().replace(/^\/+|\/+$/g, '')
}

export async function consultarTabla(tabla, pagina = 1) {
  const ruta = normalizarRuta(tabla)

  if (!/^[a-zA-Z0-9_-]+$/.test(ruta)) {
    throw new Error('Ruta no válida')    
}

  const res = await fetch(`${API_BASE}/${ruta}/?page=${pagina}`)

  if (!res.ok) {
    throw new Error(`Error HTTP ${res.status}`)
  }

  const data = await res.json()

  return {
    registros: Array.isArray(data) ? data : (data.results ?? []),
    total: Array.isArray(data) ? data.length : (data.count ?? 0),
    siguiente: data.next ?? null,
    anterior: data.previous ?? null
  }
}

export async function consultarPorId(tabla, id) {
  const ruta = normalizarRuta(tabla)

  if (!/^[a-zA-Z0-9_-]+$/.test(ruta)) {
    throw new Error('Ruta inválida')
  }

  const identificador = encodeURIComponent(String(id).trim())
  const res = await fetch(`${API_BASE}/${ruta}/${identificador}/`)

  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? 'Registro no encontrado'
        : `Error HTTP ${res.status}`
    )
  }

  return res.json()
}
async function enviarCambio(tabla, metodo, datos, id = null) {
  const ruta = normalizarRuta(tabla)
  if (!/^[a-zA-Z0-9_-]+$/.test(ruta)) throw new Error('Ruta no válida')
  if (metodo !== 'POST' && !String(id ?? '').trim()) throw new Error('ID requerido')
  const destino = id === null ? '' : encodeURIComponent(String(id).trim()) + '/'
  const opciones = { method: metodo }
  if (datos !== undefined) {
    opciones.headers = { 'Content-Type': 'application/json' }
    opciones.body = JSON.stringify(datos)
  }
  const res = await fetch(API_BASE + '/' + ruta + '/' + destino, opciones)
  if (!res.ok) {
    const mensaje = await res.text()
    throw new Error('HTTP ' + res.status + ': ' + mensaje)
  }
  return res.status === 204 ? null : res.json()
}
export function crearRegistro(tabla, datos) {
  return enviarCambio(tabla, 'POST', datos)
}
export function actualizarRegistro(tabla, id, datos) {
  return enviarCambio(tabla, 'PATCH', datos, id)
}
export function eliminarRegistro(tabla, id) {
  return enviarCambio(tabla, 'DELETE', undefined, id)
}