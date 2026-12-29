/**
 * Servidor del estudio de imágenes. Solo escucha en este equipo.
 * Uso: node estudio/servidor.mjs <carpeta de salida>
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { stripTypeScriptTypes } from "node:module";

const raiz = path.resolve(import.meta.dirname, "..");
const salida = path.resolve(process.argv[2] ?? path.join(raiz, "estudio", "crudos"));
fs.mkdirSync(salida, { recursive: true });

const tipos = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".ts": "text/javascript", ".json": "application/json", ".wasm": "application/wasm" };

http
  .createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, "http://x").pathname);

    if (req.method === "POST") {
      const nombre = path.basename(url).replace(/[^\w.-]/g, "");
      const archivo = fs.createWriteStream(path.join(salida, nombre));
      req.pipe(archivo);
      archivo.on("finish", () => res.end(`guardado ${nombre}`));
      return;
    }

    let archivo = path.join(raiz, url === "/" ? "estudio/index.html" : url);
    if (!archivo.startsWith(raiz)) return res.writeHead(403).end();
    if (!path.extname(archivo)) archivo += ".ts";
    if (!fs.existsSync(archivo)) return res.writeHead(404).end();
    res.setHeader("Content-Type", `${tipos[path.extname(archivo)] ?? "application/octet-stream"}; charset=utf-8`);
    res.setHeader("Cache-Control", "no-store");
    const cuerpo = fs.readFileSync(archivo);
    res.end(archivo.endsWith(".ts") ? stripTypeScriptTypes(cuerpo.toString()) : cuerpo);
  })
  .listen(4556, "127.0.0.1", () => console.log("Estudio en http://localhost:4556"));
