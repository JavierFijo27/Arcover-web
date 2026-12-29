/** Decorados de prueba. Todas las medidas en metros. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Mueble, tablon } from "/lib/mueble3d.ts";
import { despiezar } from "/lib/muebles.ts";
import { generarMadera } from "./madera.ts";

/* ---------- utilidades ---------- */

function azarCon(semilla) {
  let a = semilla * 2654435761;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const texturas = new Map();
function textura(lienzo, srgb) {
  // Copia en un lienzo 2D: el navegador descarta los contextos WebGL más antiguos y la veta quedaría en negro.
  const copia = document.createElement("canvas");
  copia.width = lienzo.width;
  copia.height = lienzo.height;
  copia.getContext("2d").drawImage(lienzo, 0, 0);
  const t = new THREE.CanvasTexture(copia);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function madera(id, { semilla = 1, tabla = 0.15, brillo = 0.46, tono = "#ffffff", relieve = 0.8, ancho = 4096, alto = 2048, area = [2.4, 1.2] } = {}) {
  const clave = [id, semilla, tabla, ancho, area].join();
  if (!texturas.has(clave)) {
    const op = { ancho, alto, area, semilla, tabla };
    texturas.set(clave, [textura(generarMadera(id, op), true), textura(generarMadera(id, { ...op, modo: "normal" }), false)]);
  }
  const [map, normalMap] = texturas.get(clave);
  return new THREE.MeshPhysicalMaterial({ map, normalMap, normalScale: new THREE.Vector2(relieve, relieve), color: tono, roughness: brillo, ior: 1.48 });
}

/** Relieve suave de yeso o cerámica a partir de ruido. */
function relieve(escala, fuerza, semilla = 1, lado = 1024) {
  const clave = `yeso${escala}${fuerza}${semilla}`;
  if (texturas.has(clave)) return texturas.get(clave);
  const r = azarCon(semilla);
  const alturas = new Float32Array(lado * lado);
  for (let o = 0, n = escala, a = 1; o < 5; o++, n *= 2, a *= 0.55) {
    const g = Float32Array.from({ length: n * n }, r);
    for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
      const u = (x / lado) * n, v = (y / lado) * n;
      const i = Math.floor(u), j = Math.floor(v);
      const f = u - i, h = v - j;
      const sf = f * f * (3 - 2 * f), sh = h * h * (3 - 2 * h);
      const p = (q, w) => g[((w % n) * n) + (q % n)];
      alturas[y * lado + x] += a * ((p(i, j) * (1 - sf) + p(i + 1, j) * sf) * (1 - sh) + (p(i, j + 1) * (1 - sf) + p(i + 1, j + 1) * sf) * sh);
    }
  }
  const datos = new Uint8Array(lado * lado * 4);
  const h = (x, y) => alturas[((y + lado) % lado) * lado + ((x + lado) % lado)];
  const v = new THREE.Vector3();
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    v.set((h(x - 1, y) - h(x + 1, y)) * fuerza, (h(x, y - 1) - h(x, y + 1)) * fuerza, 1).normalize();
    datos.set([v.x * 127 + 128, v.y * 127 + 128, v.z * 127 + 128, 255], (y * lado + x) * 4);
  }
  const t = new THREE.DataTexture(datos, lado, lado);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  texturas.set(clave, t);
  return t;
}

const liso = (color, roughness = 0.8, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...extra });
const yeso = (color, extra = {}) => {
  const n = relieve(6, 9, 3).clone();
  n.repeat.set(1.4, 1.4);
  return liso(color, 0.92, { normalMap: n, normalScale: new THREE.Vector2(0.16, 0.16), ...extra });
};
const metalNegro = () => liso("#0b0b0b", 0.38, { metalness: 0.6 });
const acero = () => liso("#b9babb", 0.3, { metalness: 1 });

function malla(geo, mat, pos = [0, 0, 0], giro = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.rotation.set(...giro);
  return m;
}
/** Plano con UV en metros. */
function plano(ancho, alto, mat, pos, giro) {
  const g = new THREE.PlaneGeometry(ancho, alto);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ancho, uv.getY(i) * alto);
  return malla(g, mat, pos, giro);
}
const caja = (talla, mat, pos, giro, radio = 0.003) =>
  malla(new RoundedBoxGeometry(...talla, 3, Math.min(radio, Math.min(...talla) * 0.45)), mat, pos, giro);

let nPieza = 100;
const tabla = (talla, fibra, mat, pos, giro) => malla(tablon(talla, fibra, nPieza++), mat, pos, giro);

const torno = (perfil, mat, pos, pasos = 96) =>
  malla(new THREE.LatheGeometry(new THREE.SplineCurve(perfil.map((p) => new THREE.Vector2(...p))).getPoints(90), pasos), Object.assign(mat, { side: THREE.DoubleSide }), pos);

function luz(color, intensidad, w, h, pos, hacia) {
  const l = new THREE.RectAreaLight(color, intensidad, w, h);
  l.position.set(...pos);
  l.lookAt(...hacia);
  l.visibleToCameraRays = false;
  return l;
}

function camara(pos, hacia, fov) {
  const c = new THREE.PerspectiveCamera(fov, 1, 0.01, 100);
  c.position.set(...pos);
  c.lookAt(...hacia);
  return c;
}

function ambiente(scene, color, intensidad) {
  const c = new THREE.Color(color);
  const datos = new Float32Array(8 * 4 * 4);
  for (let i = 0; i < 32; i++) datos.set([c.r, c.g, c.b, 1], i * 4);
  const t = new THREE.DataTexture(datos, 8, 4, THREE.RGBAFormat, THREE.FloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.needsUpdate = true;
  scene.environment = t;
  return intensidad;
}

/* ---------- objetos ---------- */

function ramaOlivo(alto = 0.62, semilla = 4, ramas = 5) {
  const r = azarCon(semilla);
  const tallos = [], hojas = [];
  const hoja = new THREE.PlaneGeometry(1, 1, 2, 8);
  {
    const p = hoja.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5;
      const w = Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.98 + 0.01)), 0.8) * 0.19;
      const x = p.getX(i) * 2 * w;
      p.setXYZ(i, x, t, Math.abs(x) * 0.55 - t * t * 0.16);
    }
    hoja.computeVertexNormals();
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), arriba = new THREE.Vector3(0, 1, 0), e = new THREE.Vector3();
  for (let b = 0; b < ramas; b++) {
    const giro = (b / ramas) * Math.PI * 2 + r() * 0.9;
    const largo = alto * (0.62 + r() * 0.42);
    const abre = largo * (0.24 + r() * 0.42);
    const pts = [0, 0.3, 0.6, 0.85, 1].map((t) => new THREE.Vector3(
      Math.cos(giro) * abre * t ** 1.6 + (r() - 0.5) * 0.02, largo * (t - 0.16 * t * t), Math.sin(giro) * abre * 0.7 * t ** 1.6 + (r() - 0.5) * 0.02));
    const curva = new THREE.CatmullRomCurve3(pts);
    tallos.push(new THREE.TubeGeometry(curva, 28, 0.0021, 7));
    const n = Math.round(largo / 0.021);
    for (let i = Math.round(n * 0.22); i < n; i++) for (const lado of [0, 1]) {
      const t = i / (n - 1);
      if (r() < 0.12) continue;
      const pos = curva.getPointAt(Math.min(t, 0.995)), tan = curva.getTangentAt(Math.min(t, 0.995));
      const phi = i * 1.57 + lado * Math.PI + r() * 0.5;
      e.set(Math.cos(phi), 0, Math.sin(phi)).applyQuaternion(q.setFromUnitVectors(arriba, tan)).multiplyScalar(0.85).addScaledVector(tan, 0.75).normalize();
      const l = 0.05 * (0.75 + r() * 0.5) * (1 - 0.35 * t);
      q.setFromUnitVectors(arriba, e).multiply(new THREE.Quaternion().setFromAxisAngle(arriba, r() * 6.3));
      hojas.push(hoja.clone().applyMatrix4(m.compose(pos, q, new THREE.Vector3(l, l, l))));
    }
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(mergeGeometries(tallos), liso("#5a4c38", 0.8)));
  g.add(new THREE.Mesh(mergeGeometries(hojas), liso("#5f6a4c", 0.55, { side: THREE.DoubleSide })));
  return g;
}

function jarron(alto, mat, pos) {
  const a = alto, p = [[0.0, 0], [0.3, 0], [0.36, 0.06], [0.4, 0.3], [0.34, 0.6], [0.16, 0.82], [0.13, 0.92], [0.155, 1], [0.135, 1], [0.11, 0.92], [0.14, 0.8], [0.3, 0.55], [0.3, 0.2], [0, 0.12]];
  return torno(p.map(([x, y]) => [x * a * 0.72, y * a]), mat, pos);
}
function cuenco(radio, alto, mat, pos) {
  const p = [[0, 0], [0.42, 0], [0.46, 0.05], [0.8, 0.45], [1, 0.98], [0.985, 1], [0.95, 0.97], [0.74, 0.46], [0.35, 0.14], [0, 0.11]];
  return torno(p.map(([x, y]) => [x * radio, y * alto]), mat, pos);
}

/** Libros en fila, de pie, desde `x0` hasta llenar `largo`. */
function libros(largo, altoMax, pos, semilla, tonos) {
  const r = azarCon(semilla), g = new THREE.Group();
  const paleta = tonos ?? ["#c9c4ba", "#8d8a84", "#3a3a3a", "#1f1f1f", "#7a6a58", "#a89a86", "#565b5c", "#d9d6cf", "#4b3a2e"];
  let x = 0;
  while (x < largo) {
    const e = 0.014 + r() * 0.028, a = altoMax * (0.7 + r() * 0.3), f = 0.15 + r() * 0.05;
    if (x + e > largo) break;
    const inclinado = r() > 0.93 ? -0.1 : 0;
    g.add(caja([e * 0.96, a, f], liso(paleta[Math.floor(r() * paleta.length)], 0.75), [x + e / 2, a / 2, -0.01 + r() * 0.02], [0, 0, inclinado], 0.0025));
    x += e + (inclinado ? 0.02 : 0);
  }
  g.position.set(...pos);
  return g;
}
function pilaLibros(n, pos, semilla) {
  const r = azarCon(semilla), g = new THREE.Group();
  const tonos = ["#cfcac0", "#2a2a2a", "#8f867a", "#5b5b5a"];
  let y = 0;
  for (let i = 0; i < n; i++) {
    const e = 0.018 + r() * 0.018;
    g.add(caja([0.27 - r() * 0.05, e, 0.2 - r() * 0.03], liso(tonos[i % 4], 0.7), [0, y + e / 2, 0], [0, (r() - 0.5) * 0.35, 0]));
    y += e + 0.0005;
  }
  g.position.set(...pos);
  g.userData.alto = y;
  return g;
}

function mueble(diseno, mat, metal, pos, { abiertos = {} } = {}) {
  const m = new Mueble(despiezar(diseno), { madera: mat, metal });
  m.position.set(...pos);
  for (const [i, k] of Object.entries(abiertos)) {
    const mov = m.despiece.moviles[i], g = m.grupos[i];
    if (mov.tipo === "puerta") g.rotation.y = mov.sentido * k * 1.72;
    else g.position.z = mov.recorrido * k;
  }
  return m;
}

/* ---------- decorados ---------- */

/** Portada: aparador delante de una pared de listones, con cinco luces que se mezclan en la web. */
function portada({ frente = "roble" } = {}) {
  const scene = new THREE.Scene();
  const nogal = madera("nogal", { semilla: 2, brillo: 0.5, tono: "#f1f2f4" });
  const roble = madera(frente, { semilla: 3, brillo: 0.42 });

  scene.add(plano(12, 4, yeso("#4a4a4a"), [0, 2, -0.05]));
  scene.add(plano(12, 8, liso("#4c4b49", 0.3, { normalMap: relieve(6, 9, 3), normalScale: new THREE.Vector2(0.05, 0.05) }), [0, 0, 4], [-Math.PI / 2, 0, 0]));
  const x0 = -0.72;
  scene.add(malla(new THREE.BoxGeometry(5.2, 2.4, 0.02), liso("#0c0a09", 0.9), [x0 + 2.6, 1.2, -0.035]));
  for (let i = 0, x = x0; x < 3.6; i++, x += 0.05) scene.add(tabla([0.031, 2.4, 0.034], 1, nogal, [x + 0.0155, 1.2, 0]));

  const m = mueble({ tipo: "aparador", madera: frente, ancho: 200, alto: 72, fondo: 45, extra: 4 }, roble, metalNegro(), [0.72, 0, 0.32], { abiertos: { 3: 0.3 } });
  scene.add(m);
  const y = 0.72;
  scene.add(jarron(0.3, liso("#d6d0c5", 0.75), [0.12, y, 0.3]));
  const rama = ramaOlivo(0.66, 9, 6);
  rama.position.set(0.12, y + 0.2, 0.3);
  scene.add(rama);
  const pila = pilaLibros(3, [1.08, y, 0.33], 5);
  scene.add(pila);
  scene.add(cuenco(0.09, 0.07, liso("#1a1a1a", 0.35), [1.09, y + pila.userData.alto, 0.33]));

  const xs = [-2.9, -1.2, 0.35, 1.7, 3.3];
  const luces = xs.map((x, i) => luz("#fff0dc", 60, 0.3, 0.3, [x, 2.55 - (i === 0 || i === 4 ? 0.35 : 0), 1.25], [x * 0.35 + 0.5, 0.75, 0.05]));
  luces.forEach((l) => scene.add(l));
  return {
    scene, luces, ambiente: ambiente(scene, "#c8d2dc", 0.05),
    camaras: {
      principal: camara([-0.24, 1.2, 5.4], [-0.24, 0.93, 0], 26),
      movil: camara([0.42, 1.3, 5.4], [0.42, 1.02, 0], 27),
    },
  };
}

/** Sol que entra por una ventana imaginaria, con la sombra de los listones. */
function sol(scene, { pos, hacia, fuerza = 900, tam = 0.35, color = "#ffe6c4", hueco = [1.1, 1.7], a = 0.62, cols = 2, filas = 3 }) {
  const l = luz(color, fuerza, tam, tam, pos, hacia);
  scene.add(l);
  const g = new THREE.Group();
  const p = new THREE.Vector3(...pos), h = new THREE.Vector3(...hacia);
  g.position.copy(p).lerp(h, a);
  g.lookAt(p);
  const negro = liso("#050505", 1);
  const [w, al] = hueco, m = 6;
  const pared = (tw, th, x, y) => g.add(malla(new THREE.BoxGeometry(tw, th, 0.02), negro, [x, y, 0]));
  pared(m, m, -w / 2 - m / 2, 0); pared(m, m, w / 2 + m / 2, 0);
  pared(w, m, 0, al / 2 + m / 2); pared(w, m, 0, -al / 2 - m / 2);
  for (let i = 1; i < cols; i++) pared(0.045, al, -w / 2 + (w * i) / cols, 0);
  for (let i = 1; i < filas; i++) pared(w, 0.035, 0, -al / 2 + (al * i) / filas);
  scene.add(g);
  return l;
}

const naranja = (r, pos, tono = "#d9781f") => malla(new THREE.SphereGeometry(r, 40, 28), liso(tono, 0.5, { normalMap: relieve(60, 3, 8), normalScale: new THREE.Vector2(0.25, 0.25) }), pos);

/** Cocina de frente. `plano: true` deja solo el mueble, para sacar el dibujo con la misma cámara. */
function cocina({ plano: soloPlano = false } = {}) {
  const scene = new THREE.Scene();
  const roble = madera("roble", { semilla: 5, brillo: 0.5 });
  const piedra = liso("#242424", 0.34, { normalMap: relieve(24, 5, 5), normalScale: new THREE.Vector2(0.12, 0.12) });
  const negro = liso("#101010", 0.6);
  const M = new THREE.Group();
  scene.add(M);
  const P = 0.6, zf = P, alto = 0.9;
  // Muebles bajos: cuatro módulos.
  const x0 = -2.05, mods = [0.6, 0.9, 0.6, 0.75];
  const total = mods.reduce((a, b) => a + b);
  M.add(caja([total, 0.1, 0.5], negro, [x0 + total / 2, 0.05, 0.25]));
  M.add(caja([total, 0.76, 0.56], liso("#191512", 0.8), [x0 + total / 2, 0.48, 0.28]));
  let x = x0;
  mods.forEach((w, i) => {
    const alturas = i === 1 ? [0.755] : i === 3 ? [0.18, 0.285, 0.285] : [0.755];
    let y = 0.86;
    for (const a of alturas) {
      const hojas = i === 1 ? 2 : 1;
      for (let k = 0; k < hojas; k++) M.add(tabla([w / hojas - 0.004, a - 0.004, 0.022], alturas.length > 1 ? 0 : 1, roble, [x + (w / hojas) * (k + 0.5), y - a / 2 - 0.022, zf - 0.02]));
      y -= a + 0.0025;
    }
    x += w;
  });
  M.add(caja([total + 0.02, 0.03, 0.64], piedra, [x0 + total / 2, 0.905, 0.32], [0, 0, 0], 0.002));
  M.add(caja([total + 0.02, 0.56, 0.018], piedra, [x0 + total / 2, 1.2, 0.01], [0, 0, 0], 0.001));
  // Balda.
  M.add(tabla([total - 0.1, 0.036, 0.24], 0, roble, [x0 + total / 2, 1.5, 0.12]));
  // Columnas.
  const xc = x0 + total, wc = 0.62, hc = 2.32;
  M.add(caja([wc * 2, 0.1, 0.5], negro, [xc + wc, 0.05, 0.25]));
  M.add(tabla([0.022, hc - 0.1, 0.62], 1, roble, [xc + 0.011, 0.1 + (hc - 0.1) / 2, 0.31]));
  M.add(tabla([0.022, hc - 0.1, 0.62], 1, roble, [xc + wc * 2 + 0.011, 0.1 + (hc - 0.1) / 2, 0.31]));
  M.add(caja([wc * 2, hc - 0.1, 0.56], liso("#191512", 0.8), [xc + wc, 0.1 + (hc - 0.1) / 2, 0.28]));
  M.add(tabla([wc * 2 + 0.022, 0.022, 0.62], 0, roble, [xc + wc + 0.011, hc, 0.31]));
  const col = (cx, y, a) => M.add(tabla([wc - 0.014, a - 0.004, 0.022], 1, roble, [cx, y + a / 2, zf - 0.005]));
  col(xc + 0.018 + wc / 2, 0.12, 0.66); col(xc + 0.018 + wc / 2, 1.39, 0.9);
  const horno = liso("#0a0a0a", 0.12, { clearcoat: 1 });
  M.add(caja([wc - 0.02, 0.596, 0.03], horno, [xc + 0.018 + wc / 2, 1.085, zf - 0.006], [0, 0, 0], 0.004));
  M.add(caja([wc - 0.14, 0.014, 0.02], acero(), [xc + 0.018 + wc / 2, 1.33, zf + 0.03], [0, 0, 0], 0.006));
  col(xc + 0.014 + wc * 1.5, 0.12, 1.26); col(xc + 0.014 + wc * 1.5, 1.39, 0.9);
  // Grifo y placa.
  const gx = x0 + 1.05;
  const cano = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.26, 0], [0, 0.34, 0.03], [0, 0.365, 0.09], [0, 0.34, 0.16], [0, 0.29, 0.175]].map((p) => new THREE.Vector3(...p)));
  M.add(malla(new THREE.TubeGeometry(cano, 60, 0.0115, 18), metalNegro(), [gx, 0.92, 0.1]));
  M.add(caja([0.52, 0.004, 0.36], liso("#060606", 0.2), [gx, 0.9205, 0.36], [0, 0, 0], 0.002));
  M.add(caja([0.58, 0.006, 0.5], liso("#050505", 0.08), [x0 + 2.47, 0.923, 0.34], [0, 0, 0], 0.002));

  const luces = [];
  if (!soloPlano) {
    scene.add(plano(9, 5, yeso("#d8d3c9"), [0, 2, 0]));
    const suelo = madera("roble", { semilla: 11, brillo: 0.55, tono: "#b9b1a6", tabla: 0.15 });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) scene.add(malla(tablon([2.39, 0.02, 1.2], 0, 30 + i * 5 + j, 1, 0.0003), suelo, [-4.8 + i * 2.4 + (j % 2) * 0.6, -0.01, 0.6 + j * 1.2]));
    scene.add(plano(7, 5, yeso("#d8d3c9"), [-3.3, 2.5, 3], [0, Math.PI / 2, 0]));
    const y = 1.518;
    scene.add(jarron(0.24, liso("#e4dfd5", 0.8), [x0 + 0.35, y, 0.12]));
    scene.add(cuenco(0.1, 0.075, liso("#2a2a2a", 0.4), [x0 + 0.78, y, 0.12]), cuenco(0.085, 0.065, liso("#cfc8bb", 0.7), [x0 + 1.05, y, 0.12]));
    for (let i = 0; i < 4; i++) scene.add(torno([[0, 0], [0.032, 0], [0.036, 0.02], [0.037, 0.085], [0.034, 0.085], [0.033, 0.02], [0, 0.01]], liso(i % 2 ? "#d5cfc3" : "#77736c", 0.65), [x0 + 1.55 + i * 0.1, y, 0.12]));
    const l = libros(0.34, 0.25, [x0 + 2.25, y, 0.13], 12);
    scene.add(l);
    const v = jarron(0.2, liso("#8f8a80", 0.8), [x0 + 0.32, 0.92, 0.26]);
    const r = ramaOlivo(0.42, 21, 5);
    r.position.set(x0 + 0.32, 1.05, 0.26);
    scene.add(v, r);
    const nogal = madera("nogal", { semilla: 6, brillo: 0.5 });
    scene.add(malla(tablon([0.24, 0.38, 0.02], 1, 41, 1, 0.009), nogal, [x0 + 1.72, 1.108, 0.075], [-0.13, 0, 0.0]));
    scene.add(malla(tablon([0.3, 0.26, 0.018], 1, 43, 1, 0.008), madera("haya", { semilla: 3 }), [x0 + 1.86, 1.05, 0.115], [-0.13, 0, 0.0]));
    scene.add(cuenco(0.13, 0.085, liso("#dcd6ca", 0.6), [x0 + 0.72, 0.92, 0.4]));
    for (const [a, b, c] of [[0, 0, 0.06], [0.066, 0.02, 0.072], [-0.055, 0.035, 0.07], [0.01, -0.062, 0.07], [0.006, 0.01, 0.125], [-0.07, -0.03, 0.074]]) scene.add(naranja(0.036, [x0 + 0.72 + a, 0.92 + c, 0.4 + b]));
    const ventana = luz("#dfeaf5", 17, 2.4, 2.2, [-3.1, 1.75, 2.1], [0.6, 0.9, 0.5]);
    const relleno = luz("#fff4e6", 3.2, 4, 2, [0.5, 3.4, 4.5], [0, 0.8, 0]);
    const tira = luz("#ffd9a8", 34, total - 0.3, 0.02, [x0 + total / 2, 1.478, 0.2], [x0 + total / 2, 0.9, 0.16]);
    luces.push(ventana, relleno, tira);
    luces.forEach((q) => scene.add(q));
    luces.push(sol(scene, { pos: [-6.4, 4.2, 6.2], hacia: [-0.4, 1.3, 0.2], fuerza: 4200, tam: 0.2, a: 0.42, hueco: [1.7, 1.9], cols: 3 }));
  }
  return { scene, luces, mueble: M, ambiente: ambiente(scene, "#f2ede4", soloPlano ? 1 : 0.32), camaras: { principal: camara([0.0, 1.42, 6.2], [0.0, 1.2, 0], 29.6) } };
}

function prenda(alto, color, semilla, ancho = 0.21, grosor = 0.026) {
  const r = azarCon(semilla), nt = 46, na = 64;
  const g = new THREE.PlaneGeometry(1, 1, na, nt), p = g.attributes.position;
  const f = [r() * 6, r() * 6, r() * 6], n1 = 3 + Math.floor(r() * 3);
  for (let j = 0; j <= nt; j++) for (let i = 0; i <= na; i++) {
    const t = j / nt, a = (i / na) * Math.PI * 2;
    const hombro = Math.min(1, t / 0.09);
    const w = (0.035 + (ancho - 0.035) * Math.pow(hombro, 0.75)) * (1 + t * 0.12);
    const d = grosor * (0.55 + 0.75 * t) * (0.6 + 0.4 * hombro);
    const onda = Math.sin(a * n1 + f[0] + t * 1.4) * 0.35 * t + Math.sin(a * (n1 + 3) + f[1]) * 0.2 * t;
    p.setXYZ(j * (na + 1) + i, Math.cos(a) * d * (1 + onda) + Math.sin(t * 3 + f[2]) * 0.006, -t * alto, Math.sin(a) * w * (1 + onda * 0.06));
  }
  g.computeVertexNormals();
  return new THREE.Mesh(g, liso(color, 0.95, { side: THREE.DoubleSide, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(color) }));
}
function pilaRopa(n, w, d, pos, tonos, semilla) {
  const r = azarCon(semilla), g = new THREE.Group();
  let y = 0;
  for (let i = 0; i < n; i++) {
    const e = 0.035 + r() * 0.02;
    g.add(caja([w * (0.95 + r() * 0.08), e, d], liso(tonos[i % tonos.length], 0.95), [(r() - 0.5) * 0.01, y + e / 2, 0], [0, (r() - 0.5) * 0.05, 0], e * 0.42));
    y += e * 0.97;
  }
  g.position.set(...pos);
  return g;
}

function armario() {
  const scene = new THREE.Scene();
  const mat = madera("nogal", { semilla: 8, brillo: 0.5, tono: "#f4f5f6" });
  const W = 2.4, H = 2.4;
  scene.add(plano(9, 5, yeso("#b9b3a8"), [0, 2, -0.31]));
  const suelo = madera("roble", { semilla: 15, brillo: 0.5, tono: "#a79f94" });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) scene.add(malla(tablon([2.39, 0.02, 1.2], 0, 60 + i * 5 + j, 1, 0.0003), suelo, [-3.6 + i * 2.4 + (j % 2) * 0.7, -0.01, 0.2 + j * 1.2]));
  scene.add(mueble({ tipo: "armario", madera: "nogal", ancho: W * 100, alto: H * 100, fondo: 60, extra: 4 }, mat, metalNegro(), [0, 0, 0], { abiertos: { 0: 0.92, 1: 0.98, 2: 0.97, 3: 0.9 } }));
  const tonos = ["#d8d2c6", "#a9a296", "#3b3d40", "#6f6a61", "#c7bba6", "#23262b", "#8a7f6f", "#e2ddd3", "#4e5648", "#b7ada0", "#2f2c2a"];
  const r = azarCon(31);
  let x = -1.08;
  for (let i = 0; i < 12; i++) {
    const largo = i < 7 ? 0.86 + r() * 0.12 : 1.06 + r() * 0.1;
    const g = prenda(largo, tonos[i % tonos.length], 50 + i);
    g.position.set(x, H - 0.555, -0.02);
    g.rotation.y = (r() - 0.5) * 0.16;
    scene.add(g);
    scene.add(malla(new THREE.TorusGeometry(0.019, 0.0018, 8, 24, Math.PI * 1.3), acero(), [x, H - 0.485, -0.01], [0, Math.PI / 2, 0]));
    scene.add(malla(new THREE.CylinderGeometry(0.0018, 0.0018, 0.06, 8), acero(), [x, H - 0.53, -0.01]));
    x += 0.075 + r() * 0.028;
  }
  const z0 = 0.07, tramo = H - 0.38 - z0;
  const yb = (k) => z0 + (tramo * k) / 5 + 0.0105;
  const claros = ["#d9d3c8", "#bcb4a6", "#e4dfd6"], oscuros = ["#3a3b3d", "#6b665e", "#25272a"];
  scene.add(pilaRopa(5, 0.34, 0.36, [0.3, yb(4), 0], claros, 1), pilaRopa(4, 0.33, 0.36, [0.78, yb(4), 0], oscuros, 2));
  scene.add(pilaRopa(4, 0.34, 0.36, [0.32, yb(3), 0], oscuros, 3), pilaRopa(6, 0.33, 0.36, [0.82, yb(3), 0], claros, 4));
  scene.add(caja([0.42, 0.24, 0.38], liso("#8d8171", 0.95), [0.33, yb(2) + 0.12, 0.02], [0, 0, 0], 0.012), pilaRopa(5, 0.33, 0.36, [0.82, yb(2), 0], ["#a59c8d", "#d9d3c8"], 5));
  scene.add(caja([0.42, 0.24, 0.38], liso("#8d8171", 0.95), [0.33, yb(1) + 0.12, 0.02], [0, 0, 0], 0.012), caja([0.42, 0.24, 0.38], liso("#8d8171", 0.95), [0.84, yb(1) + 0.12, 0.02], [0, 0, 0], 0.012));
  const luces = [
    luz("#e9eff5", 34, 2, 2.2, [-3, 1.8, 3.4], [0, 1.2, 0]),
    luz("#fff1df", 9, 3, 2, [1.0, 2.6, 4.8], [0, 1, 0]),
    luz("#ffdcae", 90, 2.2, 0.02, [0, H - 0.04, 0.24], [0, 0.6, -0.1]),
  ];
  luces.forEach((l) => scene.add(l));
  return { scene, luces, ambiente: ambiente(scene, "#efe9df", 0.2), camaras: { principal: camara([0.0, 1.38, 5.3], [0.0, 1.2, 0], 36.5) } };
}

function libreria() {
  const scene = new THREE.Scene();
  const mat = madera("roble", { semilla: 9, brillo: 0.5 });
  scene.add(plano(10, 5, yeso("#93928c"), [0, 2, -0.16]));
  const suelo = madera("nogal", { semilla: 16, brillo: 0.42, tono: "#cfc8c0" });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) scene.add(malla(tablon([2.39, 0.02, 1.2], 0, 90 + i * 5 + j, 1, 0.0003), suelo, [-4.8 + i * 2.4 + (j % 2) * 0.8, -0.01, 0.4 + j * 1.2]));
  const W = 2.8, H = 2.3, n = 5, t = 0.026, cols = 3, hueco = (W - t * 4) / 3, libre = H - 0.05 - t * 2;
  scene.add(mueble({ tipo: "estanteria", madera: "roble", ancho: 280, alto: 230, fondo: 30, extra: n }, mat, metalNegro(), [0.25, 0, 0]));
  const y = (i) => (i === 0 ? 0.05 + t : 0.05 + t + (libre * i) / (n + 1) + t * 0.45);
  const x = (c) => 0.25 - W / 2 + t + c * (hueco + t);
  const a = libre / (n + 1) - 0.05;
  const L = (c, i, desde, largo, s) => scene.add(libros(largo, a, [x(c) + desde, y(i), 0.02], s));
  L(0, 5, 0.02, 0.52, 1); L(1, 5, 0.42, 0.44, 2); L(2, 5, 0.02, 0.3, 3);
  L(0, 4, 0.3, 0.55, 4); L(1, 4, 0.02, 0.82, 5); L(2, 4, 0.4, 0.46, 6);
  L(0, 3, 0.02, 0.4, 7); L(2, 3, 0.02, 0.62, 8);
  L(1, 2, 0.02, 0.5, 9); L(2, 2, 0.45, 0.4, 10); L(0, 2, 0.4, 0.45, 11);
  L(0, 1, 0.02, 0.7, 12); L(1, 1, 0.3, 0.55, 13); L(2, 1, 0.02, 0.35, 14);
  scene.add(jarron(0.24, liso("#d9d3c8", 0.8), [x(1) + 0.2, y(5), 0.02]), cuenco(0.12, 0.09, liso("#1c1c1c", 0.4), [x(2) + 0.6, y(5), 0.02]));
  scene.add(jarron(0.2, liso("#2a2a2a", 0.5), [x(0) + 0.15, y(4), 0.02]), pilaLibros(4, [x(2) + 0.18, y(4), 0.0], 8));
  const v = jarron(0.17, liso("#cfc7ba", 0.8), [x(1) + 0.45, y(3), 0.03]);
  const r = ramaOlivo(0.26, 33, 5); r.position.set(x(1) + 0.45, y(3) + 0.1, 0.03);
  scene.add(v, r, pilaLibros(3, [x(0) + 0.65, y(3), 0], 9), cuenco(0.1, 0.07, liso("#d5cec1", 0.7), [x(0) + 0.18, y(2), 0.02]));
  scene.add(pilaLibros(5, [x(1) + 0.72, y(2), 0], 10), jarron(0.22, liso("#7a5a45", 0.8), [x(2) + 0.2, y(2), 0.02]), pilaLibros(3, [x(2) + 0.65, y(1), 0], 11));
  for (const c of [0, 1, 2]) scene.add(caja([0.4, 0.26, 0.24], liso("#a39a8a", 0.95), [x(c) + 0.24, y(0) + 0.13, 0.01], [0, 0, 0], 0.012), caja([0.4, 0.26, 0.24], liso("#a39a8a", 0.95), [x(c) + 0.67, y(0) + 0.13, 0.01], [0, 0, 0], 0.012));
  // Lámpara de pie.
  const neg = metalNegro();
  scene.add(malla(new THREE.CylinderGeometry(0.15, 0.15, 0.016, 64), neg, [-1.65, 0.008, 0.35]), malla(new THREE.CylinderGeometry(0.008, 0.008, 1.5, 24), neg, [-1.65, 0.75, 0.35]));
  scene.add(malla(new THREE.CylinderGeometry(0.13, 0.19, 0.24, 64, 1, true), liso("#e6dccb", 0.95, { side: THREE.DoubleSide, emissive: "#ffcf96", emissiveIntensity: 0.55 }), [-1.65, 1.58, 0.35]));
  const luces = [
    luz("#e4ecf4", 24, 2.2, 2.2, [-3.6, 1.8, 3.4], [0.2, 1.1, 0]),
    luz("#fff1df", 5, 3, 2, [1.5, 3.2, 4.2], [0, 1, 0]),
    luz("#ffc98a", 60, 0.16, 0.16, [-1.65, 1.5, 0.35], [-1.65, 0, 0.35]),
  ];
  luces.forEach((l) => scene.add(l));
  luces.push(sol(scene, { pos: [-5.6, 3.9, 6.6], hacia: [0.1, 1.2, 0], fuerza: 5200, tam: 0.2, a: 0.42, hueco: [1.7, 1.9], cols: 3 }));
  return { scene, luces, ambiente: ambiente(scene, "#e9ecef", 0.16), camaras: { principal: camara([-0.1, 1.32, 5.4], [-0.1, 1.16, 0], 28.5) } };
}

function mesa() {
  const scene = new THREE.Scene();
  const mat = madera("roble", { semilla: 14, brillo: 0.44 });
  scene.add(plano(12, 5, yeso("#cfc9bd"), [0, 2, -1.5]));
  const suelo = liso("#8f8b84", 0.5, { normalMap: relieve(6, 9, 3), normalScale: new THREE.Vector2(0.12, 0.12) });
  scene.add(plano(14, 10, suelo, [0, 0, 2], [-Math.PI / 2, 0, 0]));
  scene.add(mueble({ tipo: "mesa", madera: "roble", ancho: 220, alto: 75, fondo: 92, extra: 4 }, mat, metalNegro(), [0, 0, 0]));
  const banco = (z) => {
    const g = new THREE.Group();
    g.add(tabla([1.7, 0.036, 0.32], 0, mat, [0, 0.432, 0]));
    for (const s of [-1, 1]) g.add(tabla([0.036, 0.41, 0.28], 1, mat, [s * 0.68, 0.207, 0]));
    g.add(tabla([1.32, 0.07, 0.022], 0, mat, [0, 0.36, 0]));
    g.position.set(0.05, 0, z);
    return g;
  };
  scene.add(banco(0.72), banco(-0.72));
  scene.add(cuenco(0.17, 0.1, liso("#e0dace", 0.65), [0.28, 0.75, 0.0]));
  for (const [a, b, c] of [[0, 0, 0.055], [0.075, 0.02, 0.06], [-0.06, 0.05, 0.06], [0.015, -0.075, 0.06], [-0.07, -0.035, 0.062], [0.01, 0.012, 0.122]]) scene.add(naranja(0.039, [0.28 + a, 0.75 + c, b]));
  scene.add(jarron(0.27, liso("#33302d", 0.6), [-0.28, 0.75, -0.08]));
  const r = ramaOlivo(0.6, 17, 6); r.position.set(-0.28, 0.93, -0.08); scene.add(r);
  scene.add(cuenco(0.075, 0.05, liso("#3a3734", 0.5), [0.66, 0.75, 0.2]));
  // Lámpara.
  const neg = liso("#141414", 0.45, { side: THREE.DoubleSide });
  scene.add(torno([[0.012, 0.21], [0.03, 0.205], [0.05, 0.17], [0.15, 0.08], [0.24, 0]], neg, [0.1, 1.66, 0]));
  scene.add(malla(new THREE.CylinderGeometry(0.0028, 0.0028, 2, 10), neg, [0.1, 2.86, 0]));
  const luces = [
    luz("#dfe9f3", 12, 2.4, 2.2, [-4, 1.9, 1.6], [0.2, 0.7, 0]),
    luz("#fff1df", 2.4, 4, 2, [1.5, 3.4, 4.6], [0, 0.7, 0]),
    luz("#ffcf94", 70, 0.16, 0.16, [0.1, 1.72, 0], [0.1, 0, 0]),
  ];
  luces.forEach((l) => scene.add(l));
  luces.push(sol(scene, { pos: [-7, 4.6, 4.2], hacia: [0.4, 1.15, -1.3], fuerza: 5600, tam: 0.18, a: 0.4, hueco: [1.7, 1.7], cols: 3 }));
  return { scene, luces, ambiente: ambiente(scene, "#f1ece3", 0.26), camaras: { principal: camara([2.0, 1.55, 4.5], [0.02, 0.83, -0.05], 29) } };
}

function puerta() {
  const scene = new THREE.Scene();
  const nogal = madera("nogal", { semilla: 12, brillo: 0.46, tono: "#f4f5f6" });
  const w = 0.86, h = 2.12, g = 0.16;
  const muro = yeso("#6d6a64");
  const pared = (tw, th, x, y) => { const m = malla(new THREE.BoxGeometry(tw, th, g), muro, [x, y, -g / 2]); scene.add(m); };
  pared(4, 4, -w / 2 - 2, 2); pared(4, 4, w / 2 + 2, 2); pared(w, 2, 0, h + 1);
  scene.add(plano(10, 12, liso("#a19c93", 0.36, { normalMap: relieve(6, 9, 3), normalScale: new THREE.Vector2(0.08, 0.08) }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  // Cerco y tapajuntas.
  for (const s of [-1, 1]) scene.add(tabla([0.03, h, g + 0.02], 1, nogal, [s * (w / 2 - 0.015), h / 2, -g / 2]), tabla([0.07, h + 0.07, 0.014], 1, nogal, [s * (w / 2 + 0.032), (h + 0.07) / 2, 0.007]));
  scene.add(tabla([w - 0.06, 0.03, g + 0.02], 0, nogal, [0, h - 0.015, -g / 2]), tabla([w + 0.134, 0.07, 0.014], 0, nogal, [0, h + 0.035, 0.0072]));
  // Hoja entreabierta hacia dentro, de lamas verticales.
  const hoja = new THREE.Group();
  const wh = w - 0.066, hh = h - 0.036, lamas = 6;
  for (let i = 0; i < lamas; i++) hoja.add(tabla([wh / lamas - 0.003, hh, 0.038], 1, nogal, [(wh * (i + 0.5)) / lamas, hh / 2, 0]));
  hoja.add(caja([wh - 0.01, hh - 0.01, 0.024], liso("#15100d", 0.9), [wh / 2, hh / 2, 0]));
  hoja.add(malla(new THREE.CylinderGeometry(0.011, 0.011, 0.5, 24), metalNegro(), [wh - 0.07, 1.05, 0.06]));
  for (const s of [-1, 1]) hoja.add(malla(new THREE.CylinderGeometry(0.007, 0.007, 0.045, 16), metalNegro(), [wh - 0.07, 1.05 + s * 0.19, 0.038], [Math.PI / 2, 0, 0]));
  hoja.position.set(-w / 2 + 0.033, 0.005, -0.045);
  hoja.rotation.y = 0.98;
  scene.add(hoja);
  // Habitación del fondo, iluminada.
  scene.add(plano(6, 4, yeso("#d8d0c2"), [0, 2, -3.2]), plano(3.1, 4, yeso("#d8d0c2"), [1.5, 2, -1.7], [0, -Math.PI / 2, 0]));
  const v = jarron(0.42, liso("#cfc7ba", 0.8), [0.24, 0, -2.6]);
  const r = ramaOlivo(0.95, 44, 6); r.position.set(0.24, 0.3, -2.6);
  scene.add(v, r);
  const luces = [
    luz("#ffe3bd", 26, 1.3, 1.6, [-1.6, 2.7, -1.6], [0.7, 0.4, -1.4]),
    luz("#ffe0b5", 900, 0.22, 0.22, [-0.15, 2.7, -2.9], [0.35, 0, 1.0]),
    luz("#e3ebf3", 15, 1.6, 1.8, [-2.4, 2.4, 2.6], [0.1, 1, 0]),
  ];
  luces.forEach((l) => scene.add(l));
  return { scene, luces, ambiente: ambiente(scene, "#dfe6ee", 0.05), camaras: { principal: camara([0.3, 1.3, 4.5], [0.06, 1.05, 0], 34) } };
}

/** UV en metros para cualquier geometría sin índice, con la veta en el eje `fibra`. */
function uvMadera(geo, fibra, area, semilla) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), r = azarCon(semilla), du = r(), dv = 0.33 + (r() - 0.5) * 0.36;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c);
    const n = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)], cara = n.indexOf(Math.max(...n)), testa = cara === fibra;
    const eu = testa ? (fibra + 1) % 3 : fibra, ev = 3 - cara - eu;
    for (let k = 0; k < 3; k++) {
      a.fromBufferAttribute(p, i + k);
      uv[(i + k) * 2] = (a.getComponent(eu) / area[0]) * (testa ? 0.1 : 1) + du;
      uv[(i + k) * 2 + 1] = a.getComponent(ev) / area[1] + dv + (2 - cara) * 0.17;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

function viruta(largo, ancho, vueltas, radio, mat, pos, giro) {
  const g = new THREE.PlaneGeometry(1, 1, 160, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) + 0.5, s = p.getY(i), a = t * vueltas * Math.PI * 2, r = radio * (1 - 0.45 * t);
    p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, s * ancho + t * largo * 0.35);
  }
  g.computeVertexNormals();
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.4, uv.getY(i) * 0.08 + 0.3);
  return malla(g, mat, pos, giro);
}

/** Primer plano de una cola de milano a medio encajar. */
function ensamble() {
  const scene = new THREE.Scene();
  const area = [0.8, 0.4];
  const op = { area, ancho: 4096, alto: 2048, tabla: 0.4, relieve: 0.4 };
  const nogal = madera("nogal", { ...op, semilla: 21, brillo: 0.44 });
  const fresno = madera("fresno", { ...op, semilla: 7, brillo: 0.5 });
  const t = 0.02, H = 0.17, n = 4, largo = 0.36;
  const paso = H / n, wA = paso * 0.68, wB = paso * 0.46; // ancho de la cola en la punta y en la base
  const bisel = { bevelEnabled: true, bevelThickness: 0.0004, bevelSize: 0.0004, bevelOffset: -0.0004, bevelSegments: 1 };
  const colas = new THREE.Shape();
  colas.moveTo(-largo, -H / 2); colas.lineTo(-t, -H / 2);
  for (let i = 0; i < n; i++) {
    const c = -H / 2 + paso * (i + 0.5);
    colas.lineTo(-t, c - wB / 2); colas.lineTo(0, c - wA / 2); colas.lineTo(0, c + wA / 2); colas.lineTo(-t, c + wB / 2);
  }
  colas.lineTo(-t, H / 2); colas.lineTo(-largo, H / 2); colas.closePath();
  const A = uvMadera(new THREE.ExtrudeGeometry(colas, { depth: t - 0.0008, ...bisel }), 0, area, 3);
  const pieza = malla(A, nogal, [0, 0, -t + 0.0004 + 0.0135]);
  scene.add(pieza);
  // Pasadores: el negativo de las colas.
  const partes = [new RoundedBoxGeometry(t, H, 0.4, 1, 0.0005).toNonIndexed().translate(-t / 2, 0, -t - 0.2)];
  for (let i = 0; i <= n; i++) {
    const c = -H / 2 + paso * i, s = new THREE.Shape(), k = 0.0002;
    const bA = i === 0 ? c : c - paso / 2 + wB / 2 + k, bB = i === 0 ? c : c - paso / 2 + wA / 2 + k;
    const aA = i === n ? c : c + paso / 2 - wB / 2 - k, aB = i === n ? c : c + paso / 2 - wA / 2 - k;
    s.moveTo(-t, bA); s.lineTo(0, bB); s.lineTo(0, aB); s.lineTo(-t, aA); s.closePath();
    const e = new THREE.ExtrudeGeometry(s, { depth: t - 0.0008, ...bisel }).translate(0, 0, -t + 0.0004);
    partes.push(e.index ? e.toNonIndexed() : e);
  }
  for (const q of partes) for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k);
  scene.add(malla(uvMadera(mergeGeometries(partes), 2, area, 5), fresno));
  // Banco.
  const banco = madera("nogal", { semilla: 4, brillo: 0.6, tono: "#77787a" });
  for (let i = -3; i < 3; i++) scene.add(malla(tablon([2.2, 0.06, 0.3], 0, 70 + i, 1, 0.002), banco, [0, -H / 2 - 0.0305, i * 0.302]));
  scene.add(plano(6, 3, liso("#1c1c1c", 0.9), [0, 0.8, -1.6]));
  const suelto = madera("fresno", { semilla: 7, brillo: 0.6 });
  suelto.side = THREE.DoubleSide;
  const y = -H / 2;
  scene.add(viruta(0.09, 0.018, 2.6, 0.017, suelto, [0.085, y + 0.0175, 0.075], [0, 0.7, 0]));
  scene.add(viruta(0.07, 0.016, 2.1, 0.013, suelto, [0.15, y + 0.0135, -0.03], [0, -0.5, 0]));
  scene.add(viruta(0.08, 0.02, 1.8, 0.02, suelto, [0.02, y + 0.0205, 0.12], [0, 2.1, 0]));
  // Formón.
  const f = new THREE.Group();
  f.add(malla(new RoundedBoxGeometry(0.12, 0.004, 0.02, 2, 0.0006), acero(), [0.06, 0, 0]));
  f.add(torno([[0, 0], [0.009, 0], [0.0105, 0.01], [0.0125, 0.05], [0.0145, 0.09], [0.0135, 0.118], [0, 0.122]], madera("nogal", { semilla: 3 }), [0, 0, 0]));
  f.children[1].rotation.z = Math.PI / 2;
  f.position.set(0.12, y + 0.013, -0.13);
  f.rotation.y = -0.45;
  scene.add(f);
  const luces = [
    luz("#ffeeda", 42, 0.3, 0.3, [0.75, 0.62, 0.05], [-0.02, 0, 0]),
    luz("#e4ecf4", 6, 1, 0.8, [-0.6, 0.9, 1.1], [0, 0, 0]),
    luz("#ffe8cc", 16, 0.6, 0.3, [-0.7, 0.7, -0.7], [0, 0, 0]),
  ];
  luces.forEach((l) => scene.add(l));
  return { scene, luces, ambiente: ambiente(scene, "#dfe4ea", 0.05), camaras: { principal: camara([0.36, 0.2, 0.44], [-0.03, -0.012, -0.012], 24) } };
}

/** Muestrario de maderas en abanico. */
function muestras() {
  const scene = new THREE.Scene();
  const banco = madera("nogal", { semilla: 18, brillo: 0.55, tono: "#8d8f92" });
  for (let i = -4; i < 4; i++) scene.add(malla(tablon([2.3, 0.04, 0.3], 0, 80 + i, 1, 0.001), banco, [0, -0.02, i * 0.3]));
  const op = { area: [0.8, 0.4], ancho: 3072, alto: 1536, tabla: 0.4, relieve: 0.4 };
  ["nogal", "roble", "haya", "fresno", "pino"].forEach((id, i) => {
    const s = new THREE.Shape(), L = 0.3, W = 0.085, r = 0.008;
    s.moveTo(-0.03 + r, -W / 2); s.lineTo(L - r, -W / 2); s.quadraticCurveTo(L, -W / 2, L, -W / 2 + r); s.lineTo(L, W / 2 - r);
    s.quadraticCurveTo(L, W / 2, L - r, W / 2); s.lineTo(-0.03 + r, W / 2); s.quadraticCurveTo(-0.03, W / 2, -0.03, W / 2 - r); s.lineTo(-0.03, -W / 2 + r); s.quadraticCurveTo(-0.03, -W / 2, -0.03 + r, -W / 2);
    const o = new THREE.Path(); o.absarc(0, 0, 0.0075, 0, Math.PI * 2); s.holes.push(o);
    const g = uvMadera(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelOffset: -0.001, bevelSegments: 2, curveSegments: 24 }), 0, op.area, 12 + i);
    const m = malla(g, madera(id, { ...op, semilla: 30 + i, brillo: 0.42 }), [-0.17, 0.001 + i * 0.0165, 0.12], [-Math.PI / 2, 0, 0.98 - i * 0.36]);
    m.rotation.set(-Math.PI / 2, 0, -0.42 + i * 0.36);
    scene.add(m);
  });
  scene.add(malla(new THREE.CylinderGeometry(0.0055, 0.0055, 0.1, 32), acero(), [-0.17, 0.05, 0.12]), malla(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 64), acero(), [-0.17, 0.0865, 0.12]));
  const luces = [
    luz("#ffeeda", 75, 0.34, 0.34, [-0.85, 0.6, -0.55], [0, 0, 0]),
    luz("#dfe9f3", 5, 1.2, 0.8, [0.7, 1.2, 0.8], [0, 0, 0]),
  ];
  luces.forEach((l) => scene.add(l));
  return { scene, luces, ambiente: ambiente(scene, "#dfe4ea", 0.06), camaras: { principal: camara([-0.01, 0.66, 0.62], [-0.02, 0.0, 0.055], 33) } };
}

/** Tablero de una sola madera visto de frente, con luz rasante. */
function tablero({ id = "roble", semilla = 40 } = {}) {
  const scene = new THREE.Scene();
  const area = [1.2, 0.6];
  const mat = madera(id, { semilla, area, ancho: 4096, alto: 2048, tabla: 0.2, brillo: 0.4, relieve: 0.55 });
  const r = azarCon(semilla + 3);
  for (let i = 0; i < 6; i++) {
    const w = 0.2, g = uvMadera(new RoundedBoxGeometry(w - 0.0006, 1.15, 0.02, 2, 0.0012), 1, area, 1);
    const uv = g.attributes.uv, dv = Math.floor(r() * 3) / 3 + 1 / 6, du = r() * 0.02;
    const p = g.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (p.getY(k) + 0.575) / area[0] + du, p.getX(k) / area[1] + ((i % 3) + 0.5) / 3);
    scene.add(malla(g, mat, [(i - 2.5) * w, 0, -0.01 + (r() - 0.5) * 0.0012]));
  }
  const luces = [luz("#fff3e4", 60, 0.35, 0.35, [-0.95, 0.75, 0.5], [0.05, -0.05, 0]), luz("#e9eff5", 5, 1.5, 1.5, [0.8, 0.2, 1.6], [0, 0, 0])];
  luces.forEach((l) => scene.add(l));
  return { scene, luces, ambiente: ambiente(scene, "#f2efe9", 0.35), camaras: { principal: camara([0, 0, 3], [0, 0, 0], 17.5) } };
}

/** Une secciones consecutivas ([x, puntos [y, z]]) en una sola pieza facetada. */
function solevado(anillos) {
  const v = [], quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
  const P = anillos.map(([x, pts]) => pts.map(([y, z, dx = 0]) => [x + dx, y, z]));
  for (let i = 0; i < P.length - 1; i++) for (let k = 0, n = P[i].length; k < n; k++) quad(P[i][k], P[i][(k + 1) % n], P[i + 1][(k + 1) % n], P[i + 1][k]);
  for (const [p, giro] of [[P[0], 1], [P[P.length - 1], 0]]) for (let k = 1; k < p.length - 1; k++) v.push(...p[0], ...(giro ? [...p[k + 1], ...p[k]] : [...p[k], ...p[k + 1]]));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(v), 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Objetos sueltos vistos desde arriba, para recortarlos con su sombra (ver calco.mjs).
 * `modo`: "color" (objeto y sombra), "fondo" (solo el suelo) o "mascara" (silueta).
 */
function calco({ objeto = "lapiz", modo = "color" } = {}) {
  const scene = new THREE.Scene(), g = new THREE.Group();
  if (objeto === "lapiz") {
    const r = azarCon(9), W = 0.0072, H = 0.0038, k = 0.0024;
    const oct = [[H, -W + k], [H, W - k], [H - k * 0.7, W], [-H + k * 0.7, W], [-H, W - k], [-H, -W + k], [-H + k * 0.7, -W], [H - k * 0.7, -W]];
    const esc = (sy, sz) => oct.map(([y, z]) => [y * sy, z * sz]);
    const corte = oct.map(([y, z]) => [y, z, (r() - 0.35) * 0.007]); // el filo de la navaja no corta la pintura recto
    const area = [0.2, 0.1], palo = madera("haya", { area, ancho: 2048, alto: 1024, tabla: 0.1, semilla: 5, brillo: 0.6 });
    g.add(malla(solevado([[0.036, corte], [0.112, oct]]), liso("#a90f1a", 0.34, { clearcoat: 0.6, clearcoatRoughness: 0.2 })));
    g.add(malla(solevado([[0.112, oct], [0.128, oct]]), liso("#101010", 0.36, { clearcoat: 0.5, clearcoatRoughness: 0.25 })));
    g.add(malla(uvMadera(solevado([[0.0095, esc(0.4, 0.34)], [0.036, corte]]), 0, area, 6), palo));
    g.add(malla(uvMadera(solevado([[0.128, oct], [0.1284, esc(0.96, 0.98)]]), 0, area, 8), palo));
    g.add(malla(solevado([[0, esc(0.12, 0.24)], [0.0095, esc(0.4, 0.34)]]), liso("#1b1b1d", 0.42, { metalness: 0.35 })));
    g.position.set(-0.037, H, 0.047);
    g.rotation.y = 1.0;
  } else {
    const mat = madera("fresno", { semilla: 7, brillo: 0.55, relieve: 0.5 });
    mat.side = THREE.DoubleSide;
    const v = (largo, ancho, vueltas, radio, x, z, giro) => g.add(viruta(largo, ancho, vueltas, radio, mat, [x, radio, z], [0, giro, 0]));
    v(0.1, 0.02, 2.7, 0.0165, 0.012, -0.008, 0.95);
    v(0.075, 0.016, 2.2, 0.012, -0.03, 0.02, -0.6);
    v(0.06, 0.014, 1.7, 0.0105, 0.042, 0.026, 2.3);
    v(0.03, 0.009, 1.1, 0.0065, -0.008, 0.035, 0.2);
    v(0.024, 0.007, 0.8, 0.0055, -0.045, -0.02, 1.4);
  }
  const mascara = modo === "mascara";
  if (mascara) g.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshPhysicalMaterial({ color: "#000000", emissive: "#ffffff", roughness: 1, specularIntensity: 0, side: THREE.DoubleSide }); });
  if (modo !== "fondo") scene.add(g);
  scene.add(plano(3, 3, liso(mascara ? "#000000" : "#b9a58a", 1, { specularIntensity: 0 }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const luces = mascara ? [] : [luz("#fff1de", 34, 0.16, 0.16, [-0.42, 0.52, -0.3], [0, 0, 0]), luz("#e6edf5", 3, 1, 1, [0.5, 1.1, 0.6], [0, 0, 0])];
  luces.forEach((l) => scene.add(l));
  const alto = objeto === "lapiz" ? 0.13 : 0.1;
  const c = new THREE.PerspectiveCamera((Math.atan(alto / 2 / 1.5) * 360) / Math.PI, 1, 0.01, 10);
  c.position.set(0, 1.5, 0);
  c.up.set(0, 0, -1);
  c.lookAt(0, 0, 0);
  return { scene, luces, ambiente: mascara ? 0 : ambiente(scene, "#f2efe9", 0.3), camaras: { principal: c } };
}

export const decorados = { portada, cocina, armario, libreria, mesa, puerta, ensamble, muestras, tablero, calco };