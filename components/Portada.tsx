"use client";

import { useEffect, useRef } from "react";
import { interfaz, imagenesDePrueba, negocio, portada } from "@/content/site";
import { encender, LUZ_INICIAL, portadas } from "@/lib/luz-portada";
import { cambiarMovimiento, reducido, useOfrecerMovimiento } from "@/lib/movimiento";
import { Boton } from "./Boton";

const VERTICAL = "(max-width: 40rem)";
const POSICION = 0.72; // Qué parte de la imagen se conserva al recortar por los lados.

/** Portada con la luz en manos de quien mira: ratón, dedo o el control de abajo. */
export function Portada() {
  const marco = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const control = useRef<HTMLInputElement>(null);
  const ofrecer = useOfrecerMovimiento();

  useEffect(() => {
    const zona = marco.current!, tela = lienzo.current!, mando = control.current!;
    const calma = reducido();
    const datos = portadas[window.matchMedia(VERTICAL).matches ? "vertical" : "horizontal"];
    let motor: Awaited<ReturnType<typeof encender>> = null;
    let vivo = true, raf = 0, antes = 0, tocada = false, paseo = 0;
    const meta = { luz: LUZ_INICIAL, x: 0.6, y: 0.3, halo: 0 };
    const ahora = { ...meta };

    function cuadro(t: number) {
      raf = 0;
      const dt = Math.min(0.05, (t - antes) / 1000);
      antes = t;
      if (paseo > 0 && !tocada) {
        // Un único barrido al cargar enseña que la luz se mueve.
        paseo = Math.max(0, paseo - dt / 3.4);
        const k = 1 - paseo;
        meta.luz = 0.12 + (LUZ_INICIAL - 0.12) * (1 - (1 - k) ** 3);
      }
      let mueve = paseo > 0 && !tocada;
      for (const k of ["luz", "x", "y", "halo"] as const) {
        const falta = meta[k] - ahora[k];
        if (Math.abs(falta) < 0.0008) ahora[k] = meta[k];
        else {
          ahora[k] += falta * (1 - Math.exp(-dt * (k === "halo" ? 4 : 9)));
          mueve = true;
        }
      }
      motor?.pintar(ahora.luz, [ahora.x, ahora.y], ahora.halo);
      mando.value = String(Math.round(ahora.luz * 100));
      if (mueve) pedir();
    }
    const pedir = () => {
      if (!raf && motor) raf = requestAnimationFrame(cuadro);
    };

    /** Del puntero a la imagen, teniendo en cuenta el recorte de `object-fit: cover`. */
    function apuntar(e: PointerEvent) {
      if (e.target === mando) return;
      const r = tela.getBoundingClientRect();
      const escala = Math.max(r.width / datos.ancho, r.height / datos.alto);
      const w = datos.ancho * escala, h = datos.alto * escala;
      const x = (e.clientX - r.left + (w - r.width) * (datos === portadas.vertical ? 0.5 : POSICION)) / w;
      const y = (e.clientY - r.top + (h - r.height) / 2) / h;
      const { lamparas } = datos;
      tocada = true;
      meta.luz = Math.min(1, Math.max(0, (x - lamparas[0].x) / (lamparas[lamparas.length - 1].x - lamparas[0].x)));
      meta.x = x;
      meta.y = y;
      meta.halo = 1;
      pedir();
    }
    const salir = () => {
      meta.halo = 0;
      pedir();
    };
    const mandar = () => {
      tocada = true;
      meta.luz = ahora.luz = Number(mando.value) / 100;
      meta.halo = 0;
      pedir();
    };

    const empezar = () =>
      encender(tela, datos).then((m) => {
        if (!vivo) return m?.apagar();
        if (!m) return;
        motor = m;
        if (!calma) {
          paseo = 1;
          ahora.luz = meta.luz = LUZ_INICIAL;
        }
        motor.pintar(ahora.luz, [ahora.x, ahora.y], 0);
        tela.style.opacity = "1";
        antes = performance.now();
        if (!calma) setTimeout(() => { antes = performance.now(); pedir(); }, 500);
      }, () => {});
    // La foto fija manda; la luz interactiva llega cuando el navegador ya ha terminado lo importante.
    const espera = setTimeout(empezar, 250);

    zona.addEventListener("pointermove", apuntar);
    zona.addEventListener("pointerdown", apuntar);
    zona.addEventListener("pointerleave", salir);
    mando.addEventListener("input", mandar);
    return () => {
      vivo = false;
      clearTimeout(espera);
      cancelAnimationFrame(raf);
      zona.removeEventListener("pointermove", apuntar);
      zona.removeEventListener("pointerdown", apuntar);
      zona.removeEventListener("pointerleave", salir);
      mando.removeEventListener("input", mandar);
    };
  }, []);

  return (
    <section
      id="inicio"
      aria-labelledby="inicio-titulo"
      className="relative flex min-h-svh flex-col pt-cabecera lg:h-svh lg:min-h-[34rem]"
    >
      <div ref={marco} className="relative min-h-[46svh] flex-1 touch-pan-y overflow-hidden">
        <picture>
          <source media={VERTICAL} srcSet="/pruebas/portada-movil.webp" />
          <img
            src="/pruebas/portada.webp"
            alt={portada.alt}
            width={1920}
            height={1072}
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover sm:object-[72%_50%]"
          />
        </picture>
        <canvas
          ref={lienzo}
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 sm:object-[72%_50%]"
        />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-3/5 bg-linear-to-r from-negro via-negro/55 to-transparent lg:block" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-negro to-transparent lg:hidden" />

        <label className="absolute right-margen bottom-3 z-10 flex min-h-11 items-center gap-4 texto-nota lg:bottom-8">
          <span>{portada.luz}</span>
          <input ref={control} type="range" min={0} max={100} defaultValue={LUZ_INICIAL * 100} className="deslizador w-36 md:w-52" />
        </label>
        <div className="absolute inset-x-margen top-1.5 z-10 flex flex-wrap items-center justify-end gap-x-2">
          {ofrecer && (
            <button type="button" onClick={cambiarMovimiento} className="mr-auto flex min-h-11 items-center lg:mr-0">
              <span className="etiqueta">
                <span className="con-calma underline underline-offset-3">{interfaz.activarMovimiento}</span>
                <span className="con-movimiento underline underline-offset-3">{interfaz.quitarMovimiento}</span>
              </span>
            </button>
          )}
          {imagenesDePrueba && <span className="etiqueta my-2">{interfaz.prueba}</span>}
        </div>
      </div>

      <div className="px-margen pt-8 pb-10 lg:pointer-events-none lg:absolute lg:bottom-0 lg:left-0 lg:max-w-[42vw] lg:pt-0 lg:pb-[clamp(2.5rem,7vh,5.5rem)]">
        <h1 id="inicio-titulo" className="texto-portada text-balance">
          {portada.titulo}
        </h1>
        <p className="texto-cuerpo mt-5 max-w-[26em] text-plata-media lg:mt-7">{portada.frase}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3 lg:pointer-events-auto lg:mt-9">
          <Boton href="#disena">{portada.boton}</Boton>
          <a href={negocio.telefonos[0].enlace} className="texto-cuerpo flex min-h-12 items-center">
            <span className="subrayado">{negocio.telefonos[0].texto}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
