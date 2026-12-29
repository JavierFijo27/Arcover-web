/**
 * Escena del diseñador. En movimiento pinta un fotograma directo; en reposo acumula muchas muestras
 * con la luz desplazada, y de ahí salen las sombras suaves. Cuando termina, deja de gastar batería.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { Mueble, type Materiales } from "./mueble3d";
import { despiezar, rangos, type Diseno, type MaderaId } from "./muebles";

export type Vista = {
  /** Cuánto del mueble está ya en madera; el resto se ve como plano. */
  madera: 0 | 1;
  /** Líneas del plano. */
  tinta: 0 | 1;
  /** Caja vacía con el volumen del hueco. */
  hueco: 0 | 1;
  separar: 0 | 1;
  abrir: number;
};
export type Punto = [number, number];
export type Cotas = Record<"ancho" | "alto" | "fondo", { a: Punto; b: Punto; porCm: number }>;

const PAPEL = "#e6e8e8";
const TINTA = "#0f0f0f";

/** Aristas de una caja, estrechada en la base si la pieza es una pata. */
function aristas([w, h, d]: readonly [number, number, number], cono = 1) {
  const v = (x: number, y: number, z: number) => {
    const k = y < 0 ? cono : 1;
    return [(x * w * k) / 2, (y * h) / 2, (z * d * k) / 2];
  };
  const p: number[] = [];
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    p.push(...v(-1, i, j), ...v(1, i, j), ...v(i, -1, j), ...v(i, 1, j), ...v(i, j, -1), ...v(i, j, 1));
  }
  return new LineSegmentsGeometry().setPositions(p);
}

export function crearEscenaMueble(
  lienzo: HTMLCanvasElement,
  { reducido, alDibujar }: { reducido: boolean; alDibujar: (c: Cotas) => void },
) {
  const movil = window.matchMedia("(pointer: coarse)").matches;
  const MUESTRAS = movil ? 36 : 72;
  const POR_CUADRO = movil ? 2 : 4;

  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camara = new THREE.PerspectiveCamera(24, 1, 0.1, 60);

  const principal = new THREE.DirectionalLight("#fff4e6", 1);
  const cupula = new THREE.DirectionalLight("#f3f6fa", 1);
  for (const l of [principal, cupula]) {
    l.castShadow = true;
    l.shadow.mapSize.setScalar(movil ? 1024 : 2048);
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.006;
    l.shadow.radius = l === cupula ? 7 : 3;
    scene.add(l, l.target);
  }

  const sombra = new THREE.ShadowMaterial({ color: "#1b1712", opacity: 0.3, transparent: true });
  // La sombra se apaga hacia fuera, para que el suelo se funda con el fondo de la página.
  const alcance = { uAlcance: { value: 2 } };
  sombra.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, alcance);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vSuelo;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvSuelo = (modelMatrix * vec4(transformed, 1.0)).xz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vSuelo;\nuniform float uAlcance;")
      .replace("#include <tonemapping_fragment>", "gl_FragColor.a *= 1.0 - smoothstep(0.35, 1.0, length(vSuelo * vec2(1.0, 1.25)) / uAlcance);\n#include <tonemapping_fragment>");
  };
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), sombra);
  suelo.rotation.x = -Math.PI / 2;
  suelo.receiveShadow = true;
  scene.add(suelo);

  /* ---- materiales: a un lado del corte, madera; al otro, papel ---- */
  const corte = { uCorte: { value: 99 }, uPapel: { value: new THREE.Vector3(230 / 255, 232 / 255, 232 / 255) }, uFilo: { value: 0.004 } };
  const conCorte = <M extends THREE.Material>(m: M) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, corte);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vMundoX;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvMundoX = (modelMatrix * vec4(transformed, 1.0)).x;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vMundoX;\nuniform float uCorte, uFilo;\nuniform vec3 uPapel;")
        .replace(
          "#include <dithering_fragment>",
          `#include <dithering_fragment>
          float lado = vMundoX - uCorte;
          if (lado > 0.0) gl_FragColor.rgb = uPapel;
          if (abs(lado) < uFilo) gl_FragColor.rgb = vec3(0.757, 0.071, 0.122);`,
        );
    };
    m.customProgramCacheKey = () => "corte";
    return m;
  };
  const materiales = {
    madera: conCorte(new THREE.MeshStandardMaterial({ color: "#f3eee8", roughness: 0.5 })),
    metal: conCorte(new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.42, metalness: 0.5 })),
  } satisfies Materiales;

  const planoCorte = new THREE.Plane(new THREE.Vector3(1, 0, 0), 99);
  const linea = new LineMaterial({ color: TINTA, linewidth: 1.25, transparent: true, clipping: true, clippingPlanes: [planoCorte] });
  const lineaHueco = new LineMaterial({ color: TINTA, linewidth: 1.25, transparent: true, dashed: true, dashSize: 0.035, gapSize: 0.025 });
  let hueco: LineSegments2 | null = null;

  /* ---- texturas ---- */
  const cargador = new THREE.TextureLoader();
  const juegos = new Map<MaderaId, Promise<[THREE.Texture, THREE.Texture]>>();
  const juego = (id: MaderaId) => {
    let j = juegos.get(id);
    if (!j) {
      j = Promise.all([cargador.loadAsync(`/maderas/${id}.webp`), cargador.loadAsync(`/maderas/${id}-relieve.webp`)]).then(([c, n]) => {
        for (const t of [c, n]) {
          t.wrapS = THREE.MirroredRepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        }
        c.colorSpace = THREE.SRGBColorSpace;
        return [c, n];
      });
      juegos.set(id, j);
    }
    return j;
  };

  /* ---- acumulación ---- */
  const opcionesRT = { type: THREE.HalfFloatType, depthBuffer: true } as const;
  const muestra = new THREE.WebGLRenderTarget(1, 1, opcionesRT);
  const suma = new THREE.WebGLRenderTarget(1, 1, { ...opcionesRT, depthBuffer: false });
  const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  cuadro.frustumCulled = false;
  const escenaCuadro = new THREE.Scene().add(cuadro);
  const camaraCuadro = new THREE.Camera();
  const vert = "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const sumar = new THREE.ShaderMaterial({
    uniforms: { t: { value: muestra.texture }, k: { value: 1 / MUESTRAS } },
    vertexShader: vert,
    fragmentShader: "varying vec2 v; uniform sampler2D t; uniform float k; void main() { gl_FragColor = texture2D(t, v) * k; }",
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const mostrar = new THREE.ShaderMaterial({
    uniforms: { t: { value: suma.texture } },
    vertexShader: vert,
    fragmentShader: `varying vec2 v; uniform sampler2D t;
      void main() {
        vec4 c = texture2D(t, v);
        gl_FragColor = vec4(c.rgb / max(c.a, 1e-4), c.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb *= gl_FragColor.a;
      }`,
    blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, depthTest: false, depthWrite: false,
  });

  /* ---- estado ---- */
  let mueble: Mueble | null = null;
  let diseno: Diseno | null = null;
  let texturaPuesta: MaderaId | null = null;
  let vista: Vista = { madera: 1, tinta: 0, hueco: 0, separar: 0, abrir: 0 };
  const inicioGiro = -0.5;
  const giro = { az: inicioGiro, el: 0.2 };
  const p = { madera: 1, tinta: 0, hueco: 0, separar: 0, abrir: 0, az: inicioGiro, el: 0.2, dist: 0, cy: 0.4 };
  let distFija: number | null = null;
  let W = 1, H = 1;
  let ancho = 0, alto = 0, dpr = 1;
  let activa = false, raf = 0, antes = 0, hechas = 0, fundido = 0, primera = true;

  const v = new THREE.Vector3();
  const eje = { x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3() };

  function orientar(az: number, el: number) {
    eje.z.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    eje.x.set(Math.cos(az), 0, -Math.sin(az));
    eje.y.crossVectors(eje.z, eje.x);
  }

  /** Distancia a la que cabe una caja de estas medidas, con aire para las cotas. */
  function encajar(w: number, h: number, d: number, dDelante = 0) {
    const tv = Math.tan(THREE.MathUtils.degToRad(camara.fov / 2));
    const th = tv * camara.aspect;
    orientar(giro.az, giro.el);
    let max = 0;
    for (const x of [-w / 2 - 0.2, w / 2 + 0.2]) for (const y of [-h / 2 - 0.16, h / 2 + 0.1]) for (const z of [-d / 2, d / 2 + 0.2 + dDelante]) {
      v.set(x, y, z);
      const cz = v.dot(eje.z);
      max = Math.max(max, Math.abs(v.dot(eje.x)) / th + cz, Math.abs(v.dot(eje.y)) / tv + cz);
    }
    return max * 1.04;
  }

  function distancia() {
    if (!diseno) return 6;
    const r = rangos[diseno.tipo];
    const s = vista.separar;
    const real = encajar(W * (1 + 0.42 * s), H * (1 + 0.62 * s), (diseno.fondo / 100) * (1 + 1.4 * s));
    const mayor = encajar(r.ancho.max / 100, Math.min(r.alto.max / 100, 2.4), r.fondo.max / 100);
    // Se acerca y se aleja, pero menos de lo que cambia el mueble: así se nota que crece.
    return THREE.MathUtils.lerp(real, Math.max(real, mayor), s ? 0 : 0.3);
  }

  function quieta() {
    hechas = 0;
    fundido = 0;
  }
  function pedir() {
    if (activa && !raf) {
      antes = performance.now();
      raf = requestAnimationFrame(cuadroNuevo);
    }
  }
  function cambiar() {
    quieta();
    pedir();
  }

  function luces(aleatorio: boolean) {
    const R = Math.max(W, H) * 0.72 * (1 + 0.55 * p.separar) + 0.45;
    const poner = (l: THREE.DirectionalLight, x: number, y: number, z: number) => {
      l.target.position.set(0, p.cy, 0.1);
      l.position.set(x, y, z).normalize().multiplyScalar(R * 2.4).add(l.target.position);
      const c = l.shadow.camera;
      c.left = c.bottom = -R * 1.35;
      c.right = c.top = R * 1.35;
      c.near = 0.05;
      c.far = R * 5;
      c.updateProjectionMatrix();
    };
    if (aleatorio) {
      // Sucesión R2: reparte bien las muestras con pocos valores.
      const a = (hechas * 0.7548776662) % 1, b = (hechas * 0.569840291) % 1;
      const f = a * Math.PI * 2, r = Math.sqrt(b);
      poner(principal, -0.62 + Math.cos(f) * r * 0.32, 1.02 + Math.sin(f) * r * 0.24, 0.95 + Math.cos(f + 2) * r * 0.2);
      const h = Math.sqrt(1 - b * 0.97);
      poner(cupula, Math.cos(f) * r, Math.max(0.06, h), Math.sin(f) * r + 0.35);
      scene.environmentIntensity = 0.3;
      principal.intensity = 2.1;
      cupula.intensity = 1.9;
      sombra.opacity = 0.42;
    } else {
      poner(principal, -0.62, 1.02, 0.95);
      poner(cupula, 0.25, 1, 0.5);
      scene.environmentIntensity = 0.55;
      principal.intensity = 2.1;
      cupula.intensity = 0.95;
      sombra.opacity = 0.2 * p.madera;
    }
  }

  function colocar() {
    orientar(p.az, p.el);
    camara.position.copy(eje.z).multiplyScalar(p.dist).add(v.set(0, p.cy, 0));
    camara.lookAt(0, p.cy, 0);
    camara.updateMatrixWorld();
    mueble?.separar(p.separar);
    mueble?.abrir(p.abrir);
    if (mueble) {
      mueble.position.y = p.separar * H * 0.31;
      mueble.visible = p.madera > 0.002 || p.tinta > 0.02;
    }
    alcance.uAlcance.value = (W / 2) * (1 + 0.42 * p.separar) + 0.85;
    const x = THREE.MathUtils.lerp(-W * 0.78 - 0.05, W * 0.78 + 0.05, p.madera);
    const entero = p.madera > 0.998;
    corte.uCorte.value = entero ? 99 : p.madera < 0.002 ? -99 : x;
    planoCorte.constant = entero ? -99 : p.madera < 0.002 ? 99 : -x;
    corte.uFilo.value = p.dist * 0.0007;
    linea.opacity = p.tinta;
    linea.visible = !entero && p.tinta > 0.01;
    if (hueco) {
      hueco.visible = p.hueco > 0.01;
      lineaHueco.opacity = p.hueco;
    }
  }

  function proyectar(x: number, y: number, z: number): Punto {
    v.set(x, y, z).project(camara);
    return [((v.x + 1) / 2) * ancho, ((1 - v.y) / 2) * alto];
  }

  function cotas(): Cotas | null {
    if (!diseno) return null;
    const w = W / 2, d = diseno.fondo / 200, s = p.az >= 0 ? 1 : -1, sep = 0.13;
    const c = (a: Punto, b: Punto, m: number) => ({ a, b, porCm: Math.hypot(b[0] - a[0], b[1] - a[1]) / m });
    return {
      ancho: c(proyectar(-w, 0, d + sep), proyectar(w, 0, d + sep), diseno.ancho),
      alto: c(proyectar(-s * (w + sep), 0, d), proyectar(-s * (w + sep), H, d), diseno.alto),
      fondo: c(proyectar(s * (w + sep), 0, -d), proyectar(s * (w + sep), 0, d), diseno.fondo),
    };
  }

  function directo() {
    luces(false);
    renderer.setRenderTarget(null);
    renderer.render(scene, camara);
  }

  function cuadroNuevo(ahora: number) {
    raf = 0;
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    const meta = {
      madera: vista.madera, tinta: vista.tinta, hueco: vista.hueco, separar: vista.separar, abrir: vista.abrir,
      az: giro.az, el: giro.el, dist: distFija ?? distancia(), cy: H * (0.5 + 0.31 * vista.separar) - 0.03,
    };
    const ritmo = { madera: 2.6, tinta: 6, hueco: 6, separar: 3.4, abrir: 5, az: 12, el: 12, dist: 7, cy: 7 };
    let mueve = false;
    for (const k of Object.keys(meta) as (keyof typeof meta)[]) {
      const falta = meta[k] - p[k];
      if (primera || reducido || Math.abs(falta) < 0.0008) p[k] = meta[k];
      else {
        p[k] += falta * (1 - Math.exp(-dt * ritmo[k]));
        mueve = true;
      }
    }
    primera = false;
    if (mueve) quieta();

    colocar();
    const c = cotas();
    if (mueve || hechas === 0) {
      directo();
      if (c) alDibujar(c);
    }

    // En reposo y con toda la madera puesta: se acumulan muestras y se funde el resultado.
    if (!mueve && p.madera > 0.998 && texturaPuesta) {
      if (hechas < MUESTRAS) {
        const color = new THREE.Color();
        renderer.getClearColor(color);
        if (hechas === 0) {
          renderer.setRenderTarget(suma);
          renderer.clear();
        }
        for (let i = 0; i < POR_CUADRO && hechas < MUESTRAS; i++, hechas++) {
          luces(true);
          const w = muestra.width, h = muestra.height;
          camara.setViewOffset(w, h, ((hechas * 0.7548776662) % 1) - 0.5, ((hechas * 0.569840291 + 0.3) % 1) - 0.5, w, h);
          renderer.setRenderTarget(muestra);
          renderer.clear();
          renderer.render(scene, camara);
          camara.clearViewOffset();
          cuadro.material = sumar;
          renderer.autoClear = false;
          renderer.setRenderTarget(suma);
          renderer.render(escenaCuadro, camaraCuadro);
          renderer.autoClear = true;
        }
        renderer.setRenderTarget(null);
        pedir();
      } else if (fundido < 1) {
        fundido = reducido ? 1 : Math.min(1, fundido + dt * 3.2);
        pintarFinal(fundido);
        pedir();
      }
    } else if (mueve) pedir();
  }

  function pintarFinal(opacidad: number) {
    directo();
    cuadro.material = mostrar;
    mostrar.blendAlpha = opacidad;
    renderer.autoClear = false;
    renderer.render(escenaCuadro, camaraCuadro);
    renderer.autoClear = true;
  }

  function vaciar() {
    mueble?.traverse((o) => {
      if (o instanceof LineSegments2) o.geometry.dispose();
    });
    mueble?.liberar();
    if (hueco) {
      hueco.geometry.dispose();
      hueco.removeFromParent();
    }
  }

  return {
    disenar(d: Diseno) {
      const cambiaForma = !diseno || (["tipo", "ancho", "alto", "fondo", "extra"] as const).some((k) => d[k] !== diseno![k]);
      diseno = d;
      if (cambiaForma) {
        vaciar();
        W = d.ancho / 100;
        H = d.alto / 100;
        mueble = new Mueble(despiezar(d), materiales);
        for (const m of mueble.mallas) {
          const pieza = m.userData as { talla: [number, number, number]; cono?: number };
          m.add(new LineSegments2(aristas(pieza.talla, pieza.cono), linea));
        }
        scene.add(mueble);
        hueco = new LineSegments2(aristas([W + 0.02, H + 0.02, d.fondo / 100 + 0.02]), lineaHueco);
        hueco.computeLineDistances();
        hueco.position.y = H / 2;
        scene.add(hueco);
      }
      if (d.madera !== texturaPuesta) {
        juego(d.madera).then(([c, n]) => {
          if (diseno?.madera !== d.madera) return;
          materiales.madera.map = c;
          materiales.madera.normalMap = n;
          materiales.madera.normalScale.setScalar(0.55);
          if (!texturaPuesta) materiales.madera.needsUpdate = true;
          texturaPuesta = d.madera;
          cambiar();
        }, () => {});
      }
      cambiar();
    },
    mirar(nueva: Partial<Vista>) {
      vista = { ...vista, ...nueva };
      cambiar();
    },
    girar(dx: number, dy: number) {
      giro.az = THREE.MathUtils.clamp(giro.az - dx, -1.15, 1.15);
      giro.el = THREE.MathUtils.clamp(giro.el + dy, 0.04, 0.75);
      cambiar();
    },
    /** Mientras se tira de una cota, la cámara no se mueve. */
    fijarCamara(si: boolean) {
      distFija = si ? p.dist : null;
      cambiar();
    },
    medirLienzo() {
      ancho = lienzo.clientWidth;
      alto = lienzo.clientHeight;
      if (!ancho || !alto) return;
      dpr = Math.min(window.devicePixelRatio, movil ? 1.75 : 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(ancho, alto, false);
      muestra.setSize(Math.round(ancho * dpr), Math.round(alto * dpr));
      suma.setSize(muestra.width, muestra.height);
      camara.aspect = ancho / alto;
      camara.updateProjectionMatrix();
      primera = true;
      cambiar();
    },
    activar(si: boolean) {
      activa = si;
      if (si) pedir();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    /** Imagen del mueble sobre el fondo de la sección, con sus datos al pie. */
    async imagen(titulo: string, detalle: string) {
      const c = document.createElement("canvas");
      c.width = lienzo.width;
      c.height = lienzo.height + Math.round(90 * dpr);
      const x = c.getContext("2d")!;
      x.fillStyle = PAPEL;
      x.fillRect(0, 0, c.width, c.height);
      pintarFinal(hechas >= MUESTRAS ? 1 : 0);
      x.drawImage(lienzo, 0, 0);
      x.fillStyle = TINTA;
      x.textAlign = "center";
      const fuente = getComputedStyle(lienzo).fontFamily;
      x.font = `500 ${26 * dpr}px ${fuente}`;
      x.fillText(titulo, c.width / 2, lienzo.height + 22 * dpr);
      x.font = `400 ${17 * dpr}px ${fuente}`;
      x.fillText(detalle, c.width / 2, lienzo.height + 52 * dpr);
      return new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
    },
    liberar() {
      cancelAnimationFrame(raf);
      activa = false;
      vaciar();
      for (const j of juegos.values()) j.then((t) => t.forEach((q) => q.dispose()), () => {});
      muestra.dispose();
      suma.dispose();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}

export type EscenaMueble = ReturnType<typeof crearEscenaMueble>;
