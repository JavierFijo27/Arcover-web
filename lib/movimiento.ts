/**
 * La web respeta a quien tiene las animaciones desactivadas en su equipo, pero le deja activarlas aquí.
 * La elección se guarda en su navegador y se aplica antes de pintar la página.
 */
import { useSyncExternalStore } from "react";
import { CLAVE_MOVIMIENTO as CLAVE } from "./guion-inicial";

const pideCalma = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const reducido = () => pideCalma() && document.documentElement.dataset.movimiento !== "si";

/** Si hay que ofrecer el botón: solo a quien tiene las animaciones apagadas en su equipo. */
export const useOfrecerMovimiento = () => useSyncExternalStore(() => () => {}, pideCalma, () => false);

export function cambiarMovimiento() {
  try {
    if (reducido()) localStorage.setItem(CLAVE, "si");
    else localStorage.removeItem(CLAVE);
  } catch {}
  location.reload();
}