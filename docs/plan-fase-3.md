# Plan de la Fase 3: corregir entrenos, lista de compras y consumo

**Estado: pendiente de aprobación.** Rama: `fase-3-compras`.

## 1. Corregir y borrar un entreno guardado (primer punto)

En el detalle de un entreno del historial:

- **Editar:** cambia kg, reps, RIR, segundos, minutos, distancia y notas, y quita series o ejercicios. Se trabaja sobre un borrador con Guardar y Cancelar, con las mismas validaciones del entreno en curso.
- **No se edita:** fecha, duración ni agregar ejercicios.
- Si se quitan todas las series, la app ofrece borrar el entreno.
- **Borrar:** confirmación en un modal propio y vuelta al historial.
- «Anterior», la progresión, los récords, la siguiente sesión y el extra de arroz se recalculan solos, porque salen del historial.

## 2. Unidades en casa (opcional)

- En la Alacena, cada ingrediente con `porciones_por_unidad` tiene «Anotar unidades» con un stepper de −1 / +1 en su `unidad_compra`. Se puede dejar de contar en cualquier momento.
- **Se guardan como porciones,** para que el consumo sea exacto. Se muestran como unidades aproximadas, por ejemplo «≈ 0.5 Cartón de 30».
- **Si cambian las unidades** (stepper, compra o consumo), el estado se ajusta solo:
  - 0 → No hay;
  - menos de 25 % de una unidad → Poco;
  - lo demás → Hay.
- **Si se marca el estado a mano:** «No hay» pone las unidades en 0; Hay y Poco no las cambian.

## 3. Lista de compras

- Segmento **Inventario · Compras** en la Alacena, con horizonte de **15 días** (por defecto) o 7 días, que se recuerda.
- **Porciones necesarias:** los ingredientes de la **opción 1** de cada día del horizonte, desde hoy, más el extra de `dia_fuerza` en los días de fuerza del calendario. La clara se suma al huevo 1:1, según su nota.
- **Unidades a comprar:** `ceil(max(0, necesarias − en casa) / porciones_por_unidad)`. Da lo mismo que `ceil(necesarias / ppu) − en casa` cuando las unidades son enteras, y no compra de más cuando quedan fracciones.
- **Sin unidades anotadas:**
  - No hay, Poco o Sin revisar → comprar lo necesario (Sin revisar con su etiqueta);
  - Hay → no comprar, pero mostrarlo como «Revisar».
- **Sin `porciones_por_unidad`:** recordatorio sin cantidad.
- Lista agrupada por `seccion`, con casillas. Las casillas se guardan para no perderlas si se cierra la app a media compra.
- **«Terminar compra»** aplica lo marcado: cada ingrediente pasa a Hay y suma sus unidades si las cuenta. Hasta entonces se puede desmarcar.
- Todos los números llevan «≈».

## 4. Consumo

- «Comí esta» resta las porciones de la opción a los ingredientes que llevan unidades. La clara resta del huevo.
- **Cada comida guarda lo que restó,** para que «Deshacer» o cambiar de opción lo devuelvan exacto.
- Siempre se puede corregir a mano con el stepper o los botones de estado.

## Archivos

- **Nuevos:** `js/logic/compras.js` (necesidades, lista y unidades), `js/logic/consumo.js` (restar y devolver) y `js/vistas/compras.js`.
- **Cambian:**
  - `js/logic/entreno.js` (validar ediciones);
  - `js/estado.js`, `js/vistas/alacena.js`, `js/vistas/comun.js` y `js/vistas/historial.js`;
  - `js/logic/respaldo.js` (campos opcionales nuevos);
  - `sw.js` (`VERSION` 1.2.0) y el README.

## Datos

- **No hay migración de IndexedDB.** Se agregan campos opcionales:
  - `alacena.porciones` (en casa);
  - `comidas.descontado`;
  - `meta.compra` (casillas y horizonte, que no van en el respaldo).
- El formato del respaldo sigue siendo 2. Los campos nuevos se validan si están. Los respaldos anteriores siguen sirviendo.

## Pruebas

1. **`node --test`:**
   - lista de 7 y 15 días contra cálculos a mano con `plan.json`;
   - huevo con claras, extra de fuerza, unidades fraccionadas, cada estado sin unidades y recordatorios;
   - consumo con deshacer y cambio de opción, y umbral del 25 %;
   - validación y borrado de entrenos;
   - respaldo con campos nuevos y viejos.
2. **Chrome a 360, 375 y 430 px:**
   - corregir y borrar un entreno, y ver que «Anterior» cambia;
   - hacer una compra completa cerrando la app a la mitad;
   - consumir hasta Poco y No hay, y deshacer;
   - actualizar desde `main` con datos de la Fase 2.
3. **Android y luego iPhone,** con la lista del README ampliada.

## Decisiones pendientes

1. **Fruta.** El prompt la pone entre los ingredientes sin `porciones_por_unidad`, pero `plan.json` le da 1. Recomendación: seguir `plan.json`, que dice comprar ≈ 15 frutas para 15 días.
2. **Gallo pinto.** El prompt dice que se convierte en arroz y frijoles, pero `plan.json` no dice cuánto de cada uno. Recomendación: no inventar cantidades. Mostrarlo como recordatorio («Prepárelo con arroz y frijoles: ≈ N porciones de ¼ tz») y asegurar que arroz y frijoles aparezcan en la lista, al menos como «Revisar».
3. **Qué no resta el consumo.** Recomendación: el gallo pinto no resta arroz ni frijoles, porque se cocina aparte y no hay proporción; el extra de arroz de los días de fuerza tampoco, porque no se registra si se comió. Ambos se corrigen a mano.
