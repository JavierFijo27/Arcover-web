/**
 * Pasa los renders del estudio a `public/`. Se puede repetir: solo procesa lo que encuentra.
 * Uso: node estudio/publicar.mjs <carpeta de crudos>
 */
import fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
import { LUZ_INICIAL, pesos, portadas } from "../lib/luz-portada.ts";

const dir = process.argv[2];
const destino = "public/pruebas";
const hay = (n) => fs.readdirSync(dir).find((f) => f.startsWith(n) && f.endsWith(".f16"));
const ejecutar = promisify(execFile);
const fecha = (f) => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0);
/** Solo rehace una salida si su crudo o este archivo son más nuevos. */
const vieja = (entrada, salida) => Math.max(fecha(entrada), fecha("estudio/publicar.mjs")) > fecha(salida);
const tareas = [];
const revelar = (crudo, salida, ...op) => {
  if (vieja(`${dir}/${crudo}`, `${destino}/${salida}`)) tareas.push(() => ejecutar(process.execPath, ["estudio/revelar.mjs", `${dir}/${crudo}`, `${destino}/${salida}`, ...op]).then((r) => process.stdout.write(r.stdout)));
};

// Texturas del diseñador y sus miniaturas.
for (const id of ["roble", "nogal", "fresno", "haya", "pino"]) {
  if (!fs.existsSync(`${dir}/tex_${id}.png`) || fecha(`${dir}/tex_${id}.png`) < fecha(`public/maderas/${id}-mini.webp`)) continue;
  await sharp(`${dir}/tex_${id}.png`).resize(2048, 1024, { kernel: "lanczos3" }).webp({ quality: 78, effort: 6 }).toFile(`public/maderas/${id}.webp`);
  await sharp(`${dir}/tex_${id}_n.png`).resize(2048, 1024, { kernel: "lanczos3" }).webp({ quality: 70, effort: 6, smartSubsample: true }).toFile(`public/maderas/${id}-relieve.webp`);
  await sharp(`${dir}/tex_${id}.png`).extract({ left: 300, top: 560, width: 560, height: 560 }).resize(176).rotate(90).webp({ quality: 74 }).toFile(`public/maderas/${id}-mini.webp`);
}

// Portada: una imagen por lámpara, en luz lineal, y la mezcla inicial como imagen fija.
const GANANCIA = 1.15;
async function portada(prefijo, indices, datos, fija) {
  const archivos = ["base", ...indices].map((i) => hay(`${prefijo}_${i}_`));
  if (archivos.some((a) => !a) || archivos.every((a) => !vieja(`${dir}/${a}`, `${destino}/${fija}`))) return;
  const [w, h] = [datos.ancho, datos.alto];
  const capas = archivos.map((a) => { const b = fs.readFileSync(`${dir}/${a}`); return Float32Array.from(new Float16Array(b.buffer, b.byteOffset, w * h * 3)); });
  [datos.base, ...datos.lamparas.map((l) => l.src)].forEach((src, i) => revelar(archivos[i], src.split("/").pop(), "curva=lineal", `exposicion=${GANANCIA}`, "calidad=84"));
  const p = [1, ...pesos(datos.lamparas, LUZ_INICIAL)];
  const out = Buffer.alloc(w * h * 3);
  for (let i = 0; i < out.length; i++) {
    let c = 0;
    for (let k = 0; k < capas.length; k++) if (p[k]) c += Math.min(1, capas[k][i] * GANANCIA) * p[k];
    c *= 1.55;
    c = Math.min(1, Math.max(0, (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14)));
    out[i] = Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
  }
  const info = await sharp(out, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(`${destino}/${fija}`);
  console.log(fija, `${(info.size / 1024) | 0} KB`);
}
await portada("hero", [0, 1, 2, 3, 4], portadas.horizontal, "portada.webp");
await portada("movil", [1, 2, 3], portadas.vertical, "portada-movil.webp");

if (fs.existsSync(`${dir}/cocina-plano.png`)) {
  await sharp(`${dir}/cocina-plano.png`).webp({ quality: 88, effort: 6 }).toFile(`${destino}/cocina-plano.webp`);
  fs.writeFileSync("content/cotas-cocina.json", fs.readFileSync(`${dir}/cotas-cocina.json`));
}

const fotos = {
  cocina: ["exposicion=1.02", "sat=0.9"], armario: ["exposicion=1.1", "sat=0.9"], libreria: ["sat=0.92"], mesa: ["sat=0.92"],
  puerta: ["exposicion=1.05", "sat=0.9"], ensamble: ["exposicion=1.35", "sat=0.9"], muestras: ["exposicion=1.1", "sat=0.92"],
};
for (const [n, op] of Object.entries(fotos)) { const a = hay(`f_${n}_`); if (a) revelar(a, `${n}.webp`, "calidad=80", ...op); }
for (const id of ["roble", "nogal", "fresno", "haya", "pino"]) { const a = hay(`f_tab_${id}_`); if (a) revelar(a, `madera-${id}.webp`, "calidad=78", "exposicion=0.5", "sat=1", "contraste=1.06"); }

// Tres a la vez: aprovecha el procesador sin acapararlo.
await Promise.all([0, 1, 2].map(async () => { for (let t; (t = tareas.shift()); ) await t(); }));
