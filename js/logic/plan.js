// Lectura y validación de plan.json. Sin DOM.

export const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];

const esTexto = (v) => typeof v === 'string' && v.length > 0;

/** Devuelve la lista de problemas; vacía si el plan se puede usar. */
export function erroresDelPlan(plan) {
  const errores = [];
  if (!plan || typeof plan !== 'object') return ['El plan no es un objeto'];
  if (!esTexto(plan.version)) errores.push('Falta version');
  for (const campo of ['tiempos', 'opciones', 'ingredientes', 'reglas']) {
    if (!Array.isArray(plan[campo])) errores.push(`Falta la lista ${campo}`);
  }
  if (!plan.semana) errores.push('Falta semana');
  if (!plan.rutina?.semana || !plan.rutina?.sesiones) errores.push('Falta rutina');
  if (errores.length) return errores;

  const ingredientes = new Set(plan.ingredientes.map((i) => i.id));
  const opciones = new Map(plan.opciones.map((o) => [o.id, o]));
  for (const i of plan.ingredientes) {
    for (const id of [i.fuente, ...(i.preparado_con ?? []), ...Object.keys(i.receta ?? {})]) {
      if (id && !ingredientes.has(id)) errores.push(`${i.id}: no existe el ingrediente ${id}`);
    }
    if (Object.values(i.receta ?? {}).some((n) => !(n > 0))) errores.push(`${i.id}: receta con cantidades inválidas`);
  }
  for (const o of plan.opciones) {
    if (!Array.isArray(o.ingredientes) || !o.macros) errores.push(`${o.id}: opción incompleta`);
    for (const { id } of o.ingredientes ?? []) {
      if (!ingredientes.has(id)) errores.push(`${o.id}: no existe el ingrediente ${id}`);
    }
  }
  for (const dia of DIAS) {
    for (const { id: tiempo } of plan.tiempos) {
      const ids = plan.semana[dia]?.[tiempo];
      if (!Array.isArray(ids) || !ids.length) {
        errores.push(`${dia}/${tiempo}: sin opciones`);
        continue;
      }
      for (const id of ids) {
        if (opciones.get(id)?.tiempo !== tiempo) errores.push(`${dia}/${tiempo}: opción inválida ${id}`);
      }
    }
    const sesion = plan.rutina.semana[dia];
    if (sesion && !Array.isArray(plan.rutina.sesiones[sesion]?.ejercicios)) {
      errores.push(`${dia}: no existe la sesión ${sesion}`);
    }
  }
  return errores;
}

/** Agrega índices por id para no recorrer listas en cada consulta. */
export function indexarPlan(plan) {
  return {
    ...plan,
    ingrediente: new Map(plan.ingredientes.map((i) => [i.id, i])),
    opcion: new Map(plan.opciones.map((o) => [o.id, o])),
    regla: new Map(plan.reglas.map((r) => [r.id, r])),
  };
}

/** Ingredientes con estado propio (la clara usa el del huevo). */
export const ingredientesDeAlacena = (plan) => plan.ingredientes.filter((i) => !i.fuente);

/** En cuántas opciones distintas de la semana aparece cada ingrediente. */
export function usosPorIngrediente(plan) {
  const enSemana = new Set(DIAS.flatMap((d) => Object.values(plan.semana[d]).flat()));
  const usos = new Map();
  for (const idOpcion of enSemana) {
    const ids = new Set(plan.opcion.get(idOpcion).ingredientes
      .map(({ id }) => plan.ingrediente.get(id).fuente ?? id));
    for (const id of ids) usos.set(id, (usos.get(id) ?? 0) + 1);
  }
  return usos;
}

/**
 * Extra de fuerza para una cena, o null si no aplica.
 * `fuerza` viene de fuerzaHoy(): 'si' (hay entreno) | 'quizas' (solo calendario) | null.
 */
export function extraDeFuerza(plan, fuerza, opcion) {
  const regla = plan.regla.get('dia_fuerza');
  if (!fuerza || !regla || opcion.tiempo !== 'cena') return null;
  const { extra } = regla;
  const ingrediente = extra && plan.ingrediente.get(extra.id);
  const inicio = fuerza === 'si' ? 'Por su entreno de fuerza de hoy' : 'Si entrena hoy';
  if (ingrediente && opcion.ingredientes.some((i) => i.id === extra.id)) {
    const cantidad = extra.cant === 1 ? '' : `${extra.cant} × `;
    return `${inicio}: agregue ${cantidad}${ingrediente.porcion} de ${ingrediente.nombre.toLowerCase()}.`;
  }
  // La regla trae la alternativa en su propia frase: «Si la cena no lleva arroz, ...».
  const alternativa = regla.texto.split(/(?<=\.)\s+/).find((f) => /no lleva/.test(f));
  return `${inicio}: ${alternativa ? alternativa[0].toLowerCase() + alternativa.slice(1) : regla.texto}`;
}

/** La app no muestra nombres de personas: quita un «para Fulana» al final de una frase. */
export const sinNombrePropio = (texto = '') => texto.replace(/ para \p{Lu}\p{Ll}+(?=\.|$)/gu, '');
