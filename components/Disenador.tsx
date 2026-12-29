"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { disenador, maderas, proceso } from "@/content/site";
import { elegirMadera, elegirMedida, elegirTipo, leerEnlace, quedarmelo, useDiseno } from "@/lib/diseno";
import { ajustar, describir, unidadExtra } from "@/lib/diseno-texto";
import type { Cotas, EscenaMueble, Vista } from "@/lib/escena-mueble";
import { maderasIds, rangos, tiposIds, type Medida } from "@/lib/muebles";
import { reducido } from "@/lib/movimiento";
import { Boton } from "./Boton";

type Cota = keyof Cotas;
const COTAS: Cota[] = ["ancho", "alto", "fondo"];

/** Qué enseña el mueble en cada paso del proceso. */
const PASOS: Vista[] = [
  { madera: 0, tinta: 0, hueco: 1, separar: 0, abrir: 0 },
  { madera: 0, tinta: 1, hueco: 0, separar: 0, abrir: 0 },
  { madera: 1, tinta: 1, hueco: 0, separar: 1, abrir: 0 },
  { madera: 1, tinta: 1, hueco: 0, separar: 0, abrir: 0.55 },
];

export function Disenador() {
  const diseno = useDiseno();
  const lienzo = useRef<HTMLCanvasElement>(null);
  const escena = useRef<EscenaMueble | null>(null);
  const lineas = useRef<Partial<Record<Cota, SVGPathElement | null>>>({});
  const rotulos = useRef<Partial<Record<Cota, HTMLSpanElement | null>>>({});
  const tiradores = useRef<Partial<Record<Cota, HTMLButtonElement | null>>>({});
  const ultimas = useRef<Cotas | null>(null);
  const agarre = useRef<{ cota: Cota; x: number; y: number; valor: number; ux: number; uy: number; porCm: number } | null>(null);
  const giro = useRef<{ x: number; y: number } | null>(null);

  const [lista, setLista] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [separado, setSeparado] = useState(false);
  const [paso, setPaso] = useState<number | null>(null);

  const seAbre = diseno.tipo === "aparador" || diseno.tipo === "armario";
  const { nombre, medidas, extra } = describir(diseno);

  /** Coloca las líneas y los tiradores sobre el dibujo sin pasar por React en cada fotograma. */
  const acotar = useCallback((c: Cotas) => {
    ultimas.current = c;
    for (const k of COTAS) {
      const { a, b } = c[k];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / l) * 6, ny = ((b[0] - a[0]) / l) * 6;
      lineas.current[k]?.setAttribute("d", `M${a} L${b} M${a[0] - nx} ${a[1] - ny} L${a[0] + nx} ${a[1] + ny}`);
      const r = rotulos.current[k], t = tiradores.current[k];
      // Si la cota se ve muy corta, el número va debajo del tirador en vez de encima de la línea.
      const [rx, ry] = l < 90 ? [Math.max(34, b[0]), b[1] + 27] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (r) r.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      if (t) t.style.transform = `translate(${b[0]}px, ${b[1]}px) translate(-50%, -50%)`;
    }
  }, []);

  useEffect(() => leerEnlace(), []);

  // La escena 3D se descarga al acercarse a la sección, no antes.
  useEffect(() => {
    const tela = lienzo.current!;
    let vivo = true;
    let empezada = false;
    const medir = new ResizeObserver(() => escena.current?.medirLienzo());
    const cerca = new IntersectionObserver(
      ([e]) => {
        escena.current?.activar(e.isIntersecting);
        if (!e.isIntersecting || empezada) return;
        empezada = true;
        import("@/lib/escena-mueble").then(
          ({ crearEscenaMueble }) => {
            if (!vivo) return;
            try {
              escena.current = crearEscenaMueble(tela, {
                reducido: reducido(),
                alDibujar: acotar,
              });
              escena.current.medirLienzo();
              escena.current.activar(true);
              medir.observe(tela);
              setLista(true);
            } catch {
              setFallo(true);
            }
          },
          () => vivo && setFallo(true),
        );
      },
      { rootMargin: "60% 0px" },
    );
    cerca.observe(tela);
    return () => {
      vivo = false;
      cerca.disconnect();
      medir.disconnect();
      escena.current?.liberar();
      escena.current = null;
      setLista(false);
    };
  }, [acotar]);

  useEffect(() => {
    if (lista) escena.current?.disenar(diseno);
  }, [lista, diseno]);

  useEffect(() => {
    if (!lista) return;
    escena.current?.mirar(
      paso === null
        ? { madera: 1, tinta: 1, hueco: 0, separar: separado ? 1 : 0, abrir: abierto && seAbre && !separado ? 1 : 0 }
        : PASOS[paso],
    );
  }, [lista, paso, abierto, separado, seAbre]);

  // El paso activo es el que cruza la zona de lectura.
  useEffect(() => {
    const o = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setPaso(e.target.id === "controles" ? null : Number((e.target as HTMLElement).dataset.paso));
      },
      { rootMargin: "-66% 0px -33% 0px" },
    );
    document.querySelectorAll("#controles, [data-paso]").forEach((n) => o.observe(n));
    return () => o.disconnect();
  }, []);

  function agarrar(cota: Cota, e: React.PointerEvent) {
    const c = ultimas.current?.[cota];
    if (!c) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const l = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]) || 1;
    agarre.current = { cota, x: e.clientX, y: e.clientY, valor: diseno[cota], ux: (c.b[0] - c.a[0]) / l, uy: (c.b[1] - c.a[1]) / l, porCm: c.porCm };
    escena.current?.fijarCamara(true);
  }
  function tirar(e: React.PointerEvent) {
    const g = agarre.current;
    if (!g || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const px = (e.clientX - g.x) * g.ux + (e.clientY - g.y) * g.uy;
    // Ancho y fondo crecen hacia los dos lados: el extremo recorre la mitad.
    elegirMedida(g.cota, g.valor + (px / g.porCm) * (g.cota === "alto" ? 1 : 2));
  }
  function soltar() {
    if (agarre.current) escena.current?.fijarCamara(false);
    agarre.current = null;
  }
  function tecla(cota: Cota, e: React.KeyboardEvent) {
    const { min, max, paso: p } = rangos[diseno.tipo][cota];
    const v = diseno[cota];
    const nuevo = { ArrowRight: v + p, ArrowUp: v + p, ArrowLeft: v - p, ArrowDown: v - p, PageUp: v + p * 5, PageDown: v - p * 5, Home: min, End: max }[e.key];
    if (nuevo === undefined) return;
    e.preventDefault();
    elegirMedida(cota, nuevo);
  }

  async function guardarImagen() {
    const b = await escena.current?.imagen(nombre, `${medidas}  ·  ${extra}`);
    if (!b) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = `arcover-${diseno.tipo}-${diseno.madera}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  const verCotas = paso === null ? !separado && !(abierto && seAbre) : paso === 0 || paso === 1;
  const tactil = "absolute top-0 left-0 touch-none transition-opacity duration-300";

  return (
    <section id="disena" aria-labelledby="disena-titulo" className="bg-plata text-negro">
      <div className="apaisado:grid apaisado:grid-cols-[minmax(0,1fr)_20rem] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(22rem,30vw)]">
        <div className="sticky top-cabecera z-10 h-[44svh] overflow-hidden bg-plata apaisado:h-[calc(100svh-var(--alto-cabecera))] lg:h-[calc(100svh-var(--alto-cabecera))]">
          <canvas
            ref={lienzo}
            role="img"
            aria-label={`${disenador.lienzo}: ${nombre}, ${medidas}`}
            className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              giro.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              if (!giro.current) return;
              escena.current?.girar((e.clientX - giro.current.x) * 0.0065, (e.clientY - giro.current.y) * 0.004);
              giro.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={() => (giro.current = null)}
            onPointerCancel={() => (giro.current = null)}
          />

          {lista && (
            <div className={`transition-opacity duration-300 ${verCotas ? "" : "pointer-events-none opacity-0"}`}>
              <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" stroke="var(--negro)" strokeWidth={1} fill="none">
                {COTAS.map((k) => (
                  <path key={k} ref={(n) => void (lineas.current[k] = n)} />
                ))}
              </svg>
              {COTAS.map((k) => (
                <span
                  key={k}
                  ref={(n) => void (rotulos.current[k] = n)}
                  aria-hidden
                  className={`${tactil} pointer-events-none bg-plata px-2 text-base leading-tight font-medium whitespace-nowrap md:text-lg`}
                >
                  {diseno[k]} cm
                </span>
              ))}
              {paso === null &&
                COTAS.map((k) => (
                  <button
                    key={k}
                    ref={(n) => void (tiradores.current[k] = n)}
                    type="button"
                    role="slider"
                    tabIndex={verCotas ? 0 : -1}
                    aria-label={`${disenador.medidas[k]} del mueble`}
                    aria-valuemin={rangos[diseno.tipo][k].min}
                    aria-valuemax={rangos[diseno.tipo][k].max}
                    aria-valuenow={diseno[k]}
                    aria-valuetext={`${diseno[k]} centímetros`}
                    onPointerDown={(e) => agarrar(k, e)}
                    onPointerMove={tirar}
                    onPointerUp={soltar}
                    onPointerCancel={soltar}
                    onKeyDown={(e) => tecla(k, e)}
                    className={`${tactil} tirador ${k === "alto" ? "cursor-ns-resize" : "cursor-ew-resize"}`}
                  />
                ))}
            </div>
          )}

          {fallo && <p className="absolute inset-0 grid place-items-center px-8 text-center text-lg">{disenador.sinWebgl}</p>}

          {lista && paso === null && (
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 px-margen pb-3 text-base lg:pb-6 lg:text-lg">
              <p className="hidden text-negro/65 md:block apaisado:hidden">{disenador.girar}</p>
              <div className="ml-auto flex gap-2">
                {seAbre && (
                  <button type="button" aria-pressed={abierto} onClick={() => { setAbierto(!abierto); setSeparado(false); }} className="pulsador">
                    {abierto && !separado ? disenador.cerrar : disenador.abrir}
                  </button>
                )}
                <button type="button" aria-pressed={separado} onClick={() => setSeparado(!separado)} className="pulsador">
                  {separado ? disenador.juntar : disenador.separar}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-margen apaisado:pl-4 lg:pl-4">
          <div id="controles" className="flex flex-col justify-center gap-7 py-10 lg:min-h-[calc(100svh-var(--alto-cabecera))]">
            <div>
              <h2 id="disena-titulo" className="texto-titular">{disenador.titulo}</h2>
              <p className="mt-3 text-lg text-negro/75">{disenador.texto}</p>
            </div>

            <fieldset>
              <legend className="mb-2 text-lg font-medium">{disenador.grupos.tipo}</legend>
              <div className="grid grid-cols-2 gap-2">
                {tiposIds.map((t) => (
                  <label key={t} className="opcion">
                    <input type="radio" name="tipo" value={t} checked={diseno.tipo === t} onChange={() => { elegirTipo(t); setAbierto(false); }} className="sr-only" />
                    {disenador.tipos[t].nombre}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 flex w-full justify-between text-lg">
                <span className="font-medium">{disenador.grupos.madera}</span>
                <span>{maderas.lista[diseno.madera].nombre}</span>
              </legend>
              <div className="grid grid-cols-5 gap-2">
                {maderasIds.map((m) => (
                  <label key={m} className="muestra" style={{ backgroundImage: `url(/maderas/${m}-mini.webp)` }}>
                    <input type="radio" name="madera" value={m} checked={diseno.madera === m} onChange={() => elegirMadera(m)} className="sr-only" />
                    <span className="sr-only">{maderas.lista[m].nombre}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-1 text-lg font-medium">{disenador.grupos.medidas}</legend>
              {([...COTAS, "extra"] as Medida[]).map((k) => {
                const r = rangos[diseno.tipo][k];
                const v = ajustar(diseno.tipo, k, diseno[k]);
                const etiqueta = k === "extra" ? disenador.tipos[diseno.tipo].extra : disenador.medidas[k];
                const unidad = k === "extra" ? unidadExtra(diseno.tipo) : " cm";
                return (
                  <label key={k} className="grid min-h-12 grid-cols-[minmax(4.5rem,auto)_1fr_4.5rem] items-center gap-4 text-lg">
                    <span className={k === "extra" && diseno.tipo === "mesa" ? "max-w-24 leading-tight" : ""}>{etiqueta}</span>
                    <input
                      type="range"
                      min={r.min}
                      max={r.max}
                      step={r.paso}
                      value={v}
                      aria-valuetext={`${v}${unidad}`}
                      onChange={(e) => elegirMedida(k, Number(e.target.value))}
                      className="deslizador"
                      style={{ "--hecho": `${((v - r.min) / (r.max - r.min)) * 100}%` } as React.CSSProperties}
                    />
                    <output className="text-right font-medium">{v}{unidad}</output>
                  </label>
                );
              })}
            </fieldset>

            <div className="flex flex-wrap gap-3">
              <Boton href="#contacto" onClick={quedarmelo} className="grow">{disenador.boton}</Boton>
              <Boton variante="contorno" onClick={guardarImagen} className="grow">{disenador.imagen}</Boton>
            </div>
            <p className="texto-nota max-w-[40ch] text-negro/70">{disenador.nota}</p>
          </div>

          <div className="pb-[30svh]">
            <h2 className="texto-titular pt-[8svh] pb-[6svh]">{proceso.titulo}</h2>
            <ol>
              {proceso.pasos.map((p, i) => (
                <li key={p.nombre} data-paso={i} className={`flex min-h-[46svh] flex-col justify-center transition-opacity duration-500 lg:min-h-[66svh] ${paso === i ? "" : "opacity-60"}`}>
                  <h3 className="texto-paso">{p.nombre}</h3>
                  <p className="texto-cuerpo mt-3">{p.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
