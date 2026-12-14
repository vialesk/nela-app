# Plan de la Fase 5: rediseño visual estilo iOS 27

Aprobado el 14/12/2026, con los ajustes ya incorporados. Rama: `fase-5-estilo-ios`.

Esta fase solo cambia la presentación. Se aproxima el estilo con CSS, sin recursos de Apple.

## Qué se toca y qué no

- **No se toca:** `js/logic/`, `js/estado.js`, `js/db.js`, `js/entreno-activo.js` (salvo clases y marcado de la barra de descanso), `data/plan.json`, el formato del respaldo ni los textos de la app.
- **Sí se toca:**
  - `css/app.css`, que se reescribe por capas: tokens, base, componentes y vidrio;
  - `index.html`, para la barra de pestañas y la barra superior;
  - `js/ui.js`, para el sheet, el encabezado y los íconos;
  - el marcado de `js/vistas/*`: clases, íconos en lugar de emoji y estructura de listas;
  - `js/app.js`, solo para la transición entre pantallas y el título compacto;
  - un archivo nuevo, `js/iconos.js`.
- **Garantía:** una prueba compara `git diff main` y falla si cambia algo fuera de esa lista.

## 1. Barra de pestañas flotante

- **Forma:** cápsula separada 8 px del borde inferior y de los lados, respetando `safe-area-inset-bottom`.
- **Vidrio:**
  - `backdrop-filter: blur(20px) saturate(180%)`, con prefijo `-webkit-`;
  - fondo translúcido;
  - borde de 0.5 px más oscuro;
  - brillo superior con un `inset box-shadow` de 1 px claro.
- **Contenido:** pasa por debajo. El relleno inferior de `main` deja ver el último elemento completo.
- **Pestaña activa:** una píldora de fondo detrás del ícono y el texto, en color de acento.

## 2. Título grande que se compacta

- Cada pantalla muestra su título grande (Large Title).
- Al desplazarse, aparece arriba una barra fija con el título compacto (Headline, centrado) sobre vidrio.
- **Scroll edge effect:** una máscara en degradado hace que el contenido se desvanezca bajo la barra.
- **Detección:** un `IntersectionObserver` sobre el título grande, sin escuchar `scroll`.
- «‹ Atrás» y el botón de Ajustes pasan a la barra superior.

## 3. Listas agrupadas (inset grouped)

- **Tarjetas:** esquinas de 12 a 16 px, sin sombra, fondo agrupado del sistema (gris claro de fondo y blanco en las celdas; en oscuro, negro y gris oscuro).
- **Separadores:** de 0.5 px con sangría a la izquierda (desde el texto, no desde el borde) y celdas de 44 pt mínimo.
- **Encabezado y pie:** encabezados de sección en Footnote mayúscula gris fuera de la tarjeta, y pie en Footnote.
- **Dónde se aplica:** Alacena, Compras, historial, Ajustes, Progreso (registros) y resumen semanal.

## 4. Colores del sistema

- **Tokens:** se usan los de iOS para claro y oscuro: azul, verde, rojo, naranja, amarillo y gris 1–6, con los fondos agrupados y los colores de etiqueta.
- **Contraste:** los valores estándar de iOS no siempre llegan a AA sobre blanco; el verde #34C759 da 2.2:1. Para texto, íconos de estado y botones con texto blanco se usan las variantes de **contraste aumentado** del propio iOS, por ejemplo verde #248A3D y rojo #D70015. Los estándar quedan para rellenos sin texto. La prueba decide.
- **Estados:** ✅ ⚠️ ❌ pasan a íconos SVG en verde, naranja y rojo de sistema, con su texto («Lista», «Falta 1», «Faltan varios»).

## 5. Tipografía

- **Fuente:** `-apple-system, system-ui`.
- **Escala de iOS** en `rem`, para que siga el tamaño de texto del sistema:

| Estilo | Tamaño / peso |
|---|---|
| Large Title | 34 / 700 |
| Title 2 | 22 / 700 |
| Headline | 17 / 600 |
| Body | 17 / 400 |
| Footnote | 13 / 400 |
| Caption | 12 / 400 |

## 6. Controles

- **Segmented control:** Inventario/Compras y 15/7 días, con la píldora seleccionada que se desliza.
- **Steppers:** unidades en casa y series. Botones − y + unidos en una cápsula gris.
- **Botones:** cápsula rellena para la acción principal, cápsula tintada para la secundaria y texto rojo para borrar.
- **Sheets:**
  - `confirmar` y `pedirTexto` pasan a hojas que suben desde abajo, con esquinas de 20 px, una manija y fondo de vidrio;
  - los botones van apilados a lo ancho;
  - siguen siendo `<dialog>`, así que el foco y Escape funcionan igual.
- **Interruptores:** hoy la app no tiene ningún ajuste de sí/no. Dejo el estilo listo para `input[role=switch]`, pero no agrego ajustes nuevos (ver decisión 3).
- **Casillas de compra:** círculo con check al estilo de Recordatorios.

## 7. Íconos

- **Origen:** íconos SVG propios en `js/iconos.js`, de 24×24 con trazo de 2 px redondeado (parecido a SF Symbols, sin copiarlos). Ver decisión 2.
- **Uso:** reemplazan los emoji de la interfaz (pestañas, notas, estados, resumen, gym) y los símbolos ✓ ✕ ↑ ↓ ‹.
- **Accesibilidad:** cada ícono es `aria-hidden` y conserva el texto o el `aria-label` que ya existe.

## 8. Vidrio solo donde va

- **Dónde:** barra de pestañas, barra superior compacta, sheets, aviso (toast) y barra de descanso.
- **Dónde no:** tarjetas y listas son sólidas.
- **Rendimiento:** 3 a 4 elementos con `backdrop-filter` como máximo a la vez.

## 9. Accesibilidad

- **`prefers-reduced-transparency`:** barras y sheets con fondo sólido, sin blur.
- **`prefers-contrast: more`:** bordes de 1 px marcados, sin translucidez, separadores más oscuros y variantes de contraste aumentado.
- **`prefers-reduced-motion`:** sin transiciones de pantalla ni resorte; los sheets aparecen sin moverse.
- **Prueba de contraste ampliada:** además de los pares actuales, calcula el texto de las barras y sheets sobre el vidrio en el **peor caso**. Eso es el color translúcido de la barra mezclado con cada color de contenido que puede pasar por debajo (fondo, tarjeta, texto, acento, rojo, estados). El blur no se cuenta, porque solo promedia esos colores. Falla si alguno baja de 4.5:1 (3:1 en íconos), en claro y oscuro. Con esto se fija la opacidad mínima del vidrio.
- **Se mantiene:** tamaño de texto del sistema hasta 200 % sin desbordes, 44 pt mínimos, nombres en botones y orden de foco. La prueba de Chrome de la Fase 4 se repite.

## 10. Animaciones

- **Entre pantallas:** se usa la View Transitions API (Safari 18+ y Chrome). Push al entrar a un detalle y pop al volver (deslizar 30 % con fundido, 250–300 ms). Entre pestañas, solo fundido.
- **Sheets:** suben con una curva de resorte en CSS (`linear()`), unos 350 ms.
- **Reduced motion:** todo desactivado.

## Pruebas

1. **`npm test`:** las 75 pruebas actuales, más el contraste sobre vidrio y la prueba de «solo presentación».
2. **Chrome a 390 px, claro y oscuro:**
   - capturas **antes** (de `main`, primer commit de la fase) y **después** de Hoy, Comidas, Alacena, Gym con entreno en curso y Progreso;
   - se guardan en `docs/capturas-fase-5/antes/` y `despues/`, 20 PNG del tamaño de la pantalla (~2–3 MB en total).
3. **Fluidez del scroll:** en Chrome con la CPU frenada ×4 (similar a un teléfono medio), desplazo Hoy y Alacena con el vidrio activo y mido los cuadros por `requestAnimationFrame`. La meta es que más del 95 % de los cuadros entre en 16.7 ms; si no, bajo el blur o la cantidad de capas.
4. **Regresión:** se repiten las pruebas de Chrome de las Fases 1 a 4. Dependen de textos y roles, que no cambian.
5. **Media queries:** se emulan reduced-transparency, contrast more y reduced-motion.

`VERSION` pasa a 2.0.0, porque cambia todo el aspecto. La lista del iPhone en el README suma un bloque corto de estilo.

## Decisiones tomadas

1. **Acento:** verde de sistema; en texto, la variante de contraste aumentado. El azul queda solo para enlaces de texto.
2. **Íconos:** propios.
3. **Interruptores:** no se agregan; solo queda el estilo listo.
4. **Pantallas:** se puede cambiar su marcado (clases, íconos, sheets y transiciones), sin cambiar textos, datos ni comportamiento.
5. **Capturas:** la primera pantalla de cada vista, más una con scroll en Hoy y en Alacena.

## Resultado

- **Capturas:** antes y después en `docs/capturas-fase-5/`, 7 vistas × claro y oscuro, a 390 px.
- **Fluidez:** Chrome sin GPU, desplazando 180 cuadros. A CPU normal, el 100 % de los cuadros llega a tiempo con vidrio. A CPU ×4, entre el 95 % y el 98 % de los cuadros llega a tiempo, con vidrio y sin vidrio por igual: el vidrio no empeora el scroll. La meta fija de 95 % bajo 16.7 ms resultó sensible al ruido de la medición, así que la prueba compara con y sin vidrio en la misma corrida.

## Condiciones

- **View Transitions** con detección de soporte. Sin ellas, la navegación funciona igual, sin animación.
- **Sheets:** conservan lo de la Fase 4.
  - el foco entra a la hoja;
  - Escape o deslizar hacia abajo la cierra;
  - el foco vuelve al botón que la abrió.
