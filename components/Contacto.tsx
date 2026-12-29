import { contacto, interfaz, negocio } from "@/content/site";
import { Formulario } from "./Formulario";

export function Contacto() {
  const { datos } = contacto;
  return (
    <section id="contacto" aria-labelledby="contacto-titulo" className="overflow-x-clip px-margen py-seccion">
      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 id="contacto-titulo" className="texto-titular max-w-[11em] text-balance">{contacto.titulo}</h2>
          <p className="texto-cuerpo mt-5 max-w-[26em] text-plata-media">{contacto.texto}</p>
          <ul className="mt-10">
            {negocio.telefonos.map((t) => (
              <li key={t.enlace}>
                <a href={t.enlace} className="texto-telefono inline-block py-1">
                  <span className="subrayado">{t.texto}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <Formulario />
      </div>

      <dl className="mt-16 grid gap-x-10 gap-y-6 text-lg md:mt-24 md:grid-cols-3">
        <div>
          <dt className="text-plata-suave">{datos.direccion}</dt>
          <dd className="mt-1">
            {negocio.direccion}, {negocio.codigoPostal} {negocio.localidad} ({negocio.provincia})
            <a href={negocio.mapa} target="_blank" rel="noreferrer" className="flex min-h-11 w-fit items-center">
              <span className="subrayado subrayado-fijo">{interfaz.mapa}</span>
            </a>
          </dd>
        </div>
        <div>
          <dt className="text-plata-suave">{datos.horario}</dt>
          <dd className="mt-1">{negocio.horario}</dd>
        </div>
        <div>
          <dt className="text-plata-suave">{datos.correo}</dt>
          <dd>
            <a href={`mailto:${negocio.correo}`} className="flex min-h-11 w-fit items-center md:min-h-9">
              <span className="subrayado subrayado-fijo">{negocio.correo}</span>
            </a>
          </dd>
        </div>
      </dl>
    </section>
  );
}
