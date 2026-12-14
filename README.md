# Mi plan

App instalable en iPhone para ver qué comer en cada tiempo, saber si hay ingredientes en la alacena, armar la lista de compras y registrar los entrenos del gym. Funciona sin conexión y sin servidor: los datos de uso quedan solo en el teléfono.

**Estado:** Fase 3 (comidas, alacena, compras y gym). Los planes aprobados de cada fase, desde la 2, están en `docs/`.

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

El gallo pinto lleva `receta` (porciones de arroz y frijoles por porción, aproximadas): la lista de compras y el consumo la usan. Si se quita, el gallo pinto vuelve a ser un recordatorio sin cantidad.

Los ejercicios no tienen `id`: su historial se une por el **nombre**. Si cambia el nombre de un ejercicio, empieza un historial nuevo. Las sesiones editadas en el teléfono no se reemplazan con las del plan; la app avisa si el plan cambió.

## Publicar una versión de la app

Si cambia cualquier archivo que no sea `data/plan.json`:

1. Suba `VERSION` en `sw.js`. Sin esto, los teléfonos siguen con los archivos anteriores.
2. Si agregó o quitó archivos, actualice la lista `ARCHIVOS` de `sw.js` (hay una prueba que lo verifica).
3. Al abrir la app aparece «Hay una versión nueva» con el botón **Actualizar**.

## Respaldo

- **Hacer:** Hoy → ⚙️ → **Exportar respaldo** → «Guardar en Archivos». La app lo recuerda si pasan más de 14 días.
- **Restaurar:** Hoy → ⚙️ → **Importar respaldo** y elija el archivo. Reemplaza todos los datos actuales. Un respaldo hecho con la Fase 1 no trae gym, así que deja los entrenos como están.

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
- `js/estado.js` y `js/db.js`: datos en memoria e IndexedDB (`alacena`, `comidas`, `entrenos`, `rutinas`, `meta`). La alacena guarda las unidades en casa como `porciones`; cada comida guarda en `descontado` lo que restó. Para cambiar los almacenes, agregue una migración al final de `MIGRACIONES`; no modifique las anteriores.
- `js/entreno-activo.js`: entreno en curso, descanso, sonido y pantalla encendida.

## Pendientes de probar en iPhone

Las Fases 1 y 2 no se han probado en un iPhone. Estos criterios siguen **abiertos** hasta la prueba conjunta. Probar en Android no los cierra.

**Fase 1**

- [ ] Se instala desde Safari y abre a pantalla completa.
- [ ] Funciona en modo avión con la app instalada.
- [ ] Cerrar y volver a abrir la app conserva todo.
- [ ] Exportar → borrar datos → importar devuelve el mismo estado, guardando el archivo en Archivos.

**Fase 2**

- [ ] Registrar Lower A completo.
- [ ] Bloquear la pantalla 60 s durante un descanso y al volver ver el tiempo correcto.
- [ ] La próxima vez, «Anterior» aparece lleno.
- [ ] Cerrar la app a mitad de entreno y retomarlo.

**Fase 3**

- [ ] Corregir un entreno guardado y borrar otro con el modal propio.
- [ ] Anotar unidades con + / −, registrar comidas y ver que bajan; Deshacer las devuelve.
- [ ] Armar la lista de 15 días, marcar casillas, cerrar la app, volver y terminar la compra.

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

Gym:

- [ ] El teclado numérico deja escribir decimales y no tapa la serie que se está anotando.
- [ ] Al terminar el descanso con la app abierta suena un aviso (con el interruptor de silencio apagado) y aparece «¡Descanso terminado!».
- [ ] La pantalla no se apaga sola mientras se ve el entreno.
- [ ] El RIR anterior se ve en gris y no cuenta como anotado.
- [ ] Reemplazar, reordenar, agregar y quitar series funciona con una mano.
- [ ] Descartar pide confirmación; Terminar muestra el resumen antes de guardar.
- [ ] Editar una sesión y restaurarla no borra el historial.
- [ ] La cena muestra el extra de arroz al empezar un entreno de fuerza, y «si entrena hoy» antes de empezarlo.

- [ ] Corregir un entreno cambia «Anterior»; borrarlo pide confirmación y lo quita del historial.

Compras y consumo:

- [ ] En Alacena → Inventario, «+» empieza a contar unidades; «No hay» las deja en 0; «No contar» las quita.
- [ ] «Comí esta» resta lo que cuenta unidades (la clara resta huevo; el gallo pinto, arroz y frijoles); al bajar de ¼ de unidad pasa a Poco y en 0 a No hay.
- [ ] Cambiar de opción o «Deshacer» devuelve exactamente lo descontado.
- [ ] La lista empieza en el siguiente tiempo de hoy sin registrar y cambia entre 15 y 7 días.
- [ ] Las casillas siguen marcadas después de cerrar la app; «Terminar compra» pasa lo marcado a Hay y suma unidades.
- [ ] Las casillas y los textos se leen bien a 320 px.

Con la pantalla bloqueada o la app en segundo plano el aviso puede no sonar: es un límite del teléfono. El tiempo sí queda correcto.
