// Íconos propios: 24×24, trazo de 2 px redondeado. Dibujados para esta app; no copian SF Symbols.
// Siempre van con aria-hidden: el texto o el aria-label del control es lo que se lee.

const SVG = 'http://www.w3.org/2000/svg';

/** Engranaje de 8 dientes, calculado para que quede simétrico. */
function engranaje() {
  const puntos = [];
  for (let i = 0; i < 16; i++) {
    const centro = (i * Math.PI) / 8;
    const r = i % 2 ? 7.2 : 9.6;
    for (const d of [-0.17, 0.17]) puntos.push([12 + r * Math.cos(centro + d), 12 + r * Math.sin(centro + d)]);
  }
  return `M${puntos.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
}

/** Cada ícono: lista de [etiqueta, atributos]. `relleno` pinta con el color del texto. */
export const ICONOS = {
  hoy: [['circle', { cx: 12, cy: 12, r: 4 }], ['path', { d: 'M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4' }]],
  comidas: [['path', { d: 'M7 3v5.5a2 2 0 0 0 4 0V3M9 3v18M17 21V3c-2.2 1.4-3.3 4-3.3 7.5V13H17' }]],
  alacena: [['path', { d: 'M3.5 9.5h17l-1.6 9.1a2 2 0 0 1-2 1.7H7.1a2 2 0 0 1-2-1.7L3.5 9.5zM8 9.5l3-5.5M16 9.5l-3-5.5M9 13.5v3.5M12 13.5v3.5M15 13.5v3.5' }]],
  gym: [['path', { d: 'M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11' }]],
  ajustes: [['path', { d: engranaje() }], ['circle', { cx: 12, cy: 12, r: 3 }]],
  atras: [['path', { d: 'M15 4.5L7.5 12l7.5 7.5' }]],
  adelante: [['path', { d: 'M9 4.5l7.5 7.5L9 19.5' }]],
  check: [['path', { d: 'M5 12.5l4.5 4.5L19 7' }]],
  cerrar: [['path', { d: 'M6.5 6.5l11 11M17.5 6.5l-11 11' }]],
  mas: [['path', { d: 'M12 5v14M5 12h14' }]],
  menos: [['path', { d: 'M5 12h14' }]],
  subir: [['path', { d: 'M12 19V5M6 11l6-6 6 6' }]],
  bajar: [['path', { d: 'M12 5v14M6 13l6 6 6-6' }]],
  ok: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M8 12.3l2.8 2.8L16.2 9.5' }]],
  poco: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 3a9 9 0 0 1 0 18z', relleno: true }]],
  alerta: [['path', { d: 'M12 3.5L2.8 19.5h18.4L12 3.5zM12 10v4.2M12 16.9v.1' }]],
  no: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M9 9l6 6M15 9l-6 6' }]],
  duda: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.4M12 16.6v.1' }]],
  respaldo: [['path', { d: 'M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5M4.5 19.5h15' }]],
  carne: [['path', { d: 'M14.5 4c3.2 0 5.5 2.6 5.5 5.7 0 4.3-4.2 8.6-9.3 10.3-3.1 1-5.7-.8-5.7-3.5 0-2.3 1.8-3.4 2.8-5.3C9.4 7.7 11.3 4 14.5 4z' }], ['circle', { cx: 14, cy: 9.5, r: 1.7 }]],
  rotar: [['path', { d: 'M19.5 12a7.5 7.5 0 0 1-13.4 4.6M4.5 12a7.5 7.5 0 0 1 13.4-4.6M18.5 3.5v4.3h-4.3M5.5 20.5v-4.3h4.3' }]],
  tendencia: [['path', { d: 'M3.5 17l5.5-5.5 4 4 7.5-7.5M15 8h5.5v5.5' }]],
  nota: [['path', { d: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4' }]],
  idea: [['path', { d: 'M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.1v.1h5v-.1c0-.8.4-1.6 1.1-2.1A6 6 0 0 0 12 3z' }]],
  trofeo: [['path', { d: 'M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5.5A2.5 2.5 0 0 0 8 10M16 6h2.5A2.5 2.5 0 0 1 16 10M12 13v4M8.5 20.5h7M10 17h4' }]],
  llama: [['path', { d: 'M12 3c1 3.4 5 5.4 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2-4.5.3 1.8 1.3 2.8 2.5 3C11 9 11.5 6 12 3z' }]],
  reloj: [['circle', { cx: 12, cy: 13.5, r: 7.5 }], ['path', { d: 'M12 10v3.5l2.3 2.3M10 2.5h4M12 2.5V6' }]],
  hoja: [['path', { d: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l8.5-8.5' }]],
  cardio: [['path', { d: 'M3 12h4l2.2-5.5 4.3 11 2.3-5.5H21' }]],
  balanza: [['rect', { x: 4, y: 4, width: 16, height: 16, rx: 4.5 }], ['path', { d: 'M8.8 10.2a3.4 3.4 0 0 1 6.4 0M12 10.2l1.4-1.6' }]],
  aprox: [['path', { d: 'M5 9.5c2.2-2.2 4.4 2.2 7 0s4.8-2.2 7 0M5 15c2.2-2.2 4.4 2.2 7 0s4.8-2.2 7 0' }]],
  progreso: [['path', { d: 'M4 20V10M10 20V4M16 20v-7M21 20H3' }]],
};

/** Emoji que usaba la interfaz, para cambiarlos sin tocar los textos. */
export const DE_EMOJI = {
  '☀️': 'hoy', '🍽️': 'comidas', '🧺': 'alacena', '🏋️': 'gym', '⚙️': 'ajustes', '✔️': 'ok', '✅': 'ok', '⚠️': 'alerta',
  '❌': 'no', '🟡': 'poco', '❔': 'duda', '💾': 'respaldo', '🥩': 'carne', '🔄': 'rotar', '📈': 'tendencia', '📝': 'nota',
  '💡': 'idea', '🏆': 'trofeo', '🔥': 'llama', '⏱️': 'reloj', '🌿': 'hoja', '🚶': 'cardio', '⚖️': 'balanza', '≈': 'aprox',
};

/** <svg> listo para insertar. Acepta el nombre o el emoji anterior. */
export function icono(nombre, clase = '') {
  const datos = ICONOS[nombre] ?? ICONOS[DE_EMOJI[nombre]];
  if (!datos) throw new Error(`Ícono desconocido: ${nombre}`);
  const svg = document.createElementNS(SVG, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', class: `ico ${clase}`.trim(), 'aria-hidden': 'true', focusable: 'false' })) svg.setAttribute(k, v);
  for (const [etiqueta, { relleno, ...atributos }] of datos) {
    const el = document.createElementNS(SVG, etiqueta);
    for (const [k, v] of Object.entries(atributos)) el.setAttribute(k, v);
    if (relleno) el.setAttribute('class', 'relleno');
    svg.append(el);
  }
  return svg;
}
