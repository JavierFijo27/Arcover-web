/** El mensaje del formulario: qué lleva, qué se comprueba y cómo se escribe. Lo usan el formulario y el envío. */
import { contacto, envioDirecto, negocio } from "@/content/site";
import { describir, enlace, leerCodigo } from "./diseno-texto";

/** Windows no abre enlaces de correo de más de unas 2.000 letras, y los espacios y acentos ocupan varias. */
const TOPE_ENLACE = 2000;
export const maximos = { nombre: 80, telefono: 30, correo: 120, mensaje: envioDirecto ? 2000 : 1000 };
export type Campo = keyof typeof maximos;
/** `mueble` es el código del diseño, o vacío si el cliente no lo añade. */
export type Mensaje = Record<Campo | "mueble", string>;

const { errores } = contacto.formulario;

/** Se queda con los textos esperados, recortados. Todo lo demás se descarta. */
export function limpiar(datos: unknown): Mensaje {
  const d = (typeof datos === "object" && datos !== null ? datos : {}) as Record<string, unknown>;
  const texto = (k: string) => (typeof d[k] === "string" ? d[k].trim() : "");
  const linea = (k: string) => texto(k).replace(/\s+/g, " ");
  return { nombre: linea("nombre"), telefono: linea("telefono"), correo: linea("correo"), mensaje: texto("mensaje"), mueble: linea("mueble") };
}

export function revisar(m: Mensaje) {
  const e: Partial<Record<Campo, string>> = {};
  if (!m.nombre) e.nombre = errores.nombre;
  if (m.telefono && (/[^\d\s+().-]/.test(m.telefono) || m.telefono.replace(/\D/g, "").length < 9)) e.telefono = errores.telefono;
  if (m.correo && !/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:".]{2,}$/.test(m.correo)) e.correo = errores.correo;
  if (envioDirecto && !m.telefono && !m.correo) e.telefono = errores.contestar;
  if (!m.mensaje) e.mensaje = errores.mensaje;
  for (const k of Object.keys(maximos) as Campo[]) if (m[k].length > maximos[k]) e[k] = errores.largo;
  return e;
}

export const asunto = (m: Mensaje) => `Mensaje de ${m.nombre} desde la web`;

export function redactar(m: Mensaje, origen: string) {
  const d = leerCodigo(m.mueble);
  const partes = [m.mensaje, [m.nombre, m.telefono, m.correo].filter(Boolean).join("\n")];
  if (d) {
    const { nombre, medidas, extra } = describir(d);
    partes.push([nombre, medidas, extra, enlace(d, origen)].join("\n"));
  }
  return partes.join("\n\n");
}

/** Enlace que abre el correo del cliente con todo escrito. */
export const enlaceCorreo = (carta: { asunto: string; texto: string }) =>
  `mailto:${negocio.correo}?subject=${encodeURIComponent(carta.asunto)}&body=${encodeURIComponent(carta.texto.replace(/\n/g, "\r\n"))}`;
export const cabeEnEnlace = (enlace: string) => enlace.length <= TOPE_ENLACE;
