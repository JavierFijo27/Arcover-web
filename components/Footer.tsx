import Link from "next/link";
import { negocio, pie } from "@/content/site";
import { Logo } from "./Logo";

export function Footer() {
  const enlace = "flex min-h-11 items-center";

  return (
    <footer className="border-t border-borde bg-negro px-margen py-12 text-lg">
      <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-8">
        <div>
          <Logo className="w-[130px]" />
          <p className="mt-5 max-w-[26ch] text-plata-suave">{pie.texto}</p>
        </div>
        <ul>
          {negocio.telefonos.map((t) => (
            <li key={t.enlace}>
              <a href={t.enlace} className={enlace}>
                <span className="subrayado">{t.texto}</span>
              </a>
            </li>
          ))}
        </ul>
        <ul className="text-plata-suave">
          {pie.legales.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={enlace}>
                <span className="subrayado">{l.texto}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}