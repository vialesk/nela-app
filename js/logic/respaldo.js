// Formato y validación del respaldo. Sin DOM.
import { esHora } from './fechas.js';
import { filaCompleta } from './entreno.js';
import { enRango, esFecha, LIMITES } from './progreso.js';

export const APP = 'mi-plan';
export const FORMATO = 3; // 1: comidas y alacena; 2: agrega el gym; 3: agrega peso y medidas
export const DIAS_RECORDATORIO = 14;
const ESTADOS = ['hay', 'poco', 'no_hay'];

/** datos: { alacena, comidas, ajustes, entrenos, rutinas, activo } */
export const crearRespaldo = (datos, ahora) => ({ app: APP, formato: FORMATO, exportado: ahora.toISOString(), datos });

const texto = (v) => typeof v === 'string' && v.length > 0;
const momento = (v) => texto(v) && !Number.isNaN(Date.parse(v));
const noNegativo = (v) => Number.isFinite(v) && v >= 0;
const alacenaOk = (a) => texto(a?.id) && ESTADOS.includes(a.estado) && momento(a.actualizado) && (a.porciones == null || noNegativo(a.porciones));
const comidaOk = (c) => /^\d{4}-\d{2}-\d{2}$/.test(c?.fecha) && texto(c.tiempo) && texto(c.opcionId)
  && texto(c.nombre) && momento(c.hora) && typeof c.carne_roja === 'boolean'
  && ['kcal', 'proteina', 'carbos', 'grasa'].every((m) => Number.isFinite(c.macros?.[m]))
  && (c.descontado == null || (typeof c.descontado === 'object' && Object.values(c.descontado).every(noNegativo)));
const ajustesOk = (a) => a && typeof a === 'object' && momento(a.primerUso)
  && (a.ultimoRespaldo == null || momento(a.ultimoRespaldo))
  && (a.horas == null || (typeof a.horas === 'object' && Object.values(a.horas).every(esHora)))
  && (a.medidasDespues == null || esFecha(a.medidasDespues));

const entero = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const numeroONulo = (v) => v == null || (Number.isFinite(v) && v >= 0);
const objetivoOk = (e) => texto(e?.nombre) && texto(e.reps) && entero(e.series, 1, 99) && entero(e.descanso_s, 0, 3600);
const ejercicioOk = (e) => objetivoOk(e) && ['reps', 'tiempo', 'cardio'].includes(e.tipo) && typeof e.nota === 'string'
  && Array.isArray(e.filas) && e.filas.every((f) => entero(f?.serie, 1, 999) && typeof f.hecha === 'boolean'
    && ['kg', 'reps', 'rir', 'seg', 'min', 'km'].every((c) => numeroONulo(f[c]))
    && (!f.hecha || (Number.isFinite(f.hora) && filaCompleta(e.tipo, f))));
const entrenoOk = (e) => momento(e?.inicio) && /^\d{4}-\d{2}-\d{2}$/.test(e.fecha) && texto(e.sesion) && texto(e.nombre)
  && Array.isArray(e.ejercicios) && e.ejercicios.every(ejercicioOk);
const gymOk = (d) => Array.isArray(d.entrenos) && d.entrenos.every((e) => entrenoOk(e) && momento(e.fin))
  && Array.isArray(d.rutinas) && d.rutinas.every((r) => texto(r?.id) && typeof r.base === 'string'
    && Array.isArray(r.ejercicios) && r.ejercicios.length > 0 && r.ejercicios.every(objetivoOk))
  && (d.activo === null || (entrenoOk(d.activo) && (d.activo.descanso == null || Number.isFinite(d.activo.descanso.fin))));

const registroOk = (r) => esFecha(r?.fecha) && momento(r.hora);
const pesoOk = (p) => registroOk(p) && enRango(p.kg, LIMITES.kg);
const medidaOk = (m) => registroOk(m) && (m.cintura != null || m.cadera != null)
  && ['cintura', 'cadera'].every((c) => m[c] == null || enRango(m[c], LIMITES.cm));
const progresoOk = (d) => Array.isArray(d.pesos) && d.pesos.every(pesoOk) && Array.isArray(d.medidas) && d.medidas.every(medidaOk);

/** Lee el texto de un respaldo. Lanza un Error con mensaje para mostrar si no sirve. */
export function leerRespaldo(contenido) {
  let r;
  try { r = JSON.parse(contenido); } catch { throw new Error('El archivo no es un respaldo válido.'); }
  if (r?.app !== APP) throw new Error('Ese archivo no es un respaldo de esta app.');
  if (!entero(r.formato, 1, FORMATO)) throw new Error('El respaldo es de otra versión de la app. Actualice la app e intente de nuevo.');
  const d = r.datos;
  const completo = momento(r.exportado) && Array.isArray(d?.alacena) && Array.isArray(d.comidas)
    && d.alacena.every(alacenaOk) && d.comidas.every(comidaOk) && ajustesOk(d.ajustes)
    && (r.formato === 1 || gymOk(d))
    && (r.formato < 3 || progresoOk(d));
  if (!completo) throw new Error('El respaldo está incompleto o dañado. No se cambió nada.');
  return r;
}

/** Recordar si pasaron más de 14 días desde el último respaldo (o desde el primer uso). */
export function tocaRespaldar({ ultimoRespaldo, primerUso }, ahora) {
  const desde = ultimoRespaldo ?? primerUso;
  return Boolean(desde) && ahora - new Date(desde) > DIAS_RECORDATORIO * 86_400_000;
}
