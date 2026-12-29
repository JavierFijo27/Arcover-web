/** Dibujo a línea de la cocina, con la misma cámara que la imagen terminada, y posición de sus cotas. */
import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { decorados } from "./decorados.js";

export async function plano({ ancho = 1920, alto = 1088, camara } = {}) {
  const d = decorados.cocina({ plano: true });
  const cam = camara ?? d.camaras.principal;
  cam.aspect = ancho / alto;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  d.mueble.updateMatrixWorld(true);

  const lienzo = document.createElement("canvas");
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, preserveDrawingBuffer: true });
  r.setSize(ancho * 2, alto * 2, false);
  const escena = new THREE.Scene();
  escena.background = new THREE.Color("#e6e8e8");
  const papel = new THREE.MeshBasicMaterial({ color: "#e6e8e8", polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
  const silueta = new THREE.MeshBasicMaterial({ color: "#0f0f0f", side: THREE.BackSide });
  const tinta = new LineMaterial({ color: "#0f0f0f", linewidth: 2.6 });

  d.mueble.traverse((m) => {
    if (!m.isMesh) return;
    const relleno = new THREE.Mesh(m.geometry, papel);
    relleno.applyMatrix4(m.matrixWorld);
    escena.add(relleno);
    if (m.geometry.type === "TubeGeometry") {
      const g = m.geometry.clone(), p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.0032, p.getY(i) + n.getY(i) * 0.0032, p.getZ(i) + n.getZ(i) * 0.0032);
      const s = new THREE.Mesh(g, silueta);
      s.applyMatrix4(m.matrixWorld);
      escena.add(s);
      return;
    }
    m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox, t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(t.x, t.y, t.z).translate(c.x, c.y, c.z));
    const l = new LineSegments2(new LineSegmentsGeometry().setPositions(e.attributes.position.array), tinta);
    l.applyMatrix4(m.matrixWorld);
    escena.add(l);
  });
  const suelo = new LineSegments2(new LineSegmentsGeometry().setPositions([-6, 0, 0, 6, 0, 0]), tinta);
  escena.add(suelo);
  r.render(escena, cam);

  const chico = document.createElement("canvas");
  chico.width = ancho; chico.height = alto;
  const x = chico.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.drawImage(lienzo, 0, 0, ancho, alto);
  const blob = await new Promise((q) => chico.toBlob(q, "image/png"));
  await fetch("/guardar/cocina-plano.png", { method: "POST", body: blob });

  const v = new THREE.Vector3();
  const P = (a, b, c) => { v.set(a, b, c).project(cam); return [Math.round(((v.x + 1) / 2) * ancho), Math.round(((1 - v.y) / 2) * alto)]; };
  const izq = -2.05, der = 2.062, z = 0.6;
  const cotas = [
    { a: P(izq, -0.13, z), b: P(der, -0.13, z), texto: "411 cm" },
    { a: P(der + 0.15, 0, z), b: P(der + 0.15, 2.33, z), texto: "233 cm" },
    { a: P(izq - 0.13, 0, z), b: P(izq - 0.13, 0.92, z), texto: "92 cm" },
  ];
  await fetch("/guardar/cotas-cocina.json", { method: "POST", body: JSON.stringify(cotas) });
  r.dispose();
  return cotas;
}
