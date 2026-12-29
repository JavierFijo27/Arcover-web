import Image from "next/image";
import { logo } from "@/content/site";

/**
 * Único punto donde se pinta el logo. El archivo se cambia en `content/site.ts`.
 * El desplazamiento alinea el círculo, y no el margen del recorte, con el resto de textos.
 */
export function Logo({ className = "w-30", prioritario = false }: { className?: string; prioritario?: boolean }) {
  return (
    <Image
      src={logo.src}
      alt={logo.alt}
      width={logo.ancho}
      height={logo.alto}
      preload={prioritario}
      unoptimized
      className={`-ml-[3px] h-auto max-w-[130px] ${className}`}
    />
  );
}
