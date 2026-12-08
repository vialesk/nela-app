# Plan de la Fase 2: Gym

Aprobado el 07/12/2026, con los ajustes ya incorporados. Rama: `fase-2-gym`.

## Archivos

```
js/logic/
  objetivo.js        interpreta "8–10", "10 por pierna", "30–45 s", "35–45 min", "máx. con RIR 2"
  progresion.js      subir peso o repetir
  temporizador.js    descanso y duración, por timestamps
  entreno.js         crear, prellenar, resumen, volumen, récords, 1RM
  rutina.js          rutina vigente, siguiente sesión, día de fuerza
js/entreno-activo.js guardado continuo, sonido y pantalla encendida
js/vistas/           gym, entreno, historial, editar-rutina
```

También cambian `db.js`, `estado.js`, el respaldo, los estilos y `sw.js` (`VERSION` 1.1.0).

## Datos (IndexedDB v2)

| Almacén | Contenido |
|---|---|
| `entrenos` (nuevo) | sesión, inicio, fin, y ejercicios con sus series y notas |
| `rutinas` (nuevo) | solo las sesiones editadas; las demás siguen a `plan.json` |
| `meta` → `entrenoActivo` | entreno en curso y fin del descanso; se guarda con cada cambio |

- **Migración:** agrega almacenes sin tocar la alacena ni las comidas.
- **Respaldo:** pasa al formato 2 e incluye el gym. Los de la Fase 1 se pueden importar y no borran los entrenos.
- **Plan nuevo:** si cambia una sesión que fue editada, se conserva la versión editada y se avisa.

## Pantallas

- **Inicio:** tarjeta con Empezar o Retomar, las 5 sesiones, `nota_orden` e historial.
- **Entreno:** cronómetro, tabla Serie · Anterior · kg · Reps · RIR · ✓ y barra de descanso con −15 / +15 / Saltar. Permite agregar o quitar series, anotar, reemplazar y reordenar con ↑ ↓.
- **Terminar:** resumen y guardar. Descartar pide confirmación con modal propio.
- **Historial:** por fecha y por ejercicio, con mejor serie y 1RM estimado.
- **Editar rutina:** por sesión, con «Restaurar rutina original».

## Reglas

- **Identidad del ejercicio:** el plan no trae ids; el historial se une por nombre.
- **Prellenado:** kg y reps se copian de la vez anterior. El RIR no: el anterior se ve en gris como referencia.
- **Progresión,** con todas las series previstas en el tope del rango:
  - todos los RIR ≥ 1 → «Suba peso: +2.5 kg»;
  - algún RIR vacío y ninguno en 0 → «Si le sobraron 1–2 reps, suba +2.5 kg»;
  - algún RIR en 0 → «Repita el peso».
  - Si no llegó al tope → «Repita el peso y busque más reps».
- **Cuánto subir:** +2.5 kg en barra, +1–2 kg en mancuernas. Si el nombre admite varios equipos o no lo dice, el mínimo disponible.
- **Sin sugerencia de peso:** ejercicios por tiempo, «máx. con RIR 2», series sin kg y asistidas.
- **Asistidas:** «Jalón al pecho o dominadas asistidas» registra los kg del jalón. Para las asistidas se usa Reemplazar con un nombre que incluya «asistida»; no tienen récord, volumen ni sugerencia.
- **Volumen:** kg anotados × reps, sin duplicar por mancuerna, pierna o lado.
- **Récords:** desde la segunda vez que se hace el ejercicio.
- **Series sin ✓:** no se guardan; se avisa antes de terminar.
- **Olvidó terminar:** si pasaron más de 30 minutos desde el último ✓, la duración llega hasta ese ✓.
- **Tarjeta principal:** la siguiente sesión según la última hecha. Sin historial, la del día o la próxima del calendario.
- **Extra de arroz en la cena:** se muestra si hoy hay un entreno de fuerza terminado o en curso. Si no lo hay y el calendario marca fuerza, se muestra como «si entrena hoy». El cardio no cuenta.

## Pruebas

1. `node --test`: formatos de `reps`, progresión, temporizador, siguiente sesión, récords y respaldos de ambos formatos.
2. Chrome a 360, 375 y 430 px: Lower A completo, cerrar y retomar, 60 s de descanso fuera de la app, «Anterior» lleno, uso sin conexión y migración con datos de la Fase 1.
3. Android: flujo real, incluido bloquear la pantalla.
4. iPhone: prueba conjunta de las Fases 1 y 2, con la lista del README.
