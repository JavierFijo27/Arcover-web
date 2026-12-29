/**
 * Recibe el formulario de contacto y lo manda al correo del negocio.
 * Sale de la cuenta CORREO_USUARIO, que puede ser distinta de la que recibe: no hace falta entrar en el correo del negocio.
 * Los datos de esa cuenta van en `.env.local`, nunca aquí. Ver README, «Recibir los mensajes».
 */
import nodemailer from "nodemailer";
import { envioDirecto, negocio } from "@/content/site";
import { asunto, limpiar, redactar, revisar } from "@/lib/mensaje";

const responder = (estado: number, motivo?: string) => Response.json(motivo ? { motivo } : { ok: true }, { status: estado });

// Freno a los envíos en cadena. Vive en memoria y cada dirección se borra al acabar la ventana, como dice /privacidad.
const VENTANA = 10 * 60_000;
const TOPE = 5;
const envios = new Map<string, number>();

function demasiados(ip: string) {
  const n = envios.get(ip) ?? 0;
  if (n >= TOPE) return true;
  if (!n) setTimeout(() => envios.delete(ip), VENTANA).unref();
  envios.set(ip, n + 1);
  return false;
}

export async function POST(request: Request) {
  if (!envioDirecto) return responder(404, "apagado");
  const cabeceras = request.headers;
  const origen = cabeceras.get("origin");
  const anfitrion = cabeceras.get("x-forwarded-host") ?? cabeceras.get("host");
  if (!origen || !URL.canParse(origen) || new URL(origen).host !== anfitrion) return responder(403, "origen");

  let datos: unknown;
  try {
    const cuerpo = await request.text();
    if (cuerpo.length > 12_000) return responder(413, "largo");
    datos = JSON.parse(cuerpo);
  } catch {
    return responder(400, "formato");
  }

  // Casilla que las personas no ven: si llega rellena, lo ha escrito un programa.
  if ((datos as { asunto2?: unknown } | null)?.asunto2) return responder(422, "datos");
  const mensaje = limpiar(datos);
  if (Object.keys(revisar(mensaje)).length) return responder(422, "datos");

  const { CORREO_CLAVE, CORREO_USUARIO, CORREO_SERVIDOR = "smtp.gmail.com", CORREO_PUERTO = "465" } = process.env;
  if (!CORREO_CLAVE || !CORREO_USUARIO) {
    console.warn("Formulario de contacto: faltan CORREO_USUARIO o CORREO_CLAVE en .env.local, el mensaje no se ha enviado.");
    return responder(503, "sin-configurar");
  }
  if (demasiados(cabeceras.get("x-forwarded-for")?.split(",")[0].trim() || "sin-ip")) return responder(429, "demasiados");

  try {
    await nodemailer
      .createTransport({
        host: CORREO_SERVIDOR,
        port: Number(CORREO_PUERTO),
        secure: CORREO_PUERTO === "465",
        // Google enseña la clave en grupos de cuatro letras; los espacios sobran.
        auth: { user: CORREO_USUARIO, pass: CORREO_SERVIDOR === "smtp.gmail.com" ? CORREO_CLAVE.replace(/\s/g, "") : CORREO_CLAVE },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      })
      .sendMail({
        from: { name: `Web de ${negocio.nombre}`, address: CORREO_USUARIO },
        to: negocio.correo,
        ...(mensaje.correo && { replyTo: { name: mensaje.nombre, address: mensaje.correo } }),
        subject: asunto(mensaje),
        text: redactar(mensaje, negocio.url ?? origen),
      });
  } catch (error) {
    console.error("Formulario de contacto: no se ha podido enviar.", error instanceof Error ? error.message : error);
    return responder(502, "envio");
  }
  return responder(200);
}
