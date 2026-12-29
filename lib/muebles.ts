/**
 * Definición paramétrica de los muebles. Medidas de entrada en centímetros; piezas en metros.
 * Origen en el suelo, en el centro del mueble; el frente mira hacia +Z.
 */
export const maderasIds = ["roble", "nogal", "fresno", "haya", "pino"] as const;
export type MaderaId = (typeof maderasIds)[number];

export const tiposIds = ["aparador", "estanteria", "mesa", "armario"] as const;
export type Tipo = (typeof tiposIds)[number];

export type Medida = "ancho" | "alto" | "fondo" | "extra";
export type Diseno = { tipo: Tipo; madera: MaderaId } & Record<Medida, number>;
export type Rango = { min: number; max: number; paso: number; inicial: number };

export const rangos: Record<Tipo, Record<Medida, Rango>> = {
  aparador: {
    ancho: { min: 80, max: 260, paso: 5, inicial: 180 },
    alto: { min: 50, max: 110, paso: 5, inicial: 75 },
    fondo: { min: 35, max: 60, paso: 5, inicial: 45 },
    extra: { min: 2, max: 5, paso: 1, inicial: 3 },
  },
  estanteria: {
    ancho: { min: 50, max: 320, paso: 5, inicial: 160 },
    alto: { min: 60, max: 260, paso: 5, inicial: 210 },
    fondo: { min: 20, max: 45, paso: 5, inicial: 30 },
    extra: { min: 1, max: 7, paso: 1, inicial: 5 },
  },
  mesa: {
    ancho: { min: 80, max: 280, paso: 5, inicial: 200 },
    alto: { min: 40, max: 110, paso: 1, inicial: 75 },
    fondo: { min: 50, max: 120, paso: 5, inicial: 90 },
    extra: { min: 2, max: 8, paso: 1, inicial: 4 },
  },
  armario: {
    ancho: { min: 80, max: 320, paso: 5, inicial: 200 },
    alto: { min: 180, max: 270, paso: 5, inicial: 240 },
    fondo: { min: 40, max: 70, paso: 5, inicial: 60 },
    extra: { min: 2, max: 6, paso: 1, inicial: 4 },
  },
};

export function disenoInicial(tipo: Tipo, madera: MaderaId): Diseno {
  const r = rangos[tipo];
  return { tipo, madera, ancho: r.ancho.inicial, alto: r.alto.inicial, fondo: r.fondo.inicial, extra: r.extra.inicial };
}

type V3 = [number, number, number];

export type Pieza = {
  talla: V3;
  pos: V3;
  /** Eje en el que corre la veta: 0 ancho, 1 alto, 2 fondo. */
  fibra: 0 | 1 | 2;
  material: "madera" | "metal";
  /** Estrechamiento de una pata en su base (1 = recta). */
  cono?: number;
  /** Índice de la puerta o cajón al que pertenece. */
  movil?: number;
};

export type Movil =
  | { tipo: "puerta"; bisagra: [number, number]; sentido: 1 | -1 }
  | { tipo: "cajon"; recorrido: number };

export type Despiece = { piezas: Pieza[]; moviles: Movil[]; ancho: number; alto: number; fondo: number };

export function despiezar(d: Diseno): Despiece {
  const W = d.ancho / 100;
  const H = d.alto / 100;
  const D = d.fondo / 100;
  const piezas: Pieza[] = [];
  const moviles: Movil[] = [];
  const madera = (talla: V3, pos: V3, fibra: 0 | 1 | 2, extra: Partial<Pieza> = {}) =>
    piezas.push({ talla, pos, fibra, material: "madera", ...extra });
  const metal = (talla: V3, pos: V3, extra: Partial<Pieza> = {}) =>
    piezas.push({ talla, pos, fibra: 0, material: "metal", ...extra });

  /** Frente con su tirador; si es cajón, también la caja. */
  const frente = (x: number, y: number, w: number, h: number, z: number, tipo: "puerta" | "cajon", sentido: 1 | -1, interior: number) => {
    const g = 0.02;
    const j = 0.0018;
    const movil = moviles.length;
    if (tipo === "puerta") {
      moviles.push({ tipo, bisagra: [x + (sentido * w) / 2, z + g / 2], sentido });
      madera([w - j * 2, h - j * 2, g], [x, y, z + g / 2], 1, { movil });
      const largo = Math.min(h * 0.3, 0.32);
      metal([0.009, largo, 0.018], [x - sentido * (w / 2 - 0.035), y, z + g + 0.009], { movil });
    } else {
      moviles.push({ tipo, recorrido: interior * 0.62 });
      madera([w - j * 2, h - j * 2, g], [x, y, z + g / 2], 0, { movil });
      metal([Math.min(w * 0.3, 0.2), 0.009, 0.018], [x, y + h * 0.18, z + g + 0.009], { movil });
      const a = h * 0.66;
      const c = 0.012;
      const l = interior - 0.03;
      madera([c, a, l], [x - w / 2 + 0.03, y - h * 0.08, z - l / 2], 2, { movil });
      madera([c, a, l], [x + w / 2 - 0.03, y - h * 0.08, z - l / 2], 2, { movil });
      madera([w - 0.06 - c, a, c], [x, y - h * 0.08, z - l + c / 2], 0, { movil });
      madera([w - 0.06 - c, 0.008, l - c], [x, y - h * 0.08 - a / 2 + 0.01, z - l / 2], 0, { movil });
    }
  };

  if (d.tipo === "estanteria") {
    const t = 0.026;
    const zocalo = 0.05;
    const columnas = Math.max(1, Math.ceil(W / 0.95));
    const hueco = (W - t * (columnas + 1)) / columnas;
    for (let c = 0; c <= columnas; c++) {
      const x = -W / 2 + t / 2 + c * (hueco + t);
      const extremo = c === 0 || c === columnas;
      const h = extremo ? H : H - zocalo - t * 2;
      madera([t, h, D], [x, extremo ? H / 2 : zocalo + t + h / 2, 0], 1);
    }
    madera([W - t * 2, t, D], [0, H - t / 2, 0], 0);
    madera([W - t * 2, t, D], [0, zocalo + t / 2, 0], 0);
    madera([W - t * 2, zocalo, 0.018], [0, zocalo / 2, D / 2 - 0.035], 0);
    const libre = H - zocalo - t * 2;
    for (let c = 0; c < columnas; c++) {
      const x = -W / 2 + t + hueco / 2 + c * (hueco + t);
      for (let i = 1; i <= d.extra; i++) {
        madera([hueco, t * 0.9, D - 0.01], [x, zocalo + t + (libre * i) / (d.extra + 1), -0.005], 0);
      }
    }
  }

  if (d.tipo === "mesa") {
    const g = d.extra / 100;
    const p = 0.065;
    const margen = Math.min(0.09, W * 0.06);
    madera([W, g, D], [0, H - g / 2, 0], 0);
    const px = W / 2 - margen - p / 2;
    const pz = D / 2 - margen - p / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      madera([p, H - g, p], [sx * px, (H - g) / 2, sz * pz], 1, { cono: 0.62 });
    }
    const f = 0.085;
    const y = H - g - f / 2 - 0.004;
    for (const s of [-1, 1]) {
      madera([px * 2 - p, f, 0.022], [0, y, s * pz], 0);
      madera([0.022, f, pz * 2 - p], [s * px, y, 0], 2);
    }
  }

  if (d.tipo === "aparador") {
    const t = 0.024;
    const pata = Math.min(0.18, H * 0.26);
    const h = H - pata;
    const cy = pata + h / 2;
    const zf = D / 2 - 0.022;
    const interior = D - 0.03;
    madera([W, t, D], [0, H - t / 2, 0], 0);
    madera([W, t, D], [0, pata + t / 2, 0], 0);
    for (const s of [-1, 1]) madera([t, h - t * 2, D], [s * (W / 2 - t / 2), cy, 0], 1);
    madera([W - t * 2, h - t * 2, 0.008], [0, cy, -D / 2 + 0.01], 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      madera([0.045, pata, 0.045], [sx * (W / 2 - 0.11), pata / 2, sz * (D / 2 - 0.075)], 1, { cono: 0.55 });
    }
    const n = d.extra;
    const w = (W - t * 2) / n;
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + t + w * (i + 0.5);
      if (i > 0) madera([0.018, h - t * 2, D - 0.034], [x - w / 2, cy, -0.012], 1);
      const cajones = n === 2 ? i === 1 : i === Math.floor(n / 2);
      if (cajones) {
        const alturas = h - t * 2 > 0.5 ? [0.22, 0.26, 0.26, 0.26] : [0.28, 0.36, 0.36];
        let y = H - t;
        for (const a of alturas) {
          const ha = a * (h - t * 2);
          frente(x, y - ha / 2, w, ha, zf, "cajon", 1, interior);
          y -= ha;
        }
      } else {
        frente(x, cy, w, h - t * 2, zf, "puerta", i < n / 2 ? -1 : 1, interior);
        madera([w - 0.02, 0.018, D - 0.05], [x, cy, -0.018], 0);
      }
    }
  }

  if (d.tipo === "armario") {
    const t = 0.024;
    const zocalo = 0.07;
    const h = H - zocalo;
    const cy = zocalo + h / 2;
    const zf = D / 2 - 0.022;
    madera([W, t, D], [0, H - t / 2, 0], 0);
    madera([W - t * 2, t, D], [0, zocalo + t / 2, 0], 0);
    for (const s of [-1, 1]) madera([t, H - t, D], [s * (W / 2 - t / 2), (H - t) / 2, 0], 1);
    madera([W - t * 2, h - t * 2, 0.008], [0, cy, -D / 2 + 0.01], 1);
    madera([W - t * 2, zocalo, 0.018], [0, zocalo / 2, D / 2 - 0.05], 0);
    const n = d.extra;
    const w = (W - t * 2) / n;
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + t + w * (i + 0.5);
      // Las puertas van por parejas; si queda una suelta, cierra contra el costado.
      frente(x, cy, w, h - t * 2, zf, "puerta", i % 2 === 0 ? -1 : 1, D);
      if (i % 2 === 0) {
        const pareja = i + 1 < n;
        const hw = pareja ? w * 2 : w;
        const hx = pareja ? x + w / 2 : x;
        if (i > 0) madera([0.02, h - t * 2, D - 0.034], [x - w / 2, cy, -0.012], 1);
        madera([hw - 0.03, 0.022, D - 0.05], [hx, H - 0.38, -0.018], 0);
        if ((i / 2) % 2 === 0) {
          metal([hw - 0.03, 0.022, 0.022], [hx, H - 0.47, -0.01]);
          for (const y of [0.24, 0.46]) madera([hw - 0.04, 0.2, 0.02], [hx, zocalo + y - 0.11, zf - 0.05], 0);
          madera([hw - 0.03, 0.02, D - 0.06], [hx, zocalo + 0.475, -0.02], 0);
        } else {
          const tramo = H - 0.38 - zocalo;
          for (let k = 1; k < 5; k++) madera([hw - 0.03, 0.02, D - 0.05], [hx, zocalo + (tramo * k) / 5, -0.018], 0);
        }
      }
    }
  }

  return { piezas, moviles, ancho: W, alto: H, fondo: D };
}
