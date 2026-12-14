import { borrarDatos, estado, guardarAjustes, horas, reemplazarDatos } from '../estado.js';
import { exportar } from '../respaldo.js';
import { fechaCorta, horasValidas } from '../logic/fechas.js';
import { DIAS_RECORDATORIO, leerRespaldo, tocaRespaldar } from '../logic/respaldo.js';
import { sinNombrePropio } from '../logic/plan.js';
import { avisar, boton, confirmar, h, titulo, volver } from '../ui.js';
import { nota } from './comun.js';

/** Qué trae el respaldo y qué reemplaza; los respaldos anteriores dejan igual lo que no traen. */
function textoImportar(datos, exportado) {
  const partes = [`${datos.alacena.length} ingredientes`, `${datos.comidas.length} comidas`];
  if (datos.entrenos) partes.push(`${datos.entrenos.length} entrenos`);
  if (datos.pesos) partes.push(`${datos.pesos.length} pesos`, `${datos.medidas.length} medidas`);
  const quedan = [!datos.entrenos && 'sus entrenos', !datos.pesos && 'su peso', !datos.pesos && 'sus medidas'].filter(Boolean);
  const lista = partes.slice(0, -1).join(', ') + ' y ' + partes.at(-1);
  return `Es del ${fechaCorta(new Date(exportado))}: ${lista}. ${quedan.length
    ? `Es de una versión anterior: reemplaza lo que trae, y ${quedan.join(', ').replace(/, ([^,]*)$/, ' y $1')} quedan igual.`
    : 'Reemplaza todos los datos que hay ahora en la app.'}`;
}

async function importar(archivo, redibujar) {
  let respaldo;
  try {
    respaldo = leerRespaldo(await archivo.text());
  } catch (e) {
    avisar(e.message);
    return;
  }
  const { datos, exportado } = respaldo;
  const si = await confirmar({
    titulo: '¿Importar este respaldo?',
    texto: textoImportar(datos, exportado),
    si: 'Importar',
  });
  if (!si) return;
  try {
    await reemplazarDatos(datos);
    redibujar();
    avisar('Respaldo importado.');
  } catch (e) {
    console.error(e);
    avisar('No se pudo importar. Sus datos siguen igual.');
  }
}

function seccionRespaldo(redibujar) {
  const { ajustes } = estado;
  const archivo = h('input', {
    type: 'file', accept: '.json,application/json', hidden: true,
    onchange: async () => {
      const [elegido] = archivo.files;
      if (elegido) await importar(elegido, redibujar);
      archivo.value = '';
    },
  });
  return h('section', { class: 'tarjeta' }, h('h2', {}, 'Respaldo'),
    h('p', {}, ajustes.ultimoRespaldo ? `Último respaldo: ${fechaCorta(new Date(ajustes.ultimoRespaldo))}` : 'Todavía no ha hecho un respaldo.'),
    tocaRespaldar(ajustes, new Date()) && nota(`Pasaron más de ${DIAS_RECORDATORIO} días. Es buen momento para guardar uno nuevo.`, '💾'),
    h('p', { class: 'suave' }, 'Sus datos viven solo en este teléfono. En el iPhone, elija «Guardar en Archivos».'),
    boton('Exportar respaldo', async () => { if (await exportar()) { redibujar(); avisar('Respaldo creado.'); } }, { clase: 'principal', foco: 'exportar' }),
    boton('Importar respaldo', () => archivo.click(), { foco: 'importar' }), archivo,
    boton('Borrar todos los datos', async () => {
      const si = await confirmar({
        titulo: '¿Borrar todos los datos?', peligro: true, si: 'Borrar',
        texto: 'Se borran la alacena, las comidas, los entrenos, las rutinas editadas y los ajustes de este teléfono. Solo se recuperan con un respaldo.',
      });
      if (!si) return;
      await borrarDatos();
      redibujar();
      avisar('Datos borrados.');
    }, { clase: 'peligro', foco: 'borrar' }));
}

function seccionHoras(redibujar) {
  const { tiempos } = estado.plan;
  const actuales = horas();
  const error = h('p', { class: 'error', role: 'alert' });
  const campos = tiempos.slice(0, -1).map((t) => {
    const campo = h('input', { type: 'time', name: t.id, required: true });
    campo.value = actuales[t.id];
    return h('label', { class: 'ingrediente' }, h('span', {}, t.nombre, h('small', {}, 'hasta las')), campo);
  });
  return h('section', { class: 'tarjeta' }, h('h2', {}, 'Horas de las comidas'),
    h('p', { class: 'suave' }, `Se usan en «¿Qué puedo comer ahora?». Después de la última hora sigue ${tiempos.at(-1).nombre.toLowerCase()}.`),
    campos, error,
    boton('Guardar horas', async () => {
      const nuevas = Object.fromEntries(campos.map((c) => c.querySelector('input')).map((c) => [c.name, c.value]));
      if (!horasValidas(nuevas, tiempos)) {
        error.textContent = 'Complete todas las horas, de la más temprana a la más tarde.';
        return;
      }
      await guardarAjustes({ horas: nuevas });
      redibujar();
      avisar('Horas guardadas.');
    }, { clase: 'principal', foco: 'horas' }),
    boton('Usar las horas sugeridas', async () => {
      await guardarAjustes({ horas: null });
      redibujar();
      avisar('Horas restablecidas.');
    }, { foco: 'horas-sugeridas' }));
}

export function vistaAjustes({ redibujar }) {
  const { plan } = estado;
  return [
    volver('#/hoy', 'Hoy'), titulo('Ajustes'),
    seccionRespaldo(redibujar), seccionHoras(redibujar),
    h('section', { class: 'tarjeta' }, h('h2', {}, 'Reglas del plan'),
      h('ul', { class: 'lista' }, plan.reglas.map((r) => h('li', {}, r.texto)))),
    h('section', { class: 'tarjeta' }, h('h2', {}, 'Acerca del plan'),
      h('p', {}, sinNombrePropio(plan.aviso)), h('p', { class: 'suave' }, `Versión del plan: ${plan.version}`)),
  ];
}
