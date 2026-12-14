import { estado, filaAlacena, guardarCompra, horas, terminarCompra } from '../estado.js';
import { HORIZONTES, listaDeCompras, tiemposDelHorizonte } from '../logic/compras.js';
import { fechaCorta } from '../logic/fechas.js';
import { avisar, boton, ESTADOS_INGREDIENTE, h, conTransicion } from '../ui.js';
import { NOMBRE_DIA, nota } from './comun.js';
import { cantidad, porciones } from './unidades.js';
import { cabeceraAlacena } from './alacena.js';

const desdeISO = (iso) => new Date(`${iso}T12:00:00`);

function detalle(r) {
  const { ingrediente: i, motivo } = r;
  const lineas = [];
  if (motivo === 'recordar') {
    lineas.push(i.preparado_con
      ? `Prepárelo con ${i.preparado_con.map((id) => estado.plan.ingrediente.get(id).nombre.toLowerCase()).join(' y ')}: ${porciones(r.necesarias, i)}`
      : `Para ${porciones(r.necesarias, i)}`);
  } else if (motivo === 'revisar') {
    lineas.push(`Marcó Hay. Revise si le alcanza: necesita ${cantidad(r.unidades, i)}.`);
  } else if (r.enCasa != null) {
    lineas.push(`Necesita ${porciones(r.necesarias, i)} · en casa ${cantidad(r.enCasa / i.porciones_por_unidad, i)}`);
  } else {
    lineas.push(`Necesita ${porciones(r.necesarias, i)} · ${ESTADOS_INGREDIENTE[r.estado][1]}`);
  }
  if (r.paraReceta > 0) {
    const plato = estado.plan.ingredientes.find((x) => x.receta?.[r.id]);
    lineas.push(`Incluye ${porciones(r.paraReceta, i)} para el ${plato.nombre.toLowerCase()}.`);
  }
  return lineas.map((l) => h('small', {}, l));
}

function titular(r) {
  if (r.motivo === 'comprar') return cantidad(r.unidades, r.ingrediente);
  return r.motivo === 'revisar' ? 'Revisar' : 'Recordatorio';
}

export function vistaCompras({ redibujar }) {
  const { plan, comidas, compra } = estado;
  const tiempos = tiemposDelHorizonte(plan, comidas, new Date(), horas(), compra.horizonte);
  const alacena = new Map(plan.ingredientes.map((i) => [i.id, filaAlacena(i.id)]).filter(([, f]) => f));
  const { renglones, alcanzan } = listaDeCompras(plan, alacena, tiempos);
  const marcados = new Set(compra.marcados);
  const primero = tiempos[0];
  const ultimo = tiempos.at(-1);

  const grupos = new Map();
  for (const r of renglones) grupos.set(r.ingrediente.seccion, [...(grupos.get(r.ingrediente.seccion) ?? []), r]);

  const casilla = (r) => {
    const caja = h('input', {
      type: 'checkbox', checked: marcados.has(r.id), 'data-foco': `compra-${r.id}`,
      onchange: async () => {
        const nuevos = new Set(estado.compra.marcados);
        if (caja.checked) nuevos.add(r.id); else nuevos.delete(r.id);
        try {
          await guardarCompra({ marcados: [...nuevos] });
        } catch (e) {
          console.error(e);
          caja.checked = !caja.checked;
          avisar('No se pudo guardar. Intente de nuevo.');
        }
      },
    });
    return h('li', {}, h('label', { class: `compra m-${r.motivo}` }, caja,
      h('span', {}, h('span', { class: 'ingrediente' }, h('span', { class: 'nombre' }, r.ingrediente.nombre), h('span', { class: 'cant' }, titular(r))),
        detalle(r))));
  };

  return [
    cabeceraAlacena('compras'),
    h('div', { class: 'segmento', role: 'group', 'aria-label': 'Para cuántos días' }, HORIZONTES.map((d) => boton(`${d} días`, async () => {
      await guardarCompra({ horizonte: d });
      conTransicion(redibujar);
    }, { 'aria-pressed': String(compra.horizonte === d), foco: `horizonte-${d}` }))),
    primero && h('p', { class: 'suave' },
      `Desde ${plan.tiempos.find((t) => t.id === primero.tiempo).nombre.toLowerCase()} del ${NOMBRE_DIA[primero.dia].toLowerCase()} ${fechaCorta(desdeISO(primero.fecha))} `
      + `hasta el ${NOMBRE_DIA[ultimo.dia].toLowerCase()} ${fechaCorta(desdeISO(ultimo.fecha))}. Usa la opción 1 de cada tiempo.`),
    nota('Todos los números son aproximados.', '≈'),
    alacena.size === 0 && h('section', { class: 'tarjeta destacada' }, h('p', {}, 'Primero revise su alacena: sin eso, la lista incluye todo lo que pide el plan.'),
      h('a', { class: 'boton principal', href: '#/revisar' }, 'Revisar alacena')),
    renglones.length === 0 && h('section', { class: 'tarjeta' }, h('p', {}, 'Con lo que tiene en casa le alcanza para estos días.')),
    [...grupos].map(([seccion, lista]) => h('section', { class: 'tarjeta' }, h('h2', {}, seccion), h('ul', { class: 'lista' }, lista.map(casilla)))),
    alcanzan > 0 && h('p', { class: 'suave' }, `${alcanzan} ${alcanzan === 1 ? 'ingrediente le alcanza' : 'ingredientes le alcanzan'} con las unidades que anotó.`),
    renglones.length > 0 && boton('Terminar compra', async () => {
      const comprados = renglones.filter((r) => estado.compra.marcados.includes(r.id));
      if (!comprados.length) {
        avisar('Marque lo que compró.');
        return;
      }
      const n = await terminarCompra(comprados);
      redibujar();
      avisar(n === 1 ? 'Listo: 1 ingrediente pasó a Hay.' : `Listo: ${n} ingredientes pasaron a Hay.`);
    }, { clase: 'principal', foco: 'terminar-compra' }),
  ];
}
