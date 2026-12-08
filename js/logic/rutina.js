// Rutina vigente, orden de las sesiones y días de fuerza. Sin DOM.
import { DIAS } from './plan.js';

/** Sesiones en el orden de la semana. */
export const ordenSesiones = (plan) => [...new Set([
  ...DIAS.map((d) => plan.rutina.semana[d]).filter(Boolean), ...Object.keys(plan.rutina.sesiones)])];

const ejerciciosDelPlan = (plan, id) => plan.rutina.sesiones[id].ejercicios;

/** Guarda también cómo era el plan al editar, para avisar si luego cambia. */
export const editarSesion = (plan, id, ejercicios) => ({ id, ejercicios, base: JSON.stringify(ejerciciosDelPlan(plan, id)) });

/** Rutina de una sesión: la editada si existe; si no, la del plan. */
export function sesionVigente(plan, rutinas, id) {
  const editada = rutinas.get(id);
  return {
    id,
    nombre: plan.rutina.sesiones[id].nombre,
    ejercicios: editada?.ejercicios ?? ejerciciosDelPlan(plan, id),
    editada: Boolean(editada),
    planCambio: Boolean(editada) && editada.base !== JSON.stringify(ejerciciosDelPlan(plan, id)),
  };
}

/** La que sigue a la última hecha. Sin historial, la de hoy o la próxima del calendario. */
export function siguienteSesion(plan, entrenos, dia) {
  const orden = ordenSesiones(plan);
  const ultima = entrenos.findLast((e) => orden.includes(e.sesion));
  if (ultima) return orden[(orden.indexOf(ultima.sesion) + 1) % orden.length];
  const hoy = DIAS.indexOf(dia);
  const proximo = DIAS.map((_, i) => plan.rutina.semana[DIAS[(hoy + i) % 7]]).find(Boolean);
  return proximo ?? orden[0];
}

/** true si la última sesión y la elegida son Lower (la rutina pide no hacer dos seguidas). */
export function dosLowerSeguidos(plan, entrenos, id) {
  const esLower = (s) => /^lower\b/i.test(plan.rutina.sesiones[s]?.nombre ?? '');
  return esLower(id) && esLower(entrenos.at(-1)?.sesion);
}

/**
 * 'si' si hoy hay un entreno de fuerza terminado o en curso; 'quizas' si solo lo marca el calendario; null si no aplica.
 * Son de fuerza las sesiones que el plan pone en los días de la regla dia_fuerza.
 */
export function fuerzaHoy(plan, entrenos, activo, fecha, dia) {
  const dias = plan.regla.get('dia_fuerza')?.dias ?? [];
  const sesiones = new Set(dias.map((d) => plan.rutina.semana[d]));
  if ([...entrenos, activo].some((e) => e?.fecha === fecha && sesiones.has(e.sesion))) return 'si';
  return dias.includes(dia) ? 'quizas' : null;
}
