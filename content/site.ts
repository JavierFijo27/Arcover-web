/**
 * TODO EL CONTENIDO DE LA WEB ESTÁ AQUÍ.
 *
 * - Lo que aparece entre [CORCHETES] es un dato pendiente: sustitúyelo por el real.
 * - `confirmado: false` marca textos de partida que el negocio todavía debe validar.
 * - Las imágenes de `public/pruebas/` están hechas por ordenador. Cámbialas por fotos reales antes de publicar.
 */

export const negocio = {
  nombre: "Arcover Studio",
  localidad: "Écija",
  provincia: "Sevilla",
  codigoPostal: "41400",
  direccion: "Calle Ronda San Agustín, 17",
  mapa: "https://www.google.com/maps/search/?api=1&query=Calle+Ronda+San+Agust%C3%ADn+17%2C+41400+%C3%89cija%2C+Sevilla",
  /** Si cambia el horario, cambia las dos líneas: la primera se lee en la web y la segunda la usa Google. */
  horario: "De lunes a viernes, de 8:00 a 14:00",
  horarioGoogle: { dias: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], abre: "08:00", cierra: "14:00" },
  /** Aquí llegan los mensajes del formulario. */
  correo: "arcoverecija25@gmail.com",
  /** Dirección pública de la web, por ejemplo "https://ejemplo.es". Pendiente. */
  url: null as string | null,
  telefonos: [
    { texto: "625 183 366", enlace: "tel:+34625183366", e164: "+34625183366" },
    { texto: "622 089 757", enlace: "tel:+34622089757", e164: "+34622089757" },
  ],
} as const;

/** Cambia aquí el archivo del logo cuando exista un SVG o un PNG grande con transparencia. */
export const logo = {
  src: "/logo-cabecera.png",
  ancho: 260,
  alto: 100,
  alt: "Arcover Studio",
} as const;

export const seo = {
  titulo: "Carpintería a medida en Écija | Arcover Studio",
  descripcion:
    "Taller y tienda de carpintería a medida en Écija (Sevilla). Elige la madera, dibuja tu mueble con tus medidas y pide presupuesto: 625 183 366.",
} as const;

/** Mientras sea `true`, cada imagen lleva la etiqueta "Imagen de prueba". Ponlo en `false` al cambiarlas por fotos reales. */
export const imagenesDePrueba = true;

/**
 * Cómo llegan los mensajes del formulario.
 * - `false`: el botón abre el correo del cliente con el mensaje escrito, y lo envía él. No necesita ninguna cuenta.
 * - `true`: los envía la web. Hace falta una cuenta de Gmail en `.env.local` (ver README, «Recibir los mensajes»).
 */
export const envioDirecto: boolean = false;

export const menu = [
  { texto: "Trabajos", id: "trabajos" },
  { texto: "Maderas", id: "maderas" },
  { texto: "Diseña el tuyo", id: "disena" },
  { texto: "Taller y tienda", id: "taller" },
  { texto: "Contacto", id: "contacto" },
] as const;

export const interfaz = {
  saltar: "Saltar al contenido",
  navegacion: "Principal",
  abrirMenu: "Menú",
  cerrarMenu: "Cerrar",
  volver: "Volver al inicio",
  activarMovimiento: "Activar animaciones",
  quitarMovimiento: "Quitar animaciones",
  anteriores: "Ver anteriores",
  siguientes: "Ver siguientes",
  prueba: "Imagen de prueba",
  mapa: "Cómo llegar",
} as const;

export const portada = {
  titulo: "Muebles a medida, hechos en Écija",
  frase: "Elige la madera, pon tus medidas y mira cómo queda antes de llamarnos.",
  boton: "Diseña tu mueble",
  luz: "Mueve la luz",
  alt: "Aparador de roble delante de una pared de listones de nogal, con una rama de olivo en un jarrón",
} as const;

export const comparador = {
  titulo: "Del plano a tu cocina",
  texto: "Primero la ves dibujada, con sus cotas. Después, montada. Arrastra la línea de corte.",
  ayuda: "Cuánto se ve del plano",
  antes: "Plano",
  despues: "Cocina",
  altAntes: "Dibujo a línea de una cocina de frente, con las medidas acotadas",
  altDespues: "La misma cocina terminada, en roble con encimera y frente negros",
} as const;

export type Trabajo = {
  nombre: string;
  texto: string;
  src: string;
  alt: string;
  ancho: number;
  alto: number;
  /** Si tiene un tipo del diseñador, ofrece dibujarlo con otras medidas. */
  tipo?: "aparador" | "estanteria" | "mesa" | "armario";
};

/** Imágenes de prueba hechas por ordenador. Sustituye `src`, `alt` y los textos por trabajos reales. */
export const trabajos: { titulo: string; texto: string; boton: string; piezas: Trabajo[] } = {
  titulo: "Lo que puedes encargar",
  texto: "Cada mueble se hace para un hueco concreto. Desliza y, si uno te encaja, ponle tus medidas.",
  boton: "Ponle tus medidas",
  piezas: [
    {
      nombre: "Armarios y vestidores",
      texto: "De suelo a techo, con el interior repartido según lo que guardas.",
      src: "/pruebas/armario.webp",
      alt: "Armario de nogal con las puertas abiertas: ropa colgada, cajones y baldas",
      ancho: 1200,
      alto: 1504,
      tipo: "armario",
    },
    {
      nombre: "Mesas y bancos",
      texto: "Tú pones el largo, el fondo y la madera.",
      src: "/pruebas/mesa.webp",
      alt: "Mesa de comedor de roble con banco, bajo una lámpara negra",
      ancho: 1680,
      alto: 1120,
      tipo: "mesa",
    },
    {
      nombre: "Puertas",
      texto: "Hechas al hueco que tienes, aunque no sea de medida estándar.",
      src: "/pruebas/puerta.webp",
      alt: "Puerta de nogal de lamas verticales, entreabierta a una habitación iluminada",
      ancho: 1200,
      alto: 1504,
    },
    {
      nombre: "Librerías y salón",
      texto: "Baldas a la altura de tus libros, no al revés.",
      src: "/pruebas/libreria.webp",
      alt: "Librería de roble de pared, llena de libros, junto a una lámpara de pie",
      ancho: 1680,
      alto: 1120,
      tipo: "estanteria",
    },
    {
      nombre: "Uniones a la vista",
      texto: "Cola de milano: la esquina se sujeta sola, sin tornillos.",
      src: "/pruebas/ensamble.webp",
      alt: "Primer plano de una unión en cola de milano entre nogal y fresno, a medio encajar",
      ancho: 1200,
      alto: 1504,
    },
  ],
};

/** Maderas del diseñador. Pendiente de que el negocio confirme con cuáles trabaja. */
export const maderas = {
  titulo: "Elige la madera",
  boton: "Probarla en mi mueble",
  confirmado: false,
  lista: {
    roble: { nombre: "Roble", texto: "Dura y de poro abierto. Aguanta el uso diario y con los años se dora.", para: "Cocinas, mesas y suelos" },
    nogal: { nombre: "Nogal", texto: "Oscura y cálida, con vetas que no se repiten. Se aclara un poco con el tiempo.", para: "Aparadores, puertas y vestidores" },
    fresno: { nombre: "Fresno", texto: "Clara y elástica, con la veta muy dibujada. Admite bien el tinte.", para: "Mesas, sillas y armarios" },
    haya: { nombre: "Haya", texto: "De grano fino y casi sin dibujo. Queda lisa al tacto y resiste los golpes.", para: "Cajones, bancos y sillas" },
    pino: { nombre: "Pino", texto: "Ligera y blanda, con los nudos a la vista. Se vuelve más miel con la luz.", para: "Estanterías y muebles rústicos" },
  },
} as const;

export const disenador = {
  titulo: "Dibuja el tuyo",
  texto: "Tira de las cotas del mueble o usa los controles. Puedes girarlo, abrirlo y ver sus piezas.",
  grupos: { tipo: "Mueble", madera: "Madera", medidas: "Medidas" },
  tipos: {
    aparador: { nombre: "Aparador", extra: "Módulos" },
    estanteria: { nombre: "Estantería", extra: "Baldas" },
    mesa: { nombre: "Mesa", extra: "Grosor del tablero" },
    armario: { nombre: "Armario", extra: "Puertas" },
  },
  medidas: { ancho: "Ancho", alto: "Alto", fondo: "Fondo" },
  abrir: "Abrir",
  cerrar: "Cerrar",
  separar: "Ver piezas",
  juntar: "Juntar piezas",
  girar: "Arrastra para girarlo",
  lienzo: "Vista en tres dimensiones del mueble que estás diseñando",
  boton: "Pide presupuesto",
  imagen: "Guardar imagen",
  sinWebgl: "Tu navegador no puede mostrar el mueble en 3D, pero las medidas se guardan igual.",
  nota: "Es un boceto para empezar a hablar. Las medidas buenas las tomamos en tu casa.",
} as const;

export const proceso = {
  titulo: "Y así lo hacemos",
  pasos: [
    { nombre: "Medimos", texto: "Vamos a ver el hueco y hablamos de cómo lo vas a usar.", confirmado: false },
    { nombre: "Dibujamos", texto: "Ves el mueble con sus cotas antes de cortar una sola tabla.", confirmado: false },
    { nombre: "Fabricamos", texto: "Cortamos, ensamblamos y damos el acabado en el taller.", confirmado: false },
    { nombre: "Montamos", texto: "Lo colocamos, ajustamos los herrajes y queda listo para usar.", confirmado: false },
  ],
} as const;

export const taller = {
  titulo: "Ven a tocarla",
  texto:
    "La pantalla enseña el color; el tacto, no. En la tienda puedes comparar maderas, abrir cajones y ver acabados antes de encargar nada.",
  imagen: { src: "/pruebas/muestras.webp", alt: "Muestrario de cinco maderas en abanico sobre una mesa oscura", ancho: 1680, alto: 1120 },
  tambien: {
    titulo: "También hacemos",
    confirmado: false,
    lista: ["Cocinas", "Muebles de baño", "Barras y mostradores", "Restauración y reparación"],
  },
} as const;

export const contacto = {
  titulo: "Cuéntanos qué quieres hacer",
  texto: "Escríbenos o llámanos. Con unas medidas aproximadas ya podemos hablar de madera y de presupuesto.",
  formulario: {
    titulo: "Escríbenos",
    nombre: "Tu nombre",
    telefono: "Teléfono",
    correo: "Correo",
    contestar: "Con uno de los dos nos basta para contestarte.",
    telefonoOpcional: "Teléfono, si prefieres que te llamemos",
    mensaje: "Qué quieres hacer",
    ejemplo: "Un armario de pared a pared, de unos 3 metros…",
    adjuntar: "Añadir el mueble que he diseñado",
    privacidad: "Usamos tus datos solo para contestarte.",
    enlacePrivacidad: "Privacidad",
    preparar: "Abrir en mi correo",
    ayudaPreparar: "Se abre tu correo con todo escrito. Solo tienes que enviarlo.",
    listo: { titulo: "Falta que lo envíes tú", texto: "Tu correo se abre con el mensaje ya escrito. Si no se abre, cópialo y mándalo a", abrir: "Abrir otra vez" },
    enviar: "Enviar mensaje",
    enviando: "Enviando…",
    errores: {
      nombre: "Dinos cómo te llamas.",
      telefono: "Revisa el teléfono: le faltan cifras o sobra algo.",
      correo: "Revisa el correo: tiene que ser como nombre@ejemplo.es.",
      contestar: "Déjanos un teléfono o un correo para contestarte.",
      mensaje: "Cuéntanos qué quieres hacer.",
      largo: "Es demasiado largo. Acórtalo un poco.",
    },
    hecho: { titulo: "Mensaje enviado", texto: "Lo leemos en el taller y te contestamos por donde nos has dicho.", otro: "Escribir otro" },
    fallo: {
      titulo: "No se ha podido enviar desde aquí",
      texto: "Lo que has escrito sigue en el formulario. Mándalo desde tu correo, que se abre ya redactado, o llámanos.",
      abrir: "Abrir en mi correo",
      copiar: "Copiar el mensaje",
      copiado: "Copiado",
      noCopiado: "No se ha podido copiar",
    },
  },
  datos: { direccion: "Dirección", horario: "Horario", correo: "Correo" },
} as const;

export const pie = {
  texto: "Carpintería y mobiliario a medida en Écija (Sevilla)",
  legales: [
    { texto: "Aviso legal", href: "/aviso-legal" },
    { texto: "Privacidad", href: "/privacidad" },
    { texto: "Cookies", href: "/cookies" },
  ],
} as const;

type PaginaLegal = { titulo: string; apartados: { titulo: string; parrafos: string[] }[] };

/** Estructura básica. Los textos definitivos los debe revisar un profesional. */
export const legales: Record<"avisoLegal" | "privacidad" | "cookies", PaginaLegal> = {
  avisoLegal: {
    titulo: "Aviso legal",
    apartados: [
      {
        titulo: "Titular de la web",
        parrafos: [
          "Nombre comercial: Arcover Studio. Titular: [TITULAR]. NIF: [NIF].",
          `Domicilio: [DIRECCIÓN FISCAL]. Correo: ${negocio.correo}. Teléfonos: 625 183 366 y 622 089 757.`,
        ],
      },
      { titulo: "Condiciones de uso", parrafos: ["[TEXTO LEGAL PENDIENTE DE REVISIÓN PROFESIONAL]"] },
    ],
  },
  privacidad: {
    titulo: "Privacidad",
    apartados: [
      { titulo: "Responsable", parrafos: [`[TITULAR], NIF [NIF], [DIRECCIÓN FISCAL], ${negocio.correo}.`] },
      {
        titulo: "Qué datos recoge esta web",
        parrafos: [
          ...(envioDirecto
            ? [
                "Si nos escribes con el formulario, recibimos tu nombre, el teléfono o el correo que pongas y tu mensaje. Los usamos solo para contestarte.",
                "Tu mensaje viaja y se guarda como un correo en Gmail, de Google. La web no guarda ninguna otra copia.",
                "Para frenar los envíos automáticos, el servidor recuerda tu dirección IP unos minutos y después la borra.",
              ]
            : [
                "El formulario no envía nada por su cuenta: abre tu programa de correo con el mensaje escrito. Lo recibimos solo si tú lo envías.",
                "Si lo envías, recibimos tu dirección de correo, tu nombre, el teléfono si lo pones y tu mensaje. Los usamos solo para contestarte. Nuestro correo está en Gmail, de Google.",
              ]),
          "El mueble que diseñas se queda en tu navegador. Solo lo recibimos si lo añades al mensaje o nos mandas el enlace.",
          "Si nos llamas, usaremos tus datos para atender tu consulta.",
        ],
      },
      { titulo: "Tus derechos", parrafos: ["[TEXTO LEGAL PENDIENTE DE REVISIÓN PROFESIONAL]"] },
    ],
  },
  cookies: {
    titulo: "Cookies",
    apartados: [
      {
        titulo: "Uso de cookies",
        parrafos: [
          "Esta web no instala cookies de analítica ni de publicidad.",
          "Si activas las animaciones desde la portada, esa preferencia se guarda solo en tu navegador.",
          "Si más adelante se añade algún servicio que las use, se explicará aquí y se pedirá tu permiso antes.",
        ],
      },
    ],
  },
};
