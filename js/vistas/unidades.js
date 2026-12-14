// Cómo se muestran las cantidades de compra. Todo es aproximado.

const un = (n) => (n === 0 ? '0' : n < 0.1 ? '< 0.1' : String(Math.round(n * 10) / 10));
const plural = (palabra) => (/[aeiouáéíóú]$/i.test(palabra) ? `${palabra}s` : `${palabra}es`);

/** «Cartón de 30» -> «≈ 2 × Cartón de 30»; «1 unidad / porción» de Fruta -> «≈ 15 frutas». */
export function cantidad(n, ingrediente) {
  const unidad = ingrediente.unidad_compra ?? '';
  if (/^1 unidad/.test(unidad)) {
    const nombre = ingrediente.nombre.replace(/\s*\(.*\)/, '').toLowerCase();
    return `≈ ${un(n)} ${n === 1 ? nombre : plural(nombre)}`;
  }
  // «1 lata» -> «× lata», pero «1 kg crudo» sigue igual.
  return `≈ ${un(n)} × ${unidad.replace(/^1 (?!(kg|g|ml|l)\b)/, '')}`;
}

export const porciones = (n, ingrediente) => `≈ ${un(n)} ${n === 1 ? 'porción' : 'porciones'} de ${ingrediente.porcion}`;
