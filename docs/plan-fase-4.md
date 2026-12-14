# Plan de la Fase 4: progreso y pulido

Aprobado el 14/12/2026, con los ajustes ya incorporados. Rama: `fase-4-progreso`.

## 1. Peso en ayunas

- **Registro rápido en Hoy:** campo de kg (acepta coma o punto, de 20 a 300 kg) con la fecha de hoy, editable, y botón Guardar.
- **Un registro por fecha:** guardar otro en la misma fecha pide confirmación y lo reemplaza. No se aceptan fechas futuras.
- **Pantalla Progreso** (`#/progreso`), que se abre desde Hoy. Las pestañas siguen siendo cuatro.
- **Gráfico SVG propio** de las últimas 8 semanas:
  - puntos diarios tenues;
  - promedio semanal de lunes a domingo destacado con línea y marcas;
  - una semana con menos de 3 registros se marca con un círculo hueco y el texto «pocos datos».
- **Ritmo esperado:** se lee de `seguimiento.ritmo_esperado` («−0.2 a −0.4 kg por semana») y se dibuja como una banda tenue. Parte del primer promedio con datos suficientes. Si el texto no se puede leer, solo se muestra el texto.
- **Cambio contra la semana anterior,** en tono neutro: «−0.3 kg respecto a la semana anterior». Sin juicios ni colores de bien o mal.
- **Accesible:** el gráfico tiene una descripción, y «Ver datos» muestra una tabla con los promedios semanales.
- **Historial** de registros con corregir y borrar (modal propio).

## 2. Medidas

- **Cintura y cadera** en cm (de 30 a 250), con fecha. Un registro por fecha, como el peso.
- **Historial** con el cambio contra la medición anterior. Se pueden corregir y borrar.
- **Aviso en Hoy** cuando pasan 14 días desde la última medición: «Ya puede anotar cintura y cadera». Sin mediciones, cuenta desde el primer uso.
- **«Más tarde»** lo pospone 3 días.

## 3. Resumen semanal en Hoy (lunes a domingo)

- **Comidas registradas:** de 35, que son 5 tiempos × 7 días según el plan.
- **Entrenos:** de fuerza, de 4, y de cardio, de 1. Los totales salen del plan: los días de `dia_fuerza` y los demás días con sesión.
- **Carne roja:** de 2 (`max_semana`).
- **Promedio de peso** de la semana, si hay datos, con «pocos datos» cuando corresponde.

Son conteos, sin lenguaje de culpa.

## 4. Pulido

- **Contraste AA:** una prueba automática calcula el contraste de los pares de colores de texto en modo claro y oscuro, y falla si alguno baja de 4.5:1 (3:1 en texto grande e íconos). Se ajustan los colores que no pasen.
- **Tamaño de texto del sistema:** en iPhone, la base usa `font: -apple-system-body` dentro de `@supports`, y el resto ya está en `rem`. Se revisan las pantallas al 200 % para que nada se corte ni se salga.
- **Etiquetas y foco:** revisar `aria-label` en todos los botones con ícono, orden de foco lógico, foco visible y foco al abrir y cerrar modales.
- **Estados vacíos** en todas las pantallas, diciendo qué hacer primero: Hoy, Comidas, Alacena, Compras, Gym, Historial, Progreso y Medidas.
- **Respaldo:** pasa al formato 3 e incluye peso y medidas. Los formatos 1 y 2 siguen sirviendo y no borran el peso ni las medidas.
- **IndexedDB v3:** almacenes `pesos` y `medidas`, con clave `fecha`.
- **`VERSION`** del service worker: 1.3.0.

## 5. Cierre

- **README final:** instalación, uso diario en 5 pasos, respaldo, cómo actualizar `plan.json` y cómo publicar.
- **Una sola lista de verificación para el iPhone** que junte los pendientes de las Fases 1 a 4, ordenada para hacerla de una vez en unos 20 minutos.
  - Va en el README como sección propia, con casillas.
  - Empieza por la instalación desde Safari y termina con el respaldo.
  - Agrupa lo que se puede probar junto; por ejemplo, un entreno corto cubre el descanso con la pantalla bloqueada, el sonido y la pantalla encendida.

## Archivos

- **Nuevos:**
  - `js/logic/progreso.js`: semanas, promedios, pocos datos, cambio, ritmo, geometría del gráfico, resumen semanal y aviso de medidas;
  - `js/vistas/progreso.js` y `js/vistas/grafico.js`.
- **Cambian:**
  - `db.js`, `estado.js` y `logic/respaldo.js`;
  - `vistas/hoy.js`, `vistas/ajustes.js` y las vistas con estados vacíos;
  - `css/app.css`, `sw.js` y el README.

## Pruebas

1. **`node --test`:**
   - promedios por semana con cruce de año;
   - «pocos datos» con 0, 2 y 3 registros;
   - cambio contra la semana anterior y semanas sin datos;
   - lectura del ritmo esperado;
   - geometría del gráfico con valores extremos;
   - resumen semanal contra un caso armado a mano;
   - aviso y posposición de medidas;
   - respaldo de formatos 1, 2 y 3;
   - contraste AA de los colores.
2. **Chrome a 320, 375 y 430 px,** claro y oscuro y con texto al 200 %:
   - registrar, corregir y borrar peso y medidas;
   - ver el gráfico con 0, 1 y 8 semanas;
   - actualizar desde `main` con datos de la Fase 3;
   - recorrer todas las pantallas con el teclado.
3. **Android y la prueba conjunta en iPhone,** con la lista única.

## Decisiones tomadas

1. **Punto 5:** lista única de unos 20 minutos, de la instalación al respaldo, con pruebas agrupadas.
2. **Progreso:** pantalla que se abre desde Hoy, sin quinta pestaña.
3. **Peso y medidas:** un registro por fecha; repetir la fecha lo reemplaza con confirmación.
4. **Aviso de medidas:** «Más tarde» lo pospone 3 días.
5. **Gráfico:** 8 semanas; la banda del ritmo parte del primer promedio con datos suficientes.
