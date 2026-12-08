// Qué se puede preparar con lo que hay en la alacena. Sin DOM.
// `alacena` es un Map id -> 'hay' | 'poco' | 'no_hay'. Sin entrada = sin revisar.

const disponible = (estado) => estado === 'hay' || estado === 'poco';

export function estadoIngrediente(plan, alacena, id) {
  const propio = plan.ingrediente.get(id);
  const base = propio.fuente ? plan.ingrediente.get(propio.fuente) : propio;
  const estado = alacena.get(base.id) ?? 'sin_revisar';
  const r = { id: base.id, nombre: base.nombre, estado, disponible: disponible(estado), preparar: false, faltaParaPreparar: [] };

  if (!r.disponible && base.preparado_con?.length) {
    const partes = base.preparado_con.map((p) => estadoIngrediente(plan, alacena, p));
    r.faltaParaPreparar = partes.filter((p) => !p.disponible).map((p) => p.nombre);
    if (!r.faltaParaPreparar.length) {
      r.disponible = true;
      r.preparar = true;
      r.estado = partes.some((p) => p.estado === 'poco') ? 'poco' : 'hay';
    }
  }
  return r;
}

/** Estado de una opción: 'lista' | 'falta_uno' | 'faltan_varios', con el detalle. */
export function evaluarOpcion(plan, alacena, opcion) {
  const ingredientes = opcion.ingredientes.map(({ id, cant }) => ({
    ingrediente: plan.ingrediente.get(id),
    cant,
    ...estadoIngrediente(plan, alacena, id),
  }));
  // Huevo y clara comparten id de origen: cuentan una sola vez.
  const unicos = [...new Map(ingredientes.map((i) => [i.id, i])).values()]
    .map((i) => ({ ...i, bloquea: ingredientes.some((x) => x.id === i.id && x.ingrediente.bloquea) }));
  const faltantes = unicos.filter((i) => i.bloquea && !i.disponible);
  return {
    opcion,
    ingredientes,
    faltantes,
    pocos: unicos.filter((i) => i.disponible && i.estado === 'poco'),
    preparar: unicos.filter((i) => i.preparar),
    estado: ['lista', 'falta_uno'][faltantes.length] ?? 'faltan_varios',
  };
}

/** Evalúa las opciones de un día y tiempo, e indica la recomendada. */
export function evaluarTiempo(plan, alacena, dia, tiempo) {
  const opciones = plan.semana[dia][tiempo].map((id) => evaluarOpcion(plan, alacena, plan.opcion.get(id)));
  return { opciones, recomendada: opciones.find((o) => o.estado === 'lista') ?? opciones[0] };
}

/** «¿Qué puedo comer ahora?»: solo opciones listas, primero las de hoy. */
export function opcionesListas(plan, alacena, dia, tiempo) {
  const listas = (ids) => ids
    .map((id) => evaluarOpcion(plan, alacena, plan.opcion.get(id)))
    .filter((o) => o.estado === 'lista');
  const hoy = plan.semana[dia][tiempo];
  const otras = plan.opciones.filter((o) => o.tiempo === tiempo && !hoy.includes(o.id)).map((o) => o.id);
  return { deHoy: listas(hoy), otras: listas(otras) };
}
