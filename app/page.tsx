import { Contacto } from "@/components/Contacto";
import { Disenador } from "@/components/Disenador";
import { Maderas } from "@/components/Maderas";
import { Portada } from "@/components/Portada";
import { Taller } from "@/components/Taller";
import { Trabajos } from "@/components/Trabajos";
import { negocio, seo } from "@/content/site";

// Solo datos reales.
const datosEstructurados = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: negocio.nombre,
  description: seo.descripcion,
  telephone: negocio.telefonos.map((t) => t.e164),
  email: negocio.correo,
  address: {
    "@type": "PostalAddress",
    streetAddress: negocio.direccion,
    postalCode: negocio.codigoPostal,
    addressLocality: negocio.localidad,
    addressRegion: negocio.provincia,
    addressCountry: "ES",
  },
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: negocio.horarioGoogle.dias,
    opens: negocio.horarioGoogle.abre,
    closes: negocio.horarioGoogle.cierra,
  },
  ...(negocio.url && { url: negocio.url }),
};

export default function Pagina() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados).replace(/</g, "\\u003c") }}
      />
      <Portada />
      <Trabajos />
      <Maderas />
      <Disenador />
      <Taller />
      <Contacto />
    </>
  );
}
