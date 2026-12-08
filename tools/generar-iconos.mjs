// Dibuja los íconos de la app (una hoja) y los guarda como PNG. Uso: npm run iconos
import { crc32, deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const FONDO = [47, 111, 78];
const HOJA = [247, 244, 234];
const MUESTRAS = 4;

/** Color en coordenadas de 0 a 1, o null si es transparente. */
function color(x, y, { escala, redondeado }) {
  if (redondeado) {
    const r = 0.22;
    const dx = Math.max(r - x, x - (1 - r), 0);
    const dy = Math.max(r - y, y - (1 - r), 0);
    if (Math.hypot(dx, dy) > r) return null;
  }
  // Ejes girados 45°: u recorre la hoja a lo largo, v a lo ancho.
  const u = ((x - 0.5) - (y - 0.5)) / Math.SQRT2 / escala;
  const v = ((x - 0.5) + (y - 0.5)) / Math.SQRT2 / escala;
  const enHoja = Math.hypot(u - 0.04, Math.abs(v) + 0.24) < 0.46;
  const nervio = Math.abs(v) < 0.016 && u < 0.24;
  const tallo = Math.abs(v) < 0.022 && u > -0.5 && u < -0.3;
  return (enHoja && !nervio) || tallo ? HOJA : FONDO;
}

function png(lado, opciones) {
  const filas = Buffer.alloc((lado * 4 + 1) * lado);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const suma = [0, 0, 0];
    let opacas = 0;
    for (let i = 0; i < MUESTRAS ** 2; i++) {
      const c = color((x + (i % MUESTRAS + 0.5) / MUESTRAS) / lado,
        (y + (Math.floor(i / MUESTRAS) + 0.5) / MUESTRAS) / lado, opciones);
      if (c) { opacas++; c.forEach((v, k) => { suma[k] += v; }); }
    }
    const p = y * (lado * 4 + 1) + 1 + x * 4;
    if (opacas) suma.forEach((v, k) => { filas[p + k] = Math.round(v / opacas); });
    filas[p + 3] = Math.round(255 * opacas / MUESTRAS ** 2);
  }
  const bloque = (tipo, datos) => {
    const cuerpo = Buffer.concat([Buffer.from(tipo), datos]);
    const largo = Buffer.alloc(4); largo.writeUInt32BE(datos.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(cuerpo));
    return Buffer.concat([largo, cuerpo, crc]);
  };
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(lado, 0); cabecera.writeUInt32BE(lado, 4);
  cabecera.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloque('IHDR', cabecera), bloque('IDAT', deflateSync(filas, { level: 9 })), bloque('IEND', Buffer.alloc(0))]);
}

const iconos = {
  'apple-touch-icon.png': [180, { escala: 0.9 }],
  'icon-192.png': [192, { escala: 0.9, redondeado: true }],
  'icon-512.png': [512, { escala: 0.9, redondeado: true }],
  'icon-maskable-512.png': [512, { escala: 0.72 }],
};
for (const [nombre, [lado, opciones]] of Object.entries(iconos)) {
  writeFileSync(new URL(`../icons/${nombre}`, import.meta.url), png(lado, opciones));
  console.log(`icons/${nombre}`);
}
