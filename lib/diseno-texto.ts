/** El diseño escrito: su código para enlaces y su descripción. Sin React, para usarlo también en el servidor. */
import { disenador, maderas } from "@/content/site";
import { disenoInicial, maderasIds, rangos, tiposIds, type Diseno, type MaderaId, type Medida, type Tipo } from "./muebles";

const orden: Medida[] = ["ancho", "alto", "fondo", "extra"];

export function ajustar(tipo: Tipo, medida: Medida, valor: number) {
  const { min, max, paso } = rangos[tipo][medida];
  return Math.min(max, Math.max(min, min + Math.round((valor - min) / paso) * paso));
}

/** Por ejemplo, mesa-roble-200-75-90-4 */
export const codigo = (d: Diseno) => [d.tipo, d.madera, ...orden.map((m) => d[m])].join("-");

export function leerCodigo(texto: string): Diseno | null {
  const [tipo, madera, ...medidas] = texto.split("-");
  if (!tiposIds.includes(tipo as Tipo) || !maderasIds.includes(madera as MaderaId)) return null;
  const d = disenoInicial(tipo as Tipo, madera as MaderaId);
  orden.forEach((m, i) => {
    const v = Number(medidas[i]);
    if (medidas[i] && Number.isFinite(v)) d[m] = ajustar(d.tipo, m, v);
  });
  return d;
}

/** El diseño cabe en la dirección: ?mueble=mesa-roble-200-75-90-4 */
export const enlace = (d: Diseno, origen: string) => `${origen}/?mueble=${codigo(d)}#disena`;

export const unidadExtra = (tipo: Tipo) => (tipo === "mesa" ? " cm" : "");

export function describir(d: Diseno) {
  const t = disenador.tipos[d.tipo];
  return {
    nombre: `${t.nombre} de ${maderas.lista[d.madera].nombre.toLowerCase()}`,
    medidas: `${d.ancho} × ${d.alto} × ${d.fondo} cm`,
    extra: `${t.extra}: ${d.extra}${unidadExtra(d.tipo)}`,
  };
}
