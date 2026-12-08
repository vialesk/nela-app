// Entreno en curso: guardado continuo, barra de descanso, sonido y pantalla encendida.
import * as db from './db.js';
import { estado, sesion } from './estado.js';
import { fechaISO } from './logic/fechas.js';
import { cerrarEntreno, crearEntreno } from './logic/entreno.js';
import { ajustarDescanso, formatoTiempo, iniciarDescanso, restante } from './logic/temporizador.js';
import { boton, h } from './ui.js';

// --- Guardado: en fila, para que un cambio viejo nunca pise a uno nuevo. ---
let cola = Promise.resolve();

export function guardarActivo() {
  const copia = structuredClone(estado.activo);
  const guardado = cola.then(() => db.guardar('meta', copia, 'entrenoActivo'));
  cola = guardado.catch(() => {});
  return guardado;
}

export async function empezarEntreno(id) {
  if (estado.activo) return;
  desbloquearSonido();
  const ahora = new Date();
  const nuevo = crearEntreno(sesion(id), estado.entrenos, ahora, fechaISO(ahora));
  await db.guardar('meta', nuevo, 'entrenoActivo');
  estado.activo = nuevo;
}

export async function terminarEntreno() {
  const cerrado = cerrarEntreno(estado.activo, new Date());
  await cola;
  await db.archivarEntreno(cerrado);
  estado.entrenos = [...estado.entrenos, cerrado];
  estado.activo = null;
  return cerrado;
}

export async function descartarEntreno() {
  await cola;
  await db.borrar('meta', 'entrenoActivo');
  estado.activo = null;
}

// --- Descanso ---
export function marcarFila(ejercicio, fila) {
  desbloquearSonido();
  const { activo } = estado;
  if (fila.hecha) {
    if (activo.descanso?.hora === fila.hora) activo.descanso = null;
    Object.assign(fila, { hecha: false, hora: null });
  } else {
    Object.assign(fila, { hecha: true, hora: Date.now() });
    const quedan = activo.ejercicios.some((e) => e.filas.some((f) => !f.hecha));
    activo.descanso = quedan && ejercicio.descanso_s > 0 ? iniciarDescanso(fila.hora, ejercicio.descanso_s, { hora: fila.hora }) : null;
  }
  return guardarActivo();
}

async function cambiarDescanso(segundos) {
  desbloquearSonido();
  if (!estado.activo?.descanso) return;
  estado.activo.descanso = segundos == null ? null : ajustarDescanso(estado.activo.descanso, segundos, Date.now());
  pintar();
  await guardarActivo();
}

const barra = document.getElementById('descanso');
let dibujada = null;

const CONTENIDO = {
  corriendo: () => [
    h('span', { class: 'cuenta', role: 'timer', 'aria-live': 'off' }),
    boton('−15 s', () => cambiarDescanso(-15), { 'aria-label': 'Quitar 15 segundos' }),
    boton('+15 s', () => cambiarDescanso(15), { 'aria-label': 'Agregar 15 segundos' }),
    boton('Saltar', () => cambiarDescanso(null))],
  terminado: () => [
    h('p', { class: 'fin' }, '¡Descanso terminado!'),
    h('p', { class: 'hace', 'aria-live': 'off' }),
    h('div', { class: 'fila' }, boton('+15 s', () => cambiarDescanso(15), { 'aria-label': 'Agregar 15 segundos' }),
      boton('Seguir', () => cambiarDescanso(null), { clase: 'principal' }))],
};

/** Actualiza cronómetro y barra con la hora actual. */
export function pintar() {
  const ahora = Date.now();
  const { activo } = estado;
  if (activo) {
    const duracion = formatoTiempo((ahora - Date.parse(activo.inicio)) / 1000);
    for (const el of document.querySelectorAll('[data-cronometro]')) el.textContent = duracion;
  }
  const descanso = activo?.descanso;
  const falta = descanso ? restante(descanso, ahora) : 0;
  const modo = !descanso ? null : falta > 0 ? 'corriendo' : 'terminado';
  if (modo !== dibujada) {
    dibujada = modo;
    barra.className = modo ?? '';
    barra.replaceChildren(...(modo ? CONTENIDO[modo]() : []));
    document.body.classList.toggle('con-descanso', Boolean(modo));
  }
  if (modo === 'corriendo') barra.querySelector('.cuenta').textContent = formatoTiempo(falta);
  if (modo === 'terminado') {
    const pasaron = (ahora - descanso.fin) / 1000;
    barra.querySelector('.hace').textContent = pasaron >= 3 ? `Hace ${formatoTiempo(pasaron)}` : 'Siguiente serie';
    if (!descanso.avisado) {
      descanso.avisado = true;
      sonar();
      guardarActivo().catch((e) => console.warn(e));
    }
  }
}
setInterval(pintar, 250);

// --- Sonido: el navegador solo lo permite después de un toque. ---
let audio = null;

function desbloquearSonido() {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch (e) {
    console.warn('Sin sonido:', e);
  }
}

async function sonar() {
  if (!audio) return;
  try {
    if (audio.state !== 'running') await audio.resume();
    for (const [i, hz] of [660, 660, 880].entries()) {
      const t = audio.currentTime + i * 0.22;
      const tono = audio.createOscillator();
      const volumen = audio.createGain();
      tono.frequency.value = hz;
      volumen.gain.setValueAtTime(0.0001, t);
      volumen.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      volumen.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      tono.connect(volumen).connect(audio.destination);
      tono.start(t);
      tono.stop(t + 0.2);
    }
  } catch (e) {
    console.warn('Sin sonido:', e);
  }
}

// --- Pantalla encendida mientras se ve el entreno, si el teléfono lo permite. ---
let bloqueo = null;
let quererEncendida = false;

export async function mantenerEncendida(querer) {
  quererEncendida = querer && Boolean(estado.activo);
  if (!quererEncendida) {
    const anterior = bloqueo;
    bloqueo = null;
    await anterior?.release().catch(() => {});
    return;
  }
  if (bloqueo || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  try {
    const nuevo = await navigator.wakeLock.request('screen');
    if (!quererEncendida || bloqueo) { await nuevo.release(); return; }
    bloqueo = nuevo;
    nuevo.addEventListener('release', () => { if (bloqueo === nuevo) bloqueo = null; });
  } catch {
    // Ahorro de batería u otra restricción: el entreno sigue igual.
  }
}
