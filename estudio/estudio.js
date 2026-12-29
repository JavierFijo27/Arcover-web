/** Motor del estudio: trazado de rayos en la tarjeta gráfica y envío de la imagen en alto rango dinámico. */
import * as THREE from "three/webgpu";
import { WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import { decorados } from "./decorados.js";
import { generarMadera } from "./madera.ts";

const lienzo = document.getElementById("lienzo");
const estado = document.getElementById("estado");
const decir = (t) => (estado.textContent = t);

const renderer = new THREE.WebGPURenderer({ canvas: lienzo, antialias: false, requiredLimits: {} });
renderer.toneMapping = THREE.NeutralToneMapping;
await renderer.init();
const gpu = renderer.backend.device;
gpu.lost.then((i) => decir(`Dispositivo perdido: ${i.message}`));

const pt = new WebGPUPathTracer(renderer);
Object.assign(pt, {
  dynamicLowRes: false, renderDelay: 0, fadeDuration: 0, renderToCanvas: false, synchronizeRenderSize: false,
  adaptiveFrameBudget: false, maxBounces: 7, filterGlossyFactor: 0.6, clampIndirect: 6,
});
pt.frameBudget = 1_500_000;

let actual = null;

async function montar(nombre, opciones) {
  const clave = nombre + JSON.stringify(opciones ?? {});
  if (actual?.clave !== clave) {
    decir(`Montando ${nombre}…`);
    const d = await decorados[nombre](opciones ?? {});
    actual = { ...d, clave, nombre };
    actual.nueva = true;
  }
  return actual;
}

/** Hace una imagen. `luz` deja encendida solo una de las luces del decorado (para mezclarlas luego). */
async function render({ decorado, opciones, camara = "principal", ancho = 960, alto = 540, spp = 60, luz = null, nombre, enviar = true }) {
  const d = await montar(decorado, opciones);
  const cam = d.camaras[camara];
  cam.aspect = ancho / alto;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  d.luces.forEach((grupo, i) => [grupo].flat().forEach((l) => {
    l.userData.i ??= l.intensity;
    l.visible = luz === null || luz === i;
  }));
  d.scene.environmentIntensity = luz === null || luz === "base" ? (d.ambiente ?? 0) : 0;
  d.scene.updateMatrixWorld(true);

  pt.setSize(ancho, alto);
  pt.maxSamples = spp;
  await pt.setScene(d.scene, cam);
  const t0 = performance.now();
  for (let i = 0; ; i++) {
    pt.renderSample();
    await gpu.queue.onSubmittedWorkDone();
    if (i % 12 === 11) {
      const m = await pt.getSampleCountsAsync();
      decir(`${nombre ?? decorado}  ${ancho}x${alto}  ${m.avg.toFixed(0)}/${spp} muestras  ${((performance.now() - t0) / 1000).toFixed(0)} s${pt.compiling ? "  (compilando)" : ""}`);
      if (m.avg >= spp * 0.995 || m.finished >= 1) break;
    }
  }

  const destino = new THREE.RenderTarget(ancho, alto, { type: THREE.FloatType, depthBuffer: false });
  pt.renderTo(destino, { output: "accumulated" });
  const datos = await renderer.readRenderTargetPixelsAsync(destino, 0, 0, ancho, alto);
  destino.dispose();
  const tiempo = Math.round((performance.now() - t0) / 1000);
  if (enviar) {
    const medio = new Uint16Array(ancho * alto * 3);
    for (let i = 0, j = 0; i < ancho * alto * 4; i += 4) for (let k = 0; k < 3; k++) {
      medio[j++] = THREE.DataUtils.toHalfFloat(Math.min(Math.max(datos[i + k] || 0, 0), 60000));
    }
    await fetch(`/guardar/${nombre ?? decorado}_${ancho}x${alto}.f16`, { method: "POST", body: medio });
  }
  return `${nombre ?? decorado}: ${tiempo} s`;
}

const hechos = [];
let cola = Promise.resolve();
window.estudio = {
  render, decorados, generarMadera, renderer, pt, hechos,
  encolar(trabajos) {
    for (const t of trabajos) {
      cola = cola.then(() => render(t)).then((r) => { hechos.push(r); decir(`Hecho ${r}`); }, (e) => { hechos.push(`ERROR ${t.nombre}: ${e.stack ?? e}`); decir(String(e)); });
    }
    return trabajos.length;
  },
  async textura(id, op, nombre, calidad = 0.92) {
    const b = await new Promise((r) => generarMadera(id, op).toBlob(r, "image/png", calidad));
    return (await fetch(`/guardar/${nombre}`, { method: "POST", body: b })).text();
  },
};
decir("Listo");
