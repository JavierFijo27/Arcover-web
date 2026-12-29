import Link from "next/link";
import { interfaz, type legales } from "@/content/site";

export function LegalPage({ pagina }: { pagina: (typeof legales)[keyof typeof legales] }) {
  return (
    <article className="min-h-svh px-margen pt-[calc(var(--alto-cabecera)+6rem)] pb-seccion">
      <div className="grid gap-y-10 md:grid-cols-2">
        <h1 className="texto-titular">{pagina.titulo}</h1>
        <div className="space-y-10">
          {pagina.apartados.map((a) => (
            <section key={a.titulo}>
              <h2 className="texto-apartado mb-4">{a.titulo}</h2>
              {a.parrafos.map((p) => (
                <p key={p} className="texto-cuerpo mb-3 text-plata-media">
                  {p}
                </p>
              ))}
            </section>
          ))}
          <Link href="/" className="inline-flex min-h-11 items-center text-lg">
            <span className="subrayado">{interfaz.volver}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
