// Exportar el respaldo como archivo.
import { datosParaRespaldo, guardarAjustes } from './estado.js';
import { crearRespaldo } from './logic/respaldo.js';
import { fechaISO } from './logic/fechas.js';

function descargar(archivo) {
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = archivo.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Devuelve false si la usuaria cerró el menú Compartir sin guardar. */
export async function exportar() {
  const ahora = new Date();
  const datos = datosParaRespaldo();
  // El archivo ya lleva su propia fecha de respaldo, para que al importarlo quede el mismo estado.
  const ajustes = { ...datos.ajustes, ultimoRespaldo: ahora.toISOString() };
  const archivo = new File([JSON.stringify(crearRespaldo({ ...datos, ajustes }, ahora), null, 2)],
    `respaldo-mi-plan-${fechaISO(ahora)}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo] });
    } catch (e) {
      if (e.name === 'AbortError') return false;
      descargar(archivo);
    }
  } else {
    descargar(archivo);
  }
  await guardarAjustes({ ultimoRespaldo: ajustes.ultimoRespaldo });
  return true;
}
