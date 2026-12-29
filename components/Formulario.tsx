"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { contacto, envioDirecto, negocio } from "@/content/site";
import { esDelCliente, useDiseno } from "@/lib/diseno";
import { codigo, describir } from "@/lib/diseno-texto";
import { asunto, cabeEnEnlace, enlaceCorreo, limpiar, maximos, redactar, revisar, type Campo } from "@/lib/mensaje";
import { reducido } from "@/lib/movimiento";
import { Boton } from "./Boton";

const t = contacto.formulario;

/** Dónde cae la punta dentro de la imagen del lápiz, de arriba abajo. */
const PUNTA = 0.86;

/** Formulario fresado en un tablero de la madera que el cliente tenga elegida. */
export function Formulario() {
  const diseno = useDiseno();
  const { nombre, medidas } = describir(diseno);
  const formulario = useRef<HTMLFormElement>(null);
  const lapiz = useRef<HTMLImageElement>(null);
  const hecho = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<"escribir" | "listo" | "enviando" | "hecho" | "fallo">("escribir");
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({});
  const [carta, setCarta] = useState({ asunto: "", texto: "" });
  const [aviso, setAviso] = useState("");

  /** Lleva la punta del lápiz al campo en el que se está escribiendo. En el móvil no hay sitio y se queda arriba. */
  function acercar() {
    const l = lapiz.current;
    const campo = document.activeElement;
    if (!l || !formulario.current) return;
    if (!matchMedia("(width >= 48rem)").matches) l.style.translate = "";
    else if (campo?.matches("[data-campo]") && formulario.current.contains(campo)) {
      const c = campo.getBoundingClientRect();
      const y = c.top - l.parentElement!.getBoundingClientRect().top + Math.min(c.height, 60) / 2;
      l.style.translate = `0 ${Math.round(y - l.offsetTop - l.offsetHeight * PUNTA)}px`;
    }
  }

  useEffect(() => {
    const o = new ResizeObserver(acercar);
    o.observe(formulario.current!);
    return () => o.disconnect();
  }, []);

  function escribir(e: React.InputEvent<HTMLFormElement>) {
    const campo = (e.target as HTMLInputElement).name as Campo;
    if (estado === "listo" || estado === "fallo") setEstado("escribir"); // el mensaje preparado ya no es el que hay escrito
    if (errores[campo] || (campo === "correo" && errores.telefono)) {
      setErrores((x) => ({ ...x, [campo]: undefined, ...(campo === "correo" && { telefono: undefined }) }));
    }
    if (lapiz.current && campo in maximos && !reducido()) lapiz.current.style.rotate = lapiz.current.style.rotate === "-2deg" ? "1.5deg" : "-2deg";
  }

  async function enviar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (estado === "enviando") return;
    const f = e.currentTarget;
    const datos = Object.fromEntries(new FormData(f));
    const mensaje = limpiar({ ...datos, mueble: datos.adjuntar ? codigo(diseno) : "" });
    const fallos = revisar(mensaje);
    const nueva = { asunto: asunto(mensaje), texto: redactar(mensaje, location.origin) };
    if (!envioDirecto && !fallos.mensaje && !cabeEnEnlace(enlaceCorreo(nueva))) fallos.mensaje = t.errores.largo;
    flushSync(() => setErrores(fallos));
    const primero = (Object.keys(maximos) as Campo[]).find((k) => fallos[k]);
    if (primero) return (f.elements.namedItem(primero) as HTMLElement).focus();

    setAviso("");
    setCarta(nueva);
    if (!envioDirecto) {
      mostrarPanel("listo");
      Object.assign(document.createElement("a"), { href: enlaceCorreo(nueva) }).click();
      return;
    }
    setEstado("enviando");
    const r = await fetch("/api/contacto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...mensaje, asunto2: datos.asunto2 }),
      signal: AbortSignal.timeout(30_000),
    }).catch(() => null);
    if (r?.ok) {
      flushSync(() => setEstado("hecho"));
      f.reset();
      hecho.current?.focus({ preventScroll: true });
      hecho.current?.scrollIntoView({ block: "center" });
    } else mostrarPanel("fallo");
  }

  function mostrarPanel(cual: "listo" | "fallo") {
    flushSync(() => setEstado(cual));
    panel.current?.scrollIntoView({ block: "nearest" });
  }

  function otro() {
    flushSync(() => setEstado("escribir"));
    (formulario.current!.elements.namedItem("nombre") as HTMLElement).focus();
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(carta.texto);
      setAviso(t.fallo.copiado);
    } catch {
      setAviso(t.fallo.noCopiado);
    }
  }

  const campo = (k: Campo, etiqueta: string, extra: React.InputHTMLAttributes<HTMLInputElement> & { ayuda?: string } = {}) => {
    const { ayuda, className = "", ...resto } = extra;
    const comun = {
      id: `c-${k}`,
      name: k,
      maxLength: maximos[k],
      "data-campo": true,
      "aria-invalid": errores[k] ? true : undefined,
      "aria-describedby": [errores[k] && `e-${k}`, ayuda].filter(Boolean).join(" ") || undefined,
      className: "cajeado",
    };
    return (
      <div className={className}>
        <label htmlFor={comun.id} className="grabado mb-1.5 block text-lg font-medium">{etiqueta}</label>
        {k === "mensaje" ? <textarea {...comun} required rows={4} placeholder={t.ejemplo} /> : <input type="text" {...comun} {...resto} />}
        {errores[k] && <p id={`e-${k}`} className="mt-2 w-fit rounded-[2px] bg-negro px-3 py-1.5 text-base leading-snug text-plata">{errores[k]}</p>}
      </div>
    );
  };

  return (
    <div className="tablero" data-madera={diseno.madera} style={{ "--veta": `url(/pruebas/madera-${diseno.madera}.webp)` } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element -- decorativas, ya servidas a su tamaño */}
      <img src="/pruebas/virutas.webp" alt="" width={624} height={480} loading="lazy" className="virutas" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={lapiz} src="/pruebas/lapiz.webp" alt="" width={480} height={624} loading="lazy" className="lapiz" />

      <form ref={formulario} method="post" action="/api/contacto" noValidate onSubmit={enviar} onFocus={acercar} onInput={escribir} aria-labelledby="formulario-titulo" inert={estado === "hecho"} className={`@container ${estado === "hecho" ? "invisible" : ""}`}>
        <h3 id="formulario-titulo" className="texto-paso grabado">{t.titulo}</h3>

        <div className="mt-7 grid gap-5 @md:grid-cols-2">
          {campo("nombre", t.nombre, { required: true, autoComplete: "name", className: "col-span-full" })}
          {envioDirecto ? (
            <>
              {campo("telefono", t.telefono, { type: "tel", inputMode: "tel", autoComplete: "tel", ayuda: "c-contestar" })}
              {campo("correo", t.correo, { type: "email", inputMode: "email", autoComplete: "email", ayuda: "c-contestar" })}
              <p id="c-contestar" className="grabado -mt-2.5 text-base col-span-full">{t.contestar}</p>
            </>
          ) : (
            campo("telefono", t.telefonoOpcional, { type: "tel", inputMode: "tel", autoComplete: "tel", className: "col-span-full" })
          )}
          {campo("mensaje", t.mensaje, { className: "col-span-full" })}
        </div>

        {/* Trampa para programas: las personas no la ven ni llegan a ella con el teclado. */}
        <input type="text" name="asunto2" tabIndex={-1} autoComplete="off" aria-hidden className="absolute h-0 w-0 opacity-0" />

        {esDelCliente(diseno) && (
          <label className="mt-5 flex cursor-pointer items-start gap-3.5 py-1">
            <input type="checkbox" name="adjuntar" value="si" defaultChecked className="casilla" />
            <span className="grabado text-lg leading-snug">
              <span className="font-medium">{t.adjuntar}</span>
              <br />
              {nombre}, {medidas}
            </span>
          </label>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Boton tipo="submit" inactivo={estado === "enviando"}>{!envioDirecto ? t.preparar : estado === "enviando" ? t.enviando : t.enviar}</Boton>
          <p className="grabado max-w-[12em] text-base md:max-w-[17em] leading-snug">
            {envioDirecto ? t.privacidad : t.ayudaPreparar}{" "}
            <Link href="/privacidad" className="underline underline-offset-3">{t.enlacePrivacidad}</Link>
          </p>
        </div>

        <div ref={panel} role="alert" className="scroll-mb-8">
          {(estado === "fallo" || estado === "listo") && (
            <div className="mt-6 rounded-[2px] bg-negro p-5 text-plata md:p-6">
              <p className="texto-apartado">{t[estado].titulo}</p>
              <p className="mt-2">
                {t[estado].texto}
                {estado === "listo" && <> <span className="font-medium wrap-anywhere">{negocio.correo}</span>.</>}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Boton variante="contorno" href={enlaceCorreo(carta)}>{t[estado].abrir}</Boton>
                <Boton variante="contorno" onClick={copiar}>{aviso || t.fallo.copiar}</Boton>
              </div>
            </div>
          )}
        </div>
      </form>

      {estado === "hecho" && (
        <div className="aparecer absolute inset-0 flex flex-col items-start justify-center p-(--aire) pr-(--aire-lapiz)">
          <h3 ref={hecho} tabIndex={-1} className="texto-titular grabado outline-none">{t.hecho.titulo}</h3>
          <p className="texto-cuerpo grabado mt-4 max-w-[22em]">{t.hecho.texto}</p>
          <Boton variante="contorno" className="mt-7" onClick={otro}>{t.hecho.otro}</Boton>
        </div>
      )}
    </div>
  );
}
