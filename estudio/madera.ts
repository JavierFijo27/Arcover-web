/**
 * Genera texturas de madera simulando los anillos de un tronco cortado en tablas.
 * Cada tabla se corta a una distancia distinta del corazón, y de ahí sale su dibujo.
 */
export type Especie = {
  claro: string;
  oscuro: string;
  poro: string;
  anillo: number; // ancho medio de un anillo, en metros
  contraste: number;
  nitidez: number;
  poros: number;
  porosEnAnillo: number;
  poroLargo: number;
  fibra: number;
  vetas: number;
  nudos: number;
};

export const especies: Record<string, Especie> = {
  roble: { claro: "#cfae82", oscuro: "#a27a4b", poro: "#6b4a2a", anillo: 0.0042, contraste: 0.55, nitidez: 1.1, poros: 0.5, porosEnAnillo: 0.85, poroLargo: 0.011, fibra: 0.2, vetas: 0.18, nudos: 0 },
  nogal: { claro: "#8f684a", oscuro: "#4a3023", poro: "#24160f", anillo: 0.0065, contraste: 0.5, nitidez: 1, poros: 0.26, porosEnAnillo: 0.35, poroLargo: 0.008, fibra: 0.24, vetas: 0.75, nudos: 0 },
  fresno: { claro: "#e2cfad", oscuro: "#b59467", poro: "#8a6a45", anillo: 0.0055, contraste: 0.75, nitidez: 1.5, poros: 0.5, porosEnAnillo: 1, poroLargo: 0.012, fibra: 0.16, vetas: 0.12, nudos: 0 },
  haya: { claro: "#dab991", oscuro: "#bd9268", poro: "#94683f", anillo: 0.005, contraste: 0.38, nitidez: 1, poros: 0.2, porosEnAnillo: 0, poroLargo: 0.0026, fibra: 0.1, vetas: 0.12, nudos: 0 },
  pino: { claro: "#e8c68f", oscuro: "#c07f3c", poro: "#9c6129", anillo: 0.006, contraste: 0.85, nitidez: 2.4, poros: 0.015, porosEnAnillo: 0, poroLargo: 0.006, fibra: 0.12, vetas: 0.1, nudos: 1 },
};

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uArea, uOrigen;
uniform int uModo;
uniform float uSemilla, uTabla;
uniform vec3 uClaro, uOscuro, uPoro;
uniform float uAnillo, uContraste, uNitidez, uPoros, uPorosAnillo, uPoroLargo, uFibra, uVetas, uNudos;
out vec4 o;

float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n1(float x) { float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h11(i), h11(i+1.), f); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a*n2(p); p = p*2.03 + 17.7; a *= .5; } return s/.9375; }

vec4 madera(vec2 p) {
  float b = p.y / uTabla, i = floor(b) + uSemilla * 13.;
  float fy = fract(b) * uTabla;
  float a1 = h11(i*1.7+.3), a2 = h11(i*2.3+5.1), a3 = h11(i*3.1+9.7), a4 = h11(i*4.7+2.9), a5 = h11(i*5.9+7.3), a6 = h11(i*7.1+1.1);
  float x = p.x + a1*41.;
  float y = (fy - uTabla*.5) * (a2 > .5 ? 1. : -1.);
  float pith = (a3-.5) * uTabla * 1.25;
  float d = mix(.01, .085, pow(a4, 1.2));
  float inclin = mix(.008, .034, a5) * (a6 > .5 ? 1. : -1.);
  float xl = p.x - 1.2 * (.4 + a1);

  float lat = y - pith + (n2(vec2(x*.9, i*7.)) - .5)*.05 + (n2(vec2(x*2.9, i*3.)) - .5)*.012;
  float prof = d + inclin*xl + (n2(vec2(x*.8, i*11.)) - .5)*.035;

  // Nudos: los anillos rodean la rama.
  float nudo = 0., anilloNudo = 0.;
  if (uNudos > 0. && a3 > .34) {
    vec2 c = vec2(1.2*(.3 + 1.3*a2) , (a5-.5)*uTabla*.55);
    vec2 q = vec2((p.x - c.x)*.62, y - c.y);
    float dn = length(q) * (1. + .18*(n2(q*90.)-.5));
    float R = mix(.006, .013, a6);
    nudo = 1. - smoothstep(R*.82, R, dn);
    anilloNudo = sin(dn*2600.)*.5+.5;
    prof += .05*exp(-dn*dn/(R*R*9.));
    lat += sign(q.y)*.012*exp(-dn*dn/(R*R*14.));
  }

  float r = length(vec2(lat, prof));
  r += (fbm(vec2(x*3.2, y*30. + i*5.)) - .5)*.0055 + (n2(vec2(x*26., y*210.)) - .5)*.0006;
  float t = r/uAnillo;
  t += (n1(t*.33 + i*9.) - .5)*2.2;
  float k = floor(t), f = fract(t);
  float tard = pow(smoothstep(.12, .9, f), uNitidez) * (1. - smoothstep(.93, 1., f));
  float tono = h11(k*1.31 + i);

  float f1 = fbm(vec2(x*11., y*1500.)), f2 = n2(vec2(x*2.6, y*380.));
  float veta = smoothstep(.42, .78, fbm(vec2(r*62. + i*3., x*.55)));
  float figura = (n2(vec2(x*34. + y*20., y*7.)) - .5);

  // Poros: rayitas cortas en el sentido de la fibra.
  vec2 c = vec2(x/uPoroLargo, y/.00048);
  c.x += h11(floor(c.y)*1.9 + i)*7.;
  vec2 ci = floor(c), cf = fract(c);
  float zona = mix(1., 1. - smoothstep(.08, .5, f), uPorosAnillo);
  float hay = step(1. - uPoros*zona, h21(ci + i*3.));
  float poro = hay * smoothstep(0., .22, cf.x) * (1. - smoothstep(.6, 1., cf.x)) * (1. - smoothstep(.18, .5, abs(cf.y - .5)));

  float m = tard*uContraste + (tono - .5)*.16 + veta*uVetas*.75 + (f2 - .5)*.14;
  vec3 col = mix(uClaro, uOscuro, clamp(m, 0., 1.25));
  col *= 1. + (f1 - .5)*uFibra*1.6 + figura*.05;
  col *= mix(.9, 1.08, a4);
  col = mix(col, col*vec3(1.03, .985, .95), a5);
  col = mix(col, uPoro, poro*.5);
  vec3 cn = mix(uPoro*.62, uOscuro*.8, anilloNudo*.55);
  col = mix(col, cn, nudo*.88);

  float junta = 1. - smoothstep(.0002, .0009, min(fy, uTabla - fy));
  col *= 1. - junta*.42;
  float alt = (f1 - .5)*.5 - poro*1.1 + tard*.18*uContraste - junta*1.4;
  return vec4(col, alt);
}

void main() {
  vec2 px = uArea/uRes;
  if (uModo == 0) {
    vec3 s = vec3(0.);
    for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++)
      s += madera(uOrigen + (gl_FragCoord.xy + (vec2(i, j) - 1.5)*.25)*px).rgb;
    o = vec4(s/16., 1.);
  } else {
    vec2 p = uOrigen + gl_FragCoord.xy*px;
    float a = 0., bx = 0., by = 0.;
    vec2 e = vec2(px.y, px.y);
    for (int j = 0; j < 3; j++) {
      vec2 q = p + (vec2(float(j) - 1., mod(float(j)*2., 3.) - 1.))*px*.3;
      bx += madera(q + vec2(e.x, 0.)).a - madera(q - vec2(e.x, 0.)).a;
      by += madera(q + vec2(0., e.y)).a - madera(q - vec2(0., e.y)).a;
    }
    vec3 n = normalize(vec3(-bx/3.*.32, -by/3.*.32, 1.));
    o = vec4(n*.5 + .5, 1.);
  }
}`;

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export type Opciones = {
  modo?: "color" | "normal";
  ancho?: number;
  alto?: number;
  area?: [number, number];
  origen?: [number, number];
  semilla?: number;
  tabla?: number;
};

export function generarMadera(id: string, op: Opciones = {}): HTMLCanvasElement {
  const { modo = "color", ancho = 2048, alto = 2048, area = [2.4, 1.2], origen = [0, 0], semilla = 1, tabla = 0.15 } = op;
  const e = especies[id];
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true })!;
  const prog = gl.createProgram()!;
  for (const [tipo, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  gl.uniform2f(u("uRes"), ancho, alto);
  gl.uniform2f(u("uArea"), ...area);
  gl.uniform2f(u("uOrigen"), ...origen);
  gl.uniform1i(u("uModo"), modo === "color" ? 0 : 1);
  gl.uniform1f(u("uSemilla"), semilla);
  gl.uniform1f(u("uTabla"), tabla);
  gl.uniform3fv(u("uClaro"), rgb(e.claro));
  gl.uniform3fv(u("uOscuro"), rgb(e.oscuro));
  gl.uniform3fv(u("uPoro"), rgb(e.poro));
  for (const [n, v] of Object.entries({
    uAnillo: e.anillo, uContraste: e.contraste, uNitidez: e.nitidez, uPoros: e.poros,
    uPorosAnillo: e.porosEnAnillo, uPoroLargo: e.poroLargo, uFibra: e.fibra, uVetas: e.vetas, uNudos: e.nudos,
  })) gl.uniform1f(u(n), v);

  // Por franjas, para no bloquear la tarjeta gráfica.
  gl.enable(gl.SCISSOR_TEST);
  const paso = 128;
  for (let y = 0; y < alto; y += paso) {
    gl.scissor(0, y, ancho, paso);
    gl.viewport(0, 0, ancho, alto);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.flush();
  }
  return canvas;
}
