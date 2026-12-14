import { estado } from '../estado.js';
import { mejores, resumir, vecesDe } from '../logic/entreno.js';
import { formatoTiempo } from '../logic/temporizador.js';
import { boton, h, titulo, volver } from '../ui.js';
import { pedirBorrar } from './corregir-entreno.js';
import { nota } from './comun.js';
import { fechaTexto, numero, rutaEjercicio, tarjetaResumen, textoFila } from './gym-comun.js';
import { icono } from '../iconos.js';

/** Del más reciente al más antiguo. */
export const listaEntrenos = (entrenos) => h('ul', { class: 'lista' }, entrenos.toReversed().map((e) => {
  const { segundos, series } = resumir(e, []);
  return h('li', {}, h('a', { class: 'cuerpo', href: `#/historial/${e.inicio}` },
    h('span', {}, h('span', { class: 'nombre' }, e.nombre),
      h('small', {}, `${fechaTexto(e.fecha)} · ${formatoTiempo(segundos)} · ${series} ${series === 1 ? 'serie' : 'series'}`)),
    icono('adelante', 'chevron')));
}));

const listaFilas = (ejercicio) => h('ul', { class: 'series' }, ejercicio.filas.map((f) => h('li', {},
  h('span', { class: 'suave' }, `Serie ${f.serie}`), h('span', {}, textoFila(ejercicio, f, true)))));

export function vistaHistorial({ parametro, ir }) {
  const { entrenos } = estado;
  if (!parametro) {
    return [volver('#/gym', 'Gym'), titulo('Historial'),
      h('section', { class: 'tarjeta' }, entrenos.length ? listaEntrenos(entrenos) : [h('p', {}, 'Todavía no hay entrenos guardados.'), h('a', { class: 'boton', href: '#/gym' }, 'Ir a Gym para empezar el primero')])];
  }
  const entreno = entrenos.find((e) => e.inicio === parametro);
  if (!entreno) return [volver('#/historial', 'Historial'), titulo('Entreno no encontrado')];
  return [
    volver('#/historial', 'Historial'), titulo(entreno.nombre),
    h('p', { class: 'fecha' }, fechaTexto(entreno.fecha)),
    tarjetaResumen(resumir(entreno, entrenos)),
    entreno.ejercicios.map((e) => h('section', { class: 'tarjeta' },
      h('a', { class: 'cuerpo', href: rutaEjercicio(e.nombre) }, h('h2', {}, e.nombre), icono('adelante', 'chevron')),
      listaFilas(e), e.nota && nota(e.nota, '📝'))),
    h('a', { class: 'boton', href: `#/corregir/${entreno.inicio}` }, 'Corregir entreno'),
    boton('Borrar entreno', () => pedirBorrar(entreno, ir), { clase: 'peligro' }),
  ];
}

export function vistaEjercicio({ parametro, anterior }) {
  const veces = vecesDe(estado.entrenos, parametro ?? '');
  const atras = volver(anterior?.ruta ?? '#/gym', anterior?.texto ?? 'Gym');
  if (!veces.length) return [atras, titulo('Sin historial'), h('p', {}, 'Cuando guarde un entreno con este ejercicio, aquí verá sus sesiones y su mejor serie.')];
  const mejor = mejores(veces.map((v) => v.ejercicio));
  return [
    atras, titulo(veces[0].ejercicio.nombre),
    mejor && h('section', { class: 'tarjeta' }, h('h2', {}, 'Mejor serie'),
      h('p', { class: 'grande' }, `${numero(mejor.serie.kg)} kg × ${mejor.serie.reps}`),
      h('small', {}, `1RM estimado: ${mejor.rm.toFixed(1)} kg`)),
    veces.map(({ entreno, ejercicio }) => h('section', { class: 'tarjeta' },
      h('h2', {}, fechaTexto(entreno.fecha)), h('small', {}, entreno.nombre), listaFilas(ejercicio), ejercicio.nota && nota(ejercicio.nota, '📝'))),
  ];
}
