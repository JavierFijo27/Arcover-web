"use client";

import { useEffect, useRef } from "react";
import { interfaz, menu, negocio } from "@/content/site";
import { Logo } from "./Logo";

/** Panel a pantalla completa. `showModal` ya atrapa el foco, cierra con Escape y lo devuelve. */
export function MobileMenu() {
  const ref = useRef<HTMLDialogElement>(null);
  const cerrar = () => ref.current?.close();

  useEffect(() => {
    // Si la ventana crece hasta mostrar el menú normal, el panel no debe quedarse abierto.
    const escritorio = window.matchMedia("(min-width: 1024px)");
    escritorio.addEventListener("change", cerrar);
    return () => escritorio.removeEventListener("change", cerrar);
  }, []);

  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => ref.current?.showModal()} className="flex min-h-11 min-w-11 items-center justify-end">
        <span className="subrayado">{interfaz.abrirMenu}</span>
      </button>

      <dialog
        ref={ref}
        aria-label={interfaz.abrirMenu}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-negro text-plata"
      >
        <div className="flex min-h-full flex-col px-margen pb-8">
          <div className="flex h-cabecera shrink-0 items-center justify-between">
            <Logo className="w-28" />
            <button type="button" onClick={cerrar} className="flex min-h-11 items-center text-lg">
              <span className="subrayado">{interfaz.cerrarMenu}</span>
            </button>
          </div>

          <nav aria-label={interfaz.navegacion} className="my-auto py-8">
            <ul>
              {menu.map(({ id, texto }) => (
                <li key={id}>
                  <a href={`/#${id}`} onClick={cerrar} className="texto-titular block py-2">
                    {texto}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <ul className="flex flex-wrap gap-x-8 text-xl">
            {negocio.telefonos.map((t) => (
              <li key={t.enlace}>
                <a href={t.enlace} className="flex min-h-11 items-center">
                  {t.texto}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </div>
  );
}
