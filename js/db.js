// Wrapper pequeño de IndexedDB.
const NOMBRE = 'mi-plan-app';

/** Cada fase agrega su migración; las anteriores no se modifican. */
const MIGRACIONES = [
  (db) => {
    db.createObjectStore('alacena', { keyPath: 'id' });
    db.createObjectStore('comidas', { keyPath: ['fecha', 'tiempo'] });
    db.createObjectStore('meta');
  },
  (db) => {
    db.createObjectStore('entrenos', { keyPath: 'inicio' });
    db.createObjectStore('rutinas', { keyPath: 'id' });
  },
  (db) => {
    db.createObjectStore('pesos', { keyPath: 'fecha' });
    db.createObjectStore('medidas', { keyPath: 'fecha' });
  },
];

let conexion = null;

function abrir() {
  conexion ??= new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open(NOMBRE, MIGRACIONES.length);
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

/** Varios cambios en una sola transacción: [{ almacen, valor, clave? }] o [{ almacen, borrar: clave }]. */
export function escribir(cambios) {
  const almacenes = [...new Set(cambios.map((c) => c.almacen))];
  return transaccion(almacenes, 'readwrite', (s) => {
    for (const c of cambios) {
      if ('borrar' in c) s(c.almacen).delete(c.borrar);
      else s(c.almacen).put(c.valor, c.clave);
    }
  });
}

/** Pasa el entreno en curso al historial. */
export const archivarEntreno = (entreno) => transaccion(['entrenos', 'meta'], 'readwrite', (s) => {
  s('entrenos').put(entreno);
  s('meta').delete('entrenoActivo');
});

/**
 * Reemplaza los datos de la usuaria; el plan guardado no se toca.
 * Lo que un respaldo viejo no trae (gym en el formato 1, peso y medidas antes del 3) queda igual.
 */
export const reemplazarDatos = ({ alacena, comidas, ajustes, entrenos, rutinas, activo, pesos, medidas }) => transaccion(
  ['alacena', 'comidas', 'meta', 'entrenos', 'rutinas', 'pesos', 'medidas'], 'readwrite', (s) => {
    for (const [nombre, filas] of Object.entries({ alacena, comidas, entrenos, rutinas, pesos, medidas })) {
      if (!filas) continue;
      s(nombre).clear();
      filas.forEach((f) => s(nombre).put(f));
    }
    s('meta').put(ajustes, 'ajustes');
    if (activo) s('meta').put(activo, 'entrenoActivo');
    else if (entrenos) s('meta').delete('entrenoActivo');
  });
