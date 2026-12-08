// Formato y validación del respaldo. Sin DOM.
import { esHora } from './fechas.js';

export const APP = 'mi-plan';
export const FORMATO = 1;
export const DIAS_RECORDATORIO = 14;
const ESTADOS = ['hay', 'poco', 'no_hay'];

export const crearRespaldo = ({ alacena, comidas, ajustes }, ahora) => ({
  app: APP, formato: FORMATO, exportado: ahora.toISOString(), datos: { alacena, comidas, ajustes },
});

const texto = (v) => typeof v === 'string' && v.length > 0;
const momento = (v) => texto(v) && !Number.isNaN(Date.parse(v));
const alacenaOk = (a) => texto(a?.id) && ESTADOS.includes(a.estado) && momento(a.actualizado);
const comidaOk = (c) => /^\d{4}-\d{2}-\d{2}$/.test(c?.fecha) && texto(c.tiempo) && texto(c.opcionId)
  && texto(c.nombre) && momento(c.hora) && typeof c.carne_roja === 'boolean'
  && ['kcal', 'proteina', 'carbos', 'grasa'].every((m) => Number.isFinite(c.macros?.[m]));
const ajustesOk = (a) => a && typeof a === 'object' && momento(a.primerUso)
  && (a.ultimoRespaldo == null || momento(a.ultimoRespaldo))
  && (a.horas == null || (typeof a.horas === 'object' && Object.values(a.horas).every(esHora)));

/** Lee el texto de un respaldo. Lanza un Error con mensaje para mostrar si no sirve. */
export function leerRespaldo(contenido) {
  let r;
  try { r = JSON.parse(contenido); } catch { throw new Error('El archivo no es un respaldo válido.'); }
  if (r?.app !== APP) throw new Error('Ese archivo no es un respaldo de esta app.');
  if (r.formato !== FORMATO) throw new Error('El respaldo es de otra versión de la app. Actualice la app e intente de nuevo.');
  const d = r.datos;
  const completo = momento(r.exportado) && Array.isArray(d?.alacena) && Array.isArray(d.comidas)
    && d.alacena.every(alacenaOk) && d.comidas.every(comidaOk) && ajustesOk(d.ajustes);
  if (!completo) throw new Error('El respaldo está incompleto o dañado. No se cambió nada.');
  return r;
}

/** Recordar si pasaron más de 14 días desde el último respaldo (o desde el primer uso). */
export function tocaRespaldar({ ultimoRespaldo, primerUso }, ahora) {
  const desde = ultimoRespaldo ?? primerUso;
  return Boolean(desde) && ahora - new Date(desde) > DIAS_RECORDATORIO * 86_400_000;
}
