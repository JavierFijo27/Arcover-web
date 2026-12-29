import sharp from "sharp";
const [salida, alto, ...archivos] = process.argv.slice(2);
const h = +alto; const im = await Promise.all(archivos.map(a => sharp(a).resize(null, h).png().toBuffer({ resolveWithObject: true })));
const filas = [[]]; let x = 0; const max = 1900;
for (const i of im) { if (x + i.info.width > max) { filas.push([]); x = 0; } filas.at(-1).push([i, x]); x += i.info.width + 8; }
await sharp({ create: { width: max, height: filas.length * (h + 8), channels: 3, background: "#000" } }).composite(filas.flatMap((f, j) => f.map(([i, x]) => ({ input: i.data, left: x, top: j * (h + 8) })))).jpeg({ quality: 88 }).toFile(salida);
