/**
 * Revela las imágenes en alto rango dinámico que salen del estudio.
 * Uso: node estudio/revelar.mjs <crudo.f16> <salida.webp|png> [exposicion=1] [ancho=1600] [calidad=80] [curva=foto|lineal] [contraste=1] [sat=1]
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const [entrada, salida, ...resto] = process.argv.slice(2);
const op = { exposicion: 1, ancho: 0, calidad: 80, curva: "foto", contraste: 1, sat: 1, grano: 0, ...Object.fromEntries(resto.map((r) => r.split("="))) };
const [, w, h] = path.basename(entrada).match(/_(\d+)x(\d+)\.f16$/).map(Number);
const bruto = fs.readFileSync(entrada);
const medio = new Float16Array(bruto.buffer, bruto.byteOffset, w * h * 3);
const px = Float32Array.from(medio);

// Quita puntos de luz sueltos: si un píxel supera mucho la mediana de sus vecinos, toma la mediana.
const lum = new Float32Array(w * h);
for (let i = 0; i < w * h; i++) lum[i] = px[i * 3] * 0.2126 + px[i * 3 + 1] * 0.7152 + px[i * 3 + 2] * 0.0722;
let quitados = 0;
const vec = new Array(8), ind = new Array(8);
for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
  const i = y * w + x;
  let n = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (a || b) { ind[n] = i + b * w + a; vec[n++] = lum[i + b * w + a]; }
  const orden = [...ind].sort((p, q) => lum[p] - lum[q]);
  const med = lum[orden[4]];
  if (lum[i] > med * 2.2 + 0.02 && lum[i] > lum[orden[7]] * 1.25) {
    for (let k = 0; k < 3; k++) px[i * 3 + k] = medio[orden[4] * 3 + k];
    quitados++;
  }
}

const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
// Curva fílmica suave: respeta sombras y medios y comprime las luces.
const foto = (v) => { const a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14; v *= 0.62; return Math.min(1, Math.max(0, (v * (a * v + b)) / (v * (c * v + d) + e))); };
const ex = +op.exposicion, con = +op.contraste, sat = +op.sat;
const out = new Uint16Array(w * h * 3);
let suma = 0;
for (let i = 0; i < w * h; i++) {
  let c = [px[i * 3] * ex, px[i * 3 + 1] * ex, px[i * 3 + 2] * ex];
  if (op.curva === "foto") {
    const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    c = c.map((v) => foto(Math.max(0, l + (v - l) * sat)));
  }
  for (let k = 0; k < 3; k++) {
    let v = srgb(Math.min(1, Math.max(0, c[k])));
    if (con !== 1) v = Math.min(1, Math.max(0, (v - 0.42) * con + 0.42));
    suma += v;
    out[i * 3 + k] = Math.round(v * 65535);
  }
}
let img = sharp(out, { raw: { width: w, height: h, channels: 3 } }).pipelineColourspace("rgb16").toColourspace("srgb");
if (+op.ancho && +op.ancho !== w) img = img.resize(+op.ancho, null, { kernel: "lanczos3" });
img = salida.endsWith(".png") ? img.png() : img.webp({ quality: +op.calidad, effort: 6, smartSubsample: true });
const info = await img.toFile(salida);
console.log(`${path.basename(salida)} ${info.width}x${info.height} ${(info.size / 1024).toFixed(0)} KB  media ${(suma / (w * h * 3)).toFixed(3)}  puntos ${quitados}`);
