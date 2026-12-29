# Arcover Studio

Web del taller y tienda de carpintería a medida en Écija. Next.js, TypeScript, Tailwind CSS y three.

## Arrancar

    npm install
    npm run dev      # http://localhost:3000
    npm run build    # versión de producción

## Cambiar textos y datos

Todo está en `content/site.ts`. Lo que aparece entre [CORCHETES] está pendiente de rellenar, y
`confirmado: false` marca textos que el negocio debe validar (maderas, pasos del proceso y servicios).

## Recibir los mensajes

Ahora mismo el formulario abre el correo del cliente con el mensaje escrito, y lo envía él. No necesita ninguna cuenta
ni clave. El mensaje va dirigido a `negocio.correo` (en `content/site.ts`).

### Que los envíe la web (opcional)

Con `envioDirecto` en `true` (en `content/site.ts`), el formulario manda cada mensaje a `negocio.correo` (en `content/site.ts`). Lo envía otra cuenta de Gmail, mejor una
creada solo para la web: así no hace falta entrar en el correo del negocio. En la cuenta que envía:

1. Activa la verificación en dos pasos.
2. Crea una contraseña de aplicación en https://myaccount.google.com/apppasswords. No es la contraseña normal.
3. Copia `.env.example` como `.env.local` y rellena `CORREO_USUARIO` y `CORREO_CLAVE`. Reinicia la web.
4. Al publicar, pon las dos en las variables de entorno del alojamiento, que tiene que admitir Next.js con servidor.

La cuenta que envía guarda copia en «Enviados»: quien la controle ve los datos de los clientes.

Si el envío falla, el cliente lo ve y puede mandar el mismo mensaje desde su correo.

- `components/Formulario.tsx`: el tablero y el formulario.
- `lib/mensaje.ts`: qué se comprueba y cómo se redacta el mensaje.
- `app/api/contacto/route.ts`: el envío y los frenos contra mensajes automáticos.

## Cambiar las imágenes de prueba

Las imágenes de `public/pruebas/` están hechas por ordenador y no son trabajos reales.

1. Guarda las fotos en `public/fotos/`.
2. En `content/site.ts`, cambia `src`, `alt`, `ancho` y `alto` de cada trabajo y del taller.
3. Cuando no quede ninguna de prueba, pon `imagenesDePrueba` en `false` y desaparecen las etiquetas.

Dos casos especiales:

- **Portada.** La luz se mueve porque hay una imagen por lámpara (`lib/luz-portada.ts`). Con una foto normal
  no puede moverse: habría que cambiar la portada por una imagen fija en `components/Portada.tsx`.
- **Plano y cocina.** Las dos imágenes tienen el mismo encuadre. Si cambias la foto, hace falta un plano
  dibujado desde el mismo punto. Las cotas están en `content/cotas-cocina.json`.

## Diseñador de muebles

- `lib/muebles.ts`: tipos de mueble, medidas mínimas y máximas, y de qué piezas se compone cada uno.
- `lib/escena-mueble.ts`: el dibujo en 3D. Se descarga al acercarse a la sección.
- `lib/diseno.ts` y `lib/diseno-texto.ts`: el diseño elegido y su enlace, por ejemplo `/?mueble=mesa-roble-200-75-90-4#disena`.

## Animaciones

Si el equipo del visitante tiene las animaciones desactivadas, la web las quita y ofrece un botón en la portada
para activarlas (`lib/movimiento.ts`). Al resto no le aparece ese botón.

## Logo

`npm run logo` vuelve a generar los recortes y los iconos a partir de `assets/Arcover.png`.
Si llega un SVG o un PNG grande con transparencia, guárdalo en `public/` y cambia `logo` en `content/site.ts`.

## Estudio de imágenes (opcional)

`estudio/` es la herramienta con la que se han hecho las imágenes de prueba. No forma parte de la web y se puede
borrar entera. Para volver a usarla hace falta una tarjeta gráfica con WebGPU:

    npm install --no-save three-gpu-pathtracer@0.0.31 three-mesh-bvh@0.10.1
    node estudio/servidor.mjs <carpeta>    # http://localhost:4556
    node estudio/publicar.mjs <carpeta>    # pasa los renders a public/
    node estudio/calco.mjs <carpeta> lapiz # recorta el lápiz (o las virutas) del formulario
