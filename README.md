# Mi plan

App instalable en iPhone para ver qué comer en cada tiempo, saber si hay ingredientes en la alacena, armar la lista de compras, registrar los entrenos del gym y seguir el peso y las medidas. Funciona sin conexión y sin servidor: los datos de uso quedan solo en el teléfono.

**Estado:** las cinco fases están hechas; la Fase 5 es el rediseño visual al estilo iOS y la 5b, la paleta propia. Falta la prueba conjunta en iPhone (ver la lista al final). Los planes aprobados de cada fase, desde la 2, están en `docs/`.

## Instalar en el iPhone

1. En GitHub: **Settings → Pages → Deploy from a branch**, elija la rama y la carpeta `/ (root)`. Para probar antes del merge puede elegir la rama de la fase; después vuelva a `main`.
2. Abra <https://vialesk.github.io/nela-app/> en **Safari**.
3. Toque **Compartir → Agregar a pantalla de inicio** (en algunos iPhone, Compartir está dentro del menú ···).
4. Abra la app desde el ícono, con señal, y espere a que cargue. Desde ahí funciona en modo avión.

Instálela **antes** de anotar datos: lo guardado en Safari puede no pasar a la app instalada.

## Uso diario en 5 pasos

1. **Al despertar:** en Hoy, anote el peso en ayunas y toque **Guardar** (3 o 4 veces por semana alcanza).
2. **En cada comida:** en Hoy, toque **Comí esta** en el tiempo que corresponde. Si falta algo, abra «Ver las 3 opciones» o vaya a Comidas → «¿Qué puedo comer ahora?».
3. **En el gym:** en Gym, toque **Empezar**, anote kg y reps, marque ✓ en cada serie y use el descanso. Al final, **Terminar** y **Guardar entreno**.
4. **Antes de ir al súper:** en Alacena → **Compras**, elija 15 o 7 días, marque lo que compra y toque **Terminar compra**.
5. **Cada dos semanas:** cuando Hoy lo pida, anote cintura y cadera. Si no puede, toque **Más tarde** (vuelve a avisar en 3 días). En Hoy → **Ver progreso** están el gráfico del peso y el historial.

Al final de Hoy, «Esta semana» resume comidas registradas, entrenos, carne roja y el promedio de peso.

## Actualizar el plan

1. Edite solo `data/plan.json` y cambie el campo `version`.
2. Ejecute `npm test`: revisa que no haya ids rotos. Algunas pruebas usan opciones concretas del plan (por ejemplo, que sin huevo el desayuno pase al sándwich); si cambia esas opciones, ajuste la prueba.
3. Publique. La app toma el plan nuevo la próxima vez que se abra con señal y no borra la alacena ni el historial.

No cambie el `id` de un ingrediente u opción que ya existe: es lo que lo une con los datos guardados. Si el plan publicado está dañado, la app sigue con el último válido.

El gallo pinto lleva `receta` (porciones de arroz y frijoles por porción, aproximadas): la lista de compras y el consumo la usan. Si se quita, el gallo pinto vuelve a ser un recordatorio sin cantidad.

Los ejercicios no tienen `id`: su historial se une por el **nombre**. Si cambia el nombre de un ejercicio, empieza un historial nuevo. Las sesiones editadas en el teléfono no se reemplazan con las del plan; la app avisa si el plan cambió.

## Publicar

La app se publica con GitHub Pages desde `main`. Haga los cambios en una rama, revíselos con `npm test` y `npm run servir`, y después haga el merge a `main`: Pages publica solo en uno o dos minutos.

Si cambia cualquier archivo que no sea `data/plan.json`:

1. Suba `VERSION` en `sw.js`. Sin esto, los teléfonos siguen con los archivos anteriores.
2. Si agregó o quitó archivos, actualice la lista `ARCHIVOS` de `sw.js` (hay una prueba que lo verifica).
3. Al abrir la app aparece «Hay una versión nueva» con el botón **Actualizar**.

## Respaldo

- **Hacer:** Hoy → ⚙️ → **Exportar respaldo** → «Guardar en Archivos». La app lo recuerda si pasan más de 14 días.
- **Qué incluye:** alacena, comidas, ajustes, entrenos, rutinas editadas, peso y medidas.
- **Restaurar:** Hoy → ⚙️ → **Importar respaldo** y elija el archivo. Reemplaza los datos actuales. Los respaldos de versiones anteriores siguen sirviendo: lo que no traen (el gym en los de la Fase 1, el peso y las medidas en los de antes de la Fase 4) queda como está.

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
- `js/estado.js` y `js/db.js`: datos en memoria e IndexedDB (`alacena`, `comidas`, `entrenos`, `rutinas`, `pesos`, `medidas`, `meta`). Peso y medidas tienen un registro por fecha. La alacena guarda las unidades en casa como `porciones`; cada comida guarda en `descontado` lo que restó. Para cambiar los almacenes, agregue una migración al final de `MIGRACIONES`; no modifique las anteriores.
- `js/entreno-activo.js`: entreno en curso, descanso, sonido y pantalla encendida.
- `js/vistas/grafico.js`: gráfico de peso en SVG propio, sin librerías.
- `js/iconos.js`: íconos propios en SVG (24×24, trazo redondeado). No use SF Symbols ni recursos de Apple: su licencia no permite usarlos en la web.
- `css/app.css`: estilo iOS por capas (colores y tipos, base, componentes, superficies de color, vidrio, animación, preferencias de accesibilidad). El vidrio va solo en la barra superior, sheets y avisos; la barra de pestañas es sólida.
- Paleta: Lead #202022 (texto y acento), Cascading White #F6F6F6 (fondo), Chinese Silver #E0DBF3 y Crunch #F3BA60 (superficies destacadas, siempre con texto Lead), Dreamland #B6B1C0 (separadores y fondos inactivos) y Warm Haze #736A6A (texto secundario, solo sobre blanco o #F6F6F6). Verde y rojo quedan para los estados ✅ y ❌.
- `tests/contraste.test.js`: revisa que los colores de `css/app.css` cumplan contraste AA en modo claro y oscuro, también el texto sobre vidrio con el peor color que pueda pasar por debajo. Si cambia un color o la opacidad del vidrio (`--vidrio-alfa`), corra `npm test`.

## Prueba en el iPhone (unos 25 minutos)

Ninguna fase se ha probado todavía en un iPhone; probar en Android no cierra esta lista. Hágala de una vez, en este orden: cada paso deja listo el siguiente. Tenga a mano audífonos o el volumen alto y el interruptor de silencio apagado.

**1. Instalar (3 min)**

- [ ] En Safari, la tarjeta «Instale la app» aparece en Hoy.
- [ ] Compartir → «Agregar a pantalla de inicio»; la app abre desde el ícono a pantalla completa, sin tapar la hora ni la barra inferior, y ya no muestra la tarjeta.
- [ ] Se lee bien en modo claro y oscuro (cambie el modo en el Centro de control).
- [ ] Con Ajustes → Pantalla y brillo → Tamaño del texto más grande, la app crece y nada se corta. Vuelva al tamaño normal.

**1b. Estilo iOS (4 min)**

- [ ] La barra de pestañas flota como cápsula oscura; la pestaña activa es una cápsula blanca con su nombre, que se estira al cambiar de pestaña. El último elemento de cada pantalla se ve completo.
- [ ] Con texto más grande, si el nombre de la pestaña no cabe, se muestran solo los íconos. VoiceOver lee el nombre de cada pestaña.
- [ ] En Hoy, la comida de ahora (si falta registrarla) va en amarillo (Crunch); el entreno en curso y el aviso de medidas van en lila (Silver).
- [ ] Al bajar en Hoy o Alacena, el título grande pasa a la barra de arriba y el contenido se desvanece bajo ella.
- [ ] Entrar a un detalle se desliza desde la derecha y «‹ Atrás» vuelve deslizando; cambiar de pestaña solo funde.
- [ ] En Alacena, la píldora de Inventario/Compras y la de 15/7 días se deslizan.
- [ ] Borrar un registro de peso abre una hoja desde abajo: se cierra al deslizarla hacia abajo, y el foco (con VoiceOver) vuelve al botón.
- [ ] Ajustes del iPhone → Accesibilidad → Pantalla y tamaño de texto: con «Reducir transparencia» las barras son sólidas; con «Aumentar contraste» los bordes se marcan; con «Reducir movimiento» (en Movimiento) no hay deslizamientos.
- [ ] El scroll de Hoy y Alacena se siente fluido.

**2. Alacena y comidas (4 min)**

- [ ] «Revisar alacena» avanza sola al marcar cada ingrediente; marque todo «Hay».
- [ ] Marcar huevo «No hay» cambia el desayuno de hoy al sándwich de pavo. Vuelva a «Hay».
- [ ] En Inventario, «+» empieza a contar unidades de huevo y arroz; «No hay» las deja en 0 y «No contar» las quita. Deje 1 cartón de huevo y 1 bolsa de arroz.
- [ ] «Comí esta» en el desayuno resta huevo (también por las claras) y arroz y frijoles por el gallo pinto; «Deshacer» los devuelve exactos. Vuelva a registrarlo.
- [ ] Cambiar las horas en Ajustes cambia el tiempo marcado como «ahora».

**3. Entreno corto: descanso, sonido y pantalla (5 min)**

Use la sesión de hoy (o Lower A) y anote solo dos series del primer ejercicio.

- [ ] El teclado numérico deja escribir decimales y no tapa la serie que se está anotando; el RIR anterior se ve en gris.
- [ ] Marque ✓ en la serie 1: empieza el descanso. Mientras corre, la pantalla no se apaga sola.
- [ ] Bloquee el teléfono 60 s y vuelva: el tiempo es correcto. Deje terminar el descanso con la app abierta: suena el aviso y aparece «¡Descanso terminado!».
- [ ] Cierre la app por completo a mitad del entreno, ábrala y toque **Retomar**: todo sigue ahí.
- [ ] Reemplazar, reordenar, agregar y quitar series se hace con una mano; Descartar pide confirmación.
- [ ] Antes de empezar, la cena decía «si entrena hoy»; con el entreno de fuerza en curso, muestra el extra de arroz.
- [ ] **Terminar** muestra el resumen; guárdelo. Al abrir otra vez la sesión, «Anterior» aparece lleno.
- [ ] En el historial, «Corregir entreno» cambia un valor y «Anterior» cambia con él. Borrar pide confirmación en la hoja propia (toque Cancelar).
- [ ] Editar la sesión y restaurarla no borra el historial.

**4. Compras sin conexión (3 min)**

- [ ] Active el modo avión, cierre la app por completo y ábrala: funciona igual.
- [ ] En Alacena → Compras, la lista empieza en el siguiente tiempo de hoy sin registrar y cambia entre 15 y 7 días. Las casillas y los textos se leen bien.
- [ ] Marque dos casillas, cierre la app, vuelva: siguen marcadas. **Terminar compra** las pasa a Hay y suma unidades.
- [ ] Quite el modo avión.

**5. Peso, medidas y resumen (3 min)**

- [ ] En Hoy, anote el peso con coma decimal (por ejemplo, 68,4). Guardar otra vez en la misma fecha pide reemplazar.
- [ ] Anote dos pesos de días anteriores cambiando la fecha. En **Ver progreso**, el gráfico muestra los puntos, el promedio de la semana con «pocos datos» y la banda del ritmo esperado; «Ver datos por semana» abre la tabla.
- [ ] Corrija un registro y borre otro (pide confirmación).
- [ ] Anote cintura y cadera; con una segunda medida se ve el cambio contra la anterior.
- [ ] «Esta semana», al final de Hoy, cuenta la comida y el entreno que registró.
- [ ] Con VoiceOver (opcional), los botones y el gráfico dicen qué son.

**6. Respaldo (2 min)**

- [ ] Hoy → ⚙️ → **Exportar respaldo** → «Guardar en Archivos».
- [ ] **Borrar todos los datos**, luego **Importar respaldo** con ese archivo: vuelven la alacena, las comidas, el entreno, el peso y las medidas.
- [ ] Cierre y abra la app: todo sigue igual.

Con la pantalla bloqueada o la app en segundo plano, el aviso del descanso puede no sonar: es un límite del teléfono. El tiempo sí queda correcto.
