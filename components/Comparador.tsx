"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { comparador, imagenesDePrueba, interfaz } from "@/content/site";
import { reducido } from "@/lib/movimiento";

/** Cotas del plano, en las mismas coordenadas que la imagen (1920 x 1088). */
export type CotaPlano = { a: [number, number]; b: [number, number]; texto: string };

const ANCHO = 1920;
const ALTO = 1088;

/** El plano y la cocina, uno encima de otro. La línea de corte se arrastra. */
export function Comparador({ cotas }: { cotas: CotaPlano[] }) {
  const marco = useRef<HTMLDivElement>(null);
  const [corte, setCorte] = useState(46);
  const [suave, setSuave] = useState(false);

  useEffect(() => {
    // La primera vez que se ve, la línea entra desde la derecha y deja la cocina a medio aparecer.
    if (reducido()) return;
    const o = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        setCorte(96);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          setSuave(true);
          setCorte(46);
        }));
      },
      { threshold: 0.45 },
    );
    o.observe(marco.current!);
    return () => o.disconnect();
  }, []);

  const mover = (e: React.PointerEvent) => {
    const r = marco.current!.getBoundingClientRect();
    setSuave(false);
    setCorte(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
  };
  const tecla = (e: React.KeyboardEvent) => {
    const paso = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4, PageDown: -20, PageUp: 20, Home: -100, End: 100 }[e.key];
    if (paso === undefined) return;
    e.preventDefault();
    setSuave(true);
    setCorte((c) => Math.min(100, Math.max(0, c + paso)));
  };
  const transicion = suave ? "duration-[900ms] ease-[cubic-bezier(.2,.7,.2,1)]" : "duration-0";

  return (
    <div
      ref={marco}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        mover(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && mover(e)}
      className="relative aspect-[3/2] cursor-ew-resize touch-pan-y overflow-hidden bg-superficie select-none md:aspect-[1920/1088] lg:aspect-auto lg:h-[min(88svh,56.7vw)]"
    >
      <Image src="/pruebas/cocina.webp" alt={comparador.altDespues} fill sizes="100vw" draggable={false} className="object-cover" />

      <div className={`absolute inset-0 transition-[clip-path] ${transicion}`} style={{ clipPath: `inset(0 ${100 - corte}% 0 0)` }}>
        <Image src="/pruebas/cocina-plano.webp" alt={comparador.altAntes} fill sizes="100vw" draggable={false} className="object-cover" />
        <svg aria-hidden viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          {cotas.map(({ a, b, texto }) => {
            const vertical = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
            const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            const t = vertical ? [9, 0] : [0, 9];
            return (
              <g key={texto} stroke="var(--negro)" strokeWidth={1.8}>
                <path d={`M${a} L${b} M${a[0] - t[0]} ${a[1] - t[1]} l${t[0] * 2} ${t[1] * 2} M${b[0] - t[0]} ${b[1] - t[1]} l${t[0] * 2} ${t[1] * 2}`} fill="none" />
                <text
                  x={mx} y={my} dy={vertical ? -10 : -12} textAnchor="middle" stroke="none" fill="var(--negro)" fontSize={30}
                  transform={vertical ? `rotate(-90 ${mx} ${my})` : undefined}
                >
                  {texto}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div aria-hidden className={`absolute inset-y-0 w-0.5 -translate-x-1/2 bg-rojo transition-[left] ${transicion}`} style={{ left: `${corte}%` }} />
      <button
        type="button"
        role="slider"
        aria-label={comparador.ayuda}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(corte)}
        aria-valuetext={`${Math.round(corte)} %`}
        onKeyDown={tecla}
        style={{ left: `clamp(1.75rem, ${corte}%, calc(100% - 1.75rem))` }}
        className={`absolute top-1/2 flex h-14 w-14 -translate-1/2 cursor-ew-resize items-center justify-center rounded-full bg-negro text-plata transition-[left] ${transicion}`}
      >
        <svg aria-hidden viewBox="0 0 28 14" className="w-7" fill="none" stroke="currentColor" strokeWidth={1.6}>
          <path d="M8 1 2 7l6 6M20 1l6 6-6 6" />
        </svg>
      </button>

      <span className={`etiqueta absolute bottom-4 left-margen transition-opacity duration-300 ${corte < 14 ? "opacity-0" : ""}`}>{comparador.antes}</span>
      <span className={`etiqueta absolute right-margen bottom-4 transition-opacity duration-300 ${corte > 86 ? "opacity-0" : ""}`}>
        {comparador.despues}
        {imagenesDePrueba && ` · ${interfaz.prueba.toLowerCase()}`}
      </span>
    </div>
  );
}
