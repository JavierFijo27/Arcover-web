const base =
  "inline-flex min-h-12 items-center justify-center rounded-[2px] px-6 text-lg leading-tight font-medium transition-colors duration-200 aria-disabled:opacity-70";

const variantes = {
  /** El único rojo sólido de la web. */
  principal: "bg-rojo text-white hover:bg-rojo-hover active:bg-rojo-active",
  /** Contorno del color del texto: sirve sobre negro, sobre plata y sobre madera. */
  contorno: "border border-current/35 hover:border-current active:border-rojo",
};

type Props = {
  variante?: keyof typeof variantes;
  className?: string;
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  tipo?: "button" | "submit";
  /** Ocupado: se ve apagado, pero conserva el foco. */
  inactivo?: boolean;
};

export function Boton({ href, onClick, tipo = "button", inactivo, variante = "principal", className = "", children }: Props) {
  const clases = `${base} ${variantes[variante]} ${className}`;
  return href ? (
    <a href={href} onClick={onClick} className={clases}>
      {children}
    </a>
  ) : (
    <button type={tipo} onClick={onClick} aria-disabled={inactivo || undefined} className={clases}>
      {children}
    </button>
  );
}
