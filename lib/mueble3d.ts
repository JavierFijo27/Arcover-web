import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Despiece, Pieza } from "./muebles";

/** Superficie que cubre una textura de madera: 2,4 m de veta por 1,2 m, en tablas de 15 cm. */
export const AREA = { largo: 2.4, ancho: 1.2, tabla: 0.15 };

function azar(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Tablón con cantos suavizados y la veta colocada en metros reales a lo largo de `fibra`. */
export function tablon(talla: [number, number, number], fibra: 0 | 1 | 2, semilla = 1, cono = 1, radio = 0.0022) {
  const r = Math.min(radio, Math.min(...talla) * 0.45);
  const base = new RoundedBoxGeometry(...talla, 2, r);
  const geo = base.index ? base.toNonIndexed() : base;
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 3) {
    n.set(0, 0, 0);
    for (let k = 0; k < 3; k++) n.add(p.fromBufferAttribute(nor, i + k));
    const a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const cara = a.indexOf(Math.max(...a));
    const testa = cara === fibra;
    const ejeU = testa ? (fibra + 1) % 3 : fibra;
    const ejeV = 3 - cara - ejeU;
    const s = semilla * 7.3 + cara * 2.1 + (n.getComponent(cara) > 0 ? 0.7 : 0);
    const largo = talla[ejeU];
    const ancho = talla[ejeV];
    const libreU = Math.max(0, 1 - largo / AREA.largo);
    // Las piezas estrechas salen de una sola tabla; las anchas empiezan en una junta.
    const tabla = Math.floor(azar(s + 3) * 8) * AREA.tabla;
    const dentro = ancho < AREA.tabla ? azar(s + 5) * (AREA.tabla - ancho) : 0;
    const v0 = Math.min(tabla + dentro, Math.max(0, AREA.ancho - ancho));
    for (let k = 0; k < 3; k++) {
      p.fromBufferAttribute(pos, i + k);
      const u = (p.getComponent(ejeU) + largo / 2) / AREA.largo;
      const w = (p.getComponent(ejeV) + ancho / 2 + v0) / AREA.ancho;
      uv[(i + k) * 2] = testa ? u * 0.12 + azar(s) * 0.8 : u + azar(s) * libreU;
      uv[(i + k) * 2 + 1] = w;
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));

  if (cono !== 1) {
    for (let i = 0; i < pos.count; i++) {
      const k = THREE.MathUtils.lerp(cono, 1, (pos.getY(i) + talla[1] / 2) / talla[1]);
      pos.setX(i, pos.getX(i) * k);
      pos.setZ(i, pos.getZ(i) * k);
    }
  }
  return geo;
}

export type Materiales = Record<Pieza["material"], THREE.Material>;

type Suelta = { nodo: THREE.Object3D; origen: THREE.Vector3; separacion: THREE.Vector3; orden: number };

/** Mueble montado, con puertas y cajones que se abren y piezas que se pueden separar. */
export class Mueble extends THREE.Group {
  readonly mallas: THREE.Mesh[] = [];
  readonly despiece: Despiece;
  private sueltas: Suelta[] = [];
  private grupos: THREE.Group[] = [];

  constructor(despiece: Despiece, materiales: Materiales) {
    super();
    this.despiece = despiece;
    const { piezas, moviles, ancho, alto, fondo } = despiece;

    this.grupos = moviles.map((m) => {
      const g = new THREE.Group();
      if (m.tipo === "puerta") g.position.set(m.bisagra[0], 0, m.bisagra[1]);
      this.add(g);
      return g;
    });

    piezas.forEach((p, i) => {
      const malla = new THREE.Mesh(tablon(p.talla, p.fibra, i + 1, p.cono, p.material === "metal" ? 0.003 : undefined), materiales[p.material]);
      malla.castShadow = malla.receiveShadow = true;
      malla.userData = { talla: p.talla, cono: p.cono };
      const grupo = p.movil === undefined ? this : this.grupos[p.movil];
      malla.position.set(...p.pos).sub(grupo === this ? new THREE.Vector3() : grupo.position);
      grupo.add(malla);
      this.mallas.push(malla);

      // Al separar el mueble, cada pieza se aleja del centro; los frentes, además, hacia delante.
      const [x, y, z] = p.pos;
      const delante = p.movil === undefined ? 0 : fondo * 0.9;
      this.sueltas.push({
        nodo: malla,
        origen: malla.position.clone(),
        separacion: new THREE.Vector3(x * 0.42, (y - alto / 2) * 0.62, (z / fondo) * fondo * 0.9 + delante),
        orden: Math.abs(x) / ancho,
      });
    });
  }

  /** 0 = cerrado, 1 = abierto. */
  abrir(cuanto: number) {
    this.despiece.moviles.forEach((m, i) => {
      const g = this.grupos[i];
      const k = THREE.MathUtils.smoothstep(cuanto * 1.35 - (i / this.grupos.length) * 0.35, 0, 1);
      if (m.tipo === "puerta") g.rotation.y = m.sentido * k * 1.72;
      else g.position.z = k * m.recorrido * (0.55 + 0.45 * (1 - (i % 3) / 3));
    });
  }

  /** 0 = montado, 1 = todas las piezas separadas. */
  separar(cuanto: number) {
    for (const { nodo, origen, separacion } of this.sueltas) {
      nodo.position.copy(origen).addScaledVector(separacion, cuanto);
    }
  }

  liberar() {
    for (const m of this.mallas) m.geometry.dispose();
    this.removeFromParent();
  }
}
