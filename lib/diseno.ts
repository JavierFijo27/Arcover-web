/** Estado del mueble que diseña el cliente. Lo comparten la galería, las maderas, el diseñador y el contacto. */
import { useSyncExternalStore } from "react";
import { ajustar, leerCodigo } from "./diseno-texto";
import { disenoInicial, type Diseno, type MaderaId, type Medida, type Tipo } from "./muebles";

const inicial = disenoInicial("aparador", "roble");
let actual: Diseno = inicial;
const oyentes = new Set<() => void>();

const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => oyentes.delete(f);
};

function guardar(d: Diseno) {
  actual = d;
  for (const f of oyentes) f();
}

export const useDiseno = () => useSyncExternalStore(suscribir, () => actual, () => inicial);

/** El cliente ha tocado el diseño, o ha pedido presupuesto del que ya había. */
export const esDelCliente = (d: Diseno) => d !== inicial;
export const quedarmelo = () => guardar({ ...actual });

export const elegirMadera = (madera: MaderaId) => guardar({ ...actual, madera });
export const elegirTipo = (tipo: Tipo) => tipo !== actual.tipo && guardar(disenoInicial(tipo, actual.madera));
export function elegirMedida(medida: Medida, valor: number) {
  const v = ajustar(actual.tipo, medida, valor);
  if (v !== actual[medida]) guardar({ ...actual, [medida]: v });
}

export function leerEnlace() {
  const d = leerCodigo(new URLSearchParams(location.search).get("mueble") ?? "");
  if (d) guardar(d);
}
