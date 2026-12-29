"use client";

import Image from "next/image";
import { useState } from "react";
import { maderas } from "@/content/site";
import { elegirMadera, useDiseno } from "@/lib/diseno";
import { maderasIds, type MaderaId } from "@/lib/muebles";

/** Cinco tablones apoyados en la pared. El que miras se ensancha. */
export function Maderas() {
  const diseno = useDiseno();
  const [mirada, setMirada] = useState<MaderaId | null>(null);
  const abierta = mirada ?? diseno.madera;

  return (
    <section id="maderas" aria-labelledby="maderas-titulo" className="px-margen pt-seccion pb-seccion">
      <h2 id="maderas-titulo" className="texto-titular mb-10 md:mb-14">{maderas.titulo}</h2>

      <ul className="flex flex-col gap-3 lg:flex-row lg:gap-2" onPointerLeave={(e) => e.pointerType === "mouse" && setMirada(null)}>
        {maderasIds.map((id) => {
          const m = maderas.lista[id];
          const es = id === abierta;
          return (
            <li
              key={id}
              onPointerEnter={(e) => e.pointerType === "mouse" && setMirada(id)}
              className={`min-w-0 transition-[flex-grow] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] lg:basis-0 ${es ? "lg:grow-[5]" : "lg:grow"}`}
            >
              <button type="button" aria-expanded={es} aria-controls={`madera-${id}`} onClick={() => setMirada(id)} onFocus={() => setMirada(id)} className="block w-full text-left">
                <span
                  className={`relative block overflow-hidden transition-[height] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] lg:h-[clamp(16rem,47svh,38rem)] ${es ? "h-72" : "h-16"}`}
                >
                  <Image
                    src={`/pruebas/madera-${id}.webp`}
                    alt=""
                    fill
                    sizes="(max-width: 64rem) 100vw, 56vw"
                    className="object-cover"
                  />
                </span>
                <span className="texto-apartado block pt-3">{m.nombre}</span>
              </button>
              <div id={`madera-${id}`} hidden={!es} className="aparecer flex-wrap content-start items-end justify-between gap-x-10 gap-y-4 pt-1 pb-6 lg:min-h-36 lg:pb-0 [&:not([hidden])]:flex">
                <div className="max-w-[30em] text-lg text-plata-media">
                  <p>{m.texto}</p>
                  <p className="mt-1 text-plata">{m.para}</p>
                </div>
                <a href="#disena" onClick={() => elegirMadera(id)} className="flex min-h-11 items-center text-lg">
                  <span className="subrayado subrayado-fijo">{maderas.boton}</span>
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
