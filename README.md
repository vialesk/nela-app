# Mi plan

App instalable en iPhone para ver qué comer en cada tiempo, saber si hay ingredientes en la alacena y consultar la rutina del gym. Funciona sin conexión y sin servidor: los datos de uso quedan solo en el teléfono.

**Estado:** Fase 1 (comidas y alacena). La pestaña Gym es de solo lectura hasta la Fase 2.

## Instalar en el iPhone

1. En GitHub: **Settings → Pages → Deploy from a branch**, elija la rama y la carpeta `/ (root)`. Para probar antes del merge puede elegir la rama de la fase; después vuelva a `main`.
2. Abra <https://vialesk.github.io/nela-app/> en **Safari**.
3. Toque **Compartir → Agregar a pantalla de inicio** (en algunos iPhone, Compartir está dentro del menú ···).
4. Abra la app desde el ícono, con señal, y espere a que cargue. Desde ahí funciona en modo avión.

Instálela **antes** de anotar datos: lo guardado en Safari puede no pasar a la app instalada.

## Actualizar el plan

1. Edite solo `data/plan.json` y cambie el campo `version`.
2. Ejecute `npm test`: revisa que no haya ids rotos. Algunas pruebas usan opciones concretas del plan (por ejemplo, que sin huevo el desayuno pase al sándwich); si cambia esas opciones, ajuste la prueba.
3. Publique. La app toma el plan nuevo la próxima vez que se abra con señal y no borra la alacena ni el historial.

No cambie el `id` de un ingrediente u opción que ya existe: es lo que lo une con los datos guardados. Si el plan publicado está dañado, la app sigue con el último válido.

## Publicar una versión de la app

Si cambia cualquier archivo que no sea `data/plan.json`:

1. Suba `VERSION` en `sw.js`. Sin esto, los teléfonos siguen con los archivos anteriores.
2. Si agregó o quitó archivos, actualice la lista `ARCHIVOS` de `sw.js` (hay una prueba que lo verifica).
3. Al abrir la app aparece «Hay una versión nueva» con el botón **Actualizar**.

## Respaldo

- **Hacer:** Hoy → ⚙️ → **Exportar respaldo** → «Guardar en Archivos». La app lo recuerda si pasan más de 14 días.
- **Restaurar:** Hoy → ⚙️ → **Importar respaldo** y elija el archivo. Reemplaza todos los datos actuales.

El respaldo contiene datos personales: no lo suba a este repositorio. Borrar la app del iPhone borra sus datos, así que exporte antes.

## Desarrollo

Requiere Node 22.2 o superior. No hay dependencias ni paso de build.

```
npm test         pruebas de la lógica
npm run servir   http://localhost:8080/nela-app/
npm run iconos   vuelve a generar icons/
```

- `js/logic/`: lógica pura, sin DOM, con pruebas en `tests/`.
- `js/vistas/`: una función por pantalla.
- `js/estado.js` y `js/db.js`: datos en memoria e IndexedDB (`alacena`, `comidas`, `meta`).

## Pendientes de probar en iPhone

La Fase 1 se fusionó sin probarla en un iPhone. Estos criterios siguen **abiertos** y se revisan junto con los de la Fase 2, al final de esa fase. Probar en Android no los cierra.

- [ ] Se instala desde Safari y abre a pantalla completa.
- [ ] Funciona en modo avión con la app instalada.
- [ ] Cerrar y volver a abrir la app conserva todo.
- [ ] Exportar → borrar datos → importar devuelve el mismo estado, guardando el archivo en Archivos.

Además hay que recorrer la lista completa que sigue.

## Verificación manual en el iPhone

- [ ] Safari muestra la tarjeta para instalar; la app instalada no la muestra.
- [ ] Abre a pantalla completa, sin tapar la hora ni la barra inferior del iPhone.
- [ ] En modo avión, después de cerrarla por completo, abre y deja registrar comidas.
- [ ] Con todo en «Hay», marcar huevo «No hay» cambia el desayuno de hoy al sándwich de pavo.
- [ ] «Comí esta» y «Deshacer» funcionan, y el registro sigue al cerrar y abrir.
- [ ] «Revisar alacena» avanza sola al marcar cada ingrediente.
- [ ] Exportar guarda el archivo en Archivos; borrar los datos e importarlo deja todo igual.
- [ ] Cambiar las horas en Ajustes cambia el tiempo marcado como «ahora».
- [ ] Se lee bien en modo claro y oscuro.
