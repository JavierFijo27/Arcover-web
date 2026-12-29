/**
 * Recorta los objetos del decorado `calco` con su sombra y los deja como WebP con transparencia.
 * Uso: node estudio/calco.mjs <carpeta de crudos> <objeto> [ancho de salida]
 * Espera tres renders del mismo tamaño: calco_<objeto>_color, _fondo y _mascara.
 */
import fs from "node:fs";
import sharp from "sharp";

const [dir, objeto, anchoFinal = 0] = process.argv.slice(2);
let w, h;
const [color, fondo, mascara] = ["color", "fondo", "mascara"].map((modo) => {
  const f = fs.readdirSync(dir).find((a) => a.startsWith(`calco_${objeto}_${modo}_`));
  [, w, h] = f.match(/_(\d+)x(\d+)\.f16$/).map(Number);
  const b = fs.readFileSync(`${dir}/${f}`);
  return new Float16Array(b.buffer, b.byteOffset, w * h * 3);
});

const lum = (c, i) => c[i] * 0.2126 + c[i + 1] * 0.7152 + c[i + 2] * 0.0722;
const foto = (v) => { v *= 0.75; return Math.min(1, Math.max(0, (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14))); };
const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const salida = Buffer.alloc(w * h * 4);
for (let p = 0; p < w * h; p++) {
  const i = p * 3, m = Math.min(1, Math.max(0, lum(mascara, i)));
  const luzSuelo = m > 0.98 ? 1 : Math.min(1, Math.max(0, (lum(color, i) - m * lum(color, i)) / Math.max(1e-4, (1 - m) * lum(fondo, i))));
  const x = p % w, y = (p / w) | 0, borde = Math.min(1, Math.min(x, y, w - 1 - x, h - 1 - y) / (w * 0.05)); // que la sombra no se corte en seco
  const s = Math.max(0, 1 - luzSuelo - 0.015) * borde * 0.85, a = m + (1 - m) * s;
  for (let k = 0; k < 3; k++) {
    const suelo = fondo[i + k] * luzSuelo, o = m > 0.02 ? Math.max(0, (color[i + k] - (1 - m) * suelo) / m) : 0;
    salida[p * 4 + k] = a > 0 ? Math.round(255 * srgb((m * foto(o)) / a)) : 0;
  }
  salida[p * 4 + 3] = Math.round(255 * a);
}
let img = sharp(salida, { raw: { width: w, height: h, channels: 4 } });
if (+anchoFinal) img = img.resize(+anchoFinal, null, { kernel: "lanczos3" });
const info = await img.webp({ quality: 74, alphaQuality: 45, effort: 6, smartSubsample: true }).toFile(`public/pruebas/${objeto}.webp`);
console.log(`${objeto}.webp ${info.width}x${info.height} ${(info.size / 1024).toFixed(0)} KB`);