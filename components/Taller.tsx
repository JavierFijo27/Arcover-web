import Image from "next/image";
import { imagenesDePrueba, interfaz, negocio, taller } from "@/content/site";

export function Taller() {
  const { imagen, tambien } = taller;
  return (
    <section id="taller" aria-labelledby="taller-titulo" className="lg:grid lg:min-h-[min(calc(100svh-var(--alto-cabecera)),60vw)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="relative aspect-[4/3] md:aspect-[3/2] lg:order-2 lg:aspect-auto">
        <Image src={imagen.src} alt={imagen.alt} fill sizes="(max-width: 64rem) 100vw, 60vw" className="object-cover object-[40%_50%]" />
        {imagenesDePrueba && <span className="etiqueta absolute right-margen bottom-4">{interfaz.prueba}</span>}
      </div>

      <div className="flex flex-col justify-center px-margen pt-10 lg:py-16">
        <h2 id="taller-titulo" className="texto-titular">{taller.titulo}</h2>
        <p className="texto-cuerpo mt-5 max-w-[30em]">{taller.texto}</p>
        <p className="texto-cuerpo mt-5 text-plata-media">
          {negocio.direccion}, {negocio.localidad}
          <br />
          {negocio.horario}
        </p>
        <a href={negocio.mapa} target="_blank" rel="noreferrer" className="texto-cuerpo flex min-h-11 items-center self-start">
          <span className="subrayado subrayado-fijo">{interfaz.mapa}</span>
        </a>
        <h3 className="texto-apartado mt-9 mb-3">{tambien.titulo}</h3>
        <ul className="texto-cuerpo flex flex-wrap gap-x-8 gap-y-1 text-plata-media">
          {tambien.lista.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}