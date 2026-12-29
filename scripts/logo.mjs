// Genera los recortes del logo a partir de assets/Arcover.png.
// Uso: npm run logo
import sharp from "sharp";

const ORIGEN = "assets/Arcover.png";
const NEGRO = { r: 15, g: 15, b: 15, alpha: 1 };
const FUNDIDO = 4;

/** Marco que lleva los bordes del recorte a #0F0F0F para que no se vea un recuadro. */
function marco(ancho, alto) {
  const px = Buffer.alloc(ancho * alto * 4);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const borde = Math.min(x, y, ancho - 1 - x, alto - 1 - y);
      const alfa = borde >= FUNDIDO ? 0 : Math.round(255 * (1 - borde / FUNDIDO));
      px.set([NEGRO.r, NEGRO.g, NEGRO.b, alfa], (y * ancho + x) * 4);
    }
  }
  return { input: px, raw: { width: ancho, height: alto, channels: 4 } };
}

const tapa = (width, height) => ({ create: { width, height, channels: 4, background: NEGRO } });

// Cabecera y pie: logo sin la línea de teléfonos, que queda junto a la parte baja del círculo.
await sharp(ORIGEN)
  .extract({ left: 22, top: 5, width: 260, height: 100 })
  .composite([{ input: tapa(162, 27), left: 98, top: 73 }, marco(260, 100)])
  .removeAlpha()
  .png()
  .toFile("public/logo-cabecera.png");

// Iconos: solo el círculo con el monograma.
const icono = await sharp(ORIGEN)
  .extract({ left: 22, top: 8, width: 94, height: 94 })
  .composite([marco(94, 94)])
  .removeAlpha()
  .png()
  .toBuffer();

await sharp(icono).resize(32, 32).png().toFile("app/icon1.png");
await sharp(icono).resize(48, 48).png().toFile("app/icon2.png");
await sharp({ ...tapa(180, 180) })
  .composite([{ input: icono, gravity: "center" }])
  .removeAlpha()
  .png()
  .toFile("app/apple-icon.png");

console.log("Logo e iconos generados.");
