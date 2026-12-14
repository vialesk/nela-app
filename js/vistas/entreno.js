import { estado } from '../estado.js';
import { descartarEntreno, guardarActivo, marcarFila, terminarEntreno } from '../entreno-activo.js';
import {
  campoObligatorio, cerrarEntreno, filaAnterior, filaCompleta, mover, nuevaFila, reemplazarEjercicio, repetido, resumir, ultimaVez,
} from '../logic/entreno.js';
import { claveEjercicio, esAsistida, leerNumero } from '../logic/objetivo.js';
import { sugerirPeso } from '../logic/progresion.js';
import { avisar, boton, confirmar, h, pedirTexto, titulo, volver } from '../ui.js';
import { nota } from './comun.js';
import { rutaEjercicio, tarjetaResumen, textoFila, textoObjetivo } from './gym-comun.js';
import { icono } from '../iconos.js';

const COLUMNAS = {
  reps: [{ campo: 'kg', texto: 'kg' }, { campo: 'reps', texto: 'Reps', entero: true }, { campo: 'rir', texto: 'RIR', entero: true, max: 10 }],
  tiempo: [{ campo: 'seg', texto: 'Segundos', entero: true }],
  cardio: [{ campo: 'min', texto: 'Minutos' }, { campo: 'km', texto: 'km' }],
};
const FALTA = { reps: 'las reps', seg: 'los segundos', min: 'los minutos' };

const abiertos = new Set(); // opciones desplegadas, por ejercicio
const guardarSinEsperar = () => guardarActivo().catch((e) => { console.error(e); avisar('No se pudo guardar el último cambio.'); });

function entrada(ejercicio, fila, { campo, texto, entero, max = 9999 }, previa) {
  const mostrar = () => fila[campo] ?? '';
  const el = h('input', {
    type: 'text', inputmode: entero ? 'numeric' : 'decimal', autocomplete: 'off', 'data-campo': campo,
    'data-foco': `${claveEjercicio(ejercicio.nombre)}-${fila.serie}-${campo}`,
    'aria-label': `${texto}, serie ${fila.serie}`,
    placeholder: campo === 'rir' ? previa?.rir : null,
    onfocus: () => el.select(),
    oninput: () => {
      const leido = leerNumero(el.value, { entero });
      const malo = Number.isNaN(leido) || leido > max;
      if (malo) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
      const valor = malo ? null : leido;
      // Una serie con ✓ nunca queda incompleta: conserva el último valor bueno.
      if (fila.hecha && (malo || !filaCompleta(ejercicio.tipo, { ...fila, [campo]: valor }))) return;
      fila[campo] = valor;
      guardarSinEsperar();
    },
    onchange: () => { if (fila.hecha) { el.value = mostrar(); el.removeAttribute('aria-invalid'); } },
  });
  el.value = mostrar();
  return el;
}

function filaTabla(ejercicio, fila, anterior, redibujar) {
  const previa = filaAnterior(anterior, fila.serie);
  const tr = h('tr', { class: fila.hecha ? 'hecha' : '' },
    h('th', { scope: 'row' }, String(fila.serie)),
    h('td', { class: 'previa' }, previa ? textoFila(anterior, previa) : '—'),
    COLUMNAS[ejercicio.tipo].map((c) => h('td', {}, entrada(ejercicio, fila, c, previa))),
    h('td', {}, boton(icono('check'), async () => {
      const obligatorio = campoObligatorio(ejercicio.tipo);
      const malo = tr.querySelector('[aria-invalid]');
      if (!fila.hecha && (malo || !filaCompleta(ejercicio.tipo, fila))) {
        (malo ?? tr.querySelector(`[data-campo=${obligatorio}]`)).focus();
        avisar(malo ? 'Revise el número marcado.' : `Anote ${FALTA[obligatorio]} de esta serie.`);
        return;
      }
      const guardado = marcarFila(ejercicio, fila);
      redibujar();
      await guardado;
    }, {
      clase: 'marca', foco: `${claveEjercicio(ejercicio.nombre)}-${fila.serie}-ok`,
      'aria-pressed': String(fila.hecha), 'aria-label': `Serie ${fila.serie} hecha`,
    })));
  return tr;
}

function opciones(ejercicio, indice, redibujar) {
  const { activo } = estado;
  const clave = claveEjercicio(ejercicio.nombre);
  const cambiar = async (ejercicios) => { activo.ejercicios = ejercicios; redibujar(); await guardarActivo(); };
  const texto = h('textarea', { rows: 2, 'aria-label': `Nota de ${ejercicio.nombre}`, placeholder: 'Nota', maxlength: 500,
    oninput: () => { ejercicio.nota = texto.value; guardarSinEsperar(); } });
  texto.value = ejercicio.nota;
  return h('details', { open: abiertos.has(clave) },
    h('summary', { onclick: (e) => (e.currentTarget.parentElement.open ? abiertos.delete(clave) : abiertos.add(clave)) },
      h('span', { class: 'con-icono' }, 'Nota y opciones', ejercicio.nota && icono('nota'))),
    texto,
    boton('Reemplazar ejercicio', async () => {
      const nombre = await pedirTexto({
        titulo: 'Reemplazar ejercicio', si: 'Reemplazar',
        texto: 'Solo cambia este entreno. Si usa dominadas asistidas, escriba «asistidas» en el nombre.',
        validar: (n) => (repetido(activo.ejercicios, n) ? 'Ese ejercicio ya está en el entreno.' : null),
      });
      if (nombre) await cambiar(reemplazarEjercicio(activo.ejercicios, indice, nombre, estado.entrenos));
    }, { foco: `${clave}-reemplazar` }),
    h('div', { class: 'fila' },
      indice > 0 && boton([icono('subir'), 'Subir'], () => cambiar(mover(activo.ejercicios, indice, -1)), { foco: `${clave}-subir` }),
      indice < activo.ejercicios.length - 1 && boton([icono('bajar'), 'Bajar'], () => cambiar(mover(activo.ejercicios, indice, 1)), { foco: `${clave}-bajar` })));
}

function tarjetaEjercicio(ejercicio, indice, pendiente, redibujar) {
  const anterior = ultimaVez(estado.entrenos, ejercicio.nombre, ejercicio.tipo);
  const consejo = sugerirPeso(ejercicio, anterior?.filas);
  const { filas } = ejercicio;
  const clave = claveEjercicio(ejercicio.nombre);
  return h('section', { class: 'tarjeta ejercicio', 'data-pendiente': pendiente },
    h('h2', {}, h('a', { href: rutaEjercicio(ejercicio.nombre) }, ejercicio.nombre)),
    h('p', { class: 'suave' }, textoObjetivo(ejercicio)),
    consejo && nota(consejo, '📈'),
    h('table', { class: `t-${ejercicio.tipo}` },
      h('thead', {}, h('tr', {}, ['Serie', 'Anterior', ...COLUMNAS[ejercicio.tipo].map((c) => (c.campo === 'kg' && esAsistida(ejercicio.nombre) ? 'Ayuda' : c.texto)), [icono('check'), h('span', { class: 'oculto' }, 'Hecha')]]
        .map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, filas.map((f) => filaTabla(ejercicio, f, anterior, redibujar)))),
    h('div', { class: 'fila' },
      filas.length > 1 && boton('− Serie', async () => {
        if (filas.at(-1).hecha && !await confirmar({ titulo: '¿Quitar la última serie?', texto: 'Ya la había marcado como hecha.', si: 'Quitar' })) return;
        filas.pop();
        redibujar();
        await guardarActivo();
      }, { foco: `${clave}-menos`, 'aria-label': `Quitar serie de ${ejercicio.nombre}` }),
      boton('+ Serie', async () => {
        filas.push(nuevaFila(ejercicio.tipo, filas.at(-1).serie + 1, filas.at(-1)));
        redibujar();
        await guardarActivo();
      }, { foco: `${clave}-mas`, 'aria-label': `Agregar serie a ${ejercicio.nombre}` })),
    opciones(ejercicio, indice, redibujar));
}

const sinEntreno = () => [volver('#/gym', 'Gym'), titulo('No hay un entreno en curso'), h('p', {}, 'Elija una sesión en Gym para empezar.')];

export function vistaEntreno({ redibujar, ir }) {
  const { activo } = estado;
  if (!activo) return sinEntreno();
  const hayHechas = activo.ejercicios.some((e) => e.filas.some((f) => f.hecha));
  const siguiente = hayHechas ? activo.ejercicios.findIndex((e) => e.filas.some((f) => !f.hecha)) : -1;
  return [
    h('div', { class: 'cabecera' }, h('span', { class: 'cuenta', 'data-cronometro': true, role: 'timer', 'aria-label': 'Duración' }),
      h('a', { class: 'boton principal', href: '#/terminar' }, 'Terminar')),
    titulo(activo.nombre),
    activo.ejercicios.map((e, i) => tarjetaEjercicio(e, i, i === siguiente, redibujar)),
    h('a', { class: 'boton principal', href: '#/terminar' }, 'Terminar entreno'),
    boton('Descartar entreno', async () => {
      const si = await confirmar({ titulo: '¿Descartar este entreno?', texto: 'Se borra lo que anotó hoy en esta sesión. No se puede deshacer.', si: 'Descartar', peligro: true });
      if (!si) return;
      await descartarEntreno();
      abiertos.clear();
      ir('#/gym');
      avisar('Entreno descartado.');
    }, { clase: 'peligro' }),
  ];
}

export function vistaTerminar({ ir }) {
  const { activo, entrenos } = estado;
  if (!activo) return sinEntreno();
  const cerrado = cerrarEntreno(activo, new Date());
  const resumen = resumir(cerrado, entrenos);
  const faltan = activo.ejercicios.reduce((n, e) => n + e.filas.length, 0) - resumen.series;
  const seguir = h('a', { class: 'boton', href: '#/entreno', 'data-conservar': true }, 'Seguir entrenando');
  if (!resumen.series) {
    return [titulo('Todavía no hay series marcadas'), h('p', {}, 'Toque ✓ en al menos una serie para poder guardar el entreno.'), seguir];
  }
  return [
    titulo('Resumen'), h('p', { class: 'fecha' }, activo.nombre),
    tarjetaResumen(resumen),
    faltan > 0 && nota(faltan === 1 ? 'Queda 1 serie sin ✓. No se va a guardar.' : `Quedan ${faltan} series sin ✓. No se van a guardar.`, '⚠️'),
    boton('Guardar entreno', async () => {
      const { inicio } = await terminarEntreno();
      abiertos.clear();
      ir(`#/historial/${inicio}`);
      avisar('¡Buen trabajo! Entreno guardado.');
    }, { clase: 'principal' }),
    seguir,
  ];
}
