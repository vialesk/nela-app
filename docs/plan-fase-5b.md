# Plan de la Fase 5b: paleta nueva

Aprobado el 14/12/2026, con los ajustes ya incorporados. Rama: `fase-5b-paleta`, creada desde `fase-5-estilo-ios` porque la Fase 5 todavía no está en `main`.

Solo cambia la presentación, igual que en la Fase 5. No se tocan la lógica, los datos ni `data/plan.json`, y la prueba «solo presentación» se extiende a esta rama.

## Contraste calculado antes de planear

| Par | Contraste | Uso |
|---|---|---|
| Lead #202022 sobre #F6F6F6 / blanco | 15.1 / 16.3 | texto principal |
| Lead sobre Silver / Crunch / Dreamland | 12.1 / 9.3 / 7.8 | texto sobre acentos |
| Warm Haze #736A6A sobre blanco / #F6F6F6 | 5.3 / 4.9 | texto secundario |
| Warm Haze sobre Silver | **3.9** | no se usa, como pide |
| Dreamland #B6B1C0 sobre blanco / #F6F6F6 | **2.1 / 1.9** | no alcanza 3:1 para el borde de un control (ver decisión 1) |
| Dreamland sobre Lead | 7.8 | íconos de pestañas |
| Verde #1F7A34 / rojo #D70015 sobre blanco | 5.4 / 5.4 | estados ✅ ❌, sin cambio |
| Oscuro: #F6F6F6 / #B6B1C0 sobre #2C2C30 | 12.9 / 6.7 | texto y texto secundario |
| Oscuro: #2C2C30 sobre Lead #202022 | **1.2** | la tarjeta casi no se distingue del fondo (ver decisión 2) |

## Cambios

1. **Tokens** en `css/app.css`, claro y oscuro: `--silver`, `--crunch`, `--dreamland`, `--sobre-color` (Lead en los dos modos, para texto sobre Silver y Crunch). Se reasignan los actuales:
   - `--acento`: Lead (claro) o #F6F6F6 (oscuro);
   - `--suave`: Warm Haze (claro) o Dreamland (oscuro);
   - `--borde`: Dreamland.
2. **Botones:** el principal en Crunch con texto Lead y el secundario en Silver con texto Lead. Borrar sigue en rojo.
3. **Enlaces y foco:** los enlaces de texto pasan a Lead subrayado en lugar de azul. El anillo de foco es Lead en claro y Crunch en oscuro.
4. **Segmented control y chips:** la píldora activa va en Silver con texto Lead, igual que el chip del día actual en Comidas.
5. **Estados:**
   - ✅ sigue verde y ❌ sigue rojo, con los colores AA de la Fase 5;
   - ⚠️ y «Poco» pasan a fondo Crunch con ícono y texto en Lead;
   - «Sin revisar» va en fondo Dreamland con texto Lead.
6. **Tarjetas de Hoy** con color y esquinas de 28 px:
   - **Crunch:** la del tiempo de comida actual (el que marca «ahora»), si todavía no está registrado;
   - **Silver:** las destacadas, como el entreno en curso, el aviso de medidas y «Revise su alacena»;
   - las comidas ya registradas quedan en blanco, con su ✅ verde.
7. **Barra de pestañas:**
   - cápsula **sólida** en Lead, sin vidrio;
   - íconos en Dreamland;
   - la pestaña activa es un círculo blanco con el ícono en Lead;
   - las demás superficies flotantes conservan el vidrio: barra superior, sheets, avisos y descanso.
8. **Entreno:**
   - la serie hecha va con fila en Silver;
   - el ✓ marcado, en Lead con check blanco (en oscuro, #F6F6F6 con check Lead);
   - el descanso terminado, en Crunch con texto Lead.
9. **Gráfico de peso:** el promedio en Lead (#F6F6F6 en oscuro), la banda del ritmo en Silver y los puntos diarios en Dreamland.
10. **Casillas de compra:** borde en Warm Haze, porque Dreamland no llega a 3:1 en un control, y marcadas en Lead con check blanco.
11. **Otros:** `theme-color` pasa a #F6F6F6 y #202022, y `VERSION` a 2.1.0.

## Pruebas

- **Contraste:** `tests/contraste.test.js` con los pares nuevos, entre ellos:
  - Lead sobre Silver, Crunch y Dreamland;
  - Warm Haze solo sobre blanco y #F6F6F6;
  - Dreamland sobre Lead (íconos);
  - Lead sobre el círculo blanco activo;
  - el vidrio en el peor caso.
  La prueba también falla si algún par prohibido aparece en el CSS: texto blanco sobre Silver, Crunch o Dreamland, y Warm Haze sobre Silver.
- **Chrome:** las pruebas de las Fases 1 a 5, que incluyen 44 px, texto al 200 %, sheets, transiciones y preferencias de accesibilidad.
- **Capturas** en `docs/capturas-fase-5b/`, con las mismas 7 vistas en claro y oscuro a 390 px.

## Decisiones tomadas

1. **Dreamland:** solo en separadores, bordes decorativos y fondos de controles inactivos. El contorno de casillas y campos va en Warm Haze.
2. **Modo oscuro:** las tarjetas llevan un borde Dreamland al 25 %; la cápsula de pestañas va en #2C2C30 con el mismo borde.
3. **Pestañas:**
   - la activa se expande a una cápsula blanca con ícono y nombre en Lead; las inactivas muestran solo el ícono en Dreamland;
   - todas tienen nombre para lectores de pantalla;
   - el cambio anima el ancho de la cápsula, salvo con movimiento reducido;
   - con texto grande, si el nombre no cabe, se muestra solo el ícono.
4. **Tarjeta en Crunch:** la del tiempo de comida actual, si no está registrado.

## Resultado

- **Capturas:** en `docs/capturas-fase-5b/` están las mismas 7 vistas de la Fase 5 en claro y oscuro a 390 px, más `hoy-ahora`: Hoy a las 10:15, con la tarjeta de la merienda en Crunch.
- **Contraste:**
  - `tests/contraste.test.js` revisa los pares de la paleta, el vidrio en el peor caso y que no haya texto blanco sobre Silver, Crunch o Dreamland ni Warm Haze sobre Silver.
  - Además, en Chrome se midió el contraste real de cada texto visible en 11 pantallas, en claro y oscuro: todo pasa AA.
- **Pestañas:**
  - los íconos tienen tamaño fijo, 24 px, como en iOS;
  - con texto al 100 % el nombre de la pestaña activa cabe; desde el 150 % «Comidas» y «Alacena» ya no caben, así que se muestran solo íconos, sin cortes;
  - la cápsula anima su ancho, salvo con movimiento reducido.
- **Texto secundario en superficies de color:** sobre Silver y Crunch se usa #4A4450 (7.0:1 y 5.4:1), nunca Warm Haze.
- `VERSION` 2.1.0.
