// Wrapper pequeño de IndexedDB.
const NOMBRE = 'mi-plan-app';
const VERSION = 1;

/** Cada fase agrega su migración; las anteriores no se modifican. */
const MIGRACIONES = [
  (db) => {
    db.createObjectStore('alacena', { keyPath: 'id' });
    db.createObjectStore('comidas', { keyPath: ['fecha', 'tiempo'] });
    db.createObjectStore('meta');
  },
];

let conexion = null;

function abrir() {
  conexion ??= new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open(NOMBRE, VERSION);
    pedido.onupgradeneeded = (e) => MIGRACIONES.slice(e.oldVersion).forEach((m) => m(pedido.result));
    pedido.onerror = () => rechazar(pedido.error);
    pedido.onsuccess = () => {
      const db = pedido.result;
      db.onclose = () => { conexion = null; };
      db.onversionchange = () => { db.close(); conexion = null; };
      resolver(db);
    };
  }).catch((e) => { conexion = null; throw e; });
  return conexion;
}

async function intentar(almacenes, modo, trabajo) {
  const db = await abrir();
  return new Promise((resolver, rechazar) => {
    const tx = db.transaction(almacenes, modo);
    const pedido = trabajo((nombre) => tx.objectStore(nombre));
    tx.oncomplete = () => resolver(pedido?.result);
    tx.onabort = () => rechazar(tx.error ?? new Error('Transacción cancelada'));
  });
}

/** Ejecuta `trabajo` en una sola transacción: se guarda todo o nada. */
async function transaccion(...args) {
  try {
    return await intentar(...args);
  } catch (e) {
    // iOS puede cortar la conexión mientras la app está en segundo plano: se reabre una vez.
    if (e?.name !== 'InvalidStateError' && e?.name !== 'UnknownError') throw e;
    conexion = null;
    return intentar(...args);
  }
}

export const leer = (almacen, clave) => transaccion([almacen], 'readonly', (s) => s(almacen).get(clave));
export const leerTodo = (almacen) => transaccion([almacen], 'readonly', (s) => s(almacen).getAll());
export const guardar = (almacen, valor, clave) => transaccion([almacen], 'readwrite', (s) => s(almacen).put(valor, clave));
export const borrar = (almacen, clave) => transaccion([almacen], 'readwrite', (s) => s(almacen).delete(clave));

/** Reemplaza los datos de la usuaria; el plan guardado no se toca. */
export const reemplazarDatos = ({ alacena, comidas, ajustes }) => transaccion(['alacena', 'comidas', 'meta'], 'readwrite', (s) => {
  for (const [nombre, filas] of [['alacena', alacena], ['comidas', comidas]]) {
    s(nombre).clear();
    filas.forEach((f) => s(nombre).put(f));
  }
  s('meta').put(ajustes, 'ajustes');
});
