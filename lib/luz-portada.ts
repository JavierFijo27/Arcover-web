/**
 * Luz de la portada. Cada imagen es la misma escena con una sola lámpara encendida. Como la luz se suma,
 * mezclarlas con pesos distintos equivale a mover la lámpara, con sus sombras y reflejos.
 */
export type Portada = {
  ancho: number;
  alto: number;
  base: string;
  /** Posición de cada lámpara, en fracción del ancho de la imagen. */
  lamparas: { src: string; x: number }[];
};

/** Recorrido de la luz: de 0 (izquierda) a 1 (derecha). */
export const LUZ_INICIAL = 0.66;

export const portadas: Record<"horizontal" | "vertical", Portada> = {
  horizontal: {
    ancho: 1920,
    alto: 1072,
    base: "/pruebas/portada-base.webp",
    lamparas: [-0.1, 0.25, 0.6, 0.9, 1.15].map((x, i) => ({ x, src: `/pruebas/portada-${i}.webp` })),
  },
  vertical: {
    ancho: 832,
    alto: 1248,
    base: "/pruebas/portada-movil-base.webp",
    lamparas: [-0.12, 0.5, 1.12].map((x, i) => ({ x, src: `/pruebas/portada-movil-${i + 1}.webp` })),
  },
};

const VERT = `#version 300 es
in vec2 p; out vec2 v;
void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const FRAG = (n: number) => `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D uBase${Array.from({ length: n }, (_, i) => `, u${i}`).join("")};
uniform float uPeso[${n}];
uniform vec2 uFoco; uniform float uHalo, uProporcion;
float ruido(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture(uBase, v).rgb;
  ${Array.from({ length: n }, (_, i) => `c += texture(u${i}, v).rgb * uPeso[${i}];`).join("\n  ")}
  vec2 d = (v - uFoco) * vec2(uProporcion, 1.);
  float r = dot(d, d);
  c += vec3(1., .9, .76) * uHalo * (.055 * exp(-r * 42.) + .34 * exp(-r * 6500.));
  c *= 1.55;
  c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  o = vec4(c + (ruido(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

/** Reparte la luz entre las dos lámparas más cercanas a `x`. */
export function pesos(lamparas: { x: number }[], luz: number) {
  const x = lamparas[0].x + luz * (lamparas[lamparas.length - 1].x - lamparas[0].x);
  return lamparas.map((l, i) => {
    const antes = lamparas[i - 1]?.x, despues = lamparas[i + 1]?.x;
    if (x <= l.x) return antes === undefined ? 1 : Math.max(0, 1 - (l.x - x) / (l.x - antes));
    return despues === undefined ? 1 : Math.max(0, 1 - (x - l.x) / (despues - l.x));
  });
}

async function textura(gl: WebGL2RenderingContext, src: string, unidad: number) {
  const imagen = await createImageBitmap(await (await fetch(src)).blob(), { imageOrientation: "flipY", colorSpaceConversion: "none" });
  gl.activeTexture(gl.TEXTURE0 + unidad);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
  for (const [k, valor] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
    gl.texParameteri(gl.TEXTURE_2D, k, valor);
  }
  imagen.close();
}

/** Devuelve una función que pinta la escena con la luz en `luz` (0-1) y el halo en `foco`, o null si no hay WebGL. */
export async function encender(lienzo: HTMLCanvasElement, portada: Portada) {
  const gl = lienzo.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  lienzo.width = portada.ancho;
  lienzo.height = portada.alto;

  const n = portada.lamparas.length;
  const programa = gl.createProgram();
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG(n)]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(programa, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  const u = (nombre: string) => gl.getUniformLocation(programa, nombre);
  await Promise.all([portada.base, ...portada.lamparas.map((l) => l.src)].map((src, i) => textura(gl, src, i)));
  gl.uniform1i(u("uBase"), 0);
  for (let i = 0; i < n; i++) gl.uniform1i(u(`u${i}`), i + 1);
  gl.uniform1f(u("uProporcion"), portada.ancho / portada.alto);
  const uPeso = u("uPeso"), uFoco = u("uFoco"), uHalo = u("uHalo");

  return {
    pintar(luz: number, foco: [number, number], halo: number) {
      gl.viewport(0, 0, portada.ancho, portada.alto);
      gl.uniform1fv(uPeso, pesos(portada.lamparas, luz));
      gl.uniform2f(uFoco, foco[0], 1 - foco[1]);
      gl.uniform1f(uHalo, halo);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    apagar() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
