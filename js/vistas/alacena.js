import { estado, filaAlacena, fijarPorciones, marcarIngrediente } from '../estado.js';
import { cantidad } from './unidades.js';
import { ingredientesDeAlacena, usosPorIngrediente } from '../logic/plan.js';
import { boton, ESTADOS_INGREDIENTE, etiquetaIngrediente, h, titulo, volver } from '../ui.js';
import { icono } from '../iconos.js';

const OPCIONES = ['hay', 'poco', 'no_hay'];
const normalizar = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
let busqueda = '';
let paso = 0;

const estadoDe = (id) => estado.alacena.get(id) ?? 'sin_revisar';

const botones = (ingrediente, alMarcar) => h('div', { class: 'tres', role: 'group', 'aria-label': ingrediente.nombre },
  OPCIONES.map((valor) => boton([icono(ESTADOS_INGREDIENTE[valor][0], `e-${valor}`), ESTADOS_INGREDIENTE[valor][1]], async () => {
    await marcarIngrediente(ingrediente.id, valor);
    alMarcar();
  }, { foco: `${ingrediente.id}-${valor}`, 'aria-pressed': String(estadoDe(ingrediente.id) === valor) })));

/** Agrupa por pasillo, en el orden en que aparecen en el plan. */
function porSeccion(ingredientes) {
  const grupos = new Map();
  for (const i of ingredientes) grupos.set(i.seccion, [...(grupos.get(i.seccion) ?? []), i]);
  return [...grupos];
}

/** Título y segmento Inventario · Compras, compartidos por las dos pantallas. */
export const cabeceraAlacena = (actual) => [
  titulo('Alacena'),
  h('nav', { class: 'segmento', 'aria-label': 'Alacena' }, [['inventario', '#/alacena', 'Inventario'], ['compras', '#/compras', 'Compras']]
    .map(([id, ruta, texto]) => h('a', { href: ruta, 'aria-current': id === actual ? 'page' : null }, texto))),
];

/** Unidades en casa con −1 / +1 en la unidad de compra. Sin anotar, el + empieza a contar. */
function unidades(i, redibujar) {
  const ppu = i.porciones_por_unidad;
  if (!ppu) return null;
  const porciones = filaAlacena(i.id)?.porciones;
  const contando = porciones != null;
  const cambiar = (n) => async () => { await fijarPorciones(i.id, n); redibujar(); };
  return h('div', { class: 'unidades' },
    h('span', {}, h('small', {}, 'En casa'), contando ? cantidad(porciones / ppu, i) : h('span', { class: 'suave' }, 'Sin anotar')),
    h('div', { class: 'fila' },
      contando && boton(icono('menos'), cambiar(Math.max(0, porciones - ppu)), { foco: `${i.id}-menos`, 'aria-label': `Una unidad menos de ${i.nombre}` }),
      boton(icono('mas'), cambiar((porciones ?? 0) + ppu), { foco: `${i.id}-mas`, 'aria-label': `Una unidad más de ${i.nombre}` }),
      contando && boton('No contar', cambiar(null), { foco: `${i.id}-nocontar`, 'aria-label': `Dejar de contar unidades de ${i.nombre}` })));
}

/** «Clara de huevo» no tiene botones propios: se anota bajo su origen. */
const derivados = (id) => estado.plan.ingredientes.filter((i) => i.fuente === id).map((i) => i.nombre.toLowerCase());

export function vistaAlacena({ redibujar }) {
  const usos = usosPorIngrediente(estado.plan);
  const todos = ingredientesDeAlacena(estado.plan);
  const pendientes = todos.filter((i) => estadoDe(i.id) === 'sin_revisar').length;
  const lista = h('div');

  const fila = (i) => {
    const n = usos.get(i.id) ?? 0;
    const otros = derivados(i.id);
    return h('li', {},
      h('div', { class: 'ingrediente' }, h('span', { class: 'nombre' }, i.nombre),
        estadoDe(i.id) === 'sin_revisar' && etiquetaIngrediente('sin_revisar')),
      h('small', {}, `Se usa en ${n} ${n === 1 ? 'opción' : 'opciones'} esta semana`, otros.length > 0 && ` · Incluye ${otros.join(', ')}`),
      i.preparado_con && i.nota && h('small', {}, i.nota),
      botones(i, redibujar), unidades(i, redibujar));
  };
  const filtrar = () => {
    const q = normalizar(busqueda.trim());
    const visibles = todos.filter((i) => normalizar([i.nombre, ...derivados(i.id)].join(' ')).includes(q));
    lista.replaceChildren(...porSeccion(visibles).map(([seccion, items]) => h('section', { class: 'tarjeta' },
      h('h2', {}, seccion), h('ul', { class: 'lista' }, items.map(fila)))));
    if (!visibles.length) lista.append(h('p', { class: 'suave' }, 'No hay ingredientes con ese nombre.'));
  };
  const buscador = h('input', {
    type: 'search', placeholder: 'Buscar ingrediente', 'aria-label': 'Buscar ingrediente', autocomplete: 'off', 'data-foco': 'buscar',
    oninput: (e) => { busqueda = e.target.value; filtrar(); },
  });
  buscador.value = busqueda;
  filtrar();
  return [
    cabeceraAlacena('inventario'),
    h('a', { class: 'boton principal', href: '#/revisar', onclick: () => { paso = 0; } }, 'Revisar alacena'),
    pendientes === todos.length
      ? h('p', {}, 'Empiece aquí: «Revisar alacena» le pregunta uno por uno qué tiene en casa. Toma unos minutos.')
      : pendientes > 0 && h('p', { class: 'suave' }, `${pendientes} sin revisar`),
    buscador, lista,
  ];
}

export function vistaRevisar({ redibujar }) {
  const todos = porSeccion(ingredientesDeAlacena(estado.plan)).flatMap(([, items]) => items);
  const mover = (n) => { paso = n; redibujar({ enfocarTitulo: true }); };
  if (paso >= todos.length) {
    return [volver('#/alacena', 'Alacena'), titulo('¡Listo!'),
      h('p', {}, 'Terminó de recorrer la alacena. Ya puede ver qué preparar.'),
      h('a', { class: 'boton principal', href: '#/hoy', onclick: () => { paso = 0; } }, 'Ver comidas de hoy'),
      boton('Recorrer otra vez', () => mover(0))];
  }
  const i = todos[paso];
  return [
    volver('#/alacena', 'Alacena'),
    h('p', { class: 'suave' }, `${paso + 1} de ${todos.length} · ${i.seccion}`),
    h('progress', { max: todos.length, value: paso, 'aria-label': 'Avance' }),
    h('section', { class: 'tarjeta revisar' },
      titulo(i.nombre),
      h('p', { class: 'suave con-icono' }, 'Ahora:', icono(ESTADOS_INGREDIENTE[estadoDe(i.id)][0], `e-${estadoDe(i.id)}`), ESTADOS_INGREDIENTE[estadoDe(i.id)][1]),
      i.nota && h('p', { class: 'suave' }, i.nota),
      botones(i, () => mover(paso + 1))),
    h('div', { class: 'fila' },
      paso > 0 && boton('Anterior', () => mover(paso - 1)), boton('Saltar', () => mover(paso + 1))),
  ];
}
