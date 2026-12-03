<script setup>
import { ref, onMounted, computed } from 'vue'
import { consultarTabla, consultarPorId, crearRegistro, actualizarRegistro, eliminarRegistro } from './services/api'

// Cambia alumnos por una ruta REAL del índice /api/ que tenga registros.
const tabla = ref('alumnos')
const pagina = ref(1)
const registros = ref([])
const total = ref(0)
const loading = ref(false)
const error = ref('')
const idBuscar = ref('')
const detalle = ref(null)
const anterior = ref(null)
const siguiente = ref(null)
const ultimaRuta = ref('')
const idEdicion = ref('')
const datosJson = ref('{}')
const mensaje = ref('')
const guardando = ref(false)
const resultadoCambio = ref(null)

const fields = computed(() => Object.keys(registros.value[0] ?? {}))

function mostrarValor(valor) {
  if (valor === null || valor === undefined) return '—'
  if (typeof valor === 'object') return JSON.stringify(valor)
  return String(valor)
}

async function cargar(p = 1) {
  const ruta = tabla.value.trim()
  if (!ruta) {
    error.value = 'Escribe una ruta del índice /api/'
    return
  }

  loading.value = true
  error.value = ''
  detalle.value = null

  try {
    const data = await consultarTabla(ruta, p)
    registros.value = data.registros
    total.value = data.total
    anterior.value = data.anterior
    siguiente.value = data.siguiente
    pagina.value = p
    ultimaRuta.value = ruta.replace(/^\/+|\/+$/g, '')
  } catch (err) {
    registros.value = []
    total.value = 0
    anterior.value = null
    siguiente.value = null
    error.value = err.message || 'No fue posible consultar la API'
  } finally {
    loading.value = false
  }
}

function cambiarRuta() {
  const ruta = tabla.value.trim().replace(/^\/+|\/+$/g, '')
  if (!ruta) {
    error.value = 'Escribe una ruta del índice /api/'
    return
  }
  if (ruta === ultimaRuta.value && pagina.value === 1 && registros.value.length > 0) return
  cargar(1)
}

async function buscar() {
  if (!idBuscar.value.trim()) {
    error.value = 'Escribe un ID antes de buscar'
    return
  }

  loading.value = true
  error.value = ''
  detalle.value = null

  try {
    detalle.value = await consultarPorId(tabla.value, idBuscar.value)
  } catch (err) {
    error.value = err.message || 'No fue posible consultar el registro'
  } finally {
    loading.value = false
  }
}
function leerDatos() {
  const datos = JSON.parse(datosJson.value)
  if (!datos || typeof datos !== 'object' || Array.isArray(datos) || !Object.keys(datos).length) {
    throw new Error('Escribe un objeto JSON con al menos un campo')
  }
  return datos
}
async function operar(metodo) {
  if (guardando.value || loading.value) return
  const ruta = ultimaRuta.value
  if (!ruta || tabla.value.trim() !== ruta) {
    error.value = 'Carga primero la ruta exacta de la tabla'
    return
  }
  const id = idEdicion.value.trim()
  if (metodo !== 'POST' && !id) {
    error.value = 'Escribe el ID del registro de prueba'
    return
  }
  if (metodo === 'DELETE' && !window.confirm('¿Eliminar el registro ' + id + ' de ' + ruta + '?')) return
  guardando.value = true
  error.value = ''
  mensaje.value = ''
  resultadoCambio.value = null
  try {
    if (metodo === 'POST') resultadoCambio.value = await crearRegistro(ruta, leerDatos())
    else if (metodo === 'PATCH') resultadoCambio.value = await actualizarRegistro(ruta, id, leerDatos())
    else if (metodo === 'DELETE') await eliminarRegistro(ruta, id)
    mensaje.value = 'Operación realizada correctamente'
    await cargar(1)
  } catch (err) {
    error.value = err.message || 'No fue posible completar la operación'
  } finally {
    guardando.value = false
  }
}
onMounted(() => cargar(1))
</script>

<template>
  <main class="app-shell">
    <header class="manual-header">
      <p class="eyebrow">Manual 04 · Consulta académica</p>
      <h1>Frontend con Vue 3 y Vite para consumir API REST de Django</h1>
      <p>Esta pantalla consulta y administra registros reales de la tabla cargada. Puedes crear, actualizar parcialmente y eliminar registros de prueba mediante el API; verifica siempre los campos admitidos y evita trabajar con datos reales.</p>
    </header>

    <section class="card">
      <h2>Consultar una ruta</h2>
      <form @submit.prevent="cambiarRuta" class="form-row">
        <label for="tabla">Tabla o ruta del índice /api/</label>
        <input id="tabla" v-model="tabla" type="text" placeholder="Ejemplo: alumnos" autocomplete="off" :disabled="guardando || loading" />
        <button type="submit"  :disabled="guardando || loading">Cargar</button>
      </form>
      <p class="help">Reemplaza alumnos por una ruta real que aparezca en http://127.0.0.1:8000/api/ y que tenga registros.</p>
    </section>

    <section class="card">
      <h2>Buscar por ID</h2>
      <form @submit.prevent="buscar" class="form-row">
        <label for="id">ID del registro</label>
        <input id="id" v-model="idBuscar" type="text" placeholder="Ejemplo: 1" autocomplete="off" />
        <button type="submit" :disabled="guardando || loading">Buscar</button>
      </form>
    </section>

    <p v-if="loading" class="loading" role="status">Consultando la API…</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

<section class="card">
  <h2>Administrar registros de prueba</h2>
  <p>Tabla cargada: {{ ultimaRuta }}</p>
  <label for="idEdicion">ID para actualizar o eliminar</label>
  <input id="idEdicion" v-model="idEdicion" :disabled="guardando" />
  <label for="datosJson">Campos en formato JSON</label>
  <textarea id="datosJson" v-model="datosJson" rows="6" :disabled="guardando"></textarea>
  <div class="acciones">
    <button type="button" @click="operar('POST')" :disabled="guardando || loading">Crear</button>
    <button type="button" @click="operar('PATCH')" :disabled="guardando || loading">Actualizar</button>
    <button type="button" @click="operar('DELETE')" :disabled="guardando || loading">Eliminar</button>
  </div>
  <p v-if="mensaje" role="status">{{ mensaje }}</p>
  <pre v-if="resultadoCambio">{{ JSON.stringify(resultadoCambio, null, 2) }}</pre>
</section>

    <section class="card">
      <div class="section-heading">
        <h2>Resultados</h2>
        <strong>Total de registros: {{ total }}</strong>
      </div>
      <div class="table-scroll">
        <table v-if="fields.length">
          <thead>
            <tr>
              <th v-for="campo in fields" :key="campo">{{ campo }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(registro, indice) in registros" :key="registro.id ?? indice">
              <td v-for="campo in fields" :key="campo">{{ mostrarValor(registro[campo]) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!loading && !fields.length" class="empty">No hay registros para mostrar. Verifica la ruta y que la tabla tenga datos.</p>
      <div class="pagination">
        <button type="button" @click="cargar(pagina - 1)" :disabled="!anterior ||  guardando || loading ">Anterior</button>
        <span>Página {{ pagina }}</span>
        <button type="button" @click="cargar(pagina + 1)" :disabled="!siguiente ||  guardando || loading ">Siguiente</button>
      </div>
    </section>

    <section v-if="detalle" class="card">
      <h2>Detalle del registro</h2>
      <pre>{{ JSON.stringify(detalle, null, 2) }}</pre>
    </section>
  </main>
</template>