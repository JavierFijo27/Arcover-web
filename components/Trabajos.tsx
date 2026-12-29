"use client";

import Image from "next/image";
import { useRef } from "react";
import { comparador, imagenesDePrueba, interfaz, trabajos } from "@/content/site";
import { elegirTipo } from "@/lib/diseno";
import cotas from "@/content/cotas-cocina.json";
import { Comparador, type CotaPlano } from "./Comparador";

export function Trabajos() {
  const tira = useRef<HTMLUListElement>(null);
  const arrastre = useRef<{ x: number; inicio: number; movido: boolean } | null>(null);

  const saltar = (sentido: 1 | -1) => {
    const t = tira.current!;
    t.scrollBy({ left: sentido * Math.min(t.clientWidth * 0.8, 720), behavior: "smooth" });
  };

  return (
    <section id="trabajos" aria-labelledby="trabajos-titulo" className="pt-seccion">
      <div className="mb-10 grid gap-x-12 gap-y-4 px-margen md:mb-14 md:grid-cols-2 md:items-end">
        <h2 id="trabajos-titulo" className="texto-titular text-balance">{comparador.titulo}</h2>
        <p className="texto-cuerpo text-plata-media md:justify-self-end">{comparador.texto}</p>
      </div>
      <Comparador cotas={cotas as CotaPlano[]} />

      <div className="mt-seccion mb-10 grid gap-x-12 gap-y-4 px-margen md:mb-14 md:grid-cols-2 md:items-end">
        <h2 className="texto-titular text-balance">{trabajos.titulo}</h2>
        <div className="flex items-end justify-between gap-8 md:justify-self-end">
          <p className="texto-cuerpo max-w-[34em] text-plata-media">{trabajos.texto}</p>
          <div className="hidden shrink-0 gap-2 lg:flex">
            {([-1, 1] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => saltar(s)}
                aria-label={s < 0 ? interfaz.anteriores : interfaz.siguientes}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-plata/35 transition-colors duration-200 hover:border-plata"
              >
                <svg aria-hidden viewBox="0 0 20 14" className={`w-5 ${s < 0 ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={1.5}>
                  <path d="M0 7h18M12 1l6 6-6 6" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>

      <ul
        ref={tira}
        // El ratón también arrastra la tira; en táctil ya lo hace el navegador.
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button === 0) arrastre.current = { x: e.clientX, inicio: e.currentTarget.scrollLeft, movido: false };
        }}
        onPointerMove={(e) => {
          const a = arrastre.current;
          if (!a) return;
          if (!a.movido && Math.abs(e.clientX - a.x) > 5) {
            a.movido = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.style.scrollSnapType = "none";
          }
          if (a.movido) e.currentTarget.scrollLeft = a.inicio - (e.clientX - a.x);
        }}
        onPointerUp={(e) => {
          e.currentTarget.style.scrollSnapType = "";
          setTimeout(() => (arrastre.current = null));
        }}
        onPointerCancel={() => (arrastre.current = null)}
        onClickCapture={(e) => arrastre.current?.movido && e.preventDefault()}
        className="tira flex cursor-grab snap-x snap-proximity gap-4 overflow-x-auto px-margen pb-6 active:cursor-grabbing md:gap-6"
      >
        {trabajos.piezas.map((p) => (
          <li key={p.src} className="w-(--w) shrink-0 snap-start scroll-ml-margen" style={{ "--w": `calc(clamp(19rem, 62svh, 40rem) * ${p.ancho / p.alto})` } as React.CSSProperties}>
            <figure className="flex h-full max-w-[86vw] flex-col">
              <div className="relative">
                <Image
                  src={p.src}
                  alt={p.alt}
                  width={p.ancho}
                  height={p.alto}
                  draggable={false}
                  sizes={`(max-width: 48rem) 86vw, ${Math.round((p.ancho / p.alto) * 62)}vh`}
                  className="h-auto w-full"
                />
                {imagenesDePrueba && <span className="etiqueta absolute bottom-3 left-3">{interfaz.prueba}</span>}
              </div>
              <figcaption className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 pt-4">
                <div>
                  <h3 className="texto-apartado">{p.nombre}</h3>
                  <p className="mt-1 max-w-[32em] text-lg text-plata-media">{p.texto}</p>
                </div>
                {p.tipo && (
                  <a href="#disena" onClick={() => elegirTipo(p.tipo!)} className="flex min-h-11 items-center text-lg">
                    <span className="subrayado subrayado-fijo">{trabajos.boton}</span>
                  </a>
                )}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
