"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { interfaz, menu, negocio } from "@/content/site";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";

/** Sección que ocupa el centro de la pantalla. En la portada no se marca ninguna. */
function useSeccionActiva() {
  const [activa, setActiva] = useState<string | null>(null);

  useEffect(() => {
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) setActiva(e.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const id of ["inicio", ...menu.map((m) => m.id)]) {
      const seccion = document.getElementById(id);
      if (seccion) observador.observe(seccion);
    }
    return () => observador.disconnect();
  }, []);

  return activa;
}

export function Header() {
  const activa = useSeccionActiva();
  const esPortada = usePathname() === "/";
  const telefono = negocio.telefonos[0];

  return (
    // Fondo opaco: el logo no tiene transparencia.
    <header className="fixed inset-x-0 top-0 z-40 flex h-cabecera items-center justify-between gap-4 bg-negro sm:gap-8 px-margen text-lg">
      <Link href="/#inicio" className="shrink-0">
        <Logo className="w-28 lg:w-30" prioritario />
      </Link>

      <nav aria-label={interfaz.navegacion} className="hidden lg:block">
        <ul className="flex gap-[clamp(1.25rem,2.4vw,2.5rem)]">
          {menu.map(({ id, texto }) => (
            <li key={id}>
              <a href={`/#${id}`} aria-current={esPortada && activa === id ? "location" : undefined} className="flex min-h-11 items-center">
                <span className="subrayado">{texto}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex shrink-0 items-center gap-3 sm:gap-6">
        <a href={telefono.enlace} className="flex min-h-11 items-center">
          <span className="subrayado">{telefono.texto}</span>
        </a>
        <MobileMenu />
      </div>
    </header>
  );
}